package ma.emsi.atlasmaint.knowledge.application;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.EnumSet;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.stream.Collectors;
import ma.emsi.atlasmaint.asset.AssetRepositories.EquipmentRepository;
import ma.emsi.atlasmaint.common.BusinessException;
import ma.emsi.atlasmaint.common.NotFoundException;
import ma.emsi.atlasmaint.knowledge.application.RagAssistUseCase.AssistAnswer;
import ma.emsi.atlasmaint.knowledge.application.RagAssistUseCase.AssistRequest;
import ma.emsi.atlasmaint.knowledge.application.RagAssistUseCase.PriorExchange;
import ma.emsi.atlasmaint.knowledge.application.RagAssistUseCase.Stage;
import ma.emsi.atlasmaint.knowledge.domain.model.ChatHistory;
import ma.emsi.atlasmaint.knowledge.domain.model.ChatHistory.Status;
import ma.emsi.atlasmaint.knowledge.domain.model.Conversation;
import ma.emsi.atlasmaint.knowledge.domain.model.KnowledgeRepositories.ChatHistoryRepository;
import ma.emsi.atlasmaint.knowledge.domain.model.KnowledgeRepositories.ConversationRepository;
import ma.emsi.atlasmaint.realtime.SseHub;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.databind.ObjectMapper;

/**
 * Traite les questions en arrière-plan : la réponse continue d'être générée si l'utilisateur change de page ou d'onglet,
 * les fragments sont poussés en SSE et l'échange est persisté à la fin. Les traitements interrompus par un redémarrage
 * sont relancés au démarrage.
 */
@Service
public class AssistantJobService {

    private static final Logger log = LoggerFactory.getLogger(AssistantJobService.class);
    private static final EnumSet<Status> IN_FLIGHT = EnumSet.of(Status.PENDING, Status.RUNNING);
    private static final int MAX_IN_FLIGHT_PER_USER = 3;
    private static final int TITLE_MAX = 80;

    public record ConversationDto(Long id, String title, Long equipmentId, String equipmentCode, Long workOrderId,
                                  Instant updatedAt, long messages) {
    }

    public record MessageDto(Long id, Long conversationId, String question, Status status, AssistAnswer answer,
                             String partial, Stage stage, String feedback, Instant createdAt) {
    }

    public record ConversationDetail(ConversationDto conversation, List<MessageDto> messages) {
    }

    /** Événement SSE {@code assistant}. */
    /** Pour un delta, {@code offset} est la position de {@code text} dans la réponse partielle. */
    public record AssistantEvent(String type, Long messageId, Long conversationId, String text, Integer offset, Stage stage,
                                 MessageDto message) {
    }

    private record Live(StringBuilder text, Stage stage) {
        Live withStage(Stage s) {
            return new Live(text, s);
        }
    }

    private final ChatHistoryRepository history;
    private final ConversationRepository conversations;
    private final EquipmentRepository equipments;
    private final RagAssistUseCase assistant;
    private final SseHub hub;
    private final ObjectMapper json;
    private final TransactionTemplate tx;
    private final ExecutorService workers = Executors.newVirtualThreadPerTaskExecutor();
    private final Map<Long, Live> live = new ConcurrentHashMap<>();

    public AssistantJobService(
            ChatHistoryRepository history,
            ConversationRepository conversations,
            EquipmentRepository equipments,
            RagAssistUseCase assistant,
            SseHub hub,
            ObjectMapper json,
            TransactionTemplate tx
    ) {
        this.history = history;
        this.conversations = conversations;
        this.equipments = equipments;
        this.assistant = assistant;
        this.hub = hub;
        this.json = json;
        this.tx = tx;
    }

    public MessageDto ask(Long userId, String question, Long equipmentId, Long workOrderId, Long conversationId) {
        if (history.countByUserIdAndStatusIn(userId, IN_FLIGHT) >= MAX_IN_FLIGHT_PER_USER) {
            throw new BusinessException("ASSISTANT_BUSY",
                    "Trois questions sont déjà en cours de traitement : attendez qu'une réponse arrive.");
        }
        ChatHistory created = tx.execute(status -> {
            Conversation c = conversationId == null
                    ? conversations.save(new Conversation(userId, title(question), equipmentId, workOrderId))
                    : conversations.findByIdAndUserId(conversationId, userId)
                            .orElseThrow(() -> NotFoundException.of("Conversation", conversationId));
            c.touch();
            ChatHistory h = new ChatHistory();
            h.setUserId(userId);
            h.setConversationId(c.getId());
            h.setEquipmentId(c.getEquipmentId());
            h.setWorkOrderId(c.getWorkOrderId());
            h.setQuestion(question);
            return history.save(h);
        });
        submit(created.getId(), userId);
        return toDto(created);
    }

    public List<ConversationDto> conversations(Long userId) {
        List<Conversation> list = conversations.findTop50ByUserIdOrderByUpdatedAtDesc(userId);
        Map<Long, Long> counts = new HashMap<>();
        if (!list.isEmpty()) {
            conversations.countMessages(list.stream().map(Conversation::getId).toList())
                    .forEach(r -> counts.put((Long) r[0], (Long) r[1]));
        }
        Map<Long, String> codes = equipmentCodes(list);
        return list.stream().map(c -> toDto(c, codes, counts.getOrDefault(c.getId(), 0L))).toList();
    }

    public ConversationDetail conversation(Long userId, Long id) {
        Conversation c = conversations.findByIdAndUserId(id, userId).orElseThrow(() -> NotFoundException.of("Conversation", id));
        List<MessageDto> messages = history.findByConversationIdOrderByCreatedAtAscIdAsc(id).stream().map(this::toDto).toList();
        return new ConversationDetail(toDto(c, equipmentCodes(List.of(c)), messages.size()), messages);
    }

    public MessageDto message(Long userId, Long id) {
        return toDto(history.findByIdAndUserId(id, userId).orElseThrow(() -> NotFoundException.of("Échange", id)));
    }

    public void delete(Long userId, Long id) {
        tx.executeWithoutResult(status -> {
            Conversation c = conversations.findByIdAndUserId(id, userId).orElseThrow(() -> NotFoundException.of("Conversation", id));
            history.deleteAll(history.findByConversationIdOrderByCreatedAtAscIdAsc(c.getId()));
            conversations.delete(c);
        });
    }

    public MessageDto feedback(Long userId, Long id, String value) {
        return tx.execute(status -> {
            ChatHistory h = history.findByIdAndUserId(id, userId).orElseThrow(() -> NotFoundException.of("Échange", id));
            h.setFeedback(value);
            return toDto(h);
        });
    }

    @EventListener(ApplicationReadyEvent.class)
    public void resumeInterrupted() {
        List<ChatHistory> pending = history.findByStatusInOrderByCreatedAtAsc(IN_FLIGHT);
        if (!pending.isEmpty()) {
            log.info("Reprise de {} question(s) interrompue(s) par un redémarrage", pending.size());
        }
        pending.forEach(h -> submit(h.getId(), h.getUserId()));
    }

    private void submit(Long messageId, Long userId) {
        live.put(messageId, new Live(new StringBuilder(), null));
        workers.submit(() -> process(messageId, userId));
    }

    private void process(Long messageId, Long userId) {
        ChatHistory h = history.findById(messageId).orElse(null);
        if (h == null) {
            live.remove(messageId);
            return;
        }
        Long conversationId = h.getConversationId();
        try {
            setStatus(messageId, Status.RUNNING);
            AssistRequest req = new AssistRequest(h.getQuestion(), h.getEquipmentId(), h.getWorkOrderId(),
                    priorExchanges(conversationId, messageId), true, userId);
            AssistAnswer answer = assistant.answer(req, new RagAssistUseCase.Listener() {
                @Override
                public void stage(Stage stage) {
                    live.computeIfPresent(messageId, (k, v) -> v.withStage(stage));
                    hub.send(userId, "assistant", new AssistantEvent("stage", messageId, conversationId, null, null, stage, null));
                }

                @Override
                public void token(String text) {
                    Live l = live.get(messageId);
                    int offset = 0;
                    if (l != null) {
                        synchronized (l.text()) {
                            offset = l.text().length();
                            l.text().append(text);
                        }
                    }
                    hub.send(userId, "assistant", new AssistantEvent("delta", messageId, conversationId, text, offset, null, null));
                }
            });
            finish(messageId, userId, conversationId, answer, Status.DONE);
        } catch (RuntimeException ex) {
            log.error("Traitement de la question {} en échec", messageId, ex);
            AssistAnswer fallback = new AssistAnswer(null, false,
                    "La réponse n'a pas pu être produite. Relancez la question.", true, List.of(), 0, "LOW", 0, 0,
                    null, 0, false, null, RagAssistUseCase.UNAVAILABLE);
            finish(messageId, userId, conversationId, fallback, Status.FAILED);
        }
    }

    private void finish(Long messageId, Long userId, Long conversationId, AssistAnswer a, Status status) {
        ChatHistory saved = tx.execute(s -> {
            ChatHistory h = history.findById(messageId).orElseThrow();
            h.setStatus(status);
            h.setAnswer(a.refused() || a.unavailable() ? a.refusalReason() : a.answer());
            h.setRefused(a.refused());
            h.setSources(a.sources().stream().map(src -> src.fileName() + (src.page() == null ? "" : " p." + src.page()))
                    .collect(Collectors.joining(" ; ")));
            h.setConfidence(BigDecimal.valueOf(a.confidence()));
            h.setLatencyMs(a.latencyMs());
            h.setFromCache(a.fromCache());
            h.setPayload(json.writeValueAsString(a));
            conversations.findById(conversationId).ifPresent(Conversation::touch);
            return h;
        });
        live.remove(messageId);
        hub.send(userId, "assistant", new AssistantEvent("done", messageId, conversationId, null, null, null, toDto(saved)));
    }

    private void setStatus(Long messageId, Status status) {
        tx.executeWithoutResult(s -> history.findById(messageId).ifPresent(h -> h.setStatus(status)));
    }

    private List<PriorExchange> priorExchanges(Long conversationId, Long currentId) {
        if (conversationId == null) {
            return List.of();
        }
        return history.findByConversationIdOrderByCreatedAtAscIdAsc(conversationId).stream()
                .filter(m -> !m.getId().equals(currentId) && m.getStatus() == Status.DONE && !m.isRefused()
                        && m.getAnswer() != null && !m.getAnswer().isBlank() && m.getId() < currentId)
                .map(m -> new PriorExchange(m.getQuestion(), m.getAnswer()))
                .toList();
    }

    private MessageDto toDto(ChatHistory h) {
        AssistAnswer answer = h.getPayload() == null ? null : json.readValue(h.getPayload(), AssistAnswer.class);
        Live l = live.get(h.getId());
        String partial = null;
        if (l != null) {
            synchronized (l.text()) {
                partial = l.text().toString();
            }
        }
        Status status = l != null && h.getStatus() == Status.DONE ? Status.RUNNING : h.getStatus();
        return new MessageDto(h.getId(), h.getConversationId(), h.getQuestion(), status, answer, partial,
                l == null ? null : l.stage(), h.getFeedback(), h.getCreatedAt());
    }

    private Map<Long, String> equipmentCodes(List<Conversation> list) {
        List<Long> ids = list.stream().map(Conversation::getEquipmentId).filter(java.util.Objects::nonNull).distinct().toList();
        Map<Long, String> codes = new HashMap<>();
        equipments.findAllById(ids).forEach(e -> codes.put(e.getId(), e.getCode()));
        return codes;
    }

    private static ConversationDto toDto(Conversation c, Map<Long, String> codes, long messages) {
        return new ConversationDto(c.getId(), c.getTitle(), c.getEquipmentId(), codes.get(c.getEquipmentId()),
                c.getWorkOrderId(), c.getUpdatedAt(), messages);
    }

    private static String title(String question) {
        String flat = question.replaceAll("\\s+", " ").strip();
        return flat.length() <= TITLE_MAX ? flat : flat.substring(0, TITLE_MAX - 1) + "…";
    }
}

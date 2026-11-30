package ma.emsi.atlasmaint.knowledge.api;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import ma.emsi.atlasmaint.common.NotFoundException;
import ma.emsi.atlasmaint.knowledge.KnowledgeProperties;
import ma.emsi.atlasmaint.knowledge.application.RagAssistUseCase;
import ma.emsi.atlasmaint.knowledge.application.RagAssistUseCase.AssistAnswer;
import ma.emsi.atlasmaint.knowledge.application.SuggestCauseService;
import ma.emsi.atlasmaint.knowledge.application.SuggestCauseService.CauseSuggestion;
import ma.emsi.atlasmaint.knowledge.domain.model.ChatHistory;
import ma.emsi.atlasmaint.knowledge.domain.model.KnowledgeRepositories.ChatHistoryRepository;
import ma.emsi.atlasmaint.knowledge.infrastructure.ai.OllamaClient;
import ma.emsi.atlasmaint.security.CurrentUser;
import ma.emsi.atlasmaint.security.Roles;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/assistant")
@PreAuthorize(Roles.FIELD)
public class AssistantController {

    public record AskRequest(@NotBlank @Size(max = 2000) String question, Long equipmentId, Long workOrderId) {
    }

    public record FeedbackRequest(@Pattern(regexp = "UP|DOWN") String value) {
    }

    private final RagAssistUseCase assistant;
    private final SuggestCauseService suggestions;
    private final ChatHistoryRepository history;
    private final OllamaClient ollama;
    private final KnowledgeProperties props;
    private final JdbcTemplate jdbc;

    public AssistantController(
            RagAssistUseCase assistant,
            SuggestCauseService suggestions,
            ChatHistoryRepository history,
            OllamaClient ollama,
            KnowledgeProperties props,
            JdbcTemplate jdbc
    ) {
        this.assistant = assistant;
        this.suggestions = suggestions;
        this.history = history;
        this.ollama = ollama;
        this.props = props;
        this.jdbc = jdbc;
    }

    @PostMapping("/ask")
    public AssistAnswer ask(@Valid @RequestBody AskRequest req) {
        return assistant.ask(req.question().strip(), req.equipmentId(), req.workOrderId(), CurrentUser.get().getId());
    }

    @GetMapping("/history")
    public List<ChatHistory> history() {
        return history.findTop30ByUserIdOrderByCreatedAtDesc(CurrentUser.get().getId());
    }

    @PostMapping("/history/{id}/feedback")
    @Transactional
    public ChatHistory feedback(@PathVariable Long id, @Valid @RequestBody FeedbackRequest req) {
        ChatHistory h = history.findById(id)
                .filter(x -> CurrentUser.get().getId().equals(x.getUserId()))
                .orElseThrow(() -> NotFoundException.of("Échange", id));
        h.setFeedback(req.value());
        return h;
    }

    @GetMapping("/suggest-causes")
    public List<CauseSuggestion> suggestCauses(@RequestParam Long equipmentId) {
        return suggestions.forEquipment(equipmentId);
    }

    @GetMapping("/status")
    public Map<String, Object> status() {
        Map<String, Object> s = new LinkedHashMap<>();
        s.put("enabled", props.isEnabled());
        s.put("ollamaReachable", props.isEnabled() && ollama.isReachable());
        s.put("chatModel", props.getChatModel());
        s.put("embeddingModel", props.getEmbeddingModel());
        s.put("similarityThreshold", props.getSimilarityThreshold());
        s.put("documents", jdbc.queryForObject("SELECT COUNT(*) FROM documents", Long.class));
        s.put("chunks", jdbc.queryForObject("SELECT COUNT(*) FROM document_chunks", Long.class));
        return s;
    }
}

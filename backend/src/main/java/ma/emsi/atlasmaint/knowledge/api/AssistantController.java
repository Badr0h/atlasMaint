package ma.emsi.atlasmaint.knowledge.api;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import ma.emsi.atlasmaint.knowledge.KnowledgeProperties;
import ma.emsi.atlasmaint.knowledge.application.AssistantJobService;
import ma.emsi.atlasmaint.knowledge.application.AssistantJobService.ConversationDetail;
import ma.emsi.atlasmaint.knowledge.application.AssistantJobService.ConversationDto;
import ma.emsi.atlasmaint.knowledge.application.AssistantJobService.MessageDto;
import ma.emsi.atlasmaint.knowledge.application.AssistantWarmup;
import ma.emsi.atlasmaint.knowledge.application.SuggestCauseService;
import ma.emsi.atlasmaint.knowledge.application.SuggestCauseService.CauseSuggestion;
import ma.emsi.atlasmaint.knowledge.infrastructure.ai.OllamaClient;
import ma.emsi.atlasmaint.security.CurrentUser;
import ma.emsi.atlasmaint.security.Roles;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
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

    public record AskRequest(@NotBlank @Size(max = 2000) String question, Long equipmentId, Long workOrderId,
                             Long conversationId) {
    }

    public record FeedbackRequest(@Pattern(regexp = "UP|DOWN") String value) {
    }

    private final AssistantJobService jobs;
    private final SuggestCauseService suggestions;
    private final OllamaClient ollama;
    private final KnowledgeProperties props;
    private final JdbcTemplate jdbc;

    public AssistantController(
            AssistantJobService jobs,
            SuggestCauseService suggestions,
            OllamaClient ollama,
            KnowledgeProperties props,
            JdbcTemplate jdbc
    ) {
        this.jobs = jobs;
        this.suggestions = suggestions;
        this.ollama = ollama;
        this.props = props;
        this.jdbc = jdbc;
    }

    /** Enregistre la question et rend la main immédiatement (202) ; la réponse arrive par le flux SSE. */
    @PostMapping("/ask")
    public ResponseEntity<MessageDto> ask(@Valid @RequestBody AskRequest req) {
        MessageDto m = jobs.ask(CurrentUser.get().getId(), req.question().strip(), req.equipmentId(), req.workOrderId(),
                req.conversationId());
        return ResponseEntity.status(HttpStatus.ACCEPTED).body(m);
    }

    @GetMapping("/conversations")
    public List<ConversationDto> conversations() {
        return jobs.conversations(CurrentUser.get().getId());
    }

    @GetMapping("/conversations/{id}")
    public ConversationDetail conversation(@PathVariable Long id) {
        return jobs.conversation(CurrentUser.get().getId(), id);
    }

    @DeleteMapping("/conversations/{id}")
    public ResponseEntity<Void> deleteConversation(@PathVariable Long id) {
        jobs.delete(CurrentUser.get().getId(), id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/messages/{id}")
    public MessageDto message(@PathVariable Long id) {
        return jobs.message(CurrentUser.get().getId(), id);
    }

    @PostMapping("/messages/{id}/feedback")
    public MessageDto feedback(@PathVariable Long id, @Valid @RequestBody FeedbackRequest req) {
        return jobs.feedback(CurrentUser.get().getId(), id, req.value());
    }

    @GetMapping("/suggestions")
    public List<String> suggestions() {
        return AssistantWarmup.SUGGESTIONS;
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

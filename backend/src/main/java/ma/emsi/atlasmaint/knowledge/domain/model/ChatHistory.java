package ma.emsi.atlasmaint.knowledge.domain.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;

/** Un échange question / réponse ; traité en arrière-plan (PENDING → RUNNING → DONE ou FAILED). */
@Entity
@Table(name = "chat_history")
public class ChatHistory {

    public enum Status { PENDING, RUNNING, DONE, FAILED }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id")
    private Long userId;

    @Column(name = "conversation_id")
    private Long conversationId;

    @Column(name = "equipment_id")
    private Long equipmentId;

    @Column(name = "work_order_id")
    private Long workOrderId;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String question;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String answer = "";

    @Column(nullable = false)
    private boolean refused;

    @Column(columnDefinition = "TEXT")
    private String sources;

    @Column(precision = 5, scale = 1)
    private BigDecimal confidence;

    @Column(name = "latency_ms")
    private Long latencyMs;

    @Column(length = 8)
    private String feedback;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private Status status = Status.PENDING;

    /** Réponse complète sérialisée (sources, confiance...) pour réafficher l'échange à l'identique. */
    @Column(columnDefinition = "TEXT")
    private String payload;

    @Column(name = "from_cache", nullable = false)
    private boolean fromCache;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    public Long getId() { return id; }
    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public Long getConversationId() { return conversationId; }
    public void setConversationId(Long conversationId) { this.conversationId = conversationId; }
    public Long getEquipmentId() { return equipmentId; }
    public void setEquipmentId(Long equipmentId) { this.equipmentId = equipmentId; }
    public Long getWorkOrderId() { return workOrderId; }
    public void setWorkOrderId(Long workOrderId) { this.workOrderId = workOrderId; }
    public String getQuestion() { return question; }
    public void setQuestion(String question) { this.question = question; }
    public String getAnswer() { return answer; }
    public void setAnswer(String answer) { this.answer = answer; }
    public boolean isRefused() { return refused; }
    public void setRefused(boolean refused) { this.refused = refused; }
    public String getSources() { return sources; }
    public void setSources(String sources) { this.sources = sources; }
    public BigDecimal getConfidence() { return confidence; }
    public void setConfidence(BigDecimal confidence) { this.confidence = confidence; }
    public Long getLatencyMs() { return latencyMs; }
    public void setLatencyMs(Long latencyMs) { this.latencyMs = latencyMs; }
    public String getFeedback() { return feedback; }
    public void setFeedback(String feedback) { this.feedback = feedback; }
    public Status getStatus() { return status; }
    public void setStatus(Status status) { this.status = status; }
    public String getPayload() { return payload; }
    public void setPayload(String payload) { this.payload = payload; }
    public boolean isFromCache() { return fromCache; }
    public void setFromCache(boolean fromCache) { this.fromCache = fromCache; }
    public Instant getCreatedAt() { return createdAt; }
}

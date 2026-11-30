package ma.emsi.atlasmaint.notification;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "notifications")
public class Notification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    /** Rôle ciblé à l'origine (diffusion), conservé pour information. */
    @Column(name = "role_code", length = 64)
    private String roleCode;

    @Column(nullable = false, length = 32)
    private String kind;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String message;

    @Column(length = 255)
    private String link;

    @Column(name = "read_flag", nullable = false)
    private boolean read;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    protected Notification() {
    }

    public Notification(Long userId, String roleCode, String kind, String message, String link) {
        this.userId = userId;
        this.roleCode = roleCode;
        this.kind = kind;
        this.message = message;
        this.link = link;
    }

    public Long getId() { return id; }
    public Long getUserId() { return userId; }
    public String getRoleCode() { return roleCode; }
    public String getKind() { return kind; }
    public String getMessage() { return message; }
    public String getLink() { return link; }
    public boolean isRead() { return read; }
    public void setRead(boolean read) { this.read = read; }
    public Instant getCreatedAt() { return createdAt; }
}

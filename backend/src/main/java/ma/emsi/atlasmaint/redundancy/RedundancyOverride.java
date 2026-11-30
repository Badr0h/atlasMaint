package ma.emsi.atlasmaint.redundancy;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import java.time.Instant;
import ma.emsi.atlasmaint.user.UserAccount;
import ma.emsi.atlasmaint.workorder.WorkOrder;

@Entity
@Table(name = "redundancy_overrides")
public class RedundancyOverride {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "work_order_id")
    private WorkOrder workOrder;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "manager_id")
    private UserAccount manager;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String justification;

    @Column(nullable = false, length = 8)
    private String verdict;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    protected RedundancyOverride() {
    }

    public RedundancyOverride(WorkOrder workOrder, UserAccount manager, String justification, String verdict) {
        this.workOrder = workOrder;
        this.manager = manager;
        this.justification = justification;
        this.verdict = verdict;
    }

    public Long getId() { return id; }
    public WorkOrder getWorkOrder() { return workOrder; }
    public UserAccount getManager() { return manager; }
    public String getJustification() { return justification; }
    public String getVerdict() { return verdict; }
    public Instant getCreatedAt() { return createdAt; }
}

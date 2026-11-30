package ma.emsi.atlasmaint.redundancy;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "redundancy_periods")
public class RedundancyPeriod {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "group_id", nullable = false)
    private Long groupId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 8)
    private RedundancyRule.Verdict state;

    @Column(name = "started_at", nullable = false)
    private Instant startedAt;

    @Column(name = "ended_at")
    private Instant endedAt;

    protected RedundancyPeriod() {
    }

    public RedundancyPeriod(Long groupId, RedundancyRule.Verdict state, Instant startedAt) {
        this.groupId = groupId;
        this.state = state;
        this.startedAt = startedAt;
    }

    public Long getId() { return id; }
    public Long getGroupId() { return groupId; }
    public RedundancyRule.Verdict getState() { return state; }
    public Instant getStartedAt() { return startedAt; }
    public Instant getEndedAt() { return endedAt; }
    public void setEndedAt(Instant endedAt) { this.endedAt = endedAt; }
}

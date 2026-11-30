package ma.emsi.atlasmaint.preventive;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.LocalDate;
import ma.emsi.atlasmaint.asset.Equipment;

@Entity
@Table(name = "maintenance_plans")
public class MaintenancePlan {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "equipment_id")
    private Equipment equipment;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(name = "periodicity_days", nullable = false)
    private int periodicityDays;

    @Column(name = "next_due_date", nullable = false)
    private LocalDate nextDueDate;

    @Column(name = "requires_outage", nullable = false)
    private boolean requiresOutage;

    @Column(nullable = false)
    private boolean active = true;

    public Long getId() { return id; }
    public Equipment getEquipment() { return equipment; }
    public void setEquipment(Equipment equipment) { this.equipment = equipment; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public int getPeriodicityDays() { return periodicityDays; }
    public void setPeriodicityDays(int periodicityDays) { this.periodicityDays = periodicityDays; }
    public LocalDate getNextDueDate() { return nextDueDate; }
    public void setNextDueDate(LocalDate nextDueDate) { this.nextDueDate = nextDueDate; }
    public boolean isRequiresOutage() { return requiresOutage; }
    public void setRequiresOutage(boolean requiresOutage) { this.requiresOutage = requiresOutage; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}

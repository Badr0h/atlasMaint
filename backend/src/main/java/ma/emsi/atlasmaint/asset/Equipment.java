package ma.emsi.atlasmaint.asset;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.LocalDate;

@Entity
@Table(name = "equipments")
public class Equipment {

    public enum Status { OPERATIONAL, DEGRADED, IN_MAINTENANCE, OUT_OF_SERVICE }

    public enum Criticality { LOW, MEDIUM, HIGH, CRITICAL }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 32)
    private String code;

    @Column(nullable = false, length = 160)
    private String name;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "zone_id")
    private Zone zone;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "model_id")
    private EquipmentModel model;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "parent_id")
    private Equipment parent;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "redundancy_group_id")
    private RedundancyGroup redundancyGroup;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private Status status = Status.OPERATIONAL;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private Criticality criticality = Criticality.MEDIUM;

    @Column(name = "serial_number", length = 80)
    private String serialNumber;

    @Column(name = "commissioned_on")
    private LocalDate commissionedOn;

    /** Disponible pour porter la charge : en service, même dégradé. */
    public boolean isAvailable() {
        return status == Status.OPERATIONAL || status == Status.DEGRADED;
    }

    public Long getId() { return id; }
    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public Zone getZone() { return zone; }
    public void setZone(Zone zone) { this.zone = zone; }
    public EquipmentModel getModel() { return model; }
    public void setModel(EquipmentModel model) { this.model = model; }
    public Equipment getParent() { return parent; }
    public void setParent(Equipment parent) { this.parent = parent; }
    public RedundancyGroup getRedundancyGroup() { return redundancyGroup; }
    public void setRedundancyGroup(RedundancyGroup redundancyGroup) { this.redundancyGroup = redundancyGroup; }
    public Status getStatus() { return status; }
    public void setStatus(Status status) { this.status = status; }
    public Criticality getCriticality() { return criticality; }
    public void setCriticality(Criticality criticality) { this.criticality = criticality; }
    public String getSerialNumber() { return serialNumber; }
    public void setSerialNumber(String serialNumber) { this.serialNumber = serialNumber; }
    public LocalDate getCommissionedOn() { return commissionedOn; }
    public void setCommissionedOn(LocalDate commissionedOn) { this.commissionedOn = commissionedOn; }
}

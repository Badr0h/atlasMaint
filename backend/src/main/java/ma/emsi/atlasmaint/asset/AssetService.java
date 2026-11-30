package ma.emsi.atlasmaint.asset;

import java.math.BigDecimal;
import java.util.List;
import ma.emsi.atlasmaint.asset.AssetDtos.EquipmentDetail;
import ma.emsi.atlasmaint.asset.AssetDtos.EquipmentDto;
import ma.emsi.atlasmaint.asset.AssetDtos.EquipmentRequest;
import ma.emsi.atlasmaint.asset.AssetDtos.GroupRequest;
import ma.emsi.atlasmaint.asset.AssetDtos.HistoryEntry;
import ma.emsi.atlasmaint.asset.AssetDtos.ModelDto;
import ma.emsi.atlasmaint.asset.AssetDtos.ZoneDto;
import ma.emsi.atlasmaint.asset.AssetRepositories.EquipmentModelRepository;
import ma.emsi.atlasmaint.asset.AssetRepositories.EquipmentRepository;
import ma.emsi.atlasmaint.asset.AssetRepositories.RedundancyGroupRepository;
import ma.emsi.atlasmaint.asset.AssetRepositories.ZoneRepository;
import ma.emsi.atlasmaint.audit.AuditService;
import ma.emsi.atlasmaint.common.DomainEvents.EquipmentAvailabilityChanged;
import ma.emsi.atlasmaint.common.NotFoundException;
import ma.emsi.atlasmaint.workorder.Intervention;
import ma.emsi.atlasmaint.workorder.WorkOrderRepositories.InterventionRepository;
import ma.emsi.atlasmaint.workorder.WorkOrderRepositories.WorkOrderRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AssetService {

    private final EquipmentRepository equipments;
    private final ZoneRepository zones;
    private final EquipmentModelRepository models;
    private final RedundancyGroupRepository groups;
    private final WorkOrderRepository workOrders;
    private final InterventionRepository interventions;
    private final AuditService audit;
    private final ApplicationEventPublisher events;

    public AssetService(
            EquipmentRepository equipments,
            ZoneRepository zones,
            EquipmentModelRepository models,
            RedundancyGroupRepository groups,
            WorkOrderRepository workOrders,
            InterventionRepository interventions,
            AuditService audit,
            ApplicationEventPublisher events
    ) {
        this.equipments = equipments;
        this.zones = zones;
        this.models = models;
        this.groups = groups;
        this.workOrders = workOrders;
        this.interventions = interventions;
        this.audit = audit;
        this.events = events;
    }

    @Transactional(readOnly = true)
    public List<EquipmentDto> listEquipments() {
        return equipments.findAllByOrderByCodeAsc().stream().map(EquipmentDto::of).toList();
    }

    @Transactional(readOnly = true)
    public EquipmentDetail detail(Long id) {
        Equipment e = find(id);
        List<Intervention> done = interventions.findByWorkOrderEquipmentIdOrderByEndedAtDesc(id);
        List<HistoryEntry> history = workOrders.findByEquipmentIdOrderByCreatedAtDesc(id).stream()
                .map(w -> {
                    Intervention i = done.stream()
                            .filter(it -> it.getWorkOrder().getId().equals(w.getId()))
                            .findFirst().orElse(null);
                    return new HistoryEntry(
                            w.getId(), w.getReference(), w.getType().name(), w.getTitle(), w.getStatus().name(),
                            w.getCreatedAt(), w.getClosedAt(),
                            i == null || i.getFailureCode() == null ? null : i.getFailureCode().getCode(),
                            i == null ? null : i.getLaborCost(),
                            i == null ? null : i.getPartsCost());
                })
                .toList();
        BigDecimal labor = done.stream().map(Intervention::getLaborCost).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal parts = done.stream().map(Intervention::getPartsCost).reduce(BigDecimal.ZERO, BigDecimal::add);
        return new EquipmentDetail(EquipmentDto.of(e), history, labor, parts);
    }

    @Transactional
    public EquipmentDto create(EquipmentRequest req) {
        Equipment e = new Equipment();
        apply(e, req);
        equipments.save(e);
        audit.log("EQUIPMENT_CREATED", "Equipment", e.getId(), e.getCode());
        publish(e);
        return EquipmentDto.of(e);
    }

    @Transactional
    public EquipmentDto update(Long id, EquipmentRequest req) {
        Equipment e = find(id);
        Long previousGroup = e.getRedundancyGroup() == null ? null : e.getRedundancyGroup().getId();
        apply(e, req);
        audit.log("EQUIPMENT_UPDATED", "Equipment", e.getId(), e.getCode());
        if (previousGroup != null) {
            events.publishEvent(new EquipmentAvailabilityChanged(previousGroup));
        }
        publish(e);
        return EquipmentDto.of(e);
    }

    @Transactional
    public EquipmentDto changeStatus(Long id, Equipment.Status status, String reason) {
        Equipment e = find(id);
        Equipment.Status previous = e.getStatus();
        e.setStatus(status);
        audit.log("EQUIPMENT_STATUS", "Equipment", e.getId(),
                e.getCode() + " : " + previous + " -> " + status + (reason == null ? "" : " (" + reason + ")"));
        publish(e);
        return EquipmentDto.of(e);
    }

    @Transactional(readOnly = true)
    public List<ZoneDto> listZones() {
        return zones.findAll().stream().map(ZoneDto::of).toList();
    }

    @Transactional(readOnly = true)
    public List<ModelDto> listModels() {
        return models.findAll().stream().map(ModelDto::of).toList();
    }

    @Transactional
    public RedundancyGroup saveGroup(Long id, GroupRequest req) {
        RedundancyGroup g = id == null ? new RedundancyGroup()
                : groups.findById(id).orElseThrow(() -> NotFoundException.of("Groupe", id));
        g.setCode(req.code());
        g.setName(req.name());
        g.setMode(req.mode());
        g.setRequiredCount(req.requiredCount());
        g.setDescription(req.description());
        g.setZone(req.zoneId() == null ? null : zones.findById(req.zoneId())
                .orElseThrow(() -> NotFoundException.of("Zone", req.zoneId())));
        groups.save(g);
        audit.log(id == null ? "GROUP_CREATED" : "GROUP_UPDATED", "RedundancyGroup", g.getId(),
                g.getCode() + " N=" + g.getRequiredCount() + " " + g.getMode());
        events.publishEvent(new EquipmentAvailabilityChanged(g.getId()));
        return g;
    }

    Equipment find(Long id) {
        return equipments.findById(id).orElseThrow(() -> NotFoundException.of("Équipement", id));
    }

    private void apply(Equipment e, EquipmentRequest req) {
        e.setCode(req.code());
        e.setName(req.name());
        e.setZone(zones.findById(req.zoneId()).orElseThrow(() -> NotFoundException.of("Zone", req.zoneId())));
        e.setModel(models.findById(req.modelId()).orElseThrow(() -> NotFoundException.of("Modèle", req.modelId())));
        e.setRedundancyGroup(req.groupId() == null ? null : groups.findById(req.groupId())
                .orElseThrow(() -> NotFoundException.of("Groupe", req.groupId())));
        e.setParent(req.parentId() == null ? null : find(req.parentId()));
        if (req.criticality() != null) {
            e.setCriticality(req.criticality());
        }
        e.setSerialNumber(req.serialNumber());
        e.setCommissionedOn(req.commissionedOn());
    }

    private void publish(Equipment e) {
        if (e.getRedundancyGroup() != null) {
            events.publishEvent(new EquipmentAvailabilityChanged(e.getRedundancyGroup().getId()));
        }
    }
}

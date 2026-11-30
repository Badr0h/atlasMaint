package ma.emsi.atlasmaint.preventive;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.EnumSet;
import java.util.List;
import ma.emsi.atlasmaint.asset.AssetRepositories.EquipmentRepository;
import ma.emsi.atlasmaint.audit.AuditService;
import ma.emsi.atlasmaint.common.NotFoundException;
import ma.emsi.atlasmaint.notification.NotificationService;
import ma.emsi.atlasmaint.workorder.WorkOrder;
import ma.emsi.atlasmaint.workorder.WorkOrderRepositories.WorkOrderRepository;
import ma.emsi.atlasmaint.workorder.WorkOrderService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PreventiveService {

    private static final Logger log = LoggerFactory.getLogger(PreventiveService.class);
    private static final int DUE_SOON_DAYS = 7;

    public record PlanDto(
            Long id, Long equipmentId, String equipmentCode, String title, int periodicityDays,
            LocalDate nextDueDate, boolean requiresOutage, boolean active, boolean overdue, boolean dueSoon
    ) {
        static PlanDto of(MaintenancePlan p) {
            LocalDate today = LocalDate.now();
            return new PlanDto(p.getId(), p.getEquipment().getId(), p.getEquipment().getCode(), p.getTitle(),
                    p.getPeriodicityDays(), p.getNextDueDate(), p.isRequiresOutage(), p.isActive(),
                    p.getNextDueDate().isBefore(today),
                    !p.getNextDueDate().isAfter(today.plusDays(DUE_SOON_DAYS)));
        }
    }

    public record PlanRequest(
            @NotNull Long equipmentId, @NotBlank String title, @Min(1) int periodicityDays,
            @NotNull LocalDate nextDueDate, Boolean requiresOutage
    ) {
    }

    private final MaintenancePlanRepository plans;
    private final EquipmentRepository equipments;
    private final WorkOrderRepository workOrders;
    private final WorkOrderService workOrderService;
    private final NotificationService notifications;
    private final AuditService audit;

    public PreventiveService(
            MaintenancePlanRepository plans,
            EquipmentRepository equipments,
            WorkOrderRepository workOrders,
            WorkOrderService workOrderService,
            NotificationService notifications,
            AuditService audit
    ) {
        this.plans = plans;
        this.equipments = equipments;
        this.workOrders = workOrders;
        this.workOrderService = workOrderService;
        this.notifications = notifications;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public List<PlanDto> list() {
        return plans.findAllByOrderByNextDueDateAsc().stream().map(PlanDto::of).toList();
    }

    @Transactional
    public PlanDto create(PlanRequest req) {
        MaintenancePlan p = new MaintenancePlan();
        p.setEquipment(equipments.findById(req.equipmentId())
                .orElseThrow(() -> NotFoundException.of("Équipement", req.equipmentId())));
        p.setTitle(req.title());
        p.setPeriodicityDays(req.periodicityDays());
        p.setNextDueDate(req.nextDueDate());
        p.setRequiresOutage(Boolean.TRUE.equals(req.requiresOutage()));
        plans.save(p);
        audit.log("PLAN_CREATED", "MaintenancePlan", p.getId(), p.getTitle() + " / " + p.getEquipment().getCode());
        return PlanDto.of(p);
    }

    @Transactional
    public PlanDto setActive(Long id, boolean active) {
        MaintenancePlan p = plans.findById(id).orElseThrow(() -> NotFoundException.of("Plan", id));
        p.setActive(active);
        audit.log(active ? "PLAN_ENABLED" : "PLAN_DISABLED", "MaintenancePlan", p.getId(), p.getTitle());
        return PlanDto.of(p);
    }

    /** Génère les OT préventifs arrivés à échéance et décale la prochaine échéance. */
    @Transactional
    public List<String> generateDueOrders() {
        List<String> created = new ArrayList<>();
        LocalDate today = LocalDate.now();
        for (MaintenancePlan p : plans.findByActiveTrueAndNextDueDateLessThanEqual(today)) {
            if (workOrders.existsByPlanIdAndStatusIn(p.getId(), EnumSet.of(
                    WorkOrder.Status.CREATED, WorkOrder.Status.ASSIGNED, WorkOrder.Status.IN_PROGRESS))) {
                continue;
            }
            WorkOrder w = workOrderService.createFromPlan(p);
            LocalDate next = p.getNextDueDate();
            while (!next.isAfter(today)) {
                next = next.plusDays(p.getPeriodicityDays());
            }
            p.setNextDueDate(next);
            created.add(w.getReference());
            audit.log("WO_GENERATED", "WorkOrder", w.getId(), w.getReference() + " depuis plan #" + p.getId());
            notifications.toRole(NotificationService.MANAGERS, "PREVENTIVE_DUE",
                    "Échéance préventive : " + w.getReference() + " - " + p.getTitle() + " (" + p.getEquipment().getCode() + ")",
                    WorkOrderService.workOrderLink(w));
        }
        if (!created.isEmpty()) {
            log.info("OT préventifs générés : {}", created);
        }
        return created;
    }
}

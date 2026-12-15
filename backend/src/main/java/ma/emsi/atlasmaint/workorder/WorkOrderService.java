package ma.emsi.atlasmaint.workorder;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.Instant;
import java.time.Year;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import ma.emsi.atlasmaint.asset.AssetRepositories.EquipmentRepository;
import ma.emsi.atlasmaint.asset.Equipment;
import ma.emsi.atlasmaint.audit.AuditService;
import ma.emsi.atlasmaint.common.BusinessException;
import ma.emsi.atlasmaint.common.DomainEvents.EquipmentAvailabilityChanged;
import ma.emsi.atlasmaint.common.DomainEvents.WorkOrderClosed;
import ma.emsi.atlasmaint.common.NotFoundException;
import ma.emsi.atlasmaint.notification.NotificationService;
import ma.emsi.atlasmaint.preventive.MaintenancePlan;
import ma.emsi.atlasmaint.redundancy.RedundancyGuardService;
import ma.emsi.atlasmaint.redundancy.RedundancyGuardService.GuardEvaluation;
import ma.emsi.atlasmaint.redundancy.RedundancyOverride;
import ma.emsi.atlasmaint.redundancy.RedundancyRepositories.RedundancyOverrideRepository;
import ma.emsi.atlasmaint.redundancy.RedundancyRule;
import ma.emsi.atlasmaint.redundancy.RedundancyRule.Decision;
import ma.emsi.atlasmaint.redundancy.RedundancyRule.Verdict;
import ma.emsi.atlasmaint.security.CurrentUser;
import ma.emsi.atlasmaint.stock.StockRepositories.StockMovementRepository;
import ma.emsi.atlasmaint.stock.StockService;
import ma.emsi.atlasmaint.user.UserAccount;
import ma.emsi.atlasmaint.user.UserAccountRepository;
import ma.emsi.atlasmaint.workorder.WorkOrderDtos.CloseRequest;
import ma.emsi.atlasmaint.workorder.WorkOrderDtos.CreateRequest;
import ma.emsi.atlasmaint.workorder.WorkOrderDtos.FailureCodeDto;
import ma.emsi.atlasmaint.workorder.WorkOrderDtos.InterventionDto;
import ma.emsi.atlasmaint.workorder.WorkOrderDtos.PartLine;
import ma.emsi.atlasmaint.workorder.WorkOrderDtos.PartUsed;
import ma.emsi.atlasmaint.workorder.WorkOrderDtos.TechnicianDto;
import ma.emsi.atlasmaint.workorder.WorkOrderDtos.WorkOrderDetail;
import ma.emsi.atlasmaint.workorder.WorkOrderDtos.WorkOrderDto;
import ma.emsi.atlasmaint.workorder.WorkOrderRepositories.FailureCodeRepository;
import ma.emsi.atlasmaint.workorder.WorkOrderRepositories.InterventionRepository;
import ma.emsi.atlasmaint.workorder.WorkOrderRepositories.WorkOrderRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class WorkOrderService {

    static final EnumSet<WorkOrder.Status> OPEN = EnumSet.of(
            WorkOrder.Status.CREATED, WorkOrder.Status.ASSIGNED, WorkOrder.Status.IN_PROGRESS);

    private final WorkOrderRepository workOrders;
    private final InterventionRepository interventions;
    private final FailureCodeRepository failureCodes;
    private final EquipmentRepository equipments;
    private final UserAccountRepository users;
    private final StockService stock;
    private final StockMovementRepository movements;
    private final AuditService audit;
    private final NotificationService notifications;
    private final ApplicationEventPublisher events;
    private final JdbcTemplate jdbc;
    private final RedundancyGuardService guard;
    private final RedundancyOverrideRepository overrides;
    private final BigDecimal hourlyRate;

    public WorkOrderService(
            WorkOrderRepository workOrders,
            InterventionRepository interventions,
            FailureCodeRepository failureCodes,
            EquipmentRepository equipments,
            UserAccountRepository users,
            StockService stock,
            StockMovementRepository movements,
            AuditService audit,
            NotificationService notifications,
            ApplicationEventPublisher events,
            JdbcTemplate jdbc,
            RedundancyGuardService guard,
            RedundancyOverrideRepository overrides,
            @Value("${atlasmaint.maintenance.hourly-rate:250}") BigDecimal hourlyRate
    ) {
        this.guard = guard;
        this.overrides = overrides;
        this.workOrders = workOrders;
        this.interventions = interventions;
        this.failureCodes = failureCodes;
        this.equipments = equipments;
        this.users = users;
        this.stock = stock;
        this.movements = movements;
        this.audit = audit;
        this.notifications = notifications;
        this.events = events;
        this.jdbc = jdbc;
        this.hourlyRate = hourlyRate;
    }

    @Transactional(readOnly = true)
    public List<WorkOrderDto> list(boolean mine) {
        Long me = mine ? CurrentUser.get().getId() : null;
        return workOrders.findAllByOrderByCreatedAtDesc().stream()
                .filter(w -> me == null || (w.getAssignee() != null && w.getAssignee().getId().equals(me)))
                .map(WorkOrderDto::of)
                .toList();
    }

    @Transactional(readOnly = true)
    public WorkOrderDetail detail(Long id) {
        WorkOrder w = find(id);
        InterventionDto intervention = interventions.findByWorkOrderId(id).map(i -> new InterventionDto(
                i.getTechnician() == null ? null : i.getTechnician().getFullName(),
                i.getFailureCode() == null ? null : i.getFailureCode().getCode(),
                i.getFailureCode() == null ? null : i.getFailureCode().getLabel(),
                i.getStartedAt(), i.getEndedAt(), i.getLaborHours(), i.getLaborCost(), i.getPartsCost(),
                i.getReport(),
                movements.findByWorkOrderId(id).stream()
                        .map(m -> new PartUsed(m.getPart().getReference(), m.getPart().getName(), m.getQuantity(), m.getUnitCost()))
                        .toList()
        )).orElse(null);
        return new WorkOrderDetail(WorkOrderDto.of(w), intervention, guard.conflicts(w));
    }

    @Transactional
    public WorkOrderDto create(CreateRequest req) {
        Equipment e = equipments.findById(req.equipmentId())
                .orElseThrow(() -> NotFoundException.of("Équipement", req.equipmentId()));
        WorkOrder w = new WorkOrder();
        w.setReference(nextReference());
        w.setEquipment(e);
        w.setType(req.type());
        w.setPriority(req.priority());
        w.setTitle(req.title());
        w.setDescription(req.description());
        w.setRequiresOutage(Boolean.TRUE.equals(req.requiresOutage()));
        w.setPlannedStart(req.plannedStart());
        w.setPlannedEnd(req.plannedEnd());
        w.setCreatedBy(CurrentUser.get());
        workOrders.save(w);
        audit.log("WO_CREATED", "WorkOrder", w.getId(), w.getReference() + " sur " + e.getCode());
        if (req.assigneeId() != null) {
            doAssign(w, req.assigneeId());
        }
        List<String> conflicts = guard.conflicts(w);
        if (!conflicts.isEmpty()) {
            audit.log("PLANNING_CONFLICT", "WorkOrder", w.getId(), String.join(" ; ", conflicts));
            notifications.toRole(NotificationService.MANAGERS, "PLANNING_CONFLICT",
                    "Conflit de planification pour " + w.getReference() + " : " + String.join(" ; ", conflicts),
                    workOrderLink(w));
        }
        return WorkOrderDto.of(w);
    }

    /** Création automatique depuis un plan préventif (pas d'utilisateur connecté). */
    @Transactional
    public WorkOrder createFromPlan(MaintenancePlan plan) {
        WorkOrder w = new WorkOrder();
        w.setReference(nextReference());
        w.setEquipment(plan.getEquipment());
        w.setType(WorkOrder.Type.PREVENTIVE);
        w.setPriority(WorkOrder.Priority.MEDIUM);
        w.setTitle(plan.getTitle());
        w.setDescription("Généré automatiquement par le plan préventif #" + plan.getId()
                + " (périodicité " + plan.getPeriodicityDays() + " j)");
        w.setRequiresOutage(plan.isRequiresOutage());
        w.setPlan(plan);
        return workOrders.save(w);
    }

    @Transactional
    public WorkOrderDto assign(Long id, Long assigneeId) {
        WorkOrder w = find(id);
        if (w.getStatus() != WorkOrder.Status.CREATED && w.getStatus() != WorkOrder.Status.ASSIGNED) {
            throw new BusinessException("INVALID_TRANSITION", "Seul un OT créé ou assigné peut être (ré)affecté");
        }
        doAssign(w, assigneeId);
        return WorkOrderDto.of(w);
    }

    @Transactional(readOnly = true)
    public GuardEvaluation guard(Long id) {
        return guard.evaluate(find(id));
    }

    /** Passage « en cours » : déclenche le garde-fou de redondance (CDC FA3 / FA9). */
    @Transactional
    public WorkOrderDto start(Long id, boolean confirmWarning) {
        WorkOrder w = find(id);
        if (w.getStatus() != WorkOrder.Status.CREATED && w.getStatus() != WorkOrder.Status.ASSIGNED) {
            throw new BusinessException("INVALID_TRANSITION", "L'OT " + w.getReference() + " ne peut pas être démarré (" + w.getStatus() + ")");
        }
        GuardEvaluation eval = guard.evaluate(w);
        Decision decision = RedundancyRule.decide(eval.verdict(), confirmWarning, eval.overrideGranted());
        Map<String, Object> details = Map.of("evaluation", eval);
        if (decision == Decision.BLOCKED) {
            audit.logIndependent("GUARD_BLOCKED", "WorkOrder", w.getId(), w.getReference() + " : " + eval.message());
            throw new BusinessException("REDUNDANCY_BLOCKED", eval.message(), details);
        }
        if (decision == Decision.NEEDS_CONFIRMATION) {
            throw new BusinessException("REDUNDANCY_WARNING", eval.message(), details);
        }

        UserAccount actor = CurrentUser.get();
        if (w.getAssignee() == null) {
            w.setAssignee(actor);
            w.setAssignedBy(actor);
            w.setStatus(WorkOrder.Status.ASSIGNED);
        }
        w.setGuardVerdict(eval.verdict().name());
        w.setStatus(WorkOrder.Status.IN_PROGRESS);
        w.setStartedAt(Instant.now());
        Equipment e = w.getEquipment();
        if (w.isRequiresOutage()) {
            e.setStatus(Equipment.Status.IN_MAINTENANCE);
        }
        audit.log("WO_STARTED", "WorkOrder", w.getId(), w.getReference() + " verdict " + eval.verdict()
                + (eval.overrideGranted() ? " (dérogation)" : "") + " par " + actor.getFullName());
        notifyStaff("WO_STARTED",
                actor.getFullName() + " a démarré " + w.getReference() + " sur " + e.getCode(),
                w, w.getAssignee() == null ? null : w.getAssignee().getId());
        if (eval.verdict() == Verdict.ORANGE) {
            audit.log("GUARD_WARNING_ACCEPTED", "WorkOrder", w.getId(), eval.message());
        }
        if (eval.verdict() != Verdict.VERT) {
            notifications.toRole(NotificationService.MANAGERS, "GUARD_" + eval.verdict(),
                    w.getReference() + " démarré en " + eval.verdict() + " sur " + eval.groupCode(), workOrderLink(w));
        }
        publishAvailability(e);
        return WorkOrderDto.of(w);
    }

    /** Dérogation motivée : réservée au responsable maintenance, uniquement sur verdict ROUGE. */
    @Transactional
    public WorkOrderDto overrideAndStart(Long id, String justification) {
        WorkOrder w = find(id);
        GuardEvaluation eval = guard.evaluate(w);
        if (eval.verdict() != Verdict.ROUGE) {
            throw new BusinessException("OVERRIDE_NOT_NEEDED", "Dérogation inutile : verdict " + eval.verdict());
        }
        if (eval.overrideGranted()) {
            throw new BusinessException("OVERRIDE_EXISTS", "Une dérogation existe déjà pour " + w.getReference());
        }
        if (justification == null || justification.trim().length() < 15) {
            throw new IllegalArgumentException("Le motif de dérogation doit faire au moins 15 caractères");
        }
        overrides.save(new RedundancyOverride(w, CurrentUser.get(), justification.trim(), eval.verdict().name()));
        audit.log("REDUNDANCY_OVERRIDE", "WorkOrder", w.getId(), w.getReference() + " sur " + eval.groupCode()
                + " : " + justification.trim());
        return start(id, true);
    }

    @Transactional
    public WorkOrderDetail close(Long id, CloseRequest req) {
        WorkOrder w = find(id);
        if (w.getStatus() != WorkOrder.Status.IN_PROGRESS) {
            throw new BusinessException("INVALID_TRANSITION", "Seul un OT en cours peut être clôturé");
        }
        FailureCode code = null;
        if (req.failureCodeId() != null) {
            code = failureCodes.findById(req.failureCodeId())
                    .orElseThrow(() -> NotFoundException.of("Code panne", req.failureCodeId()));
        } else if (w.getType() == WorkOrder.Type.CORRECTIVE) {
            throw new IllegalArgumentException("Le code de panne est obligatoire pour clôturer un OT correctif");
        }

        Instant end = Instant.now();
        BigDecimal hours = BigDecimal.valueOf(Duration.between(w.getStartedAt(), end).toMinutes())
                .divide(BigDecimal.valueOf(60), 2, RoundingMode.HALF_UP)
                .max(new BigDecimal("0.25"));
        BigDecimal partsCost = BigDecimal.ZERO;
        if (req.parts() != null) {
            for (PartLine line : req.parts()) {
                partsCost = partsCost.add(stock.consume(line.partId(), line.quantity(), w));
            }
        }

        Intervention i = new Intervention();
        i.setWorkOrder(w);
        i.setTechnician(w.getAssignee());
        i.setFailureCode(code);
        i.setStartedAt(w.getStartedAt());
        i.setEndedAt(end);
        i.setLaborHours(hours);
        i.setLaborCost(hours.multiply(hourlyRate).setScale(2, RoundingMode.HALF_UP));
        i.setPartsCost(partsCost);
        i.setReport(req.report());
        interventions.save(i);

        w.setStatus(WorkOrder.Status.DONE);
        w.setClosedAt(end);
        Equipment e = w.getEquipment();
        if (w.isRequiresOutage() || (w.getType() == WorkOrder.Type.CORRECTIVE && !e.isAvailable())) {
            e.setStatus(Equipment.Status.OPERATIONAL);
        }
        UserAccount actor = CurrentUser.get();
        audit.log("WO_CLOSED", "WorkOrder", w.getId(), w.getReference()
                + (code == null ? "" : " code " + code.getCode()) + " coût " + i.getLaborCost().add(partsCost)
                + " MAD, clôturé par " + actor.getFullName());
        notifyStaff("WO_CLOSED",
                actor.getFullName() + " a clôturé " + w.getReference() + " sur " + e.getCode(),
                w, w.getAssignedBy() == null ? null : w.getAssignedBy().getId());
        publishAvailability(e);
        events.publishEvent(new WorkOrderClosed(w.getId()));
        return detail(id);
    }

    @Transactional
    public WorkOrderDto cancel(Long id, String reason) {
        WorkOrder w = find(id);
        if (w.getStatus() == WorkOrder.Status.DONE || w.getStatus() == WorkOrder.Status.CANCELLED) {
            throw new BusinessException("INVALID_TRANSITION", "OT déjà terminé ou annulé");
        }
        boolean wasRunning = w.getStatus() == WorkOrder.Status.IN_PROGRESS;
        w.setStatus(WorkOrder.Status.CANCELLED);
        w.setClosedAt(Instant.now());
        if (wasRunning && w.isRequiresOutage()) {
            w.getEquipment().setStatus(Equipment.Status.OPERATIONAL);
            publishAvailability(w.getEquipment());
        }
        UserAccount actor = CurrentUser.get();
        audit.log("WO_CANCELLED", "WorkOrder", w.getId(),
                w.getReference() + " annulé par " + actor.getFullName() + (reason == null || reason.isBlank() ? "" : " : " + reason));
        notifyStaff("WO_CANCELLED",
                actor.getFullName() + " a annulé " + w.getReference() + " (" + w.getEquipment().getCode() + ")",
                w, w.getAssignee() == null ? null : w.getAssignee().getId());
        return WorkOrderDto.of(w);
    }

    @Transactional(readOnly = true)
    public List<FailureCodeDto> failureCodes() {
        return failureCodes.findAllByOrderByCodeAsc().stream().map(FailureCodeDto::of).toList();
    }

    @Transactional(readOnly = true)
    public List<TechnicianDto> technicians() {
        return users.findActiveByRole("TECHNICIAN").stream()
                .map(u -> new TechnicianDto(u.getId(), u.getFullName(), u.getEmail()))
                .toList();
    }

    public WorkOrder find(Long id) {
        return workOrders.findById(id).orElseThrow(() -> NotFoundException.of("Ordre de travail", id));
    }

    private void doAssign(WorkOrder w, Long assigneeId) {
        UserAccount actor = CurrentUser.get();
        UserAccount assignee = users.findById(assigneeId)
                .orElseThrow(() -> NotFoundException.of("Utilisateur", assigneeId));
        w.setAssignee(assignee);
        w.setAssignedBy(actor);
        w.setStatus(WorkOrder.Status.ASSIGNED);
        audit.log("WO_ASSIGNED", "WorkOrder", w.getId(),
                w.getReference() + " : affecté par " + actor.getFullName() + " à " + assignee.getFullName());
        if (!assignee.getId().equals(actor.getId())) {
            notifications.toUser(assignee.getId(), "WO_ASSIGNED",
                    actor.getFullName() + " vous a affecté " + w.getReference() + " : " + w.getTitle()
                            + " (" + w.getEquipment().getCode() + ")",
                    workOrderLink(w));
        }
    }

    /** Responsable, administrateur et personne citée, sauf celui qui vient d'agir. */
    private void notifyStaff(String kind, String message, WorkOrder w, Long alsoUserId) {
        notifications.toRolesExcept(kind, message, workOrderLink(w), CurrentUser.get().getId(), alsoUserId,
                NotificationService.MANAGERS, "ADMIN");
    }

    public static String workOrderLink(WorkOrder w) {
        return "/ordres?wo=" + w.getId();
    }

    private void publishAvailability(Equipment e) {
        if (e.getRedundancyGroup() != null) {
            events.publishEvent(new EquipmentAvailabilityChanged(e.getRedundancyGroup().getId()));
        }
    }

    private String nextReference() {
        Long n = jdbc.queryForObject("SELECT nextval('work_order_ref_seq')", Long.class);
        return "OT-%d-%04d".formatted(Year.now().getValue(), n);
    }
}

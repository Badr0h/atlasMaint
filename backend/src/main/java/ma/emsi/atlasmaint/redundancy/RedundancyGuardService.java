package ma.emsi.atlasmaint.redundancy;

import java.time.Instant;
import java.util.List;
import ma.emsi.atlasmaint.asset.AssetRepositories.EquipmentRepository;
import ma.emsi.atlasmaint.asset.AssetRepositories.RedundancyGroupRepository;
import ma.emsi.atlasmaint.asset.Equipment;
import ma.emsi.atlasmaint.asset.RedundancyGroup;
import ma.emsi.atlasmaint.redundancy.RedundancyRepositories.RedundancyOverrideRepository;
import ma.emsi.atlasmaint.redundancy.RedundancyRule.Verdict;
import ma.emsi.atlasmaint.workorder.WorkOrder;
import ma.emsi.atlasmaint.workorder.WorkOrderRepositories.WorkOrderRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RedundancyGuardService {

    public record Member(String code, Equipment.Status status, boolean available) {
    }

    public record GuardEvaluation(
            String equipmentCode,
            String groupCode,
            String groupName,
            String mode,
            int requiredCount,
            int totalCount,
            int availableNow,
            int availableAfter,
            Verdict verdict,
            boolean outage,
            boolean overrideGranted,
            List<Member> members,
            String message
    ) {
    }

    public record GroupState(
            Long id,
            String code,
            String name,
            String mode,
            String zoneName,
            int requiredCount,
            int totalCount,
            int availableCount,
            Verdict state,
            List<Member> members,
            String note
    ) {
    }

    private static final List<WorkOrder.Status> ACTIVE = List.of(
            WorkOrder.Status.CREATED, WorkOrder.Status.ASSIGNED, WorkOrder.Status.IN_PROGRESS);

    private final EquipmentRepository equipments;
    private final RedundancyGroupRepository groups;
    private final RedundancyOverrideRepository overrides;
    private final WorkOrderRepository workOrders;

    public RedundancyGuardService(
            EquipmentRepository equipments,
            RedundancyGroupRepository groups,
            RedundancyOverrideRepository overrides,
            WorkOrderRepository workOrders
    ) {
        this.equipments = equipments;
        this.groups = groups;
        this.overrides = overrides;
        this.workOrders = workOrders;
    }

    @Transactional(readOnly = true)
    public GuardEvaluation evaluate(WorkOrder w) {
        Equipment e = w.getEquipment();
        RedundancyGroup g = e.getRedundancyGroup();
        boolean overrideGranted = w.getId() != null && overrides.existsByWorkOrderId(w.getId());
        if (g == null) {
            return new GuardEvaluation(e.getCode(), null, null, null, 0, 0, 0, 0, Verdict.VERT,
                    w.isRequiresOutage(), overrideGranted, List.of(),
                    "Équipement hors groupe de redondance : aucun contrôle nécessaire");
        }
        List<Equipment> members = equipments.findByRedundancyGroupIdOrderByCodeAsc(g.getId());
        int availableNow = (int) members.stream().filter(Equipment::isAvailable).count();
        boolean removesOne = w.isRequiresOutage() && e.isAvailable();
        int availableAfter = removesOne ? availableNow - 1 : availableNow;
        Verdict verdict = w.isRequiresOutage()
                ? RedundancyRule.verdict(availableAfter, g.getRequiredCount())
                : Verdict.VERT;
        return new GuardEvaluation(
                e.getCode(), g.getCode(), g.getName(), g.getMode().name(), g.getRequiredCount(), members.size(),
                availableNow, availableAfter, verdict, w.isRequiresOutage(), overrideGranted,
                members.stream().map(m -> new Member(m.getCode(), m.getStatus(), m.isAvailable())).toList(),
                message(w, g, availableAfter, verdict));
    }

    @Transactional(readOnly = true)
    public List<GroupState> groupStates() {
        return groups.findAllByOrderByCodeAsc().stream().map(this::state).toList();
    }

    @Transactional(readOnly = true)
    public Verdict currentState(Long groupId) {
        return groups.findById(groupId).map(this::state).map(GroupState::state).orElse(Verdict.VERT);
    }

    /** CDC FA11 : interventions avec mise hors service qui se chevauchent sur un même groupe. */
    @Transactional(readOnly = true)
    public List<String> conflicts(WorkOrder w) {
        RedundancyGroup g = w.getEquipment().getRedundancyGroup();
        if (g == null || !w.isRequiresOutage() || w.getPlannedStart() == null || w.getPlannedEnd() == null) {
            return List.of();
        }
        Long self = w.getId() == null ? -1L : w.getId();
        return workOrders.findOutageOrdersInGroup(g.getId(), ACTIVE, self).stream()
                .filter(o -> overlaps(w.getPlannedStart(), w.getPlannedEnd(), o))
                .map(o -> o.getReference() + " (" + o.getEquipment().getCode() + ") chevauche la même fenêtre sur " + g.getCode())
                .toList();
    }

    private static boolean overlaps(Instant start, Instant end, WorkOrder o) {
        Instant oStart = o.getStartedAt() != null ? o.getStartedAt() : o.getPlannedStart();
        Instant oEnd = o.getPlannedEnd();
        if (oStart == null || oEnd == null) {
            return o.getStatus() == WorkOrder.Status.IN_PROGRESS;
        }
        return start.isBefore(oEnd) && oStart.isBefore(end);
    }

    private GroupState state(RedundancyGroup g) {
        List<Equipment> members = equipments.findByRedundancyGroupIdOrderByCodeAsc(g.getId());
        int available = (int) members.stream().filter(Equipment::isAvailable).count();
        Verdict state = RedundancyRule.verdict(available, g.getRequiredCount());
        String note = switch (state) {
            case VERT -> "Redondance conservée (" + available + " disponibles pour " + g.getRequiredCount() + " nécessaires)";
            case ORANGE -> "Exactement N disponibles : plus aucun secours";
            case ROUGE -> "Sous le niveau requis : continuité de service menacée";
        };
        return new GroupState(g.getId(), g.getCode(), g.getName(), g.getMode().name(),
                g.getZone() == null ? null : g.getZone().getName(),
                g.getRequiredCount(), members.size(), available, state,
                members.stream().map(m -> new Member(m.getCode(), m.getStatus(), m.isAvailable())).toList(),
                note);
    }

    private static String message(WorkOrder w, RedundancyGroup g, int availableAfter, Verdict verdict) {
        if (!w.isRequiresOutage()) {
            return "Intervention sans mise hors service : redondance non affectée";
        }
        String base = "Après arrêt de " + w.getEquipment().getCode() + " : " + availableAfter
                + " disponible(s) dans " + g.getCode() + " pour " + g.getRequiredCount() + " nécessaire(s). ";
        return base + switch (verdict) {
            case VERT -> "Redondance conservée.";
            case ORANGE -> "Le groupe n'aura plus de secours : démarrage autorisé avec avertissement tracé.";
            case ROUGE -> "Démarrage bloqué : dérogation motivée du responsable maintenance requise.";
        };
    }
}

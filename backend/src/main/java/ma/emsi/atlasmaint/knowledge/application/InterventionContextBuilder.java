package ma.emsi.atlasmaint.knowledge.application;

import java.util.List;
import ma.emsi.atlasmaint.asset.AssetRepositories.EquipmentRepository;
import ma.emsi.atlasmaint.asset.Equipment;
import ma.emsi.atlasmaint.redundancy.RedundancyGuardService;
import ma.emsi.atlasmaint.redundancy.RedundancyGuardService.GuardEvaluation;
import ma.emsi.atlasmaint.workorder.Intervention;
import ma.emsi.atlasmaint.workorder.WorkOrder;
import ma.emsi.atlasmaint.workorder.WorkOrderRepositories.InterventionRepository;
import ma.emsi.atlasmaint.workorder.WorkOrderRepositories.WorkOrderRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * CDC FB3 : le contexte transmis à l'assistant inclut l'équipement, son modèle et l'état de redondance du groupe.
 */
@Service
public class InterventionContextBuilder {

    public record InterventionContext(Long equipmentId, Long workOrderId, Long modelId, String summary, String prompt) {
        public static InterventionContext none() {
            return new InterventionContext(null, null, null, null, null);
        }
    }

    private final EquipmentRepository equipments;
    private final WorkOrderRepository workOrders;
    private final InterventionRepository interventions;
    private final RedundancyGuardService guard;

    public InterventionContextBuilder(
            EquipmentRepository equipments,
            WorkOrderRepository workOrders,
            InterventionRepository interventions,
            RedundancyGuardService guard
    ) {
        this.equipments = equipments;
        this.workOrders = workOrders;
        this.interventions = interventions;
        this.guard = guard;
    }

    @Transactional(readOnly = true)
    public InterventionContext build(Long equipmentId, Long workOrderId) {
        WorkOrder wo = workOrderId == null ? null : workOrders.findById(workOrderId).orElse(null);
        Equipment e = wo != null ? wo.getEquipment()
                : equipmentId == null ? null : equipments.findById(equipmentId).orElse(null);
        if (e == null) {
            return InterventionContext.none();
        }
        StringBuilder sb = new StringBuilder();
        sb.append("- Équipement : ").append(e.getCode()).append(" (").append(e.getName()).append(")\n");
        sb.append("- Modèle : ").append(e.getModel().label()).append(" - catégorie ").append(e.getModel().getCategory()).append('\n');
        sb.append("- Zone : ").append(e.getZone().getName()).append(" ; statut : ").append(e.getStatus()).append('\n');

        String summary = e.getCode() + " · " + e.getModel().label();
        if (wo != null) {
            GuardEvaluation eval = guard.evaluate(wo);
            sb.append("- Ordre de travail : ").append(wo.getReference()).append(" - ").append(wo.getTitle());
            if (wo.getDescription() != null) {
                sb.append(" : ").append(wo.getDescription());
            }
            sb.append('\n');
            if (eval.groupCode() != null) {
                sb.append("- Redondance : groupe ").append(eval.groupCode()).append(", verdict ").append(eval.verdict())
                        .append(" (").append(eval.message()).append(")\n");
                summary += " · " + eval.groupCode() + " " + eval.verdict();
            }
            summary = wo.getReference() + " · " + summary;
        } else if (e.getRedundancyGroup() != null) {
            sb.append("- Redondance : groupe ").append(e.getRedundancyGroup().getCode()).append(", état ")
                    .append(guard.currentState(e.getRedundancyGroup().getId())).append('\n');
            summary += " · " + e.getRedundancyGroup().getCode() + " " + guard.currentState(e.getRedundancyGroup().getId());
        }

        List<Intervention> past = interventions.findByWorkOrderEquipmentIdOrderByEndedAtDesc(e.getId());
        if (!past.isEmpty()) {
            sb.append("- Dernières interventions sur cet équipement :\n");
            past.stream().limit(3).forEach(i -> sb.append("  * ")
                    .append(i.getWorkOrder().getReference()).append(" ")
                    .append(i.getFailureCode() == null ? "" : "[" + i.getFailureCode().getCode() + "] ")
                    .append(truncate(i.getReport(), 160)).append('\n'));
        }
        return new InterventionContext(e.getId(), wo == null ? null : wo.getId(), e.getModel().getId(), summary, sb.toString());
    }

    private static String truncate(String s, int max) {
        return s == null || s.length() <= max ? s : s.substring(0, max - 3) + "...";
    }
}

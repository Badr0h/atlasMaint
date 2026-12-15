package ma.emsi.atlasmaint.workorder;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import ma.emsi.atlasmaint.asset.Equipment;
import ma.emsi.atlasmaint.asset.RedundancyGroup;

public final class WorkOrderDtos {

    private WorkOrderDtos() {
    }

    public record WorkOrderDto(
            Long id,
            String reference,
            Long equipmentId,
            String equipmentCode,
            String equipmentName,
            String groupCode,
            WorkOrder.Type type,
            WorkOrder.Priority priority,
            WorkOrder.Status status,
            String title,
            String description,
            boolean requiresOutage,
            Long assigneeId,
            String assigneeName,
            String assignedByName,
            Long planId,
            Instant plannedStart,
            Instant plannedEnd,
            String guardVerdict,
            Instant createdAt,
            Instant startedAt,
            Instant closedAt
    ) {
        public static WorkOrderDto of(WorkOrder w) {
            Equipment e = w.getEquipment();
            RedundancyGroup g = e.getRedundancyGroup();
            return new WorkOrderDto(
                    w.getId(), w.getReference(), e.getId(), e.getCode(), e.getName(),
                    g == null ? null : g.getCode(),
                    w.getType(), w.getPriority(), w.getStatus(), w.getTitle(), w.getDescription(),
                    w.isRequiresOutage(),
                    w.getAssignee() == null ? null : w.getAssignee().getId(),
                    w.getAssignee() == null ? null : w.getAssignee().getFullName(),
                    w.getAssignedBy() == null ? null : w.getAssignedBy().getFullName(),
                    w.getPlan() == null ? null : w.getPlan().getId(),
                    w.getPlannedStart(), w.getPlannedEnd(), w.getGuardVerdict(),
                    w.getCreatedAt(), w.getStartedAt(), w.getClosedAt());
        }
    }

    public record PartUsed(String reference, String name, int quantity, BigDecimal unitCost) {
    }

    public record InterventionDto(
            String technicianName,
            String failureCode,
            String failureLabel,
            Instant startedAt,
            Instant endedAt,
            BigDecimal laborHours,
            BigDecimal laborCost,
            BigDecimal partsCost,
            String report,
            List<PartUsed> parts
    ) {
    }

    public record WorkOrderDetail(WorkOrderDto workOrder, InterventionDto intervention, List<String> conflicts) {
    }

    public record CreateRequest(
            @NotNull Long equipmentId,
            @NotNull WorkOrder.Type type,
            @NotNull WorkOrder.Priority priority,
            @NotBlank String title,
            String description,
            Boolean requiresOutage,
            Long assigneeId,
            Instant plannedStart,
            Instant plannedEnd
    ) {
    }

    public record AssignRequest(@NotNull Long assigneeId) {
    }

    public record StartRequest(Boolean confirmWarning) {
    }

    public record OverrideRequest(@NotBlank String justification) {
    }

    public record PartLine(@NotNull Long partId, @Min(1) int quantity) {
    }

    public record CloseRequest(
            Long failureCodeId,
            @NotBlank String report,
            @Valid List<PartLine> parts
    ) {
    }

    public record FailureCodeDto(Long id, String code, String label, String category) {
        static FailureCodeDto of(FailureCode f) {
            return new FailureCodeDto(f.getId(), f.getCode(), f.getLabel(), f.getCategory());
        }
    }

    public record TechnicianDto(Long id, String fullName, String email) {
    }
}

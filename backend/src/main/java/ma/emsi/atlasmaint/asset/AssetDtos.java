package ma.emsi.atlasmaint.asset;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public final class AssetDtos {

    private AssetDtos() {
    }

    public record ZoneDto(Long id, String code, String name, String kind, String siteName) {
        static ZoneDto of(Zone z) {
            return new ZoneDto(z.getId(), z.getCode(), z.getName(), z.getKind(), z.getSite().getName());
        }
    }

    public record ModelDto(Long id, String manufacturer, String reference, String category, String label) {
        static ModelDto of(EquipmentModel m) {
            return new ModelDto(m.getId(), m.getManufacturer(), m.getReference(), m.getCategory(), m.label());
        }
    }

    public record EquipmentDto(
            Long id,
            String code,
            String name,
            Long zoneId,
            String zoneName,
            Long modelId,
            String modelLabel,
            String category,
            Long groupId,
            String groupCode,
            Long parentId,
            Equipment.Status status,
            Equipment.Criticality criticality,
            String serialNumber,
            LocalDate commissionedOn
    ) {
        public static EquipmentDto of(Equipment e) {
            RedundancyGroup g = e.getRedundancyGroup();
            return new EquipmentDto(
                    e.getId(), e.getCode(), e.getName(),
                    e.getZone().getId(), e.getZone().getName(),
                    e.getModel().getId(), e.getModel().label(), e.getModel().getCategory(),
                    g == null ? null : g.getId(), g == null ? null : g.getCode(),
                    e.getParent() == null ? null : e.getParent().getId(),
                    e.getStatus(), e.getCriticality(), e.getSerialNumber(), e.getCommissionedOn());
        }
    }

    public record EquipmentRequest(
            @NotBlank String code,
            @NotBlank String name,
            @NotNull Long zoneId,
            @NotNull Long modelId,
            Long groupId,
            Long parentId,
            Equipment.Criticality criticality,
            String serialNumber,
            LocalDate commissionedOn
    ) {
    }

    public record StatusRequest(@NotNull Equipment.Status status, String reason) {
    }

    public record GroupRequest(
            @NotBlank String code,
            @NotBlank String name,
            @NotNull RedundancyGroup.Mode mode,
            @Min(1) int requiredCount,
            Long zoneId,
            String description
    ) {
    }

    public record HistoryEntry(
            Long workOrderId,
            String reference,
            String type,
            String title,
            String status,
            Instant createdAt,
            Instant closedAt,
            String failureCode,
            BigDecimal laborCost,
            BigDecimal partsCost
    ) {
    }

    public record EquipmentDetail(
            EquipmentDto equipment,
            List<HistoryEntry> history,
            BigDecimal totalLaborCost,
            BigDecimal totalPartsCost
    ) {
    }
}

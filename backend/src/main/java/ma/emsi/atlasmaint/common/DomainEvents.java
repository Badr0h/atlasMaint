package ma.emsi.atlasmaint.common;

public final class DomainEvents {

    private DomainEvents() {
    }

    /** La disponibilité d'au moins un équipement du groupe a changé. */
    public record EquipmentAvailabilityChanged(Long groupId) {
    }

    /** Un ordre de travail vient d'être clôturé (rapport disponible). */
    public record WorkOrderClosed(Long workOrderId) {
    }
}

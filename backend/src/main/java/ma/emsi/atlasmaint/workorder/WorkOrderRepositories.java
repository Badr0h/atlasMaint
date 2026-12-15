package ma.emsi.atlasmaint.workorder;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public final class WorkOrderRepositories {

    private WorkOrderRepositories() {
    }

    public interface WorkOrderRepository extends JpaRepository<WorkOrder, Long> {
        @EntityGraph(attributePaths = {"equipment", "equipment.redundancyGroup", "assignee", "assignedBy"})
        List<WorkOrder> findAllByOrderByCreatedAtDesc();

        @EntityGraph(attributePaths = {"equipment", "equipment.redundancyGroup", "assignee", "assignedBy"})
        List<WorkOrder> findByEquipmentIdOrderByCreatedAtDesc(Long equipmentId);

        @Query("""
                select w from WorkOrder w join fetch w.equipment e
                where e.redundancyGroup.id = :groupId and w.requiresOutage = true
                  and w.status in :statuses and w.id <> :excludeId
                """)
        List<WorkOrder> findOutageOrdersInGroup(Long groupId, Collection<WorkOrder.Status> statuses, Long excludeId);

        boolean existsByPlanIdAndStatusIn(Long planId, Collection<WorkOrder.Status> statuses);
    }

    public interface InterventionRepository extends JpaRepository<Intervention, Long> {
        Optional<Intervention> findByWorkOrderId(Long workOrderId);

        @EntityGraph(attributePaths = {"workOrder", "failureCode", "technician"})
        List<Intervention> findByWorkOrderEquipmentIdOrderByEndedAtDesc(Long equipmentId);
    }

    public interface FailureCodeRepository extends JpaRepository<FailureCode, Long> {
        List<FailureCode> findAllByOrderByCodeAsc();
    }
}

package ma.emsi.atlasmaint.redundancy;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public final class RedundancyRepositories {

    private RedundancyRepositories() {
    }

    public interface RedundancyOverrideRepository extends JpaRepository<RedundancyOverride, Long> {
        boolean existsByWorkOrderId(Long workOrderId);

        @EntityGraph(attributePaths = {"workOrder", "workOrder.equipment", "manager"})
        List<RedundancyOverride> findAllByOrderByCreatedAtDesc();
    }

    public interface RedundancyPeriodRepository extends JpaRepository<RedundancyPeriod, Long> {
        Optional<RedundancyPeriod> findFirstByGroupIdAndEndedAtIsNullOrderByStartedAtDesc(Long groupId);
    }
}

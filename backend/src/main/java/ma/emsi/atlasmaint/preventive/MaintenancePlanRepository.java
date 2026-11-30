package ma.emsi.atlasmaint.preventive;

import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MaintenancePlanRepository extends JpaRepository<MaintenancePlan, Long> {

    @EntityGraph(attributePaths = "equipment")
    List<MaintenancePlan> findAllByOrderByNextDueDateAsc();

    @EntityGraph(attributePaths = "equipment")
    List<MaintenancePlan> findByActiveTrueAndNextDueDateLessThanEqual(LocalDate date);
}

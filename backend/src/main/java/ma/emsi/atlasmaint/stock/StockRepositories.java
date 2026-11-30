package ma.emsi.atlasmaint.stock;

import java.util.List;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public final class StockRepositories {

    private StockRepositories() {
    }

    public interface SparePartRepository extends JpaRepository<SparePart, Long> {
        @EntityGraph(attributePaths = "model")
        List<SparePart> findAllByOrderByReferenceAsc();
    }

    public interface StockMovementRepository extends JpaRepository<StockMovement, Long> {
        @EntityGraph(attributePaths = {"part", "workOrder", "user"})
        List<StockMovement> findTop100ByOrderByCreatedAtDesc();

        @EntityGraph(attributePaths = "part")
        List<StockMovement> findByWorkOrderId(Long workOrderId);
    }
}

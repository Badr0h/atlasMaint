package ma.emsi.atlasmaint.asset;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public final class AssetRepositories {

    private AssetRepositories() {
    }

    public interface SiteRepository extends JpaRepository<Site, Long> {
    }

    public interface ZoneRepository extends JpaRepository<Zone, Long> {
        Optional<Zone> findByCode(String code);
    }

    public interface EquipmentModelRepository extends JpaRepository<EquipmentModel, Long> {
    }

    public interface RedundancyGroupRepository extends JpaRepository<RedundancyGroup, Long> {
        @EntityGraph(attributePaths = "zone")
        List<RedundancyGroup> findAllByOrderByCodeAsc();
    }

    public interface EquipmentRepository extends JpaRepository<Equipment, Long> {
        @EntityGraph(attributePaths = {"zone", "model", "redundancyGroup"})
        List<Equipment> findAllByOrderByCodeAsc();

        @EntityGraph(attributePaths = {"zone", "model", "redundancyGroup"})
        List<Equipment> findByRedundancyGroupIdOrderByCodeAsc(Long groupId);

        Optional<Equipment> findByCode(String code);
    }
}

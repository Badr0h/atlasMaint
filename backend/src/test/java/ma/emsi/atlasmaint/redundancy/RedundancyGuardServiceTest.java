package ma.emsi.atlasmaint.redundancy;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.ArrayList;
import java.util.List;
import ma.emsi.atlasmaint.asset.AssetRepositories.EquipmentRepository;
import ma.emsi.atlasmaint.asset.AssetRepositories.RedundancyGroupRepository;
import ma.emsi.atlasmaint.asset.Equipment;
import ma.emsi.atlasmaint.asset.RedundancyGroup;
import ma.emsi.atlasmaint.redundancy.RedundancyRepositories.RedundancyOverrideRepository;
import ma.emsi.atlasmaint.redundancy.RedundancyRule.Verdict;
import ma.emsi.atlasmaint.workorder.WorkOrder;
import ma.emsi.atlasmaint.workorder.WorkOrderRepositories.WorkOrderRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/**
 * Scénario CDC : CRAH-SI2, six unités pour cinq nécessaires (N+1).
 */
class RedundancyGuardServiceTest {

    private final EquipmentRepository equipments = mock(EquipmentRepository.class);
    private final RedundancyOverrideRepository overrides = mock(RedundancyOverrideRepository.class);
    private final RedundancyGuardService guard = new RedundancyGuardService(
            equipments, mock(RedundancyGroupRepository.class), overrides, mock(WorkOrderRepository.class));

    private RedundancyGroup group;
    private List<Equipment> members;

    @BeforeEach
    void setUp() {
        group = new RedundancyGroup();
        group.setCode("CRAH-SI2");
        group.setName("Climatisation salle info 2");
        group.setMode(RedundancyGroup.Mode.N_PLUS_1);
        group.setRequiredCount(5);
        members = new ArrayList<>();
        for (int i = 11; i <= 16; i++) {
            Equipment e = new Equipment();
            e.setCode("CRAH-" + i);
            e.setRedundancyGroup(group);
            members.add(e);
        }
        when(equipments.findByRedundancyGroupIdOrderByCodeAsc(any())).thenReturn(members);
        when(overrides.existsByWorkOrderId(any())).thenReturn(false);
    }

    @Test
    void stoppingOneUnitOfSixLeavesExactlyNAndIsOrange() {
        RedundancyGuardService.GuardEvaluation eval = guard.evaluate(outageOn("CRAH-12"));

        assertThat(eval.availableNow()).isEqualTo(6);
        assertThat(eval.availableAfter()).isEqualTo(5);
        assertThat(eval.verdict()).isEqualTo(Verdict.ORANGE);
    }

    @Test
    void secondUnitAlreadyInMaintenanceMakesItRed() {
        member("CRAH-14").setStatus(Equipment.Status.IN_MAINTENANCE);

        assertThat(guard.evaluate(outageOn("CRAH-12")).verdict()).isEqualTo(Verdict.ROUGE);
    }

    @Test
    void groupWithSpareMarginIsGreen() {
        group.setRequiredCount(4);

        assertThat(guard.evaluate(outageOn("CRAH-12")).verdict()).isEqualTo(Verdict.VERT);
    }

    @Test
    void interventionWithoutOutageDoesNotAffectRedundancy() {
        member("CRAH-14").setStatus(Equipment.Status.OUT_OF_SERVICE);
        WorkOrder w = outageOn("CRAH-12");
        w.setRequiresOutage(false);

        assertThat(guard.evaluate(w).verdict()).isEqualTo(Verdict.VERT);
    }

    @Test
    void repairingAnAlreadyFailedUnitDoesNotRemoveAnotherOne() {
        member("CRAH-13").setStatus(Equipment.Status.OUT_OF_SERVICE);

        RedundancyGuardService.GuardEvaluation eval = guard.evaluate(outageOn("CRAH-13"));

        assertThat(eval.availableAfter()).isEqualTo(5);
        assertThat(eval.verdict()).isEqualTo(Verdict.ORANGE);
    }

    private WorkOrder outageOn(String code) {
        WorkOrder w = new WorkOrder();
        w.setEquipment(member(code));
        w.setRequiresOutage(true);
        return w;
    }

    private Equipment member(String code) {
        return members.stream().filter(e -> e.getCode().equals(code)).findFirst().orElseThrow();
    }
}

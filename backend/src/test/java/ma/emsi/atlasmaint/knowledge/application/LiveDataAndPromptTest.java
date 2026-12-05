package ma.emsi.atlasmaint.knowledge.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import ma.emsi.atlasmaint.asset.AssetRepositories.EquipmentRepository;
import ma.emsi.atlasmaint.kpi.KpiService;
import ma.emsi.atlasmaint.knowledge.application.LiveDataService.Fact;
import ma.emsi.atlasmaint.knowledge.application.QuestionIntent.Hit;
import ma.emsi.atlasmaint.knowledge.application.QuestionIntent.Kind;
import ma.emsi.atlasmaint.preventive.MaintenancePlanRepository;
import ma.emsi.atlasmaint.redundancy.RedundancyGuardService;
import ma.emsi.atlasmaint.stock.StockRepositories.SparePartRepository;
import ma.emsi.atlasmaint.user.Role;
import ma.emsi.atlasmaint.user.UserAccount;
import ma.emsi.atlasmaint.user.UserAccountRepository;
import ma.emsi.atlasmaint.workorder.WorkOrder;
import ma.emsi.atlasmaint.workorder.WorkOrderRepositories.WorkOrderRepository;
import org.junit.jupiter.api.Test;

class LiveDataAndPromptTest {

    @Test
    void anonymousQuestionsNeverReadTheDatabase() {
        LiveDataService live = service(null, null, null);
        assertThat(live.collect(List.of(new Hit(Kind.KPI, null)), null)).isEmpty();
        assertThat(live.collect(List.of(), 4L)).isEmpty();
    }

    @Test
    void technicianDoesNotReceivePilotageIndicators() {
        UserAccountRepository users = mock(UserAccountRepository.class);
        KpiService kpis = mock(KpiService.class);
        UserAccount technician = user("TECHNICIAN");
        when(users.findById(7L)).thenReturn(Optional.of(technician));
        LiveDataService live = service(users, mock(WorkOrderRepository.class), kpis);

        List<Fact> facts = live.collect(List.of(new Hit(Kind.KPI, null)), 7L);

        assertThat(facts).singleElement().satisfies(f -> {
            assertThat(f.title()).isEqualTo("Accès limité");
            assertThat(f.body()).contains("indicateurs de pilotage");
        });
        verify(kpis, never()).report(org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.any());
    }

    @Test
    void directionSeesOverdueCountsWithoutOrderLines() {
        UserAccountRepository users = mock(UserAccountRepository.class);
        WorkOrderRepository orders = mock(WorkOrderRepository.class);
        UserAccount direction = user("DIRECTION");
        when(users.findById(3L)).thenReturn(Optional.of(direction));
        WorkOrder late = mock(WorkOrder.class);
        when(late.getStatus()).thenReturn(WorkOrder.Status.ASSIGNED);
        when(late.getPlannedEnd()).thenReturn(Instant.now().minusSeconds(3600));
        when(orders.findAllByOrderByCreatedAtDesc()).thenReturn(List.of(late));

        Fact fact = service(users, orders, mock(KpiService.class))
                .collect(List.of(new Hit(Kind.OVERDUE, null)), 3L)
                .getFirst();

        assertThat(fact.body()).isEqualTo("1 ordre(s) dont la fin planifiée est dépassée et qui ne sont pas démarrés.");
    }

    @Test
    void renderMarksEachFactAsACitableDataSource() {
        String text = LiveDataService.render(List.of(new Fact("Stock", "FILT-HUILE-C32 : 3 en stock, seuil 4.")));
        assertThat(text).contains("base AtlasMaint").contains("[D1]").contains("FILT-HUILE-C32");
    }

    @Test
    void generalPromptRefusesAtlasCitationsAndGroundedPromptKeepsTheMarker() {
        RagPromptBuilder prompts = new RagPromptBuilder();
        String general = prompts.systemPrompt(true);
        assertThat(general).contains("Réponse générale, non sourcée : elle ne remplace pas une procédure AtlasDC.");
        assertThat(general).contains("Seule la consignation électrique AtlasDC");
        assertThat(general).doesNotContain(RagPromptBuilder.NOT_FOUND_MARKER);

        assertThat(prompts.systemPrompt(false)).contains(RagPromptBuilder.NOT_FOUND_MARKER).contains("[D1]");
        assertThat(prompts.userPrompt("q", null, List.of(), List.of(new Fact("Stock", "rien"))))
                .contains("[D1] Stock")
                .contains("QUESTION :\nq");
    }

    private static LiveDataService service(UserAccountRepository users, WorkOrderRepository orders, KpiService kpis) {
        return new LiveDataService(
                users,
                mock(EquipmentRepository.class),
                orders,
                mock(SparePartRepository.class),
                mock(MaintenancePlanRepository.class),
                mock(RedundancyGuardService.class),
                kpis);
    }

    private static UserAccount user(String roleCode) {
        Role role = new Role();
        role.setCode(roleCode);
        UserAccount account = mock(UserAccount.class);
        when(account.getRoles()).thenReturn(Set.of(role));
        return account;
    }
}

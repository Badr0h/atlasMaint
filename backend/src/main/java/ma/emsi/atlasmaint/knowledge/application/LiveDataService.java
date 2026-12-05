package ma.emsi.atlasmaint.knowledge.application;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import ma.emsi.atlasmaint.asset.AssetRepositories.EquipmentRepository;
import ma.emsi.atlasmaint.asset.Equipment;
import ma.emsi.atlasmaint.kpi.KpiService;
import ma.emsi.atlasmaint.kpi.KpiService.KpiReport;
import ma.emsi.atlasmaint.knowledge.application.QuestionIntent.Hit;
import ma.emsi.atlasmaint.knowledge.application.QuestionIntent.Kind;
import ma.emsi.atlasmaint.preventive.MaintenancePlan;
import ma.emsi.atlasmaint.preventive.MaintenancePlanRepository;
import ma.emsi.atlasmaint.redundancy.RedundancyGuardService;
import ma.emsi.atlasmaint.redundancy.RedundancyGuardService.GroupState;
import ma.emsi.atlasmaint.stock.SparePart;
import ma.emsi.atlasmaint.stock.StockRepositories.SparePartRepository;
import ma.emsi.atlasmaint.user.UserAccount;
import ma.emsi.atlasmaint.user.UserAccountRepository;
import ma.emsi.atlasmaint.workorder.WorkOrder;
import ma.emsi.atlasmaint.workorder.WorkOrderRepositories.WorkOrderRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Faits datés lus dans la base, citables par l'assistant. Les droits du rôle sont appliqués ici :
 * un technicien ne reçoit pas les indicateurs de pilotage, la direction reçoit des comptes plutôt que le détail des OT.
 */
@Service
public class LiveDataService {

    public static final String SOURCE_FILE = "live:base-atlasmaint";

    public record Fact(String title, String body) {
    }

    private static final ZoneId SITE = ZoneId.of("Africa/Casablanca");
    private static final DateTimeFormatter STAMP = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm").withZone(SITE);
    private static final int LIMIT = 12;
    private static final List<WorkOrder.Status> OPEN = List.of(
            WorkOrder.Status.CREATED, WorkOrder.Status.ASSIGNED, WorkOrder.Status.IN_PROGRESS);

    private final UserAccountRepository users;
    private final EquipmentRepository equipments;
    private final WorkOrderRepository workOrders;
    private final SparePartRepository parts;
    private final MaintenancePlanRepository plans;
    private final RedundancyGuardService redundancy;
    private final KpiService kpis;

    public LiveDataService(
            UserAccountRepository users,
            EquipmentRepository equipments,
            WorkOrderRepository workOrders,
            SparePartRepository parts,
            MaintenancePlanRepository plans,
            RedundancyGuardService redundancy,
            KpiService kpis
    ) {
        this.users = users;
        this.equipments = equipments;
        this.workOrders = workOrders;
        this.parts = parts;
        this.plans = plans;
        this.redundancy = redundancy;
        this.kpis = kpis;
    }

    @Transactional(readOnly = true)
    public List<Fact> collect(List<Hit> hits, Long userId) {
        if (hits.isEmpty() || userId == null) {
            return List.of();
        }
        UserAccount user = users.findById(userId).orElse(null);
        if (user == null) {
            return List.of();
        }
        Set<String> roles = user.getRoles().stream().map(r -> r.getCode()).collect(Collectors.toSet());
        boolean dashboard = roles.contains("MAINTENANCE_MANAGER") || roles.contains("ADMIN") || roles.contains("DIRECTION");
        boolean manager = roles.contains("MAINTENANCE_MANAGER") || roles.contains("ADMIN");
        List<Fact> facts = new ArrayList<>();
        for (Hit hit : hits) {
            switch (hit.kind()) {
                case EQUIPMENT -> facts.add(equipment(hit.ref()));
                case GROUP -> facts.add(hit.ref() == null ? allGroups() : group(hit.ref()));
                case WORK_ORDER -> facts.add(workOrder(hit.ref(), userId, manager));
                case PART -> facts.add(part(hit.ref()));
                case OPEN_ORDERS -> facts.add(openOrders(userId, manager, dashboard));
                case OVERDUE -> facts.add(overdue(userId, manager, dashboard));
                case STOCK -> facts.add(stock());
                case KPI -> facts.add(dashboard ? kpi() : restricted("indicateurs de pilotage"));
                case PREVENTIVE -> facts.add(preventive());
            }
        }
        return List.copyOf(facts);
    }

    /** Réponse déterministe : les chiffres viennent de la base, le modèle ne les réécrit pas. */
    public static String render(List<Fact> facts) {
        StringBuilder sb = new StringBuilder();
        sb.append("**État de la base AtlasMaint au ").append(STAMP.format(Instant.now())).append(".**\n\n");
        for (int i = 0; i < facts.size(); i++) {
            Fact f = facts.get(i);
            sb.append("**").append(f.title()).append("** [D").append(i + 1).append("]\n\n");
            sb.append(f.body()).append("\n\n");
        }
        return sb.toString().strip();
    }

    private Fact equipment(String code) {
        return equipments.findByCode(code)
                .map(e -> {
                    String group = e.getRedundancyGroup() == null ? "hors groupe" : e.getRedundancyGroup().getCode();
                    String zone = e.getZone() == null ? "—" : e.getZone().getName();
                    String model = e.getModel() == null ? "—" : e.getModel().label();
                    return new Fact("Équipement " + e.getCode(),
                            e.getName() + ", modèle " + model + ", zone " + zone + ", groupe " + group
                                    + ". Statut : " + status(e.getStatus()) + ". Criticité : " + e.getCriticality()
                                    + ". " + (e.isAvailable() ? "Il compte comme disponible pour la redondance."
                                            : "Il ne compte pas comme disponible pour la redondance."));
                })
                .orElseGet(() -> new Fact("Équipement " + code, "Aucun équipement " + code + " dans la base AtlasMaint."));
    }

    private Fact group(String code) {
        return redundancy.groupStates().stream()
                .filter(g -> g.code().equalsIgnoreCase(code))
                .findFirst()
                .map(this::groupFact)
                .orElseGet(() -> new Fact("Groupe " + code, "Aucun groupe " + code + " dans la base AtlasMaint."));
    }

    private Fact allGroups() {
        String body = redundancy.groupStates().stream().map(this::groupLine).collect(Collectors.joining("\n"));
        return new Fact("Groupes de redondance", body.isBlank() ? "Aucun groupe." : body);
    }

    private Fact groupFact(GroupState g) {
        return new Fact("Groupe " + g.code(), groupLine(g));
    }

    private String groupLine(GroupState g) {
        String members = g.members().stream()
                .map(m -> m.code() + " " + status(m.status()))
                .collect(Collectors.joining(", "));
        return g.code() + " (" + g.name() + ", " + mode(g.mode()) + ", zone " + g.zoneName() + ") : "
                + g.availableCount() + "/" + g.totalCount() + " disponibles, besoin N = " + g.requiredCount()
                + ", état " + g.state() + ". " + g.note() + ". Membres : " + members + ".";
    }

    private Fact workOrder(String reference, Long userId, boolean manager) {
        return workOrders.findAllByOrderByCreatedAtDesc().stream()
                .filter(w -> w.getReference().equalsIgnoreCase(reference))
                .findFirst()
                .map(w -> {
                    if (!manager && (w.getAssignee() == null || !userId.equals(w.getAssignee().getId()))) {
                        return restricted("détail de l'ordre " + reference);
                    }
                    return new Fact("Ordre " + w.getReference(), line(w));
                })
                .orElseGet(() -> new Fact("Ordre " + reference, "Aucun ordre " + reference + " dans la base."));
    }

    private Fact openOrders(Long userId, boolean manager, boolean dashboard) {
        List<WorkOrder> open = workOrders.findAllByOrderByCreatedAtDesc().stream()
                .filter(w -> OPEN.contains(w.getStatus()))
                .filter(w -> manager || (w.getAssignee() != null && userId.equals(w.getAssignee().getId())))
                .toList();
        if (!manager && !dashboard && open.isEmpty()) {
            return new Fact("Ordres ouverts", "Aucun ordre de travail ouvert à votre nom.");
        }
        if (dashboard && !manager) {
            return new Fact("Ordres ouverts", open.size() + " ordre(s) ouvert(s) sur le site (créés, affectés ou en cours).");
        }
        return new Fact("Ordres ouverts", list(open, "Aucun ordre de travail ouvert."));
    }

    private Fact overdue(Long userId, boolean manager, boolean dashboard) {
        Instant now = Instant.now();
        List<WorkOrder> late = workOrders.findAllByOrderByCreatedAtDesc().stream()
                .filter(w -> w.getStatus() == WorkOrder.Status.CREATED || w.getStatus() == WorkOrder.Status.ASSIGNED)
                .filter(w -> w.getPlannedEnd() != null && w.getPlannedEnd().isBefore(now))
                .filter(w -> manager || dashboard || (w.getAssignee() != null && userId.equals(w.getAssignee().getId())))
                .toList();
        if (dashboard && !manager) {
            return new Fact("Ordres en retard", late.size() + " ordre(s) dont la fin planifiée est dépassée et qui ne sont pas démarrés.");
        }
        return new Fact("Ordres en retard", list(late, "Aucun ordre en retard."));
    }

    private Fact stock() {
        List<SparePart> low = parts.findAllByOrderByReferenceAsc().stream().filter(SparePart::isBelowThreshold).toList();
        if (low.isEmpty()) {
            return new Fact("Stock", "Aucune pièce sous son seuil minimal.");
        }
        String body = low.stream()
                .map(p -> p.getReference() + " " + p.getName() + " : " + p.getQuantityOnHand() + " en stock, seuil " + p.getMinQuantity())
                .collect(Collectors.joining("\n"));
        return new Fact("Pièces sous le seuil", low.size() + " référence(s).\n" + body);
    }

    private Fact part(String reference) {
        return parts.findAllByOrderByReferenceAsc().stream()
                .filter(p -> p.getReference().equalsIgnoreCase(reference))
                .findFirst()
                .map(p -> new Fact("Pièce " + p.getReference(),
                        p.getName() + " : " + p.getQuantityOnHand() + " en stock, seuil " + p.getMinQuantity()
                                + ", prix unitaire " + p.getUnitCost() + " MAD. "
                                + (p.isBelowThreshold() ? "Sous le seuil." : "Au-dessus du seuil.")))
                .orElseGet(() -> new Fact("Pièce " + reference, "Aucune pièce " + reference + " dans la base."));
    }

    private Fact preventive() {
        LocalDate horizon = LocalDate.now().plusDays(14);
        List<MaintenancePlan> due = plans.findAllByOrderByNextDueDateAsc().stream()
                .filter(MaintenancePlan::isActive)
                .filter(p -> !p.getNextDueDate().isAfter(horizon))
                .limit(LIMIT)
                .toList();
        if (due.isEmpty()) {
            return new Fact("Préventif à échéance", "Aucun plan actif n'arrive à échéance dans les 14 prochains jours.");
        }
        String body = due.stream()
                .map(p -> p.getEquipment().getCode() + " — " + p.getTitle() + ", échéance " + p.getNextDueDate()
                        + ", tous les " + p.getPeriodicityDays() + " jours"
                        + (p.isRequiresOutage() ? ", avec coupure" : ""))
                .collect(Collectors.joining("\n"));
        return new Fact("Préventif à échéance (14 jours)", body);
    }

    private Fact kpi() {
        try {
            LocalDate end = LocalDate.now();
            LocalDate start = end.withDayOfMonth(1).minusMonths(5);
            KpiReport report = kpis.report(start, end);
            var s = report.summary();
            return new Fact("Indicateurs des 6 derniers mois",
                    "Du " + report.period().from() + " au " + report.period().to() + ". Disponibilité du parc : "
                            + s.availabilityPct() + " %. MTBF : " + s.mtbfHours() + " h. MTTR : " + s.mttrHours()
                            + " h. Pannes : " + s.failures() + ". Part du préventif : " + s.preventiveRatioPct()
                            + " %. Coût : " + s.totalCost() + " MAD. Heures de redondance dégradée : " + s.degradedHours()
                            + ". Dérogations : " + s.overrideCount() + ". En ce moment : " + report.now().openWorkOrders()
                            + " OT ouverts, " + report.now().inProgress() + " en cours, " + report.now().overdueWorkOrders()
                            + " en retard. Les définitions sont dans le document des indicateurs.");
        } catch (RuntimeException ex) {
            return new Fact("Indicateurs", "Les indicateurs de période ne sont pas calculables pour le moment.");
        }
    }

    private static Fact restricted(String what) {
        return new Fact("Accès limité",
                "L'information « " + what + " » est réservée à un autre rôle. Le technicien voit ses propres ordres ; "
                        + "les indicateurs de pilotage sont réservés au responsable, à la direction et à l'administrateur.");
    }

    private static String list(List<WorkOrder> orders, String empty) {
        if (orders.isEmpty()) {
            return empty;
        }
        return orders.size() + " ordre(s).\n" + orders.stream().limit(LIMIT).map(LiveDataService::line).collect(Collectors.joining("\n"));
    }

    private static String line(WorkOrder w) {
        String who = w.getAssignee() == null ? "non affecté" : w.getAssignee().getFullName();
        return w.getReference() + " — " + w.getEquipment().getCode() + ", " + w.getTitle() + ", " + w.getStatus()
                + ", priorité " + w.getPriority() + ", " + who
                + (w.getGuardVerdict() == null ? "" : ", garde " + w.getGuardVerdict());
    }

    private static String status(Equipment.Status status) {
        return switch (status) {
            case OPERATIONAL -> "opérationnel";
            case DEGRADED -> "dégradé";
            case IN_MAINTENANCE -> "en maintenance";
            case OUT_OF_SERVICE -> "hors service";
        };
    }

    private static String mode(String mode) {
        return switch (mode) {
            case "N_PLUS_1" -> "N+1";
            case "N_PLUS_2" -> "N+2";
            case "TWO_N" -> "2N";
            default -> mode;
        };
    }
}

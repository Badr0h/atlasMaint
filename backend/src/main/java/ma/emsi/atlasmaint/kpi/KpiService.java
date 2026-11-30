package ma.emsi.atlasmaint.kpi;

import static ma.emsi.atlasmaint.kpi.KpiMath.round;

import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Indicateurs CDC §6 calculés sur les vues BI (V6), sur la période [from, to] bornée à l'instant présent.
 * Une panne = un OT correctif clôturé ; son temps d'arrêt (création → clôture) est rogné aux bornes de la période.
 * La disponibilité ne compte que les arrêts sur panne (les arrêts préventifs sont planifiés).
 */
@Service
@Transactional(readOnly = true)
public class KpiService {

    /** Arrêt sur panne rogné à la fin de période (une réparation peut se terminer après). */
    private static final String CLIPPED_DOWNTIME =
            "LEAST(f.repair_hours, EXTRACT(EPOCH FROM (CAST(:end AS timestamptz) - f.failure_at)) / 3600)";

    public record Period(LocalDate from, LocalDate to, double hours) {
    }

    public record Summary(
            int equipmentCount, int failures, Double mtbfHours, Double mttrHours, double availabilityPct,
            int preventiveCount, int correctiveCount, double preventiveRatioPct, double laborCost, double partsCost,
            double totalCost, double downtimeHours, double degradedHours, int overrideCount
    ) {
    }

    public record MonthPoint(String month, int preventive, int corrective, int failures, double cost, double downtimeHours) {
    }

    public record FailureCount(String code, String label, int count) {
    }

    public record EquipmentCost(String code, String name, double laborCost, double partsCost, double total) {
    }

    public record EquipmentReliability(String code, String name, String category, int failures, Double mtbfHours,
                                       Double mttrHours, double downtimeHours, double availabilityPct) {
    }

    public record GroupDegradation(String code, String name, String zone, double orangeHours, double rougeHours) {
    }

    public record OverrideRow(Instant at, String reference, String equipment, String group, String manager,
                              String justification) {
    }

    /** État courant (indépendant de la période). */
    public record Snapshot(int openWorkOrders, int inProgress, int overdueWorkOrders) {
    }

    public record KpiReport(
            Period period, Summary summary, Period previousPeriod, Summary previous, Snapshot now,
            List<MonthPoint> monthly, List<FailureCount> topFailures, List<EquipmentCost> costByEquipment,
            List<EquipmentReliability> reliability, List<GroupDegradation> degradedByGroup, List<OverrideRow> overrides
    ) {
    }

    private final NamedParameterJdbcTemplate jdbc;

    public KpiService(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public KpiReport report(LocalDate from, LocalDate to) {
        Instant now = Instant.now();
        Instant start = from.atStartOfDay().toInstant(ZoneOffset.UTC);
        Instant end = min(to.plusDays(1).atStartOfDay().toInstant(ZoneOffset.UTC), now);
        double hours = hours(start, end);

        Duration length = Duration.between(start, end);
        Instant prevEnd = start;
        Instant prevStart = start.minus(length);

        MapSqlParameterSource p = params(start, end);
        MapSqlParameterSource prev = params(prevStart, prevEnd);
        List<EquipmentReliability> reliability = reliability(p, hours);

        return new KpiReport(
                new Period(from, to, round(hours, 1)),
                summary(p, hours, reliability),
                new Period(prevStart.atZone(ZoneOffset.UTC).toLocalDate(),
                        prevEnd.minusSeconds(1).atZone(ZoneOffset.UTC).toLocalDate(), round(hours, 1)),
                summary(prev, hours, reliability(prev, hours)),
                snapshot(),
                monthly(p),
                topFailures(p),
                costByEquipment(p),
                reliability,
                degradedByGroup(p),
                overrides(p));
    }

    private Summary summary(MapSqlParameterSource p, double periodHours, List<EquipmentReliability> reliability) {
        int equipmentCount = reliability.size();
        int failures = reliability.stream().mapToInt(EquipmentReliability::failures).sum();
        double downtime = reliability.stream().mapToDouble(EquipmentReliability::downtimeHours).sum();
        double fleetHours = equipmentCount * periodHours;

        int preventive = count("SELECT COUNT(*) FROM v_fact_interventions WHERE type = 'PREVENTIVE' "
                + "AND started_at >= :start AND started_at < :end", p);
        int corrective = count("SELECT COUNT(*) FROM v_fact_interventions WHERE type = 'CORRECTIVE' "
                + "AND started_at >= :start AND started_at < :end", p);
        double labor = num("SELECT COALESCE(SUM(labor_cost), 0) FROM v_fact_interventions "
                + "WHERE started_at >= :start AND started_at < :end", p);
        double parts = num("SELECT COALESCE(SUM(parts_cost), 0) FROM v_fact_interventions "
                + "WHERE started_at >= :start AND started_at < :end", p);
        double degraded = num("SELECT COALESCE(SUM(EXTRACT(EPOCH FROM (LEAST(ended_at, :end) - GREATEST(started_at, :start))) / 3600), 0) "
                + "FROM v_fact_degraded_redundancy WHERE started_at < :end AND ended_at > :start", p);
        int overrides = count("SELECT COUNT(*) FROM v_fact_overrides WHERE created_at >= :start AND created_at < :end", p);

        return new Summary(equipmentCount, failures, KpiMath.mtbf(fleetHours, downtime, failures),
                KpiMath.mttr(downtime, failures), KpiMath.availabilityPct(fleetHours, downtime), preventive, corrective,
                KpiMath.ratioPct(preventive, preventive + corrective), round(labor, 1), round(parts, 1),
                round(labor + parts, 1), round(downtime, 1), round(degraded, 1), overrides);
    }

    private Snapshot snapshot() {
        MapSqlParameterSource none = new MapSqlParameterSource();
        return new Snapshot(
                count("SELECT COUNT(*) FROM work_orders WHERE status IN ('CREATED', 'ASSIGNED', 'IN_PROGRESS')", none),
                count("SELECT COUNT(*) FROM work_orders WHERE status = 'IN_PROGRESS'", none),
                count("SELECT COUNT(*) FROM work_orders WHERE status IN ('CREATED', 'ASSIGNED') "
                        + "AND planned_end IS NOT NULL AND planned_end < NOW()", none));
    }

    /** Un point par mois civil de la période, y compris les mois sans activité. */
    private List<MonthPoint> monthly(MapSqlParameterSource p) {
        return jdbc.query("""
                WITH months AS (
                    SELECT generate_series(date_trunc('month', CAST(:start AS timestamptz)),
                                           date_trunc('month', CAST(:end AS timestamptz) - INTERVAL '1 second'),
                                           INTERVAL '1 month') AS m
                ), iv AS (
                    SELECT date_trunc('month', started_at) AS m,
                           COUNT(*) FILTER (WHERE type = 'PREVENTIVE') AS preventive,
                           COUNT(*) FILTER (WHERE type = 'CORRECTIVE') AS corrective,
                           SUM(total_cost) AS cost
                    FROM v_fact_interventions
                    WHERE started_at >= :start AND started_at < :end
                    GROUP BY 1
                ), fl AS (
                    SELECT date_trunc('month', f.failure_at) AS m, COUNT(*) AS failures,
                           SUM(%s) AS downtime
                    FROM v_fact_failures f
                    WHERE f.failure_at >= :start AND f.failure_at < :end
                    GROUP BY 1
                )
                SELECT to_char(months.m, 'YYYY-MM') AS month,
                       COALESCE(iv.preventive, 0) AS preventive, COALESCE(iv.corrective, 0) AS corrective,
                       COALESCE(fl.failures, 0) AS failures, COALESCE(iv.cost, 0) AS cost, COALESCE(fl.downtime, 0) AS downtime
                FROM months LEFT JOIN iv ON iv.m = months.m LEFT JOIN fl ON fl.m = months.m
                ORDER BY months.m
                """.formatted(CLIPPED_DOWNTIME), p, (rs, i) -> new MonthPoint(rs.getString("month"), rs.getInt("preventive"),
                rs.getInt("corrective"), rs.getInt("failures"), round(rs.getDouble("cost"), 1),
                round(rs.getDouble("downtime"), 1)));
    }

    private List<FailureCount> topFailures(MapSqlParameterSource p) {
        return jdbc.query("""
                SELECT ft.code, ft.label, COUNT(*) AS n
                FROM v_fact_failures f JOIN v_dim_failure_type ft ON ft.failure_code_id = f.failure_code_id
                WHERE f.failure_at >= :start AND f.failure_at < :end
                GROUP BY ft.code, ft.label ORDER BY n DESC, ft.code LIMIT 8
                """, p, (rs, i) -> new FailureCount(rs.getString("code"), rs.getString("label"), rs.getInt("n")));
    }

    private List<EquipmentCost> costByEquipment(MapSqlParameterSource p) {
        return jdbc.query("""
                SELECT e.code, e.name, SUM(f.labor_cost) AS labor, SUM(f.parts_cost) AS parts, SUM(f.total_cost) AS total
                FROM v_fact_interventions f JOIN v_dim_equipment e ON e.equipment_id = f.equipment_id
                WHERE f.started_at >= :start AND f.started_at < :end
                GROUP BY e.code, e.name ORDER BY total DESC LIMIT 10
                """, p, (rs, i) -> new EquipmentCost(rs.getString("code"), rs.getString("name"),
                round(rs.getDouble("labor"), 1), round(rs.getDouble("parts"), 1), round(rs.getDouble("total"), 1)));
    }

    private List<EquipmentReliability> reliability(MapSqlParameterSource p, double periodHours) {
        return jdbc.query("""
                SELECT e.code, e.name, e.model_category,
                       COUNT(f.work_order_id) AS failures, COALESCE(SUM(%s), 0) AS downtime
                FROM v_dim_equipment e
                LEFT JOIN v_fact_failures f ON f.equipment_id = e.equipment_id
                     AND f.failure_at >= :start AND f.failure_at < :end
                GROUP BY e.code, e.name, e.model_category
                ORDER BY failures DESC, downtime DESC, e.code
                """.formatted(CLIPPED_DOWNTIME), p, (rs, i) -> {
            int failures = rs.getInt("failures");
            double downtime = rs.getDouble("downtime");
            return new EquipmentReliability(rs.getString("code"), rs.getString("name"),
                    rs.getString("model_category"), failures, KpiMath.mtbf(periodHours, downtime, failures),
                    KpiMath.mttr(downtime, failures), round(downtime, 1), KpiMath.availabilityPct(periodHours, downtime));
        });
    }

    private List<GroupDegradation> degradedByGroup(MapSqlParameterSource p) {
        return jdbc.query("""
                SELECT g.code, g.name, g.zone_name,
                       COALESCE(SUM(d.h) FILTER (WHERE d.state = 'ORANGE'), 0) AS orange,
                       COALESCE(SUM(d.h) FILTER (WHERE d.state = 'ROUGE'), 0) AS rouge
                FROM v_dim_redundancy_group g
                LEFT JOIN (
                    SELECT redundancy_group_id, state,
                           EXTRACT(EPOCH FROM (LEAST(ended_at, :end) - GREATEST(started_at, :start))) / 3600 AS h
                    FROM v_fact_degraded_redundancy
                    WHERE started_at < :end AND ended_at > :start
                ) d ON d.redundancy_group_id = g.redundancy_group_id
                GROUP BY g.code, g.name, g.zone_name ORDER BY g.code
                """, p, (rs, i) -> new GroupDegradation(rs.getString("code"), rs.getString("name"),
                rs.getString("zone_name"), round(rs.getDouble("orange"), 1), round(rs.getDouble("rouge"), 1)));
    }

    private List<OverrideRow> overrides(MapSqlParameterSource p) {
        return jdbc.query("""
                SELECT o.created_at, o.reference, e.code AS equipment, g.code AS grp, o.manager_name, o.justification
                FROM v_fact_overrides o
                JOIN v_dim_equipment e ON e.equipment_id = o.equipment_id
                LEFT JOIN v_dim_redundancy_group g ON g.redundancy_group_id = o.redundancy_group_id
                WHERE o.created_at >= :start AND o.created_at < :end
                ORDER BY o.created_at DESC
                """, p, (rs, i) -> new OverrideRow(rs.getTimestamp("created_at").toInstant(), rs.getString("reference"),
                rs.getString("equipment"), rs.getString("grp"), rs.getString("manager_name"),
                rs.getString("justification")));
    }

    private static MapSqlParameterSource params(Instant start, Instant end) {
        return new MapSqlParameterSource()
                .addValue("start", Timestamp.from(start))
                .addValue("end", Timestamp.from(end));
    }

    private static double hours(Instant start, Instant end) {
        return Math.max(0, Duration.between(start, end).getSeconds() / 3600.0);
    }

    private static Instant min(Instant a, Instant b) {
        return a.isBefore(b) ? a : b;
    }

    private double num(String sql, MapSqlParameterSource p) {
        Number n = jdbc.queryForObject(sql, p, Number.class);
        return n == null ? 0 : n.doubleValue();
    }

    private int count(String sql, MapSqlParameterSource p) {
        return (int) num(sql, p);
    }
}

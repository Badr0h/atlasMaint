package ma.emsi.atlasmaint.kpi;

import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Indicateurs CDC §6 calculés sur les vues BI (V6), sur une période [from, to] inclusive.
 * MTBF = temps de fonctionnement / nombre de pannes ; MTTR = durée moyenne panne -> clôture ;
 * disponibilité = 1 - temps d'arrêt correctif / temps calendaire du parc.
 */
@Service
@Transactional(readOnly = true)
public class KpiService {

    public record Period(LocalDate from, LocalDate to, double hours) {
    }

    public record Summary(
            int equipmentCount, int failures, Double mtbfHours, Double mttrHours, double availabilityPct,
            int preventiveCount, int correctiveCount, double preventiveRatioPct, double laborCost, double partsCost,
            double totalCost, double degradedHours, int overrideCount, int openWorkOrders
    ) {
    }

    public record MonthPoint(String month, int preventive, int corrective, double cost, double downtimeHours) {
    }

    public record FailureCount(String code, String label, int count) {
    }

    public record EquipmentCost(String code, String name, double laborCost, double partsCost, double total) {
    }

    public record EquipmentReliability(String code, String name, String category, int failures, Double mtbfHours,
                                       Double mttrHours, double availabilityPct) {
    }

    public record GroupDegradation(String code, String name, String zone, double orangeHours, double rougeHours) {
    }

    public record OverrideRow(Instant at, String reference, String equipment, String group, String manager,
                              String justification) {
    }

    public record KpiReport(
            Period period, Summary summary, List<MonthPoint> monthly, List<FailureCount> topFailures,
            List<EquipmentCost> costByEquipment, List<EquipmentReliability> reliability,
            List<GroupDegradation> degradedByGroup, List<OverrideRow> overrides
    ) {
    }

    private final NamedParameterJdbcTemplate jdbc;

    public KpiService(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public KpiReport report(LocalDate from, LocalDate to) {
        Instant start = from.atStartOfDay().toInstant(ZoneOffset.UTC);
        Instant end = to.plusDays(1).atStartOfDay().toInstant(ZoneOffset.UTC);
        double periodHours = (end.getEpochSecond() - start.getEpochSecond()) / 3600.0;
        MapSqlParameterSource p = new MapSqlParameterSource()
                .addValue("start", Timestamp.from(start))
                .addValue("end", Timestamp.from(end));

        List<EquipmentReliability> reliability = reliability(p, periodHours);
        return new KpiReport(
                new Period(from, to, periodHours),
                summary(p, periodHours, reliability),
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
        double downtime = num("SELECT COALESCE(SUM(repair_hours), 0) FROM v_fact_failures "
                + "WHERE failure_at >= :start AND failure_at < :end", p);
        Double mttr = failures == 0 ? null : round(downtime / failures);
        double fleetHours = equipmentCount * periodHours;
        Double mtbf = failures == 0 ? null : round((fleetHours - downtime) / failures);
        double availability = fleetHours == 0 ? 100 : round(100 * (1 - downtime / fleetHours), 3);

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
        int open = count("SELECT COUNT(*) FROM work_orders WHERE status IN ('CREATED', 'ASSIGNED', 'IN_PROGRESS')", p);
        int total = preventive + corrective;

        return new Summary(equipmentCount, failures, mtbf, mttr, availability, preventive, corrective,
                total == 0 ? 0 : round(100.0 * preventive / total), round(labor), round(parts), round(labor + parts),
                round(degraded), overrides, open);
    }

    private List<MonthPoint> monthly(MapSqlParameterSource p) {
        return jdbc.query("""
                SELECT to_char(started_at, 'YYYY-MM') AS month,
                       COUNT(*) FILTER (WHERE type = 'PREVENTIVE') AS preventive,
                       COUNT(*) FILTER (WHERE type = 'CORRECTIVE') AS corrective,
                       COALESCE(SUM(total_cost), 0) AS cost,
                       COALESCE(SUM(duration_hours) FILTER (WHERE type = 'CORRECTIVE'), 0) AS downtime
                FROM v_fact_interventions
                WHERE started_at >= :start AND started_at < :end
                GROUP BY 1 ORDER BY 1
                """, p, (rs, i) -> new MonthPoint(rs.getString("month"), rs.getInt("preventive"),
                rs.getInt("corrective"), round(rs.getDouble("cost")), round(rs.getDouble("downtime"))));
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
                round(rs.getDouble("labor")), round(rs.getDouble("parts")), round(rs.getDouble("total"))));
    }

    private List<EquipmentReliability> reliability(MapSqlParameterSource p, double periodHours) {
        return jdbc.query("""
                SELECT e.code, e.name, e.model_category,
                       COUNT(f.work_order_id) AS failures, COALESCE(SUM(f.repair_hours), 0) AS downtime
                FROM v_dim_equipment e
                LEFT JOIN v_fact_failures f ON f.equipment_id = e.equipment_id
                     AND f.failure_at >= :start AND f.failure_at < :end
                GROUP BY e.code, e.name, e.model_category
                ORDER BY failures DESC, e.code
                """, p, (rs, i) -> {
            int failures = rs.getInt("failures");
            double downtime = rs.getDouble("downtime");
            return new EquipmentReliability(rs.getString("code"), rs.getString("name"),
                    rs.getString("model_category"), failures,
                    failures == 0 ? null : round((periodHours - downtime) / failures),
                    failures == 0 ? null : round(downtime / failures),
                    round(100 * (1 - downtime / periodHours), 3));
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
                rs.getString("zone_name"), round(rs.getDouble("orange")), round(rs.getDouble("rouge"))));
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

    private double num(String sql, MapSqlParameterSource p) {
        Number n = jdbc.queryForObject(sql, p, Number.class);
        return n == null ? 0 : n.doubleValue();
    }

    private int count(String sql, MapSqlParameterSource p) {
        return (int) num(sql, p);
    }

    private static double round(double v) {
        return round(v, 1);
    }

    private static double round(double v, int digits) {
        double f = Math.pow(10, digits);
        return Math.round(v * f) / f;
    }
}

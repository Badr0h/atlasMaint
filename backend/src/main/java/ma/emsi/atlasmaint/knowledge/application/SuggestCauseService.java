package ma.emsi.atlasmaint.knowledge.application;

import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

/**
 * CDC FB7 : causes probables à partir des pannes passées sur le même modèle d'équipement.
 */
@Service
public class SuggestCauseService {

    public record CauseSuggestion(String failureCode, String label, int occurrences, double share, String lastReport) {
    }

    private final JdbcTemplate jdbc;

    public SuggestCauseService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<CauseSuggestion> forEquipment(Long equipmentId) {
        return jdbc.query("""
                WITH same_model AS (
                    SELECT i.id, i.report, i.ended_at, fc.code, fc.label
                    FROM interventions i
                    JOIN work_orders w ON w.id = i.work_order_id
                    JOIN equipments e ON e.id = w.equipment_id
                    JOIN failure_codes fc ON fc.id = i.failure_code_id
                    WHERE w.type = 'CORRECTIVE'
                      AND e.model_id = (SELECT model_id FROM equipments WHERE id = ?)
                )
                SELECT code, label, COUNT(*) AS n,
                       ROUND(100.0 * COUNT(*) / NULLIF((SELECT COUNT(*) FROM same_model), 0), 1) AS share,
                       (SELECT s2.report FROM same_model s2 WHERE s2.code = s.code ORDER BY s2.ended_at DESC LIMIT 1) AS last_report
                FROM same_model s
                GROUP BY code, label
                ORDER BY n DESC
                LIMIT 5
                """, (rs, i) -> new CauseSuggestion(rs.getString("code"), rs.getString("label"), rs.getInt("n"),
                rs.getDouble("share"), rs.getString("last_report")), equipmentId);
    }
}

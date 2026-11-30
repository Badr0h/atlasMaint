package ma.emsi.atlasmaint.knowledge.infrastructure.persistence;

import java.util.List;
import java.util.Optional;
import ma.emsi.atlasmaint.knowledge.domain.port.AnswerCachePort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class PgAnswerCacheAdapter implements AnswerCachePort {

    private final JdbcTemplate jdbc;

    public PgAnswerCacheAdapter(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public String corpusVersion() {
        return jdbc.queryForObject("SELECT COUNT(*) || '-' || COALESCE(MAX(id), 0) FROM documents", String.class);
    }

    @Override
    @Transactional
    public Optional<CachedAnswer> findExact(String normalizedQuestion, Long equipmentId, String corpusVersion) {
        List<CachedAnswer> rows = jdbc.query("""
                SELECT id, payload FROM rag_answer_cache
                WHERE corpus_version = ? AND question_norm = ? AND equipment_id IS NOT DISTINCT FROM ?::bigint
                ORDER BY created_at DESC LIMIT 1
                """, (rs, i) -> new CachedAnswer(rs.getLong("id"), rs.getString("payload"), 1.0),
                corpusVersion, normalizedQuestion, equipmentId);
        return hit(rows);
    }

    @Override
    @Transactional
    public Optional<CachedAnswer> findSimilar(float[] embedding, Long equipmentId, String corpusVersion, double minSimilarity) {
        String vector = PgVectorStoreAdapter.toVectorLiteral(embedding);
        List<CachedAnswer> rows = jdbc.query("""
                SELECT id, payload, 1 - (embedding <=> ?::vector) AS sim FROM rag_answer_cache
                WHERE corpus_version = ? AND equipment_id IS NOT DISTINCT FROM ?::bigint
                ORDER BY embedding <=> ?::vector LIMIT 1
                """, (rs, i) -> new CachedAnswer(rs.getLong("id"), rs.getString("payload"), rs.getDouble("sim")),
                vector, corpusVersion, equipmentId, vector);
        return hit(rows.stream().filter(r -> r.similarity() >= minSimilarity).toList());
    }

    @Override
    @Transactional
    public void store(String normalizedQuestion, float[] embedding, Long equipmentId, String corpusVersion, String payload) {
        jdbc.update("DELETE FROM rag_answer_cache WHERE corpus_version <> ?", corpusVersion);
        jdbc.update("""
                INSERT INTO rag_answer_cache (question_norm, embedding, equipment_id, corpus_version, payload)
                VALUES (?, ?::vector, ?, ?, ?)
                """, normalizedQuestion, PgVectorStoreAdapter.toVectorLiteral(embedding), equipmentId, corpusVersion, payload);
    }

    private Optional<CachedAnswer> hit(List<CachedAnswer> rows) {
        if (rows.isEmpty()) {
            return Optional.empty();
        }
        jdbc.update("UPDATE rag_answer_cache SET hits = hits + 1 WHERE id = ?", rows.getFirst().id());
        return Optional.of(rows.getFirst());
    }
}

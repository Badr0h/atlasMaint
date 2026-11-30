package ma.emsi.atlasmaint.knowledge.infrastructure.persistence;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;
import ma.emsi.atlasmaint.knowledge.domain.model.RetrievedChunk;
import ma.emsi.atlasmaint.knowledge.domain.model.TextChunk;
import ma.emsi.atlasmaint.knowledge.domain.port.VectorStorePort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
public class PgVectorStoreAdapter implements VectorStorePort {

    private static final String SELECT = """
            SELECT c.id, c.document_id, d.title, d.file_name, d.doc_type, d.equipment_model_id,
                   c.page, c.section, c.content, %s AS similarity
            FROM document_chunks c
            JOIN documents d ON d.id = c.document_id
            """;

    private final JdbcTemplate jdbc;

    public PgVectorStoreAdapter(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public void saveChunk(Long documentId, TextChunk chunk, float[] embedding) {
        jdbc.update("""
                INSERT INTO document_chunks (document_id, chunk_index, page, section, content, embedding)
                VALUES (?, ?, ?, ?, ?, ?::vector)
                """, documentId, chunk.index(), chunk.page(), chunk.section(), chunk.content(), toVectorLiteral(embedding));
    }

    @Override
    public List<RetrievedChunk> searchByVector(float[] query, int limit) {
        String vector = toVectorLiteral(query);
        return jdbc.query(SELECT.formatted("1 - (c.embedding <=> ?::vector)")
                        + " ORDER BY c.embedding <=> ?::vector LIMIT ?",
                PgVectorStoreAdapter::map, vector, vector, limit);
    }

    /**
     * Recherche plein texte (français, racinisation, sans accents) en OU logique sur les termes significatifs ;
     * ts_rank_cd favorise les extraits où les termes sont proches les uns des autres.
     */
    @Override
    public List<RetrievedChunk> searchByText(String query, int limit) {
        String tsQuery = Arrays.stream(query.toLowerCase().split("[^\\p{L}\\p{N}]+"))
                .filter(t -> t.length() > 2)
                .distinct()
                .collect(Collectors.joining(" | "));
        if (tsQuery.isBlank()) {
            return List.of();
        }
        return jdbc.query(SELECT.formatted("ts_rank_cd(c.content_tsv, to_tsquery('fr_unaccent', ?), 32)")
                        + " WHERE c.content_tsv @@ to_tsquery('fr_unaccent', ?) ORDER BY similarity DESC LIMIT ?",
                PgVectorStoreAdapter::map, tsQuery, tsQuery, limit);
    }

    private static RetrievedChunk map(ResultSet rs, int row) throws SQLException {
        double similarity = rs.getDouble("similarity");
        long modelId = rs.getLong("equipment_model_id");
        int page = rs.getInt("page");
        boolean noPage = rs.wasNull();
        return new RetrievedChunk(
                rs.getLong("id"), rs.getLong("document_id"), rs.getString("title"), rs.getString("file_name"),
                rs.getString("doc_type"), modelId == 0 ? null : modelId, noPage ? null : page,
                rs.getString("section"), rs.getString("content"), similarity, similarity);
    }

    static String toVectorLiteral(float[] embedding) {
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < embedding.length; i++) {
            if (i > 0) {
                sb.append(',');
            }
            sb.append(embedding[i]);
        }
        return sb.append(']').toString();
    }
}

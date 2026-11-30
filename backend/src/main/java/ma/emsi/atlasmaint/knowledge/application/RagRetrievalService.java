package ma.emsi.atlasmaint.knowledge.application;

import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import ma.emsi.atlasmaint.knowledge.KnowledgeProperties;
import ma.emsi.atlasmaint.knowledge.domain.model.RetrievedChunk;
import ma.emsi.atlasmaint.knowledge.domain.port.VectorStorePort;
import org.springframework.stereotype.Service;

/**
 * Recherche hybride : vectorielle (bge-m3, HNSW) + plein texte (tsvector français sans accents),
 * fusion RRF, priorisation des documents du modèle de l'équipement (CDC FB3), puis diversité des sources.
 */
@Service
public class RagRetrievalService {

    static final double SAME_MODEL_BOOST = 1.10;
    static final double OTHER_MODEL_PENALTY = 0.90;
    private static final int OVERSAMPLE = 4;

    private final VectorStorePort vectorStore;
    private final KnowledgeProperties props;

    public RagRetrievalService(VectorStorePort vectorStore, KnowledgeProperties props) {
        this.vectorStore = vectorStore;
        this.props = props;
    }

    public List<RetrievedChunk> retrieve(String query, float[] queryEmbedding, Long equipmentModelId) {
        int limit = props.getTopK() * OVERSAMPLE;
        List<RetrievedChunk> vector = vectorStore.searchByVector(queryEmbedding, limit).stream()
                .map(c -> c.withScore(c.similarity() * boost(c, equipmentModelId)))
                .sorted(Comparator.comparingDouble(RetrievedChunk::score).reversed())
                .toList();

        Map<Long, Double> cosineById = new HashMap<>();
        vector.forEach(c -> cosineById.put(c.chunkId(), c.similarity()));
        List<RetrievedChunk> text = vectorStore.searchByText(query, limit).stream()
                .map(c -> new RetrievedChunk(c.chunkId(), c.documentId(), c.title(), c.fileName(), c.docType(),
                        c.modelId(), c.page(), c.section(), c.content(),
                        cosineById.getOrDefault(c.chunkId(), 0.0), c.score()))
                .toList();

        List<RetrievedChunk> fused = HybridRetrievalMerger.merge(vector, text, limit);
        return HybridRetrievalMerger.diversify(fused, props.getTopK(), props.getMaxChunksPerDocument());
    }

    static double boost(RetrievedChunk c, Long equipmentModelId) {
        if (equipmentModelId == null || c.modelId() == null) {
            return 1.0;
        }
        return c.modelId().equals(equipmentModelId) ? SAME_MODEL_BOOST : OTHER_MODEL_PENALTY;
    }
}

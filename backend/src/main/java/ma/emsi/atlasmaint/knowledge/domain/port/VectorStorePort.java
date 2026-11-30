package ma.emsi.atlasmaint.knowledge.domain.port;

import java.util.List;
import ma.emsi.atlasmaint.knowledge.domain.model.RetrievedChunk;
import ma.emsi.atlasmaint.knowledge.domain.model.TextChunk;

public interface VectorStorePort {

    void saveChunk(Long documentId, TextChunk chunk, float[] embedding);

    List<RetrievedChunk> searchByVector(float[] query, int limit);

    List<RetrievedChunk> searchByText(String query, int limit);
}

package ma.emsi.atlasmaint.knowledge.domain.port;

import java.util.Optional;

public interface AnswerCachePort {

    record CachedAnswer(long id, String payload, double similarity) {
    }

    /** Change dès qu'un document est ajouté ou supprimé : les réponses mises en cache avant sont ignorées. */
    String corpusVersion();

    Optional<CachedAnswer> findExact(String normalizedQuestion, Long equipmentId, String corpusVersion);

    Optional<CachedAnswer> findSimilar(float[] embedding, Long equipmentId, String corpusVersion, double minSimilarity);

    void store(String normalizedQuestion, float[] embedding, Long equipmentId, String corpusVersion, String payload);
}

package ma.emsi.atlasmaint.knowledge.application;

import java.util.List;
import ma.emsi.atlasmaint.knowledge.domain.model.RetrievedChunk;

/**
 * CDC FB4 : la réponse n'est générée que si au moins un extrait dépasse le seuil de similarité.
 */
public final class RagEvidencePolicy {

    private RagEvidencePolicy() {
    }

    public static boolean hasEvidence(List<RetrievedChunk> chunks, double threshold) {
        return chunks != null && chunks.stream().anyMatch(c -> c.similarity() >= threshold);
    }

    /** Extraits transmis au LLM : on écarte ceux trop éloignés du seuil pour limiter le bruit. */
    public static List<RetrievedChunk> usable(List<RetrievedChunk> chunks, double threshold) {
        double floor = threshold - 0.10;
        return chunks.stream().filter(c -> c.similarity() >= floor).toList();
    }
}

package ma.emsi.atlasmaint.knowledge.domain.model;

/**
 * Segment retrouvé. {@code similarity} est la similarité cosinus brute (sert au seuil de refus),
 * {@code score} intègre le bonus de contexte équipement (sert au classement).
 */
public record RetrievedChunk(
        Long chunkId,
        Long documentId,
        String title,
        String fileName,
        String docType,
        Long modelId,
        Integer page,
        String section,
        String content,
        double similarity,
        double score
) {

    public RetrievedChunk withScore(double newScore) {
        return new RetrievedChunk(chunkId, documentId, title, fileName, docType, modelId, page, section, content,
                similarity, newScore);
    }

    public String citation() {
        return page == null ? fileName : fileName + " - p. " + page;
    }
}

package ma.emsi.atlasmaint.knowledge.domain.port;

public interface EmbeddingProviderPort {

    float[] embed(String text);
}

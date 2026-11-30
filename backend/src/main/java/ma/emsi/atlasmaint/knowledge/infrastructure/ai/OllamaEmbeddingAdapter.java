package ma.emsi.atlasmaint.knowledge.infrastructure.ai;

import java.util.LinkedHashMap;
import java.util.Map;
import ma.emsi.atlasmaint.knowledge.domain.port.EmbeddingProviderPort;
import org.springframework.stereotype.Component;

/**
 * Embeddings bge-m3 via Ollama, avec un petit cache LRU (questions répétées en démo et en évaluation).
 */
@Component
public class OllamaEmbeddingAdapter implements EmbeddingProviderPort {

    private static final int CACHE_SIZE = 256;

    private final OllamaClient ollama;
    private final Map<String, float[]> cache = new LinkedHashMap<>(CACHE_SIZE, 0.75f, true) {
        @Override
        protected boolean removeEldestEntry(Map.Entry<String, float[]> eldest) {
            return size() > CACHE_SIZE;
        }
    };

    public OllamaEmbeddingAdapter(OllamaClient ollama) {
        this.ollama = ollama;
    }

    @Override
    public float[] embed(String text) {
        synchronized (cache) {
            float[] hit = cache.get(text);
            if (hit != null) {
                return hit;
            }
        }
        float[] vector = ollama.embed(text);
        synchronized (cache) {
            cache.put(text, vector);
        }
        return vector;
    }
}

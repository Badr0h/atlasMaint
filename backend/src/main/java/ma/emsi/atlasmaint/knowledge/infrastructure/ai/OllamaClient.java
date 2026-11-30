package ma.emsi.atlasmaint.knowledge.infrastructure.ai;

import java.time.Duration;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import ma.emsi.atlasmaint.knowledge.KnowledgeProperties;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

/**
 * Client HTTP minimal de l'API Ollama (/api/embed, /api/chat), sans dépendance Spring AI.
 */
@Component
public class OllamaClient {

    record EmbedResponse(List<List<Float>> embeddings) {
    }

    record ChatMessage(String role, String content) {
    }

    record ChatResponse(ChatMessage message) {
    }

    private final RestClient http;
    private final KnowledgeProperties props;

    public OllamaClient(KnowledgeProperties props) {
        this.props = props;
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(5));
        factory.setReadTimeout(Duration.ofSeconds(props.getTimeoutSeconds()));
        this.http = RestClient.builder()
                .baseUrl(props.getOllamaBaseUrl())
                .requestFactory(factory)
                .build();
    }

    public float[] embed(String text) {
        Map<String, Object> body = new HashMap<>(Map.of("model", props.getEmbeddingModel(), "input", text));
        if (props.getEmbeddingNumGpu() != null) {
            body.put("options", Map.of("num_gpu", props.getEmbeddingNumGpu()));
        }
        EmbedResponse res = http.post().uri("/api/embed")
                .contentType(MediaType.APPLICATION_JSON)
                .body(body)
                .retrieve()
                .body(EmbedResponse.class);
        if (res == null || res.embeddings() == null || res.embeddings().isEmpty()) {
            throw new IllegalStateException("Réponse d'embedding vide");
        }
        List<Float> values = res.embeddings().getFirst();
        float[] vector = new float[values.size()];
        for (int i = 0; i < vector.length; i++) {
            vector[i] = values.get(i);
        }
        return vector;
    }

    public String chat(String system, String user) {
        ChatResponse res = http.post().uri("/api/chat")
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of(
                        "model", props.getChatModel(),
                        "stream", false,
                        "options", Map.of("temperature", 0.1, "num_ctx", 8192),
                        "messages", List.of(
                                new ChatMessage("system", system),
                                new ChatMessage("user", user))))
                .retrieve()
                .body(ChatResponse.class);
        if (res == null || res.message() == null) {
            throw new IllegalStateException("Réponse LLM vide");
        }
        return res.message().content();
    }

    public boolean isReachable() {
        try {
            http.get().uri("/api/tags").retrieve().toBodilessEntity();
            return true;
        } catch (RuntimeException ex) {
            return false;
        }
    }
}

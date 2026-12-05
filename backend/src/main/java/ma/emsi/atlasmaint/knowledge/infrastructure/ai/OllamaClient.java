package ma.emsi.atlasmaint.knowledge.infrastructure.ai;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Consumer;
import ma.emsi.atlasmaint.knowledge.KnowledgeProperties;
import ma.emsi.atlasmaint.knowledge.domain.port.LlmProviderPort.Turn;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import tools.jackson.databind.ObjectMapper;

/**
 * Client HTTP minimal de l'API Ollama (/api/embed, /api/chat en flux NDJSON), sans dépendance Spring AI.
 * Le délai de lecture s'applique entre deux fragments : une génération longue n'expire pas tant qu'elle progresse.
 */
@Component
public class OllamaClient {

    record EmbedResponse(List<List<Float>> embeddings) {
    }

    record ChatMessage(String role, String content) {
    }

    record StreamChunk(ChatMessage message, boolean done, String error) {
    }

    private final RestClient http;
    private final KnowledgeProperties props;
    private final ObjectMapper json;

    public OllamaClient(KnowledgeProperties props, ObjectMapper json) {
        this.props = props;
        this.json = json;
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(5));
        factory.setReadTimeout(Duration.ofSeconds(props.getTimeoutSeconds()));
        this.http = RestClient.builder()
                .baseUrl(props.getOllamaBaseUrl())
                .requestFactory(factory)
                .build();
    }

    public float[] embed(String text) {
        Map<String, Object> body = new HashMap<>(Map.of(
                "model", props.getEmbeddingModel(),
                "input", text,
                "keep_alive", props.getKeepAlive()));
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

    public String chatStream(String system, List<Turn> history, String user, Consumer<String> onToken) {
        List<ChatMessage> messages = new ArrayList<>();
        messages.add(new ChatMessage("system", system));
        history.forEach(t -> messages.add(new ChatMessage(t.role(), t.content())));
        messages.add(new ChatMessage("user", user));
        Map<String, Object> body = Map.of(
                "model", props.getChatModel(),
                "stream", true,
                "keep_alive", props.getKeepAlive(),
                "options", Map.of("temperature", 0.1, "num_ctx", props.getNumCtx(), "num_predict", props.getNumPredict()),
                "messages", messages);

        return http.post().uri("/api/chat")
                .contentType(MediaType.APPLICATION_JSON)
                .body(body)
                .exchange((request, response) -> {
                    if (response.getStatusCode().isError()) {
                        throw new IllegalStateException("Ollama HTTP " + response.getStatusCode().value());
                    }
                    StringBuilder full = new StringBuilder();
                    try (BufferedReader reader = new BufferedReader(
                            new InputStreamReader(response.getBody(), StandardCharsets.UTF_8))) {
                        String line;
                        while ((line = reader.readLine()) != null) {
                            if (line.isBlank()) {
                                continue;
                            }
                            StreamChunk chunk = json.readValue(line, StreamChunk.class);
                            if (chunk.error() != null) {
                                throw new IllegalStateException("Ollama : " + chunk.error());
                            }
                            String token = chunk.message() == null ? null : chunk.message().content();
                            if (token != null && !token.isEmpty()) {
                                full.append(token);
                                onToken.accept(token);
                            }
                            if (chunk.done()) {
                                break;
                            }
                        }
                    }
                    if (full.isEmpty()) {
                        throw new IllegalStateException("Réponse LLM vide");
                    }
                    return full.toString();
                });
    }

    /** Charge les deux modèles en mémoire (requêtes vides) pour que la première vraie question soit rapide. */
    public void warmUp() {
        http.post().uri("/api/chat")
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("model", props.getChatModel(), "messages", List.of(), "keep_alive", props.getKeepAlive()))
                .retrieve()
                .toBodilessEntity();
        embed("préchauffage");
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

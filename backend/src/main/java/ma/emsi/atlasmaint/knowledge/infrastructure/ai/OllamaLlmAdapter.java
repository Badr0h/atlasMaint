package ma.emsi.atlasmaint.knowledge.infrastructure.ai;

import java.util.List;
import java.util.function.Consumer;
import ma.emsi.atlasmaint.knowledge.domain.port.LlmProviderPort;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

@Component
public class OllamaLlmAdapter implements LlmProviderPort {

    private static final Logger log = LoggerFactory.getLogger(OllamaLlmAdapter.class);

    private final OllamaClient ollama;

    public OllamaLlmAdapter(OllamaClient ollama) {
        this.ollama = ollama;
    }

    @Override
    public String complete(String systemPrompt, String userPrompt) {
        return stream(systemPrompt, List.of(), userPrompt, token -> { });
    }

    @Override
    public String stream(String systemPrompt, List<Turn> history, String userPrompt, Consumer<String> onToken) {
        long start = System.nanoTime();
        String content = ollama.chatStream(systemPrompt, history, userPrompt, onToken);
        log.info("LLM : promptChars={}, historyTurns={}, responseChars={}, durationMs={}",
                systemPrompt.length() + userPrompt.length(), history.size(), content.length(),
                (System.nanoTime() - start) / 1_000_000L);
        return content;
    }
}

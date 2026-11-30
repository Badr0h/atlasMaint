package ma.emsi.atlasmaint.knowledge.infrastructure.ai;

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
        long start = System.nanoTime();
        String content = ollama.chat(systemPrompt, userPrompt);
        log.info("LLM complete: promptChars={}, responseChars={}, durationMs={}",
                systemPrompt.length() + userPrompt.length(), content.length(), (System.nanoTime() - start) / 1_000_000L);
        return content;
    }
}

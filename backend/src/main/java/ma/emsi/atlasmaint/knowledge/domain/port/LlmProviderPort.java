package ma.emsi.atlasmaint.knowledge.domain.port;

public interface LlmProviderPort {

    String complete(String systemPrompt, String userPrompt);
}

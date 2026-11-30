package ma.emsi.atlasmaint.knowledge.domain.port;

import java.util.List;
import java.util.function.Consumer;

public interface LlmProviderPort {

    /** Message antérieur de la conversation ({@code user} ou {@code assistant}). */
    record Turn(String role, String content) {
    }

    String complete(String systemPrompt, String userPrompt);

    /** Génération en flux : chaque fragment est transmis à {@code onToken} ; renvoie le texte complet. */
    String stream(String systemPrompt, List<Turn> history, String userPrompt, Consumer<String> onToken);
}

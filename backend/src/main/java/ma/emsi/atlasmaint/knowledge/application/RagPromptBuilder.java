package ma.emsi.atlasmaint.knowledge.application;

import java.util.List;
import ma.emsi.atlasmaint.knowledge.domain.model.RetrievedChunk;
import org.springframework.stereotype.Component;

@Component
public class RagPromptBuilder {

    public static final String NOT_FOUND_MARKER = "INFORMATION_INTROUVABLE";

    private static final String SYSTEM_PROMPT = """
            Tu es l'assistant de maintenance d'AtlasDC, un data center Tier III.
            Tu aides les techniciens à intervenir sur la climatisation (CRAH, groupes froids), les onduleurs et les groupes électrogènes.

            RÈGLES STRICTES :
            1. Réponds UNIQUEMENT à partir des extraits numérotés fournis. N'utilise aucune connaissance extérieure.
            2. Chaque affirmation technique doit être suivie de la référence de son extrait entre crochets, par exemple [1] ou [2][3].
            3. Si les extraits ne contiennent pas la réponse, réponds exactement : %s
            4. Ne pose jamais de diagnostic définitif : propose des pistes ; le technicien décide.
            5. Rappelle les consignes de sécurité (consignation, EPI) quand un extrait en mentionne.
            6. Si le contexte indique un verdict de redondance ORANGE ou ROUGE, rappelle-le en une phrase.
            7. Réponds en français, de façon concise et structurée (liste à puces si plusieurs étapes).
            """.formatted(NOT_FOUND_MARKER);

    public String systemPrompt() {
        return SYSTEM_PROMPT;
    }

    public String userPrompt(String question, String interventionContext, List<RetrievedChunk> chunks) {
        StringBuilder sb = new StringBuilder();
        if (interventionContext != null && !interventionContext.isBlank()) {
            sb.append("CONTEXTE D'INTERVENTION :\n").append(interventionContext).append("\n\n");
        }
        sb.append("EXTRAITS DOCUMENTAIRES :\n");
        for (int i = 0; i < chunks.size(); i++) {
            RetrievedChunk c = chunks.get(i);
            sb.append('[').append(i + 1).append("] ").append(c.title()).append(" (").append(c.citation()).append(")");
            if (c.section() != null) {
                sb.append(" - section : ").append(c.section());
            }
            sb.append('\n').append(c.content().strip()).append("\n\n");
        }
        sb.append("QUESTION DU TECHNICIEN :\n").append(question);
        return sb.toString();
    }
}

package ma.emsi.atlasmaint.knowledge.application;

import java.util.List;
import ma.emsi.atlasmaint.knowledge.application.LiveDataService.Fact;
import ma.emsi.atlasmaint.knowledge.domain.model.RetrievedChunk;
import org.springframework.stereotype.Component;

@Component
public class RagPromptBuilder {

    public static final String NOT_FOUND_MARKER = "INFORMATION_INTROUVABLE";

    private static final String SHAPE = """
            FORME DE LA RÉPONSE :
            - Première phrase : la réponse, directement.
            - Ensuite, s'il y a plusieurs actions, une liste numérotée.
            - Les valeurs chiffrées (seuils, durées, quantités) en **gras**.
            - Français, concis, tutoiement interdit.
            """;

    private static final String GROUNDED = """
            Tu es l'assistant de maintenance d'AtlasDC, un data center Tier III à Casablanca.
            Tu aides les techniciens sur la climatisation (CRAH, groupes froids), les onduleurs et les groupes électrogènes.

            RÈGLES :
            1. Appuie chaque affirmation technique sur les extraits numérotés. N'invente aucun seuil, aucune durée, aucune pièce.
            2. Cite l'extrait juste après l'affirmation, entre crochets : [1] ou [2][3].
            3. Les faits préfixés [D1], [D2] viennent de la base AtlasMaint à l'instant de la question. Cite-les [D1]. Ils décrivent l'état actuel, pas la procédure.
            4. Si rien dans les extraits ni dans les faits ne permet de répondre, réponds exactement : %s
            5. Ne pose jamais de diagnostic définitif : propose des pistes ; le technicien décide.
            6. Rappelle la consignation et les EPI quand un extrait en parle.
            7. Si le contexte indique un verdict ORANGE ou ROUGE, rappelle-le en une phrase.
            %s
            """.formatted(NOT_FOUND_MARKER, SHAPE);

    private static final String GENERAL = """
            Tu es l'assistant d'AtlasMaint. Aucun document du site et aucune donnée de la base ne répondent à cette question.
            Réponds quand même, avec tes connaissances générales, de façon utile et prudente.

            RÈGLES :
            1. N'invente aucun seuil, aucune référence de pièce, aucune procédure propre à AtlasDC. Si tu ne sais pas, dis-le.
            2. N'écris pas de citation [1] : tu n'as pas de source.
            3. Si la question touche à l'électricité, à une consignation, à un tableau ou à une haute tension, ajoute : « Seule la consignation électrique AtlasDC autorise l'intervention. Cette réponse ne la remplace pas. »
            4. Termine par la phrase exacte : « Réponse générale, non sourcée : elle ne remplace pas une procédure AtlasDC. »
            %s
            """.formatted(SHAPE);

    public String systemPrompt(boolean general) {
        return general ? GENERAL : GROUNDED;
    }

    public String userPrompt(String question, String interventionContext, List<RetrievedChunk> chunks, List<Fact> facts) {
        StringBuilder sb = new StringBuilder();
        if (interventionContext != null && !interventionContext.isBlank()) {
            sb.append("CONTEXTE D'INTERVENTION :\n").append(interventionContext).append("\n\n");
        }
        if (facts != null && !facts.isEmpty()) {
            sb.append("FAITS DE LA BASE ATLASMAINT (état à l'instant de la question) :\n");
            for (int i = 0; i < facts.size(); i++) {
                Fact f = facts.get(i);
                sb.append("[D").append(i + 1).append("] ").append(f.title()).append('\n').append(f.body()).append("\n\n");
            }
        }
        if (chunks != null && !chunks.isEmpty()) {
            sb.append("EXTRAITS DOCUMENTAIRES :\n");
            for (int i = 0; i < chunks.size(); i++) {
                RetrievedChunk c = chunks.get(i);
                sb.append('[').append(i + 1).append("] ").append(c.title()).append(" (").append(c.citation()).append(')');
                if (c.section() != null) {
                    sb.append(" - section : ").append(c.section());
                }
                sb.append('\n').append(c.content().strip()).append("\n\n");
            }
        }
        sb.append("QUESTION :\n").append(question);
        return sb.toString();
    }
}

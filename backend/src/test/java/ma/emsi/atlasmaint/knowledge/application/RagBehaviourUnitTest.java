package ma.emsi.atlasmaint.knowledge.application;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.ArrayList;
import java.util.List;
import ma.emsi.atlasmaint.knowledge.application.RagAssistUseCase.MarkerFilter;
import ma.emsi.atlasmaint.knowledge.application.RagAssistUseCase.PriorExchange;
import ma.emsi.atlasmaint.knowledge.domain.model.RetrievedChunk;
import org.junit.jupiter.api.Test;

class RagBehaviourUnitTest {

    @Test
    void refusalMarkerIsNeverStreamedButNormalTextIsImmediate() {
        List<String> shown = new ArrayList<>();
        MarkerFilter refusal = new MarkerFilter(shown::add);
        for (String t : List.of("INFO", "RMATION_", "INTROUVABLE", " désolé")) {
            refusal.accept(t);
        }
        assertThat(shown).isEmpty();

        MarkerFilter answer = new MarkerFilter(shown::add);
        answer.accept("Vérifier");
        answer.accept(" le filtre [1]");
        assertThat(String.join("", shown)).isEqualTo("Vérifier le filtre [1]");
        assertThat(answer.emitted()).isTrue();
    }

    @Test
    void shortFollowUpIsContextualizedWithPreviousQuestion() {
        List<PriorExchange> history = List.of(new PriorExchange("Comment remplacer les filtres G4 du CRAH ?", "..."));
        assertThat(RagAssistUseCase.contextualize("Et la fréquence ?", history))
                .isEqualTo("Comment remplacer les filtres G4 du CRAH ? Et la fréquence ?");
        assertThat(RagAssistUseCase.contextualize("Quelle est la procédure de consignation électrique avant intervention ?", history))
                .isEqualTo("Quelle est la procédure de consignation électrique avant intervention ?");
        assertThat(RagAssistUseCase.contextualize("Et la fréquence ?", List.of())).isEqualTo("Et la fréquence ?");
    }

    @Test
    void normalizerIgnoresCaseAccentsAndPunctuation() {
        assertThat(QuestionNormalizer.normalize("  Température   de REPRISE élevée ?! "))
                .isEqualTo(QuestionNormalizer.normalize("temperature de reprise elevee"));
    }

    @Test
    void diversityCapsChunksPerDocument() {
        List<RetrievedChunk> ranked = List.of(chunk(1, 10), chunk(2, 10), chunk(3, 10), chunk(4, 10), chunk(5, 20), chunk(6, 30));
        assertThat(HybridRetrievalMerger.diversify(ranked, 5, 3))
                .extracting(RetrievedChunk::chunkId).containsExactly(1L, 2L, 3L, 5L, 6L);
    }

    private static RetrievedChunk chunk(long id, long documentId) {
        return new RetrievedChunk(id, documentId, "Doc", "doc.pdf", "MANUAL", null, 1, null, "texte", 0.7, 0.7);
    }
}

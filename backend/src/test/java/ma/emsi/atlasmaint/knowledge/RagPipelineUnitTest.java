package ma.emsi.atlasmaint.knowledge;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import ma.emsi.atlasmaint.knowledge.application.HybridRetrievalMerger;
import ma.emsi.atlasmaint.knowledge.application.RagEvidencePolicy;
import ma.emsi.atlasmaint.knowledge.domain.model.PageText;
import ma.emsi.atlasmaint.knowledge.domain.model.RetrievedChunk;
import ma.emsi.atlasmaint.knowledge.domain.model.TextChunk;
import ma.emsi.atlasmaint.knowledge.infrastructure.chunking.SectionAwareChunkingProvider;
import org.junit.jupiter.api.Test;

class RagPipelineUnitTest {

    private static RetrievedChunk chunk(long id, double similarity) {
        return new RetrievedChunk(id, 1L, "Doc", "doc.pdf", "MANUAL", null, 1, null, "texte " + id,
                similarity, similarity);
    }

    @Test
    void mergerFavoursChunksFoundByBothRetrievers() {
        List<RetrievedChunk> vector = List.of(chunk(1, 0.80), chunk(2, 0.75), chunk(3, 0.70));
        List<RetrievedChunk> text = List.of(chunk(3, 0.0), chunk(4, 0.0));

        List<RetrievedChunk> merged = HybridRetrievalMerger.merge(vector, text, 3);

        assertThat(merged).extracting(RetrievedChunk::chunkId).containsExactly(3L, 1L, 2L);
        assertThat(merged.getFirst().similarity()).isEqualTo(0.70);
    }

    @Test
    void evidencePolicyRefusesBelowThreshold() {
        List<RetrievedChunk> weak = List.of(chunk(1, 0.40), chunk(2, 0.50));
        List<RetrievedChunk> strong = List.of(chunk(1, 0.60), chunk(2, 0.30));

        assertThat(RagEvidencePolicy.hasEvidence(weak, 0.55)).isFalse();
        assertThat(RagEvidencePolicy.hasEvidence(strong, 0.55)).isTrue();
        assertThat(RagEvidencePolicy.hasEvidence(List.of(), 0.55)).isFalse();
        assertThat(RagEvidencePolicy.usable(strong, 0.55)).extracting(RetrievedChunk::chunkId).containsExactly(1L);
    }

    @Test
    void chunkerKeepsSectionsAndNeverCrossesPages() {
        String filler = "Vérifier la pression différentielle du filtre et consigner la valeur relevée. ";
        String page1 = "1. Remplacement des filtres\n" + filler.repeat(20) + "\n2. Contrôle du ventilateur EC\n"
                + filler.repeat(3);
        String page2 = "ALARME TEMPERATURE HAUTE\n" + filler.repeat(4);

        List<TextChunk> chunks = new SectionAwareChunkingProvider()
                .chunk(List.of(new PageText(1, page1), new PageText(2, page2)));

        assertThat(chunks).isNotEmpty();
        assertThat(chunks).allSatisfy(c -> assertThat(c.content().length()).isLessThanOrEqualTo(1100));
        assertThat(chunks).extracting(TextChunk::section)
                .contains("1. Remplacement des filtres", "2. Contrôle du ventilateur EC", "ALARME TEMPERATURE HAUTE");
        assertThat(chunks.stream().filter(c -> c.page() == 2))
                .allSatisfy(c -> assertThat(c.content()).doesNotContain("Remplacement"));
    }
}

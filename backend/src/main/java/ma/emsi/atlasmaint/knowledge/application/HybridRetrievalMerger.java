package ma.emsi.atlasmaint.knowledge.application;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import ma.emsi.atlasmaint.knowledge.domain.model.RetrievedChunk;

/**
 * Fusion vectoriel + plein texte par Reciprocal Rank Fusion (porté d'EIA-SmartFix).
 * Le rang fixe l'ordre ; la similarité cosinus la plus forte est conservée pour le seuil de refus.
 */
public final class HybridRetrievalMerger {

    static final int DEFAULT_RRF_K = 60;

    private HybridRetrievalMerger() {
    }

    public static List<RetrievedChunk> merge(List<RetrievedChunk> vector, List<RetrievedChunk> text, int topK) {
        Map<Long, Double> rrf = new HashMap<>();
        Map<Long, RetrievedChunk> best = new HashMap<>();
        accumulate(vector, rrf, best);
        accumulate(text, rrf, best);

        List<Long> ids = new ArrayList<>(rrf.keySet());
        ids.sort((a, b) -> {
            int byRrf = Double.compare(rrf.get(b), rrf.get(a));
            return byRrf != 0 ? byRrf : Double.compare(best.get(b).similarity(), best.get(a).similarity());
        });
        return ids.stream().limit(topK).map(best::get).toList();
    }

    /** Garde l'ordre mais limite le nombre d'extraits par document, pour croiser les sources (procédure + RETEX...). */
    public static List<RetrievedChunk> diversify(List<RetrievedChunk> ranked, int topK, int maxPerDocument) {
        Map<Long, Integer> perDoc = new HashMap<>();
        List<RetrievedChunk> out = new ArrayList<>();
        for (RetrievedChunk c : ranked) {
            if (out.size() == topK) {
                break;
            }
            if (perDoc.merge(c.documentId(), 1, Integer::sum) <= maxPerDocument) {
                out.add(c);
            }
        }
        return out;
    }

    private static void accumulate(List<RetrievedChunk> results, Map<Long, Double> rrf, Map<Long, RetrievedChunk> best) {
        for (int rank = 0; rank < results.size(); rank++) {
            RetrievedChunk c = results.get(rank);
            rrf.merge(c.chunkId(), 1.0 / (DEFAULT_RRF_K + rank + 1), Double::sum);
            best.merge(c.chunkId(), c, (x, y) -> x.similarity() >= y.similarity() ? x : y);
        }
    }
}

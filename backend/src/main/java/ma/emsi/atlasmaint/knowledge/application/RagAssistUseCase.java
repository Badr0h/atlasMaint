package ma.emsi.atlasmaint.knowledge.application;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import ma.emsi.atlasmaint.knowledge.KnowledgeProperties;
import ma.emsi.atlasmaint.knowledge.application.InterventionContextBuilder.InterventionContext;
import ma.emsi.atlasmaint.knowledge.domain.model.ChatHistory;
import ma.emsi.atlasmaint.knowledge.domain.model.KnowledgeRepositories.ChatHistoryRepository;
import ma.emsi.atlasmaint.knowledge.domain.model.RetrievedChunk;
import ma.emsi.atlasmaint.knowledge.domain.port.LlmProviderPort;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/**
 * Orchestration RAG (portée d'EIA-SmartFix) : contexte, recherche hybride, politique de preuve, génération citée.
 */
@Service
public class RagAssistUseCase {

    private static final Logger log = LoggerFactory.getLogger(RagAssistUseCase.class);
    private static final Pattern CITATION = Pattern.compile("\\[(\\d{1,2})]");

    public record Source(int index, String title, String fileName, Integer page, String section, String excerpt, double similarity) {
    }

    public record AssistAnswer(
            Long historyId,
            String answer,
            boolean refused,
            String refusalReason,
            boolean unavailable,
            List<Source> sources,
            double confidence,
            String confidenceLevel,
            double bestSimilarity,
            double threshold,
            String context,
            long latencyMs
    ) {
    }

    private final InterventionContextBuilder contextBuilder;
    private final RagRetrievalService retrieval;
    private final RagPromptBuilder prompts;
    private final LlmProviderPort llm;
    private final ChatHistoryRepository history;
    private final KnowledgeProperties props;

    public RagAssistUseCase(
            InterventionContextBuilder contextBuilder,
            RagRetrievalService retrieval,
            RagPromptBuilder prompts,
            LlmProviderPort llm,
            ChatHistoryRepository history,
            KnowledgeProperties props
    ) {
        this.contextBuilder = contextBuilder;
        this.retrieval = retrieval;
        this.prompts = prompts;
        this.llm = llm;
        this.history = history;
        this.props = props;
    }

    public AssistAnswer ask(String question, Long equipmentId, Long workOrderId, Long userId) {
        long start = System.nanoTime();
        double threshold = props.getSimilarityThreshold();
        InterventionContext ctx = contextBuilder.build(equipmentId, workOrderId);

        if (!props.isEnabled()) {
            return save(question, ctx, userId, start, unavailable("L'assistant IA est désactivé sur cette instance.", ctx, threshold));
        }

        List<RetrievedChunk> chunks;
        try {
            chunks = retrieval.retrieve(question, ctx.modelId());
        } catch (RuntimeException ex) {
            log.warn("Recherche RAG indisponible : {}", ex.getMessage());
            return save(question, ctx, userId, start, unavailable(
                    "Le moteur d'IA local (Ollama) est injoignable. Consultez la documentation constructeur ou réessayez plus tard.",
                    ctx, threshold));
        }
        double best = chunks.stream().mapToDouble(RetrievedChunk::similarity).max().orElse(0);

        if (!RagEvidencePolicy.hasEvidence(chunks, threshold)) {
            return save(question, ctx, userId, start, refusal(
                    "Information introuvable dans le corpus documentaire : aucun extrait ne dépasse le seuil de similarité ("
                            + pct(best) + " < " + pct(threshold) + ").", ctx, best, threshold, List.of()));
        }

        List<RetrievedChunk> usable = RagEvidencePolicy.usable(chunks, threshold);
        String answer;
        try {
            answer = llm.complete(prompts.systemPrompt(), prompts.userPrompt(question, ctx.prompt(), usable)).strip();
        } catch (RuntimeException ex) {
            log.warn("Génération LLM indisponible : {}", ex.getMessage());
            return save(question, ctx, userId, start, unavailable(
                    "Le modèle de langage local ne répond pas. Les extraits les plus proches sont listés ci-dessous.",
                    ctx, threshold, sources(usable, allIndexes(usable))));
        }

        if (answer.contains(RagPromptBuilder.NOT_FOUND_MARKER)) {
            return save(question, ctx, userId, start, refusal(
                    "Information introuvable dans le corpus documentaire : les extraits retrouvés ne répondent pas à la question.",
                    ctx, best, threshold, List.of()));
        }

        Set<Integer> cited = citedIndexes(answer, usable.size());
        List<Source> sources = sources(usable, cited.isEmpty() ? allIndexes(usable) : cited);
        double avg = sources.stream().mapToDouble(Source::similarity).average().orElse(0);
        double confidence = ConfidenceCalculator.compute(avg, sources.size());
        return save(question, ctx, userId, start, new AssistAnswer(null, answer, false, null, false, sources,
                confidence, ConfidenceCalculator.level(confidence), best, threshold, ctx.summary(), 0));
    }

    private AssistAnswer save(String question, InterventionContext ctx, Long userId, long start, AssistAnswer a) {
        long latency = (System.nanoTime() - start) / 1_000_000L;
        ChatHistory h = new ChatHistory();
        h.setUserId(userId);
        h.setEquipmentId(ctx.equipmentId());
        h.setWorkOrderId(ctx.workOrderId());
        h.setQuestion(question);
        h.setAnswer(a.refused() || a.unavailable() ? a.refusalReason() : a.answer());
        h.setRefused(a.refused());
        h.setSources(a.sources().stream().map(s -> s.fileName() + (s.page() == null ? "" : " p." + s.page()))
                .collect(Collectors.joining(" ; ")));
        h.setConfidence(BigDecimal.valueOf(a.confidence()));
        h.setLatencyMs(latency);
        Long id = userId == null ? null : history.save(h).getId();
        return new AssistAnswer(id, a.answer(), a.refused(), a.refusalReason(), a.unavailable(), a.sources(),
                a.confidence(), a.confidenceLevel(), a.bestSimilarity(), a.threshold(), a.context(), latency);
    }

    private static AssistAnswer refusal(String reason, InterventionContext ctx, double best, double threshold, List<Source> sources) {
        return new AssistAnswer(null, null, true, reason, false, sources, 0, "LOW", best, threshold, ctx.summary(), 0);
    }

    private static AssistAnswer unavailable(String reason, InterventionContext ctx, double threshold) {
        return unavailable(reason, ctx, threshold, List.of());
    }

    private static AssistAnswer unavailable(String reason, InterventionContext ctx, double threshold, List<Source> sources) {
        return new AssistAnswer(null, null, false, reason, true, sources, 0, "LOW", 0, threshold, ctx.summary(), 0);
    }

    static Set<Integer> citedIndexes(String answer, int max) {
        Set<Integer> cited = new LinkedHashSet<>();
        Matcher m = CITATION.matcher(answer);
        while (m.find()) {
            int n = Integer.parseInt(m.group(1));
            if (n >= 1 && n <= max) {
                cited.add(n);
            }
        }
        return cited;
    }

    private static Set<Integer> allIndexes(List<RetrievedChunk> chunks) {
        Set<Integer> all = new LinkedHashSet<>();
        for (int i = 1; i <= chunks.size(); i++) {
            all.add(i);
        }
        return all;
    }

    private static List<Source> sources(List<RetrievedChunk> chunks, Set<Integer> indexes) {
        List<Source> out = new ArrayList<>();
        for (int n : indexes) {
            RetrievedChunk c = chunks.get(n - 1);
            out.add(new Source(n, c.title(), c.fileName(), c.page(), c.section(), excerpt(c.content()),
                    Math.round(c.similarity() * 1000) / 1000.0));
        }
        return out;
    }

    private static String excerpt(String content) {
        String flat = content.replaceAll("\\s+", " ").strip();
        return flat.length() <= 280 ? flat : flat.substring(0, 277) + "...";
    }

    private static String pct(double v) {
        return Math.round(v * 100) + " %";
    }
}

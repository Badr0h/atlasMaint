package ma.emsi.atlasmaint.knowledge.application;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.Semaphore;
import java.util.function.Consumer;
import java.util.function.Supplier;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import ma.emsi.atlasmaint.knowledge.KnowledgeProperties;
import ma.emsi.atlasmaint.knowledge.application.InterventionContextBuilder.InterventionContext;
import ma.emsi.atlasmaint.knowledge.domain.model.RetrievedChunk;
import ma.emsi.atlasmaint.knowledge.domain.port.AnswerCachePort;
import ma.emsi.atlasmaint.knowledge.domain.port.AnswerCachePort.CachedAnswer;
import ma.emsi.atlasmaint.knowledge.domain.port.EmbeddingProviderPort;
import ma.emsi.atlasmaint.knowledge.domain.port.LlmProviderPort;
import ma.emsi.atlasmaint.knowledge.domain.port.LlmProviderPort.Turn;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import tools.jackson.databind.ObjectMapper;

/**
 * Orchestration RAG (portée d'EIA-SmartFix) : contexte d'intervention, cache de réponses, recherche hybride + RRF,
 * politique de preuve, génération citée en flux. Sans persistance : voir {@link AssistantJobService}.
 */
@Service
public class RagAssistUseCase {

    private static final Logger log = LoggerFactory.getLogger(RagAssistUseCase.class);
    private static final Pattern CITATION = Pattern.compile("\\[(\\d{1,2})]");
    private static final int HISTORY_TURNS = 2;
    private static final int HISTORY_ANSWER_CHARS = 800;
    private static final int SHORT_FOLLOW_UP_WORDS = 8;

    public record Source(int index, String title, String fileName, Integer page, String section, String excerpt, double similarity) {
    }

    public static final String GROUNDED = "GROUNDED";
    public static final String LIVE_DATA = "LIVE_DATA";
    public static final String GENERAL = "GENERAL";
    public static final String UNAVAILABLE = "UNAVAILABLE";

    public record AssistAnswer(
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
            long latencyMs,
            boolean fromCache,
            String cachedQuestion,
            String mode
    ) {
        AssistAnswer withRuntime(String newContext, long latency, boolean cached, String originalQuestion) {
            return new AssistAnswer(answer, refused, refusalReason, unavailable, sources, confidence, confidenceLevel,
                    bestSimilarity, threshold, newContext, latency, cached, originalQuestion, mode);
        }
    }

    /** Échange précédent de la conversation, fourni au modèle pour les questions de suivi. */
    public record PriorExchange(String question, String answer) {
    }

    public record AssistRequest(String question, Long equipmentId, Long workOrderId, List<PriorExchange> history,
                                boolean useCache, Long userId) {
    }

    /** Étapes visibles côté interface pendant le traitement. */
    public enum Stage { RETRIEVING, QUEUED, GENERATING }

    public interface Listener {
        void stage(Stage stage);

        void token(String text);

        Listener NONE = new Listener() {
            @Override
            public void stage(Stage stage) {
            }

            @Override
            public void token(String text) {
            }
        };
    }

    public record CachePayload(String question, AssistAnswer answer) {
    }

    private final InterventionContextBuilder contextBuilder;
    private final RagRetrievalService retrieval;
    private final RagPromptBuilder prompts;
    private final LlmProviderPort llm;
    private final EmbeddingProviderPort embeddings;
    private final AnswerCachePort cache;
    private final KnowledgeProperties props;
    private final ObjectMapper json;
    private final LiveDataService liveData;
    /** Ollama traite une génération à la fois : les suivantes attendent leur tour au lieu d'expirer. */
    private final Semaphore generation = new Semaphore(1, true);

    public RagAssistUseCase(
            InterventionContextBuilder contextBuilder,
            RagRetrievalService retrieval,
            RagPromptBuilder prompts,
            LlmProviderPort llm,
            EmbeddingProviderPort embeddings,
            AnswerCachePort cache,
            KnowledgeProperties props,
            ObjectMapper json,
            LiveDataService liveData
    ) {
        this.contextBuilder = contextBuilder;
        this.retrieval = retrieval;
        this.prompts = prompts;
        this.llm = llm;
        this.embeddings = embeddings;
        this.cache = cache;
        this.props = props;
        this.json = json;
        this.liveData = liveData;
    }

    public AssistAnswer answer(AssistRequest req, Listener listener) {
        long start = System.nanoTime();
        double threshold = props.getSimilarityThreshold();
        InterventionContext ctx = contextBuilder.build(req.equipmentId(), req.workOrderId());

        if (!props.isEnabled()) {
            return timed(start, unavailable("L'assistant IA est désactivé sur cette instance.", ctx, threshold, List.of()));
        }

        List<LiveDataService.Fact> facts = liveData.collect(QuestionIntent.detect(req.question()), req.userId());
        boolean live = !facts.isEmpty();
        boolean cacheable = req.useCache() && props.isCacheEnabled() && req.history().isEmpty() && req.workOrderId() == null && !live;
        String normalized = QuestionNormalizer.normalize(req.question());
        String version = cacheable ? cache.corpusVersion() : null;
        if (cacheable) {
            Optional<AssistAnswer> exact = cache.findExact(normalized, ctx.equipmentId(), version).map(c -> fromCache(c, ctx, start));
            if (exact.isPresent()) {
                return exact.get();
            }
        }

        listener.stage(Stage.RETRIEVING);
        String retrievalQuery = contextualize(req.question(), req.history());
        float[] embedding;
        List<RetrievedChunk> chunks;
        try {
            embedding = withRetry(() -> embeddings.embed(retrievalQuery));
            if (cacheable) {
                Optional<AssistAnswer> similar = cache.findSimilar(embedding, ctx.equipmentId(), version, props.getCacheSimilarity())
                        .map(c -> fromCache(c, ctx, start));
                if (similar.isPresent()) {
                    return similar.get();
                }
            }
            chunks = retrieval.retrieve(retrievalQuery, embedding, ctx.modelId());
        } catch (RuntimeException ex) {
            log.warn("Recherche RAG indisponible : {}", ex.getMessage());
            if (live) {
                return timed(start, direct(facts, ctx, threshold));
            }
            return timed(start, unavailable(
                    "Le moteur d'IA local (Ollama) ne répond pas pour le moment. Réessayez dans quelques instants.",
                    ctx, threshold, List.of()));
        }
        double best = chunks.stream().mapToDouble(RetrievedChunk::similarity).max().orElse(0);
        boolean evidence = RagEvidencePolicy.hasEvidence(chunks, threshold);

        if (!evidence && live) {
            return timed(start, direct(facts, ctx, threshold));
        }
        if (!evidence) {
            return timed(start, general(req, ctx, threshold, best, listener));
        }

        List<RetrievedChunk> usable = RagEvidencePolicy.usable(chunks, threshold);
        String answer;
        try {
            answer = generate(req, ctx, usable, facts, false, listener).strip();
        } catch (RuntimeException ex) {
            log.warn("Génération LLM indisponible : {}", ex.getMessage());
            if (live) {
                return timed(start, direct(facts, ctx, threshold));
            }
            return timed(start, unavailable(
                    "Le modèle de langage local n'a pas pu rédiger la réponse. Voici les extraits les plus pertinents du corpus.",
                    ctx, threshold, sources(usable, allIndexes(usable))));
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            return timed(start, unavailable("Traitement interrompu.", ctx, threshold, List.of()));
        }

        AssistAnswer result;
        if (answer.contains(RagPromptBuilder.NOT_FOUND_MARKER)) {
            if (live) {
                return timed(start, direct(facts, ctx, threshold));
            }
            result = refusal("Information introuvable dans le corpus documentaire : les extraits retrouvés ne répondent pas à la question.",
                    ctx, best, threshold);
        } else {
            Set<Integer> cited = citedIndexes(answer, usable.size());
            List<Source> sources = new ArrayList<>(sources(usable, cited.isEmpty() ? allIndexes(usable) : cited));
            sources.addAll(liveSources(facts));
            double avg = sources.stream().filter(s -> !LiveDataService.SOURCE_FILE.equals(s.fileName()))
                    .mapToDouble(Source::similarity).average().orElse(0);
            double confidence = ConfidenceCalculator.compute(avg, Math.max(1, sources.size() - facts.size()));
            result = new AssistAnswer(answer, false, null, false, sources, confidence,
                    ConfidenceCalculator.level(confidence), best, threshold, ctx.summary(), 0, false, null,
                    live ? LIVE_DATA : GROUNDED);
        }
        if (cacheable && GROUNDED.equals(result.mode()) && !result.refused()) {
            storeInCache(normalized, embedding, ctx.equipmentId(), version, req.question(), result);
        }
        return timed(start, result);
    }

    private AssistAnswer general(AssistRequest req, InterventionContext ctx, double threshold, double best, Listener listener) {
        String answer;
        try {
            answer = generate(req, ctx, List.of(), List.of(), true, listener).strip();
        } catch (RuntimeException ex) {
            log.warn("Réponse générale indisponible : {}", ex.getMessage());
            return unavailable("Le modèle n'a pas pu répondre. Réessayez dans quelques instants.", ctx, threshold, List.of());
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            return unavailable("Traitement interrompu.", ctx, threshold, List.of());
        }
        double confidence = 25;
        return new AssistAnswer(answer, false, null, false, List.of(), confidence, "LOW", best, threshold,
                ctx.summary(), 0, false, null, GENERAL);
    }

    private AssistAnswer direct(List<LiveDataService.Fact> facts, InterventionContext ctx, double threshold) {
        return new AssistAnswer(LiveDataService.render(facts), false, null, false, liveSources(facts),
                95, "HIGH", 1, threshold, ctx.summary(), 0, false, null, LIVE_DATA);
    }

    private static List<Source> liveSources(List<LiveDataService.Fact> facts) {
        List<Source> out = new ArrayList<>();
        for (int i = 0; i < facts.size(); i++) {
            LiveDataService.Fact fact = facts.get(i);
            out.add(new Source(i + 1, fact.title(), LiveDataService.SOURCE_FILE, null, null, excerpt(fact.body()), 1));
        }
        return out;
    }

    private String generate(AssistRequest req, InterventionContext ctx, List<RetrievedChunk> usable,
                            List<LiveDataService.Fact> facts, boolean general, Listener listener)
            throws InterruptedException {
        if (!generation.tryAcquire()) {
            listener.stage(Stage.QUEUED);
            generation.acquire();
        }
        try {
            listener.stage(Stage.GENERATING);
            List<Turn> turns = toTurns(req.history());
            String system = prompts.systemPrompt(general);
            String user = prompts.userPrompt(req.question(), ctx.prompt(), usable, facts);
            MarkerFilter firstAttempt = new MarkerFilter(listener::token);
            try {
                return llm.stream(system, turns, user, firstAttempt);
            } catch (RuntimeException first) {
                if (firstAttempt.emitted()) {
                    throw first;
                }
                log.info("Nouvelle tentative de génération après : {}", first.getMessage());
                return llm.stream(system, turns, user, new MarkerFilter(listener::token));
            }
        } finally {
            generation.release();
        }
    }

    /** Une question de suivi courte (« et pour le modèle 2 ? ») est complétée par la question précédente pour la recherche. */
    static String contextualize(String question, List<PriorExchange> history) {
        if (history.isEmpty() || question.trim().split("\\s+").length >= SHORT_FOLLOW_UP_WORDS) {
            return question;
        }
        return history.getLast().question() + " " + question;
    }

    private static List<Turn> toTurns(List<PriorExchange> history) {
        List<Turn> turns = new ArrayList<>();
        int from = Math.max(0, history.size() - HISTORY_TURNS);
        for (PriorExchange e : history.subList(from, history.size())) {
            turns.add(new Turn("user", e.question()));
            String a = e.answer();
            turns.add(new Turn("assistant", a.length() <= HISTORY_ANSWER_CHARS ? a : a.substring(0, HISTORY_ANSWER_CHARS) + "..."));
        }
        return turns;
    }

    private AssistAnswer fromCache(CachedAnswer hit, InterventionContext ctx, long start) {
        CachePayload payload = json.readValue(hit.payload(), CachePayload.class);
        long latency = (System.nanoTime() - start) / 1_000_000L;
        log.info("Réponse servie depuis le cache (similarité {}) en {} ms", Math.round(hit.similarity() * 1000) / 1000.0, latency);
        return payload.answer().withRuntime(ctx.summary(), latency, true, payload.question());
    }

    private void storeInCache(String normalized, float[] embedding, Long equipmentId, String version, String question, AssistAnswer a) {
        try {
            cache.store(normalized, embedding, equipmentId, version, json.writeValueAsString(new CachePayload(question, a)));
        } catch (RuntimeException ex) {
            log.warn("Mise en cache impossible : {}", ex.getMessage());
        }
    }

    private static <T> T withRetry(Supplier<T> call) {
        try {
            return call.get();
        } catch (RuntimeException first) {
            return call.get();
        }
    }

    private static AssistAnswer timed(long start, AssistAnswer a) {
        return a.withRuntime(a.context(), (System.nanoTime() - start) / 1_000_000L, a.fromCache(), a.cachedQuestion());
    }

    private static AssistAnswer refusal(String reason, InterventionContext ctx, double best, double threshold) {
        return new AssistAnswer(null, true, reason, false, List.of(), 0, "LOW", best, threshold, ctx.summary(), 0, false, null, GROUNDED);
    }

    private static AssistAnswer unavailable(String reason, InterventionContext ctx, double threshold, List<Source> sources) {
        return new AssistAnswer(null, false, reason, true, sources, 0, "LOW", 0, threshold, ctx.summary(), 0, false, null, UNAVAILABLE);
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

    /**
     * Retient le début du flux tant qu'il peut encore être le marqueur de refus, pour ne jamais l'afficher ;
     * ensuite, les fragments passent sans délai.
     */
    static final class MarkerFilter implements Consumer<String> {
        private static final String MARKER = RagPromptBuilder.NOT_FOUND_MARKER;
        private final Consumer<String> downstream;
        private final StringBuilder head = new StringBuilder();
        private boolean decided;
        private boolean suppressed;
        private boolean emitted;

        MarkerFilter(Consumer<String> downstream) {
            this.downstream = downstream;
        }

        @Override
        public void accept(String token) {
            if (suppressed) {
                return;
            }
            if (decided) {
                emit(token);
                return;
            }
            head.append(token);
            String start = head.toString().stripLeading();
            if (start.length() < MARKER.length()) {
                if (!MARKER.startsWith(start)) {
                    flush();
                }
            } else if (start.startsWith(MARKER)) {
                suppressed = true;
            } else {
                flush();
            }
        }

        boolean emitted() {
            return emitted;
        }

        private void flush() {
            decided = true;
            emit(head.toString());
        }

        private void emit(String text) {
            emitted = true;
            downstream.accept(text);
        }
    }
}

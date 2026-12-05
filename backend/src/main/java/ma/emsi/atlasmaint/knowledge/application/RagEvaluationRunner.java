package ma.emsi.atlasmaint.knowledge.application;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.atomic.AtomicBoolean;
import ma.emsi.atlasmaint.asset.AssetRepositories.EquipmentRepository;
import ma.emsi.atlasmaint.asset.Equipment;
import ma.emsi.atlasmaint.knowledge.KnowledgeProperties;
import ma.emsi.atlasmaint.knowledge.application.RagAssistUseCase.AssistAnswer;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import tools.jackson.databind.ObjectMapper;

/**
 * CDC FB5 : jeu de questions de référence, taux de réponses correctes et taux de refus justifiés.
 */
@Service
public class RagEvaluationRunner {

    private static final Logger log = LoggerFactory.getLogger(RagEvaluationRunner.class);

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record EvalQuestion(
            String id, String question, String equipmentCode, boolean answerable,
            List<String> expectedSources, List<String> expectedKeywords
    ) {
    }

    public record EvalResult(
            String id, String question, boolean answerable, boolean refused, boolean correct,
            List<String> citedFiles, double bestSimilarity, long latencyMs, String answer
    ) {
    }

    private final RagAssistUseCase assistant;
    private final EquipmentRepository equipments;
    private final KnowledgeProperties props;
    private final JdbcTemplate jdbc;
    private final ObjectMapper json;
    private final AtomicBoolean running = new AtomicBoolean(false);

    public RagEvaluationRunner(
            RagAssistUseCase assistant,
            EquipmentRepository equipments,
            KnowledgeProperties props,
            JdbcTemplate jdbc,
            ObjectMapper json
    ) {
        this.assistant = assistant;
        this.equipments = equipments;
        this.props = props;
        this.jdbc = jdbc;
        this.json = json;
    }

    public boolean isRunning() {
        return running.get();
    }

    @Async
    public void runAsync() {
        if (!running.compareAndSet(false, true)) {
            return;
        }
        try {
            run();
        } catch (RuntimeException | IOException ex) {
            log.error("Évaluation RAG interrompue : {}", ex.getMessage());
        } finally {
            running.set(false);
        }
    }

    void run() throws IOException {
        EvalQuestion[] questions = json.readValue(Files.readAllBytes(Path.of(props.getEvaluationFile())), EvalQuestion[].class);
        List<EvalResult> results = new ArrayList<>();
        for (EvalQuestion q : questions) {
            Long equipmentId = q.equipmentCode() == null ? null
                    : equipments.findByCode(q.equipmentCode()).map(Equipment::getId).orElse(null);
            AssistAnswer a = assistant.answer(
                    new RagAssistUseCase.AssistRequest(q.question(), equipmentId, null, List.of(), false, null),
                    RagAssistUseCase.Listener.NONE);
            List<String> cited = a.sources().stream().map(RagAssistUseCase.Source::fileName).distinct().toList();
            boolean grounded = RagAssistUseCase.GROUNDED.equals(a.mode()) || RagAssistUseCase.LIVE_DATA.equals(a.mode());
            boolean correct = q.answerable()
                    ? grounded && !a.refused() && !a.unavailable() && citesExpected(q, cited) && hasKeyword(q, a.answer())
                    : RagAssistUseCase.GENERAL.equals(a.mode()) || a.refused();
            results.add(new EvalResult(q.id(), q.question(), q.answerable(), a.refused(), correct, cited,
                    a.bestSimilarity(), a.latencyMs(), a.answer()));
            log.info("Éval {} : {} (refus={}, sim={})", q.id(), correct ? "OK" : "KO", a.refused(), a.bestSimilarity());
        }
        persist(results);
    }

    public Map<String, Object> latest() {
        List<Map<String, Object>> rows = jdbc.queryForList("SELECT * FROM rag_evaluations ORDER BY run_at DESC LIMIT 1");
        Map<String, Object> out = new java.util.LinkedHashMap<>();
        out.put("running", running.get());
        out.put("latest", rows.isEmpty() ? null : rows.getFirst());
        return out;
    }

    private void persist(List<EvalResult> results) {
        int answerable = (int) results.stream().filter(EvalResult::answerable).count();
        int answeredOk = (int) results.stream().filter(r -> r.answerable() && r.correct()).count();
        int unanswerable = results.size() - answerable;
        int refusedOk = (int) results.stream().filter(r -> !r.answerable() && r.correct()).count();
        int falseRefusals = (int) results.stream().filter(r -> r.answerable() && r.refused()).count();
        long avgLatency = Math.round(results.stream().mapToLong(EvalResult::latencyMs).average().orElse(0));
        jdbc.update("""
                INSERT INTO rag_evaluations (run_at, total, answerable, answered_correctly, unanswerable, refused_correctly,
                    false_refusals, answer_accuracy, refusal_accuracy, avg_latency_ms, details)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, java.sql.Timestamp.from(Instant.now()), results.size(), answerable, answeredOk, unanswerable, refusedOk,
                falseRefusals, rate(answeredOk, answerable), rate(refusedOk, unanswerable), avgLatency,
                json.writeValueAsString(results));
        log.info("Évaluation RAG : réponses correctes {}/{}, refus justifiés {}/{}, faux refus {}", answeredOk, answerable,
                refusedOk, unanswerable, falseRefusals);
    }

    private static boolean citesExpected(EvalQuestion q, List<String> cited) {
        if (q.expectedSources() == null || q.expectedSources().isEmpty()) {
            return true;
        }
        return cited.stream().anyMatch(q.expectedSources()::contains);
    }

    private static boolean hasKeyword(EvalQuestion q, String answer) {
        if (q.expectedKeywords() == null || q.expectedKeywords().isEmpty()) {
            return true;
        }
        String text = answer == null ? "" : answer.toLowerCase(Locale.ROOT);
        return q.expectedKeywords().stream().anyMatch(k -> text.contains(k.toLowerCase(Locale.ROOT)));
    }

    private static double rate(int ok, int total) {
        return total == 0 ? 0 : Math.round(1000.0 * ok / total) / 10.0;
    }
}

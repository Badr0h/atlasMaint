package ma.emsi.atlasmaint.knowledge.application;

import java.util.List;
import ma.emsi.atlasmaint.knowledge.KnowledgeProperties;
import ma.emsi.atlasmaint.knowledge.application.CorpusBootstrap.CorpusReady;
import ma.emsi.atlasmaint.knowledge.application.RagAssistUseCase.AssistAnswer;
import ma.emsi.atlasmaint.knowledge.application.RagAssistUseCase.AssistRequest;
import ma.emsi.atlasmaint.knowledge.infrastructure.ai.OllamaClient;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;

/**
 * Une fois le corpus prêt : charge les modèles en mémoire puis calcule les réponses aux questions suggérées,
 * qui sont ensuite servies instantanément depuis le cache.
 */
@Component
public class AssistantWarmup {

    private static final Logger log = LoggerFactory.getLogger(AssistantWarmup.class);

    public static final List<String> SUGGESTIONS = List.of(
            "Le CRAH est en alarme température de reprise haute, que dois-je vérifier ?",
            "Comment remplacer les filtres G4 et à quelle perte de charge ?",
            "Quelles vérifications avant de passer l'onduleur en bypass de maintenance ?",
            "Le groupe électrogène ne démarre pas, quelles causes possibles ?");

    private final OllamaClient ollama;
    private final RagAssistUseCase assistant;
    private final KnowledgeProperties props;

    public AssistantWarmup(OllamaClient ollama, RagAssistUseCase assistant, KnowledgeProperties props) {
        this.ollama = ollama;
        this.assistant = assistant;
        this.props = props;
    }

    @Async
    @EventListener
    public void onCorpusReady(CorpusReady event) {
        if (!props.isEnabled() || event.documents() == 0) {
            return;
        }
        try {
            long start = System.currentTimeMillis();
            ollama.warmUp();
            log.info("Modèles Ollama chargés en {} ms", System.currentTimeMillis() - start);
        } catch (RuntimeException ex) {
            log.warn("Préchauffage Ollama impossible : {}", ex.getMessage());
            return;
        }
        for (String question : SUGGESTIONS) {
            AssistAnswer a = assistant.answer(new AssistRequest(question, null, null, List.of(), true), RagAssistUseCase.Listener.NONE);
            log.info("Suggestion préchargée ({} ms, cache={}) : {}", a.latencyMs(), a.fromCache(), question);
        }
    }
}

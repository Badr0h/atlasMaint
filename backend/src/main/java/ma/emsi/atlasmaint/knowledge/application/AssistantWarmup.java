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
            "Le groupe électrogène ne démarre pas, quelles causes possibles ?",
            "Quelles sont les cinq étapes de la consignation électrique ?",
            "Que se passe-t-il si l'arrêt d'un équipement fait passer le groupe sous le besoin N ?",
            "Combien de CRAH doivent rester disponibles dans la salle SI2 ?",
            "Quand faut-il remplacer les modules batteries de l'onduleur ?",
            "Comment est calculée la disponibilité du parc ?",
            "Quelle est la différence entre un ordre préventif et un ordre correctif ?",
            "Qui peut accorder une dérogation de redondance ?",
            "Que signifie un verdict ORANGE au démarrage d'un ordre de travail ?",
            "Quel est l'état des groupes de redondance en ce moment ?",
            "Quels ordres de travail sont en retard ?",
            "Quelles pièces sont sous leur seuil de stock ?",
            "Quels plans préventifs arrivent à échéance ?");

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
            if (QuestionIntent.needsLiveData(QuestionIntent.detect(question))) {
                continue;
            }
            AssistAnswer a = assistant.answer(new AssistRequest(question, null, null, List.of(), true, null), RagAssistUseCase.Listener.NONE);
            log.info("Suggestion préchargée ({} ms, cache={}) : {}", a.latencyMs(), a.fromCache(), question);
        }
    }
}

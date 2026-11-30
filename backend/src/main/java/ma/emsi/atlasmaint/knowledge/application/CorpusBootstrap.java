package ma.emsi.atlasmaint.knowledge.application;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import ma.emsi.atlasmaint.asset.AssetRepositories.EquipmentModelRepository;
import ma.emsi.atlasmaint.asset.EquipmentModel;
import ma.emsi.atlasmaint.knowledge.KnowledgeProperties;
import ma.emsi.atlasmaint.knowledge.application.IndexKnowledgeDocumentUseCase.IndexCommand;
import ma.emsi.atlasmaint.knowledge.domain.model.KnowledgeDocument;
import ma.emsi.atlasmaint.knowledge.infrastructure.ai.OllamaClient;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

/**
 * Ingestion du corpus AtlasDC (manifest.json) au démarrage : seuls les fichiers non encore indexés sont traités.
 */
@Component
public class CorpusBootstrap {

    private static final Logger log = LoggerFactory.getLogger(CorpusBootstrap.class);

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record ManifestEntry(String file, String title, String type, String model) {
    }

    public record IngestReport(int indexed, int skipped, List<String> errors) {
    }

    private final KnowledgeProperties props;
    private final IndexKnowledgeDocumentUseCase indexer;
    private final EquipmentModelRepository models;
    private final OllamaClient ollama;
    private final ObjectMapper json;
    private final ApplicationEventPublisher events;

    /** Publié quand le corpus de démarrage est prêt (indexé ou déjà présent). */
    public record CorpusReady(int documents) {
    }

    public CorpusBootstrap(
            KnowledgeProperties props,
            IndexKnowledgeDocumentUseCase indexer,
            EquipmentModelRepository models,
            OllamaClient ollama,
            ObjectMapper json,
            ApplicationEventPublisher events
    ) {
        this.props = props;
        this.indexer = indexer;
        this.models = models;
        this.ollama = ollama;
        this.json = json;
        this.events = events;
    }

    @Async
    @EventListener(ApplicationReadyEvent.class)
    public void onStartup() {
        if (!props.isEnabled() || !props.isAutoIngest()) {
            return;
        }
        if (!ollama.isReachable()) {
            log.warn("Ollama injoignable ({}) : ingestion du corpus reportée", props.getOllamaBaseUrl());
            return;
        }
        IngestReport report = ingest();
        log.info("Corpus AtlasDC : {} indexé(s), {} déjà présent(s), {} erreur(s)", report.indexed(), report.skipped(),
                report.errors().size());
        events.publishEvent(new CorpusReady(report.indexed() + report.skipped()));
    }

    public synchronized IngestReport ingest() {
        Path dir = Path.of(props.getCorpusPath());
        Path manifest = dir.resolve("manifest.json");
        if (!Files.exists(manifest)) {
            return new IngestReport(0, 0, List.of("manifest.json absent dans " + dir.toAbsolutePath()));
        }
        int indexed = 0;
        int skipped = 0;
        List<String> errors = new ArrayList<>();
        try {
            ManifestEntry[] entries = json.readValue(Files.readAllBytes(manifest), ManifestEntry[].class);
            for (ManifestEntry entry : entries) {
                try {
                    byte[] content = Files.readAllBytes(dir.resolve(entry.file()));
                    if (indexer.alreadyIndexed(content)) {
                        skipped++;
                        continue;
                    }
                    indexer.index(new IndexCommand(entry.title(), entry.type(), Path.of(entry.file()).getFileName().toString(),
                            modelId(entry.model()), KnowledgeDocument.Source.CORPUS, null, content));
                    indexed++;
                } catch (IOException | RuntimeException ex) {
                    errors.add(entry.file() + " : " + ex.getMessage());
                    log.warn("Ingestion {} impossible : {}", entry.file(), ex.getMessage());
                }
            }
        } catch (IOException ex) {
            errors.add("manifest.json illisible : " + ex.getMessage());
        }
        return new IngestReport(indexed, skipped, errors);
    }

    private Long modelId(String reference) {
        if (reference == null || reference.isBlank()) {
            return null;
        }
        return models.findAll().stream()
                .filter(m -> m.getReference().equalsIgnoreCase(reference) || m.label().equalsIgnoreCase(reference))
                .map(EquipmentModel::getId)
                .findFirst().orElse(null);
    }
}

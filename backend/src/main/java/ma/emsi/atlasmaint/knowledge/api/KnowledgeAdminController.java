package ma.emsi.atlasmaint.knowledge.api;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import ma.emsi.atlasmaint.audit.AuditService;
import ma.emsi.atlasmaint.common.NotFoundException;
import ma.emsi.atlasmaint.knowledge.application.CorpusBootstrap;
import ma.emsi.atlasmaint.knowledge.application.CorpusBootstrap.IngestReport;
import ma.emsi.atlasmaint.knowledge.application.IndexKnowledgeDocumentUseCase;
import ma.emsi.atlasmaint.knowledge.application.IndexKnowledgeDocumentUseCase.IndexCommand;
import ma.emsi.atlasmaint.knowledge.application.RagEvaluationRunner;
import ma.emsi.atlasmaint.knowledge.domain.model.KnowledgeDocument;
import ma.emsi.atlasmaint.knowledge.domain.model.KnowledgeRepositories.KnowledgeDocumentRepository;
import ma.emsi.atlasmaint.security.Roles;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/admin/knowledge")
@PreAuthorize(Roles.ADMIN)
public class KnowledgeAdminController {

    private final KnowledgeDocumentRepository documents;
    private final IndexKnowledgeDocumentUseCase indexer;
    private final CorpusBootstrap corpus;
    private final RagEvaluationRunner evaluation;
    private final AuditService audit;

    public KnowledgeAdminController(
            KnowledgeDocumentRepository documents,
            IndexKnowledgeDocumentUseCase indexer,
            CorpusBootstrap corpus,
            RagEvaluationRunner evaluation,
            AuditService audit
    ) {
        this.documents = documents;
        this.indexer = indexer;
        this.corpus = corpus;
        this.evaluation = evaluation;
        this.audit = audit;
    }

    @GetMapping("/documents")
    public List<KnowledgeDocument> list() {
        return documents.findAllByOrderByCreatedAtDesc();
    }

    @PostMapping(value = "/documents", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public KnowledgeDocument upload(
            @RequestParam MultipartFile file,
            @RequestParam(required = false) String title,
            @RequestParam(defaultValue = "MANUAL") String docType,
            @RequestParam(required = false) Long modelId
    ) throws IOException {
        String name = file.getOriginalFilename() == null ? "document" : file.getOriginalFilename();
        KnowledgeDocument doc = indexer.index(new IndexCommand(
                title == null || title.isBlank() ? name : title, docType, name, modelId,
                KnowledgeDocument.Source.UPLOAD, null, file.getBytes()));
        audit.log("DOCUMENT_INDEXED", "Document", doc.getId(), name + " (" + doc.getChunkCount() + " segments)");
        return doc;
    }

    @DeleteMapping("/documents/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        KnowledgeDocument doc = documents.findById(id).orElseThrow(() -> NotFoundException.of("Document", id));
        documents.delete(doc);
        audit.log("DOCUMENT_DELETED", "Document", id, doc.getFileName());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/ingest-corpus")
    public IngestReport ingestCorpus() {
        IngestReport report = corpus.ingest();
        audit.log("CORPUS_INGESTED", "Document", null, report.indexed() + " indexé(s), " + report.skipped() + " ignoré(s)");
        return report;
    }

    @PostMapping("/evaluations")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public Map<String, Object> evaluate() {
        evaluation.runAsync();
        return Map.of("started", true);
    }

    @GetMapping("/evaluations/latest")
    public Map<String, Object> latestEvaluation() {
        return evaluation.latest();
    }
}

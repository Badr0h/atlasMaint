package ma.emsi.atlasmaint.knowledge.application;

import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.List;
import java.util.Objects;
import ma.emsi.atlasmaint.common.BusinessException;
import ma.emsi.atlasmaint.knowledge.domain.model.KnowledgeDocument;
import ma.emsi.atlasmaint.knowledge.domain.model.KnowledgeRepositories.KnowledgeDocumentRepository;
import ma.emsi.atlasmaint.knowledge.domain.model.PageText;
import ma.emsi.atlasmaint.knowledge.domain.model.TextChunk;
import ma.emsi.atlasmaint.knowledge.domain.port.ChunkingProviderPort;
import ma.emsi.atlasmaint.knowledge.domain.port.EmbeddingProviderPort;
import ma.emsi.atlasmaint.knowledge.domain.port.VectorStorePort;
import ma.emsi.atlasmaint.knowledge.infrastructure.extraction.DocumentTextExtractor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * CDC FB1 : extraction, découpage, embeddings, stockage vectoriel, rattachement au modèle d'équipement.
 */
@Service
public class IndexKnowledgeDocumentUseCase {

    private static final Logger log = LoggerFactory.getLogger(IndexKnowledgeDocumentUseCase.class);

    public record IndexCommand(
            String title,
            String docType,
            String fileName,
            Long equipmentModelId,
            KnowledgeDocument.Source source,
            Long workOrderId,
            byte[] content
    ) {
    }

    private final DocumentTextExtractor extractor;
    private final ChunkingProviderPort chunking;
    private final EmbeddingProviderPort embeddings;
    private final VectorStorePort vectorStore;
    private final KnowledgeDocumentRepository documents;

    public IndexKnowledgeDocumentUseCase(
            DocumentTextExtractor extractor,
            ChunkingProviderPort chunking,
            EmbeddingProviderPort embeddings,
            VectorStorePort vectorStore,
            KnowledgeDocumentRepository documents
    ) {
        this.extractor = extractor;
        this.chunking = chunking;
        this.embeddings = embeddings;
        this.vectorStore = vectorStore;
        this.documents = documents;
    }

    public boolean alreadyIndexed(byte[] content) {
        return documents.existsBySha256(sha256(content));
    }

    @Transactional
    public KnowledgeDocument index(IndexCommand cmd) {
        String hash = sha256(cmd.content());
        if (documents.existsBySha256(hash)) {
            throw new BusinessException("DOCUMENT_EXISTS", "Document déjà indexé : " + cmd.fileName());
        }
        long start = System.nanoTime();
        List<PageText> pages = extractor.extract(cmd.fileName(), cmd.content());
        List<TextChunk> chunks = chunking.chunk(pages);
        if (chunks.isEmpty()) {
            throw new IllegalArgumentException("Aucun texte exploitable dans " + cmd.fileName());
        }

        KnowledgeDocument doc = new KnowledgeDocument();
        doc.setTitle(cmd.title());
        doc.setDocType(cmd.docType());
        doc.setFileName(cmd.fileName());
        doc.setEquipmentModelId(cmd.equipmentModelId());
        doc.setSource(cmd.source());
        doc.setWorkOrderId(cmd.workOrderId());
        doc.setSha256(hash);
        doc.setPageCount((int) pages.stream().map(PageText::page).filter(Objects::nonNull).count());
        doc.setChunkCount(chunks.size());
        documents.saveAndFlush(doc);

        for (TextChunk chunk : chunks) {
            String contextual = cmd.title() + (chunk.section() == null ? "" : " - " + chunk.section()) + "\n" + chunk.content();
            vectorStore.saveChunk(doc.getId(), chunk, embeddings.embed(contextual));
        }
        log.info("Document indexé : {} ({} pages, {} segments, {} ms)", cmd.fileName(), doc.getPageCount(),
                chunks.size(), (System.nanoTime() - start) / 1_000_000L);
        return doc;
    }

    static String sha256(byte[] content) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(content));
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException(ex);
        }
    }
}

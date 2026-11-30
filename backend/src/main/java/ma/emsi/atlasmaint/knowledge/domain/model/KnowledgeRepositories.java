package ma.emsi.atlasmaint.knowledge.domain.model;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public final class KnowledgeRepositories {

    private KnowledgeRepositories() {
    }

    public interface KnowledgeDocumentRepository extends JpaRepository<KnowledgeDocument, Long> {
        boolean existsBySha256(String sha256);

        List<KnowledgeDocument> findAllByOrderByCreatedAtDesc();
    }

    public interface ChatHistoryRepository extends JpaRepository<ChatHistory, Long> {
        List<ChatHistory> findTop30ByUserIdOrderByCreatedAtDesc(Long userId);
    }
}

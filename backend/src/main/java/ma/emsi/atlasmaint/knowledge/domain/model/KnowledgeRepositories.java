package ma.emsi.atlasmaint.knowledge.domain.model;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public final class KnowledgeRepositories {

    private KnowledgeRepositories() {
    }

    public interface KnowledgeDocumentRepository extends JpaRepository<KnowledgeDocument, Long> {
        boolean existsBySha256(String sha256);

        List<KnowledgeDocument> findAllByOrderByCreatedAtDesc();
    }

    public interface ChatHistoryRepository extends JpaRepository<ChatHistory, Long> {
        List<ChatHistory> findByConversationIdOrderByCreatedAtAscIdAsc(Long conversationId);

        List<ChatHistory> findByStatusInOrderByCreatedAtAsc(Collection<ChatHistory.Status> statuses);

        long countByUserIdAndStatusIn(Long userId, Collection<ChatHistory.Status> statuses);

        Optional<ChatHistory> findByIdAndUserId(Long id, Long userId);
    }

    public interface ConversationRepository extends JpaRepository<Conversation, Long> {
        List<Conversation> findTop50ByUserIdOrderByUpdatedAtDesc(Long userId);

        Optional<Conversation> findByIdAndUserId(Long id, Long userId);

        @Query("select h.conversationId, count(h) from ChatHistory h where h.conversationId in :ids group by h.conversationId")
        List<Object[]> countMessages(Collection<Long> ids);
    }
}

package ma.emsi.atlasmaint.notification;

import java.time.Instant;
import java.util.LinkedHashSet;
import java.util.List;
import ma.emsi.atlasmaint.common.NotFoundException;
import ma.emsi.atlasmaint.realtime.SseHub;
import ma.emsi.atlasmaint.user.UserAccount;
import ma.emsi.atlasmaint.user.UserAccountRepository;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

@Service
public class NotificationService {

    public interface NotificationRepository extends JpaRepository<Notification, Long> {
        @Query("select n from Notification n where n.userId = :userId order by n.createdAt desc, n.id desc limit 50")
        List<Notification> findLatest(Long userId);

        long countByUserIdAndReadFalse(Long userId);

        @Modifying
        @Query("update Notification n set n.read = true where n.userId = :userId and n.read = false")
        int markAllRead(Long userId);
    }

    public record NotificationDto(Long id, String kind, String message, String link, boolean read, Instant createdAt) {
        static NotificationDto of(Notification n) {
            return new NotificationDto(n.getId(), n.getKind(), n.getMessage(), n.getLink(), n.isRead(), n.getCreatedAt());
        }
    }

    public record Inbox(long unread, List<NotificationDto> items) {
    }

    public static final String MANAGERS = "MAINTENANCE_MANAGER";

    private final NotificationRepository repository;
    private final UserAccountRepository users;
    private final SseHub hub;

    public NotificationService(NotificationRepository repository, UserAccountRepository users, SseHub hub) {
        this.repository = repository;
        this.users = users;
        this.hub = hub;
    }

    @Transactional
    public void toUser(Long userId, String kind, String message, String link) {
        push(repository.save(new Notification(userId, null, kind, message, link)));
    }

    /** Une notification par membre actif du rôle : chacun gère son propre état lu / non lu. */
    @Transactional
    public void toRole(String roleCode, String kind, String message, String link) {
        for (UserAccount u : users.findActiveByRole(roleCode)) {
            push(repository.save(new Notification(u.getId(), roleCode, kind, message, link)));
        }
    }

    /** Membres actifs des rôles, plus un utilisateur précis, sans doublon et sans l'acteur. */
    @Transactional
    public void toRolesExcept(String kind, String message, String link, Long exceptUserId, Long alsoUserId, String... roleCodes) {
        LinkedHashSet<Long> ids = new LinkedHashSet<>();
        for (String role : roleCodes) {
            for (UserAccount u : users.findActiveByRole(role)) {
                ids.add(u.getId());
            }
        }
        if (alsoUserId != null) {
            ids.add(alsoUserId);
        }
        ids.remove(exceptUserId);
        for (Long id : ids) {
            push(repository.save(new Notification(id, null, kind, message, link)));
        }
    }

    @Transactional(readOnly = true)
    public Inbox inbox(Long userId) {
        return new Inbox(repository.countByUserIdAndReadFalse(userId),
                repository.findLatest(userId).stream().map(NotificationDto::of).toList());
    }

    @Transactional
    public void markRead(Long id, Long userId) {
        Notification n = repository.findById(id)
                .filter(x -> x.getUserId().equals(userId))
                .orElseThrow(() -> NotFoundException.of("Notification", id));
        n.setRead(true);
    }

    @Transactional
    public int markAllRead(Long userId) {
        return repository.markAllRead(userId);
    }

    /** Envoi SSE après commit : le client ne reçoit jamais une notification annulée par un rollback. */
    private void push(Notification n) {
        NotificationDto dto = NotificationDto.of(n);
        Runnable send = () -> hub.send(n.getUserId(), "notification", dto);
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    send.run();
                }
            });
        } else {
            send.run();
        }
    }
}

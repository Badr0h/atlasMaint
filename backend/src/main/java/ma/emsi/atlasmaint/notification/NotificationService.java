package ma.emsi.atlasmaint.notification;

import java.util.Collection;
import java.util.List;
import ma.emsi.atlasmaint.user.Role;
import ma.emsi.atlasmaint.user.UserAccount;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class NotificationService {

    public interface NotificationRepository extends JpaRepository<Notification, Long> {
        @Query("""
                select n from Notification n
                where n.userId = :userId or n.roleCode in :roles
                order by n.createdAt desc
                limit 50
                """)
        List<Notification> findForUser(Long userId, Collection<String> roles);
    }

    public static final String MANAGERS = "MAINTENANCE_MANAGER";

    private final NotificationRepository repository;

    public NotificationService(NotificationRepository repository) {
        this.repository = repository;
    }

    @Transactional
    public void toUser(Long userId, String kind, String message) {
        repository.save(new Notification(userId, null, kind, message));
    }

    @Transactional
    public void toRole(String roleCode, String kind, String message) {
        repository.save(new Notification(null, roleCode, kind, message));
    }

    @Transactional(readOnly = true)
    public List<Notification> forUser(UserAccount user) {
        List<String> roles = user.getRoles().stream().map(Role::getCode).toList();
        return repository.findForUser(user.getId(), roles);
    }

    @Transactional
    public void markRead(Long id) {
        repository.findById(id).ifPresent(n -> n.setRead(true));
    }
}

package ma.emsi.atlasmaint.audit;

import java.util.List;
import ma.emsi.atlasmaint.security.CurrentUser;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuditService {

    public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {
        List<AuditLog> findTop200ByOrderByAtDesc();
    }

    private final AuditLogRepository repository;

    public AuditService(AuditLogRepository repository) {
        this.repository = repository;
    }

    @Transactional
    public void log(String action, String entityType, Long entityId, String details) {
        repository.save(new AuditLog(CurrentUser.email(), action, entityType, entityId, details));
    }

    /** Trace conservée même si la transaction appelante est annulée (ex. démarrage bloqué). */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void logIndependent(String action, String entityType, Long entityId, String details) {
        repository.save(new AuditLog(CurrentUser.email(), action, entityType, entityId, details));
    }

    @Transactional(readOnly = true)
    public List<AuditLog> latest() {
        return repository.findTop200ByOrderByAtDesc();
    }
}

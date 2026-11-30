package ma.emsi.atlasmaint.audit;

import java.util.List;
import ma.emsi.atlasmaint.security.Roles;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/audit")
public class AuditController {

    private final AuditService service;

    public AuditController(AuditService service) {
        this.service = service;
    }

    @GetMapping
    @PreAuthorize(Roles.MANAGE)
    public List<AuditLog> latest() {
        return service.latest();
    }
}

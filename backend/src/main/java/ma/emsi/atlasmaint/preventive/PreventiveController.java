package ma.emsi.atlasmaint.preventive;

import jakarta.validation.Valid;
import java.util.List;
import ma.emsi.atlasmaint.preventive.PreventiveService.PlanDto;
import ma.emsi.atlasmaint.preventive.PreventiveService.PlanRequest;
import ma.emsi.atlasmaint.security.Roles;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/preventive")
public class PreventiveController {

    private final PreventiveService service;

    public PreventiveController(PreventiveService service) {
        this.service = service;
    }

    @GetMapping("/plans")
    @PreAuthorize(Roles.FIELD)
    public List<PlanDto> plans() {
        return service.list();
    }

    @PostMapping("/plans")
    @PreAuthorize(Roles.MANAGE)
    @ResponseStatus(HttpStatus.CREATED)
    public PlanDto create(@Valid @RequestBody PlanRequest req) {
        return service.create(req);
    }

    @PatchMapping("/plans/{id}")
    @PreAuthorize(Roles.MANAGE)
    public PlanDto setActive(@PathVariable Long id, @RequestParam boolean active) {
        return service.setActive(id, active);
    }

    @PostMapping("/run")
    @PreAuthorize(Roles.MANAGE)
    public List<String> run() {
        return service.generateDueOrders();
    }
}

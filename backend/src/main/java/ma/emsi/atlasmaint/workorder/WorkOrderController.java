package ma.emsi.atlasmaint.workorder;

import jakarta.validation.Valid;
import java.util.List;
import ma.emsi.atlasmaint.redundancy.RedundancyGuardService.GuardEvaluation;
import ma.emsi.atlasmaint.security.Roles;
import ma.emsi.atlasmaint.workorder.WorkOrderDtos.OverrideRequest;
import ma.emsi.atlasmaint.workorder.WorkOrderDtos.AssignRequest;
import ma.emsi.atlasmaint.workorder.WorkOrderDtos.CloseRequest;
import ma.emsi.atlasmaint.workorder.WorkOrderDtos.CreateRequest;
import ma.emsi.atlasmaint.workorder.WorkOrderDtos.FailureCodeDto;
import ma.emsi.atlasmaint.workorder.WorkOrderDtos.StartRequest;
import ma.emsi.atlasmaint.workorder.WorkOrderDtos.TechnicianDto;
import ma.emsi.atlasmaint.workorder.WorkOrderDtos.WorkOrderDetail;
import ma.emsi.atlasmaint.workorder.WorkOrderDtos.WorkOrderDto;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class WorkOrderController {

    private final WorkOrderService service;

    public WorkOrderController(WorkOrderService service) {
        this.service = service;
    }

    @GetMapping("/work-orders")
    @PreAuthorize(Roles.FIELD)
    public List<WorkOrderDto> list(@RequestParam(defaultValue = "false") boolean mine) {
        return service.list(mine);
    }

    @GetMapping("/work-orders/{id}")
    @PreAuthorize(Roles.FIELD)
    public WorkOrderDetail detail(@PathVariable Long id) {
        return service.detail(id);
    }

    @PostMapping("/work-orders")
    @PreAuthorize(Roles.FIELD)
    @ResponseStatus(HttpStatus.CREATED)
    public WorkOrderDto create(@Valid @RequestBody CreateRequest req) {
        return service.create(req);
    }

    @PostMapping("/work-orders/{id}/assign")
    @PreAuthorize(Roles.MANAGE)
    public WorkOrderDto assign(@PathVariable Long id, @Valid @RequestBody AssignRequest req) {
        return service.assign(id, req.assigneeId());
    }

    @PostMapping("/work-orders/{id}/start")
    @PreAuthorize(Roles.FIELD)
    public WorkOrderDto start(@PathVariable Long id, @RequestBody(required = false) StartRequest req) {
        return service.start(id, req != null && Boolean.TRUE.equals(req.confirmWarning()));
    }

    @GetMapping("/work-orders/{id}/guard")
    @PreAuthorize(Roles.FIELD)
    public GuardEvaluation guard(@PathVariable Long id) {
        return service.guard(id);
    }

    @PostMapping("/work-orders/{id}/override")
    @PreAuthorize(Roles.MANAGER_ONLY)
    public WorkOrderDto override(@PathVariable Long id, @Valid @RequestBody OverrideRequest req) {
        return service.overrideAndStart(id, req.justification());
    }

    @PostMapping("/work-orders/{id}/close")
    @PreAuthorize(Roles.FIELD)
    public WorkOrderDetail close(@PathVariable Long id, @Valid @RequestBody CloseRequest req) {
        return service.close(id, req);
    }

    @PostMapping("/work-orders/{id}/cancel")
    @PreAuthorize(Roles.MANAGE)
    public WorkOrderDto cancel(@PathVariable Long id, @RequestParam(required = false) String reason) {
        return service.cancel(id, reason);
    }

    @GetMapping("/failure-codes")
    @PreAuthorize(Roles.FIELD)
    public List<FailureCodeDto> failureCodes() {
        return service.failureCodes();
    }

    @GetMapping("/technicians")
    @PreAuthorize(Roles.FIELD)
    public List<TechnicianDto> technicians() {
        return service.technicians();
    }
}

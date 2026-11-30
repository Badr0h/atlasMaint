package ma.emsi.atlasmaint.redundancy;

import java.time.Instant;
import java.util.List;
import ma.emsi.atlasmaint.redundancy.RedundancyGuardService.GroupState;
import ma.emsi.atlasmaint.redundancy.RedundancyRepositories.RedundancyOverrideRepository;
import ma.emsi.atlasmaint.security.Roles;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/redundancy")
public class RedundancyController {

    public record OverrideDto(
            Long id, String workOrderReference, String equipmentCode, String managerName,
            String justification, String verdict, Instant createdAt
    ) {
    }

    private final RedundancyGuardService guard;
    private final RedundancyOverrideRepository overrides;

    public RedundancyController(RedundancyGuardService guard, RedundancyOverrideRepository overrides) {
        this.guard = guard;
        this.overrides = overrides;
    }

    @GetMapping("/groups")
    public List<GroupState> groups() {
        return guard.groupStates();
    }

    @GetMapping("/overrides")
    @PreAuthorize(Roles.MANAGE)
    @Transactional(readOnly = true)
    public List<OverrideDto> overrides() {
        return overrides.findAllByOrderByCreatedAtDesc().stream()
                .map(o -> new OverrideDto(o.getId(), o.getWorkOrder().getReference(),
                        o.getWorkOrder().getEquipment().getCode(), o.getManager().getFullName(),
                        o.getJustification(), o.getVerdict(), o.getCreatedAt()))
                .toList();
    }
}

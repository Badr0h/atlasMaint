package ma.emsi.atlasmaint.redundancy;

import java.time.Instant;
import java.util.Optional;
import ma.emsi.atlasmaint.asset.AssetRepositories.RedundancyGroupRepository;
import ma.emsi.atlasmaint.asset.RedundancyGroup;
import ma.emsi.atlasmaint.common.DomainEvents.EquipmentAvailabilityChanged;
import ma.emsi.atlasmaint.notification.NotificationService;
import ma.emsi.atlasmaint.redundancy.RedundancyRepositories.RedundancyPeriodRepository;
import ma.emsi.atlasmaint.redundancy.RedundancyRule.Verdict;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Historise les changements d'état des groupes : source du KPI « heures en redondance dégradée ».
 */
@Component
public class RedundancyStateTracker {

    private final RedundancyGuardService guard;
    private final RedundancyGroupRepository groups;
    private final RedundancyPeriodRepository periods;
    private final NotificationService notifications;

    public RedundancyStateTracker(
            RedundancyGuardService guard,
            RedundancyGroupRepository groups,
            RedundancyPeriodRepository periods,
            NotificationService notifications
    ) {
        this.guard = guard;
        this.groups = groups;
        this.periods = periods;
        this.notifications = notifications;
    }

    @EventListener
    public void onAvailabilityChanged(EquipmentAvailabilityChanged event) {
        refresh(event.groupId());
    }

    @EventListener(ApplicationReadyEvent.class)
    @Order(0)
    @Transactional
    public void initialize() {
        groups.findAll().forEach(g -> refresh(g.getId()));
    }

    @Transactional
    public void refresh(Long groupId) {
        Verdict state = guard.currentState(groupId);
        Optional<RedundancyPeriod> open = periods.findFirstByGroupIdAndEndedAtIsNullOrderByStartedAtDesc(groupId);
        if (open.isPresent() && open.get().getState() == state) {
            return;
        }
        Instant now = Instant.now();
        open.ifPresent(p -> p.setEndedAt(now));
        periods.save(new RedundancyPeriod(groupId, state, now));
        if (open.isPresent() && state != Verdict.VERT) {
            String code = groups.findById(groupId).map(RedundancyGroup::getCode).orElse("#" + groupId);
            notifications.toRole(NotificationService.MANAGERS, "REDUNDANCY_" + state,
                    "Groupe " + code + " passé en " + state + " (était " + open.get().getState() + ")",
                    "/patrimoine?group=" + code);
        }
    }
}

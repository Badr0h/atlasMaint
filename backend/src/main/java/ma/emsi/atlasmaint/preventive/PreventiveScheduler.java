package ma.emsi.atlasmaint.preventive;

import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.core.annotation.Order;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class PreventiveScheduler {

    private final PreventiveService service;

    public PreventiveScheduler(PreventiveService service) {
        this.service = service;
    }

    @Scheduled(cron = "${atlasmaint.preventive.cron:0 0 6 * * *}")
    public void daily() {
        service.generateDueOrders();
    }

    @EventListener(ApplicationReadyEvent.class)
    @Order(10)
    public void onStartup() {
        service.generateDueOrders();
    }
}

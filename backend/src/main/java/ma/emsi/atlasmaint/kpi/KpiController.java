package ma.emsi.atlasmaint.kpi;

import java.time.LocalDate;
import ma.emsi.atlasmaint.common.BusinessException;
import ma.emsi.atlasmaint.kpi.KpiService.KpiReport;
import ma.emsi.atlasmaint.security.Roles;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/kpis")
public class KpiController {

    private final KpiService service;

    public KpiController(KpiService service) {
        this.service = service;
    }

    /** Par défaut : les 6 derniers mois civils, mois en cours inclus (CDC §6). */
    @GetMapping
    @PreAuthorize(Roles.DASHBOARD)
    public KpiReport report(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to
    ) {
        LocalDate end = to == null ? LocalDate.now() : to;
        LocalDate start = from == null ? end.withDayOfMonth(1).minusMonths(5) : from;
        if (start.isAfter(end)) {
            throw new BusinessException("INVALID_PERIOD", "La date de début doit précéder la date de fin");
        }
        return service.report(start, end);
    }
}

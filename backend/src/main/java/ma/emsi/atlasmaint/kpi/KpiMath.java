package ma.emsi.atlasmaint.kpi;

/**
 * Formules des indicateurs (CDC §6), isolées pour être testées.
 * MTBF = temps de bon fonctionnement / nombre de pannes ; MTTR = temps d'arrêt / nombre de pannes ;
 * disponibilité = 1 - temps d'arrêt / temps calendaire.
 */
public final class KpiMath {

    private KpiMath() {
    }

    public static Double mtbf(double calendarHours, double downtimeHours, int failures) {
        return failures == 0 ? null : round(Math.max(0, calendarHours - downtimeHours) / failures, 1);
    }

    public static Double mttr(double downtimeHours, int failures) {
        return failures == 0 ? null : round(downtimeHours / failures, 1);
    }

    public static double availabilityPct(double calendarHours, double downtimeHours) {
        if (calendarHours <= 0) {
            return 100;
        }
        return round(100 * (1 - Math.min(downtimeHours, calendarHours) / calendarHours), 3);
    }

    public static double ratioPct(int part, int total) {
        return total == 0 ? 0 : round(100.0 * part / total, 1);
    }

    public static double round(double v, int digits) {
        double f = Math.pow(10, digits);
        return Math.round(v * f) / f;
    }
}

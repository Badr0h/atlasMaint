package ma.emsi.atlasmaint.redundancy;

/**
 * Règle unique du garde-fou (CDC FA9) : disponibles après arrêt comparés au nombre nécessaire N.
 */
public final class RedundancyRule {

    public enum Verdict { VERT, ORANGE, ROUGE }

    public enum Decision { ALLOW, NEEDS_CONFIRMATION, BLOCKED }

    private RedundancyRule() {
    }

    public static Verdict verdict(int availableAfter, int requiredCount) {
        if (availableAfter > requiredCount) {
            return Verdict.VERT;
        }
        if (availableAfter == requiredCount) {
            return Verdict.ORANGE;
        }
        return Verdict.ROUGE;
    }

    /**
     * ORANGE : démarrage autorisé après avertissement explicite.
     * ROUGE : bloqué, sauf dérogation motivée du responsable maintenance.
     */
    public static Decision decide(Verdict verdict, boolean warningConfirmed, boolean overrideGranted) {
        return switch (verdict) {
            case VERT -> Decision.ALLOW;
            case ORANGE -> warningConfirmed || overrideGranted ? Decision.ALLOW : Decision.NEEDS_CONFIRMATION;
            case ROUGE -> overrideGranted ? Decision.ALLOW : Decision.BLOCKED;
        };
    }
}

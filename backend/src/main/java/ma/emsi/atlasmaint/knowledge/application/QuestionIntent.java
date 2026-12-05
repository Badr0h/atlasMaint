package ma.emsi.atlasmaint.knowledge.application;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Repère dans une question les entités et les sujets qui se répondent avec la base,
 * pas avec la documentation. Volontairement strict : « combien de filtres » reste une question documentaire.
 */
public final class QuestionIntent {

    public enum Kind {
        EQUIPMENT, GROUP, WORK_ORDER, PART, OPEN_ORDERS, OVERDUE, STOCK, KPI, PREVENTIVE
    }

    public record Hit(Kind kind, String ref) {
    }

    private static final Pattern EQUIPMENT = Pattern.compile("\\b(CRAH-\\d{2}|UPS-[AB]\\d|GE-\\d{2}|CHL-\\d{2})\\b");
    private static final Pattern GROUP = Pattern.compile("\\b(CRAH-SI[12]|UPS-2N|GE-N1|CHL-N1)\\b");
    private static final Pattern WORK_ORDER = Pattern.compile("\\b(OT-\\d{4}-\\d+)\\b");
    private static final Pattern PART = Pattern.compile(
            "\\b(FIL-CRV-G4|VENT-EC-CRV|SONDE-T-CRV|BATT-SYPX|MOD-PWR-SYPX|FILT-HUILE-C32|BATT-DEM-C32|COURROIE-30XA)\\b");

    private QuestionIntent() {
    }

    public static List<Hit> detect(String question) {
        String raw = question.toUpperCase(Locale.ROOT);
        String n = QuestionNormalizer.normalize(question);
        Set<Hit> hits = new LinkedHashSet<>();
        collect(raw, EQUIPMENT, Kind.EQUIPMENT, hits);
        collect(raw, GROUP, Kind.GROUP, hits);
        collect(raw, WORK_ORDER, Kind.WORK_ORDER, hits);
        collect(raw, PART, Kind.PART, hits);
        if (n.contains("en retard")) {
            hits.add(new Hit(Kind.OVERDUE, null));
        }
        if (n.contains("stock") || n.contains("sous le seuil") || n.contains("reapprovision") || n.contains("piece de rechange")) {
            hits.add(new Hit(Kind.STOCK, null));
        }
        if (n.contains("mtbf") || n.contains("mttr") || n.contains("disponibilite") || n.contains("tableau de bord")
                || n.contains("indicateur")) {
            hits.add(new Hit(Kind.KPI, null));
        }
        if (n.contains("preventif") || n.contains("echeance")) {
            hits.add(new Hit(Kind.PREVENTIVE, null));
        }
        if (n.contains("ordre de travail") || n.contains("ot ouvert") || n.contains("mes ot") || n.contains("en cours")) {
            hits.add(new Hit(Kind.OPEN_ORDERS, null));
        }
        if (n.contains("redondance") && hits.stream().noneMatch(h -> h.kind() == Kind.GROUP)) {
            hits.add(new Hit(Kind.GROUP, null));
        }
        return List.copyOf(hits);
    }

    private static void collect(String raw, Pattern pattern, Kind kind, Set<Hit> hits) {
        Matcher m = pattern.matcher(raw);
        while (m.find()) {
            hits.add(new Hit(kind, m.group(1)));
        }
    }

    /** Vrai dès qu'une réponse figée serait fausse demain. */
    public static boolean needsLiveData(List<Hit> hits) {
        return !hits.isEmpty();
    }
}

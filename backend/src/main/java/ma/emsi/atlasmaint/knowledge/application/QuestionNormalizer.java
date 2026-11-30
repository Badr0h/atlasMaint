package ma.emsi.atlasmaint.knowledge.application;

import java.text.Normalizer;
import java.util.Locale;

/** Clé du cache exact : casse, accents, ponctuation et espaces multiples sont ignorés. */
public final class QuestionNormalizer {

    private QuestionNormalizer() {
    }

    public static String normalize(String question) {
        String noAccents = Normalizer.normalize(question, Normalizer.Form.NFD).replaceAll("\\p{M}+", "");
        return noAccents.toLowerCase(Locale.ROOT)
                .replaceAll("[^\\p{L}\\p{N}]+", " ")
                .strip();
    }
}

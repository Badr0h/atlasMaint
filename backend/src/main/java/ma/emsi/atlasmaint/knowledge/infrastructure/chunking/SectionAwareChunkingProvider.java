package ma.emsi.atlasmaint.knowledge.infrastructure.chunking;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;
import ma.emsi.atlasmaint.knowledge.domain.model.PageText;
import ma.emsi.atlasmaint.knowledge.domain.model.TextChunk;
import ma.emsi.atlasmaint.knowledge.domain.port.ChunkingProviderPort;
import org.springframework.stereotype.Component;

/**
 * Découpage porté d'EIA-SmartFix (IntelligentChunkingProvider) : sections détectées par leurs titres,
 * puis phrases regroupées avec chevauchement. Ne franchit jamais une frontière de page,
 * pour que chaque segment cite une page unique.
 */
@Component
public class SectionAwareChunkingProvider implements ChunkingProviderPort {

    static final int MAX_CHUNK_SIZE = 900;
    static final int MIN_CHUNK_SIZE = 60;
    static final int OVERLAP_SIZE = 150;

    private static final Pattern HEADING = Pattern.compile(
            "^(\\d+(\\.\\d+)*\\.?\\s+\\S.{3,90}|[A-ZÉÈÀÂÎÔÛÇ][A-ZÉÈÀÂÎÔÛÇ0-9 '\\-/()]{4,90}|(Procédure|Étape|Diagnostic|Sécurité|Symptômes|Cause|Actions?)\\b.{0,80}:?)$");

    @Override
    public List<TextChunk> chunk(List<PageText> pages) {
        List<TextChunk> chunks = new ArrayList<>();
        String section = null;
        for (PageText page : pages) {
            if (page.text() == null || page.text().isBlank()) {
                continue;
            }
            StringBuilder current = new StringBuilder();
            for (String raw : page.text().split("\\R")) {
                String line = raw.strip();
                if (line.isEmpty()) {
                    continue;
                }
                if (HEADING.matcher(line).matches()) {
                    flush(chunks, current, page.page(), section);
                    section = line.length() > 250 ? line.substring(0, 250) : line;
                    current.append(line).append('\n');
                    continue;
                }
                current.append(line).append('\n');
                if (current.length() > MAX_CHUNK_SIZE) {
                    splitBySentences(chunks, current, page.page(), section);
                }
            }
            flush(chunks, current, page.page(), section);
        }
        return chunks;
    }

    private void splitBySentences(List<TextChunk> chunks, StringBuilder current, Integer page, String section) {
        String[] sentences = current.toString().split("(?<=[.!?;:])\\s+");
        StringBuilder chunk = new StringBuilder();
        for (String sentence : sentences) {
            if (chunk.length() + sentence.length() > MAX_CHUNK_SIZE && chunk.length() > MIN_CHUNK_SIZE) {
                String content = chunk.toString().strip();
                add(chunks, content, page, section);
                String overlap = tail(content);
                chunk = new StringBuilder(overlap.isEmpty() ? "" : overlap + " ");
            }
            chunk.append(sentence).append(' ');
        }
        current.setLength(0);
        current.append(chunk);
    }

    private void flush(List<TextChunk> chunks, StringBuilder current, Integer page, String section) {
        String content = current.toString().strip();
        if (content.length() >= MIN_CHUNK_SIZE) {
            add(chunks, content, page, section);
        } else if (!content.isEmpty() && !chunks.isEmpty() && same(chunks.getLast(), page)) {
            TextChunk last = chunks.removeLast();
            chunks.add(new TextChunk(last.index(), last.page(), last.section(), last.content() + "\n" + content));
        }
        current.setLength(0);
    }

    private static boolean same(TextChunk chunk, Integer page) {
        return chunk.page() == null ? page == null : chunk.page().equals(page);
    }

    private static void add(List<TextChunk> chunks, String content, Integer page, String section) {
        chunks.add(new TextChunk(chunks.size(), page, section, content));
    }

    private static String tail(String text) {
        if (text.length() <= OVERLAP_SIZE) {
            return "";
        }
        String[] sentences = text.split("(?<=[.!?])\\s+");
        StringBuilder overlap = new StringBuilder();
        for (int i = sentences.length - 1; i >= 0; i--) {
            if (overlap.length() + sentences[i].length() > OVERLAP_SIZE) {
                break;
            }
            overlap.insert(0, sentences[i] + " ");
        }
        return overlap.toString().strip();
    }
}

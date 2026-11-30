package ma.emsi.atlasmaint.knowledge.domain.port;

import java.util.List;
import ma.emsi.atlasmaint.knowledge.domain.model.PageText;
import ma.emsi.atlasmaint.knowledge.domain.model.TextChunk;

public interface ChunkingProviderPort {

    List<TextChunk> chunk(List<PageText> pages);
}

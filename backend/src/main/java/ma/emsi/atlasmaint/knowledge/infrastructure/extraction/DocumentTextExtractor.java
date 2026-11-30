package ma.emsi.atlasmaint.knowledge.infrastructure.extraction;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import ma.emsi.atlasmaint.knowledge.domain.model.PageText;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.apache.poi.xwpf.usermodel.XWPFParagraph;
import org.apache.poi.xwpf.usermodel.XWPFTable;
import org.springframework.stereotype.Component;

/**
 * Extraction texte : PDF page par page (PDFBox), DOCX en un bloc (POI), TXT/MD tels quels.
 */
@Component
public class DocumentTextExtractor {

    public List<PageText> extract(String fileName, byte[] content) {
        String name = fileName.toLowerCase(Locale.ROOT);
        try {
            if (name.endsWith(".pdf")) {
                return pdf(content);
            }
            if (name.endsWith(".docx")) {
                return List.of(new PageText(null, docx(content)));
            }
            if (name.endsWith(".txt") || name.endsWith(".md")) {
                return List.of(new PageText(null, new String(content, StandardCharsets.UTF_8)));
            }
        } catch (IOException ex) {
            throw new IllegalArgumentException("Lecture impossible de " + fileName + " : " + ex.getMessage(), ex);
        }
        throw new IllegalArgumentException("Format non supporté (PDF, DOCX, TXT, MD) : " + fileName);
    }

    private List<PageText> pdf(byte[] content) throws IOException {
        List<PageText> pages = new ArrayList<>();
        try (PDDocument doc = Loader.loadPDF(content)) {
            PDFTextStripper stripper = new PDFTextStripper();
            stripper.setSortByPosition(true);
            for (int p = 1; p <= doc.getNumberOfPages(); p++) {
                stripper.setStartPage(p);
                stripper.setEndPage(p);
                pages.add(new PageText(p, stripper.getText(doc)));
            }
        }
        return pages;
    }

    private String docx(byte[] content) throws IOException {
        StringBuilder sb = new StringBuilder();
        try (XWPFDocument doc = new XWPFDocument(new ByteArrayInputStream(content))) {
            for (var element : doc.getBodyElements()) {
                if (element instanceof XWPFParagraph p) {
                    sb.append(p.getText()).append('\n');
                } else if (element instanceof XWPFTable t) {
                    t.getRows().forEach(row -> {
                        row.getTableCells().forEach(cell -> sb.append(cell.getText()).append(" | "));
                        sb.append('\n');
                    });
                }
            }
        }
        return sb.toString();
    }
}

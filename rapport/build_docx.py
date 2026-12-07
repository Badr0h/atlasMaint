# -*- coding: utf-8 -*-
"""Génère Rapport_PFA_AtlasMaint.docx à partir du Markdown + figures UML."""
from __future__ import annotations

import re
from pathlib import Path

from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_LINE_SPACING
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Inches, Pt, RGBColor

ROOT = Path(__file__).resolve().parents[1]
MD_PATH = Path(__file__).resolve().parent / "Rapport_PFA_AtlasMaint.md"
OUT_PATH = Path(__file__).resolve().parent / "Rapport_PFA_AtlasMaint.docx"
PNG = ROOT / "conception" / "png"
FIG = Path(__file__).resolve().parent / "figures"

# Figures à injecter juste après le paragraphe qui contient la légende
FIGURE_MAP = {
    "Figure 1": FIG / "fig01_gantt.png",
    "Figure 2": PNG / "UC01_Global.png",
    "Figure 3": PNG / "UC02_ModuleA_GMAO.png",
    "Figure 4": PNG / "UC03_ModuleB_RAG.png",
    "Figure 5": PNG / "UC04_ModuleC_BI.png",
    "Figure 6": PNG / "ACT_01_CycleOT_Redondance.png",
    "Figure 7": PNG / "ACT_02_PipelineRAG.png",
    "Figure 8": PNG / "CL01_Domaine.png",
    "Figure 9": PNG / "CL02_Packages.png",
    "Figure 10": FIG / "fig10_architecture.png",
    "Figure 11": FIG / "fig11_accueil_technicien.png",
    "Figure 12": FIG / "fig_ordres_travail.png",
}

BODY_FONT = "Times New Roman"
TITLE_FONT = "Times New Roman"


def set_run_font(run, size=12, bold=False, italic=False, color=None):
    run.font.name = BODY_FONT
    run._element.rPr.rFonts.set(qn("w:eastAsia"), BODY_FONT)
    run.font.size = Pt(size)
    run.bold = bold
    run.italic = italic
    if color is not None:
        run.font.color.rgb = color


def set_paragraph_format(p, *, align=WD_ALIGN_PARAGRAPH.JUSTIFY, space_after=8, space_before=0, first_line=True):
    pf = p.paragraph_format
    pf.alignment = align
    pf.space_after = Pt(space_after)
    pf.space_before = Pt(space_before)
    pf.line_spacing_rule = WD_LINE_SPACING.ONE_POINT_FIVE
    if first_line and align == WD_ALIGN_PARAGRAPH.JUSTIFY:
        pf.first_line_indent = Cm(0.75)
    else:
        pf.first_line_indent = Cm(0)


def add_page_break(doc: Document):
    doc.add_page_break()


def add_horizontal_line(paragraph):
    p = paragraph._p
    pPr = p.get_or_add_pPr()
    pBdr = OxmlElement("w:pBdr")
    bottom = OxmlElement("w:bottom")
    bottom.set(qn("w:val"), "single")
    bottom.set(qn("w:sz"), "12")
    bottom.set(qn("w:space"), "1")
    bottom.set(qn("w:color"), "1D5C5A")
    pBdr.append(bottom)
    pPr.append(pBdr)


def add_styled_paragraph(doc, text, *, size=12, bold=False, italic=False, align=WD_ALIGN_PARAGRAPH.JUSTIFY, first_line=True, space_after=8):
    p = doc.add_paragraph()
    set_paragraph_format(p, align=align, space_after=space_after, first_line=first_line)
    # Inline bold **...**
    parts = re.split(r"(\*\*[^*]+\*\*|\*[^*]+\*)", text)
    for part in parts:
        if not part:
            continue
        if part.startswith("**") and part.endswith("**"):
            run = p.add_run(part[2:-2])
            set_run_font(run, size=size, bold=True)
        elif part.startswith("*") and part.endswith("*") and not part.startswith("**"):
            run = p.add_run(part[1:-1])
            set_run_font(run, size=size, italic=True)
        else:
            run = p.add_run(part)
            set_run_font(run, size=size, bold=bold, italic=italic)
    return p


def add_heading_custom(doc, text, level: int):
    sizes = {0: 22, 1: 16, 2: 14, 3: 13, 4: 12}
    p = doc.add_paragraph()
    align = WD_ALIGN_PARAGRAPH.CENTER if level <= 1 else WD_ALIGN_PARAGRAPH.LEFT
    set_paragraph_format(p, align=align, space_before=14 if level <= 2 else 8, space_after=10, first_line=False)
    run = p.add_run(text)
    set_run_font(run, size=sizes.get(level, 12), bold=True, color=RGBColor(0x1D, 0x5C, 0x5A) if level <= 2 else None)
    if level == 0:
        add_horizontal_line(p)
    return p


def add_image(doc, path: Path, width_inches=5.8, caption: str | None = None):
    if not path.exists():
        add_styled_paragraph(doc, f"[Figure manquante : {path.name}]", italic=True, first_line=False, align=WD_ALIGN_PARAGRAPH.CENTER)
        return
    p = doc.add_paragraph()
    set_paragraph_format(p, align=WD_ALIGN_PARAGRAPH.CENTER, first_line=False, space_after=4)
    run = p.add_run()
    run.add_picture(str(path), width=Inches(width_inches))
    if caption:
        cap = doc.add_paragraph()
        set_paragraph_format(cap, align=WD_ALIGN_PARAGRAPH.CENTER, first_line=False, space_after=12)
        r = cap.add_run(caption)
        set_run_font(r, size=10, italic=True)


def add_table(doc, headers: list[str], rows: list[list[str]]):
    table = doc.add_table(rows=1 + len(rows), cols=len(headers))
    table.style = "Table Grid"
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    hdr = table.rows[0].cells
    for i, h in enumerate(headers):
        hdr[i].text = ""
        p = hdr[i].paragraphs[0]
        set_paragraph_format(p, align=WD_ALIGN_PARAGRAPH.CENTER, first_line=False, space_after=2)
        r = p.add_run(h)
        set_run_font(r, size=10, bold=True, color=RGBColor(0xFF, 0xFF, 0xFF))
        shading = OxmlElement("w:shd")
        shading.set(qn("w:fill"), "1D5C5A")
        shading.set(qn("w:val"), "clear")
        hdr[i]._tePr = hdr[i]._tc.get_or_add_tcPr()
        hdr[i]._tc.get_or_add_tcPr().append(shading)
    for ri, row in enumerate(rows):
        for ci, val in enumerate(row):
            cell = table.rows[ri + 1].cells[ci]
            cell.text = ""
            p = cell.paragraphs[0]
            set_paragraph_format(p, align=WD_ALIGN_PARAGRAPH.LEFT, first_line=False, space_after=2)
            r = p.add_run(val)
            set_run_font(r, size=10)
    doc.add_paragraph()


def parse_md_table(lines: list[str], start: int) -> tuple[list[str], list[list[str]], int]:
    headers = [c.strip() for c in lines[start].strip("|").split("|")]
    i = start + 2  # skip separator
    rows = []
    while i < len(lines) and lines[i].strip().startswith("|"):
        rows.append([c.strip() for c in lines[i].strip("|").split("|")])
        i += 1
    return headers, rows, i


def strip_md_links(text: str) -> str:
    text = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", text)
    text = text.replace("`", "")
    return text


def build_cover(doc: Document):
    for _ in range(2):
        doc.add_paragraph()
    for line, size, bold in [
        ("Royaume du Maroc", 12, False),
        ("École Marocaine des Sciences de l’Ingénieur — EMSI", 12, True),
    ]:
        p = doc.add_paragraph()
        set_paragraph_format(p, align=WD_ALIGN_PARAGRAPH.CENTER, first_line=False, space_after=4)
        r = p.add_run(line)
        set_run_font(r, size=size, bold=bold)

    doc.add_paragraph()
    line_p = doc.add_paragraph()
    set_paragraph_format(line_p, align=WD_ALIGN_PARAGRAPH.CENTER, first_line=False)
    add_horizontal_line(line_p)

    p = doc.add_paragraph()
    set_paragraph_format(p, align=WD_ALIGN_PARAGRAPH.CENTER, first_line=False, space_before=18, space_after=6)
    r = p.add_run("Projet de Fin d’Année")
    set_run_font(r, size=14, bold=True, color=RGBColor(0x1D, 0x5C, 0x5A))

    p = doc.add_paragraph()
    set_paragraph_format(p, align=WD_ALIGN_PARAGRAPH.CENTER, first_line=False, space_before=12, space_after=6)
    r = p.add_run("AtlasMaint")
    set_run_font(r, size=28, bold=True, color=RGBColor(0x1E, 0x26, 0x28))

    for line in [
        "GMAO intelligente pour data center",
        "Garde-fou de redondance · Assistant RAG local · Pilotage décisionnel",
    ]:
        p = doc.add_paragraph()
        set_paragraph_format(p, align=WD_ALIGN_PARAGRAPH.CENTER, first_line=False, space_after=4)
        r = p.add_run(line)
        set_run_font(r, size=12, italic=True)

    doc.add_paragraph()
    meta = [
        ("Réalisé par", "Salaheddine Merchich\nBadreddine Oussaih"),
        ("Filière", "Ingénierie Informatique"),
        ("Encadrante", "Mme Ounacer Soumia"),
        ("Année universitaire", "2026 – 2027"),
        ("Cas d’étude", "AtlasDC — data center Tier III (Casablanca), données fictives"),
    ]
    for label, value in meta:
        p = doc.add_paragraph()
        set_paragraph_format(p, align=WD_ALIGN_PARAGRAPH.CENTER, first_line=False, space_after=2)
        r = p.add_run(label)
        set_run_font(r, size=11, bold=True, color=RGBColor(0x1D, 0x5C, 0x5A))
        for part in value.split("\n"):
            p2 = doc.add_paragraph()
            set_paragraph_format(p2, align=WD_ALIGN_PARAGRAPH.CENTER, first_line=False, space_after=2)
            r2 = p2.add_run(part)
            set_run_font(r2, size=12)

    add_page_break(doc)


def convert_body(doc: Document, md_text: str):
    # Skip until after cover page content in MD — we already built cover.
    # Start from DÉDICACES
    lines = md_text.splitlines()

    # Find start at DÉDICACES
    start = 0
    for i, line in enumerate(lines):
        if line.strip() == "# DÉDICACES":
            start = i
            break

    i = start
    in_code = False
    code_buf: list[str] = []
    skip_cover_duplicate = False

    while i < len(lines):
        line = lines[i]
        raw = line.rstrip()
        stripped = raw.strip()

        # page breaks
        if "page-break-after" in stripped:
            add_page_break(doc)
            i += 1
            continue

        # code fences
        if stripped.startswith("```"):
            if not in_code:
                in_code = True
                code_buf = []
            else:
                in_code = False
                p = doc.add_paragraph()
                set_paragraph_format(p, align=WD_ALIGN_PARAGRAPH.LEFT, first_line=False, space_after=10)
                # light shading via mono run
                r = p.add_run("\n".join(code_buf))
                set_run_font(r, size=9)
                r.font.name = "Consolas"
                r._element.rPr.rFonts.set(qn("w:eastAsia"), "Consolas")
            i += 1
            continue
        if in_code:
            code_buf.append(raw)
            i += 1
            continue

        if not stripped or stripped == "---":
            i += 1
            continue

        # Skip the very first title block duplicate already handled — only before dedicaces we skipped
        # Tables
        if stripped.startswith("|") and i + 1 < len(lines) and re.match(r"^\|?\s*-+", lines[i + 1].strip()):
            headers, rows, ni = parse_md_table(lines, i)
            # clean backticks
            headers = [strip_md_links(h) for h in headers]
            rows = [[strip_md_links(c) for c in row] for row in rows]
            add_table(doc, headers, rows)
            i = ni
            continue

        # Headings
        if stripped.startswith("#"):
            m = re.match(r"^(#{1,4})\s+(.*)$", stripped)
            if m:
                level = len(m.group(1))
                text = strip_md_links(m.group(2))
                # Map # -> 0 chapter title style, ## -> 1, etc.
                add_heading_custom(doc, text, level - 1 if level > 0 else 0)
                i += 1
                continue

        # List items
        if re.match(r"^[-*]\s+", stripped) or re.match(r"^\d+\.\s+", stripped):
            text = strip_md_links(re.sub(r"^[-*]\s+", "", stripped))
            text = re.sub(r"^\d+\.\s+", "", text)
            p = doc.add_paragraph(style="List Bullet" if stripped[0] in "-*" else "List Number")
            # reset runs
            p.clear()
            set_paragraph_format(p, align=WD_ALIGN_PARAGRAPH.JUSTIFY, first_line=False, space_after=4)
            parts = re.split(r"(\*\*[^*]+\*\*)", text)
            for part in parts:
                if part.startswith("**") and part.endswith("**"):
                    r = p.add_run(part[2:-2])
                    set_run_font(r, size=12, bold=True)
                else:
                    r = p.add_run(part)
                    set_run_font(r, size=12)
            i += 1
            continue

        # Normal paragraph
        text = strip_md_links(stripped)
        # Roman page markers like *i* alone
        if re.fullmatch(r"\*[ivx]+\*", stripped):
            add_styled_paragraph(doc, stripped[1:-1], italic=True, align=WD_ALIGN_PARAGRAPH.CENTER, first_line=False, size=11)
            i += 1
            continue

        p = add_styled_paragraph(doc, text)

        # Inject figures after legend paragraphs
        for key, img in FIGURE_MAP.items():
            if key in text and text.startswith("**Figure") or (key in text and "Figure" in text[:20]):
                add_image(doc, img, width_inches=5.6, caption=None)
                break
            if text.startswith(f"**{key}") or text.startswith(key):
                add_image(doc, img, width_inches=5.6)
                break
        # Also match "**Figure 2 — ..."
        mfig = re.match(r"\*\*(Figure \d+)", text) or re.match(r"(Figure \d+)", text)
        if mfig:
            key = mfig.group(1)
            if key in FIGURE_MAP:
                # already handled above potentially — ensure once
                pass

        i += 1


def inject_figures_pass(doc: Document):
    """Second approach: walk paragraphs and insert images after figure captions."""
    # python-docx doesn't make insert-after easy while iterating; we inject during convert.
    pass


def setup_document() -> Document:
    doc = Document()
    section = doc.sections[0]
    section.top_margin = Cm(2.5)
    section.bottom_margin = Cm(2.5)
    section.left_margin = Cm(2.5)
    section.right_margin = Cm(2.5)
    section.page_width = Cm(21.0)
    section.page_height = Cm(29.7)

    # Default style
    style = doc.styles["Normal"]
    style.font.name = BODY_FONT
    style.font.size = Pt(12)
    style._element.rPr.rFonts.set(qn("w:eastAsia"), BODY_FONT)
    return doc


def refine_figure_injection(md_text: str, doc: Document):
    """Rebuild with explicit figure handling during line parse — already in convert_body."""
    pass


def convert_body_v2(doc: Document, md_text: str):
    lines = md_text.splitlines()
    start = 0
    for i, line in enumerate(lines):
        if line.strip() == "# DÉDICACES":
            start = i
            break

    i = start
    in_code = False
    code_buf: list[str] = []
    inserted_figures: set[str] = set()

    while i < len(lines):
        line = lines[i]
        raw = line.rstrip()
        stripped = raw.strip()

        if "page-break-after" in stripped:
            add_page_break(doc)
            i += 1
            continue

        if stripped.startswith("```"):
            if not in_code:
                in_code = True
                code_buf = []
            else:
                in_code = False
                p = doc.add_paragraph()
                set_paragraph_format(p, align=WD_ALIGN_PARAGRAPH.LEFT, first_line=False, space_after=10)
                r = p.add_run("\n".join(code_buf))
                r.font.name = "Consolas"
                r._element.rPr.rFonts.set(qn("w:eastAsia"), "Consolas")
                r.font.size = Pt(9)
            i += 1
            continue
        if in_code:
            code_buf.append(raw)
            i += 1
            continue

        if not stripped or stripped == "---":
            i += 1
            continue

        # Skip italic source lines under figures like *Source : ...*
        if stripped.startswith("*Source") or stripped.startswith("*Les figures") or stripped.startswith("*Le rapport privilégie"):
            add_styled_paragraph(doc, strip_md_links(stripped.strip("*")), italic=True, first_line=False, size=10, align=WD_ALIGN_PARAGRAPH.CENTER)
            i += 1
            continue

        if stripped.startswith("|") and i + 1 < len(lines) and re.match(r"^\|?\s*-+", lines[i + 1].strip()):
            headers, rows, ni = parse_md_table(lines, i)
            headers = [strip_md_links(h) for h in headers]
            rows = [[strip_md_links(c) for c in row] for row in rows]
            add_table(doc, headers, rows)
            i = ni
            continue

        if stripped.startswith("#"):
            m = re.match(r"^(#{1,4})\s+(.*)$", stripped)
            if m:
                level = len(m.group(1))
                text = strip_md_links(m.group(2))
                add_heading_custom(doc, text, max(level - 1, 0))
                i += 1
                continue

        if re.match(r"^[-*]\s+", stripped) or re.match(r"^\d+\.\s+", stripped):
            is_bullet = stripped[0] in "-*"
            text = strip_md_links(re.sub(r"^[-*]\s+", "", stripped))
            text = re.sub(r"^\d+\.\s+", "", text)
            p = doc.add_paragraph()
            set_paragraph_format(p, align=WD_ALIGN_PARAGRAPH.JUSTIFY, first_line=False, space_after=4)
            prefix = "• " if is_bullet else ""
            # try keep number
            num = re.match(r"^(\d+)\.\s+", stripped)
            if num:
                prefix = f"{num.group(1)}. "
            parts = re.split(r"(\*\*[^*]+\*\*)", text)
            first = True
            for part in parts:
                if not part:
                    continue
                if part.startswith("**") and part.endswith("**"):
                    r = p.add_run(("" if not first else prefix) + part[2:-2] if first else part[2:-2])
                    if first:
                        first = False
                        # prefix already included awkwardly — redo simpler
                    set_run_font(r, size=12, bold=True)
                else:
                    r = p.add_run((prefix if first else "") + part)
                    set_run_font(r, size=12)
                    first = False
            # Fix: rebuild cleanly
            p.clear()
            r0 = p.add_run(prefix)
            set_run_font(r0, size=12)
            for part in re.split(r"(\*\*[^*]+\*\*)", text):
                if not part:
                    continue
                if part.startswith("**") and part.endswith("**"):
                    r = p.add_run(part[2:-2])
                    set_run_font(r, size=12, bold=True)
                else:
                    r = p.add_run(part)
                    set_run_font(r, size=12)
            i += 1
            continue

        if re.fullmatch(r"\*[ivx]+\*", stripped):
            add_styled_paragraph(doc, stripped[1:-1], italic=True, align=WD_ALIGN_PARAGRAPH.CENTER, first_line=False, size=11)
            i += 1
            continue

        text = strip_md_links(stripped)
        add_styled_paragraph(doc, text)

        # Figure image injection
        for key, img in FIGURE_MAP.items():
            if key in inserted_figures:
                continue
            if text.startswith(f"**{key}") or text.startswith(key) or text.startswith(f"{key} "):
                add_image(doc, img, width_inches=5.7)
                inserted_figures.add(key)
                break
            # bold wrapped
            if text.replace("**", "").startswith(key):
                add_image(doc, img, width_inches=5.7)
                inserted_figures.add(key)
                break

        i += 1

    # Architecture ascii figure 10 — already as code block
    # Figure 1 gantt — code block
    # If some figures missing (e.g. only caption without match), append note at end — skip


def add_footer(doc: Document):
    section = doc.sections[0]
    footer = section.footer
    footer.is_linked_to_previous = False
    p = footer.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run("AtlasMaint — PFA EMSI 2026–2027")
    set_run_font(run, size=9, italic=True, color=RGBColor(0x66, 0x66, 0x66))

    # PAGE field
    p2 = footer.add_paragraph()
    p2.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p2.add_run()
    fld_char_begin = OxmlElement("w:fldChar")
    fld_char_begin.set(qn("w:fldCharType"), "begin")
    instr = OxmlElement("w:instrText")
    instr.set(qn("xml:space"), "preserve")
    instr.text = " PAGE "
    fld_char_end = OxmlElement("w:fldChar")
    fld_char_end.set(qn("w:fldCharType"), "end")
    run._r.append(fld_char_begin)
    run._r.append(instr)
    fld_char_separate = OxmlElement("w:fldChar")
    fld_char_separate.set(qn("w:fldCharType"), "separate")
    run._r.append(fld_char_separate)
    run._r.append(fld_char_end)


def main():
    md_text = MD_PATH.read_text(encoding="utf-8")
    doc = setup_document()
    build_cover(doc)
    convert_body_v2(doc, md_text)
    add_footer(doc)
    doc.save(OUT_PATH)
    print(f"OK → {OUT_PATH}")
    print(f"Size: {OUT_PATH.stat().st_size} bytes")


if __name__ == "__main__":
    main()

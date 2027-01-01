# -*- coding: utf-8 -*-
"""Génère le PDF du rapport DevOps à partir de Rapport_DevOps_AtlasMaint.md."""
from __future__ import annotations

import re
from html import escape
from pathlib import Path

from PIL import Image as PILImage
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_JUSTIFY, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm, mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    Image,
    KeepTogether,
    ListFlowable,
    ListItem,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "Rapport_DevOps_AtlasMaint.md"
OUT = ROOT / "Rapport_DevOps_AtlasMaint.pdf"

NAVY = colors.HexColor("#1E2628")
TEAL = colors.HexColor("#1D5C5A")
SAND = colors.HexColor("#EEF0EF")
LINE = colors.HexColor("#C9D0CE")

pdfmetrics.registerFont(TTFont("Body", r"C:\Windows\Fonts\calibri.ttf"))
pdfmetrics.registerFont(TTFont("Body-Bold", r"C:\Windows\Fonts\calibrib.ttf"))
pdfmetrics.registerFont(TTFont("Body-Italic", r"C:\Windows\Fonts\calibrii.ttf"))


def styles():
    base = getSampleStyleSheet()
    base.add(ParagraphStyle(name="CoverKicker", fontName="Body", fontSize=11, textColor=TEAL, alignment=TA_CENTER, spaceAfter=8))
    base.add(ParagraphStyle(name="CoverTitle", fontName="Body-Bold", fontSize=22, leading=26, textColor=NAVY, alignment=TA_CENTER, spaceAfter=8))
    base.add(ParagraphStyle(name="CoverSub", fontName="Body", fontSize=12, leading=16, textColor=NAVY, alignment=TA_CENTER, spaceAfter=4))
    base.add(ParagraphStyle(name="H1", fontName="Body-Bold", fontSize=15, leading=19, textColor=TEAL, spaceBefore=12, spaceAfter=8, keepWithNext=1))
    base.add(ParagraphStyle(name="H2", fontName="Body-Bold", fontSize=12.5, leading=16, textColor=NAVY, spaceBefore=8, spaceAfter=6))
    base.add(ParagraphStyle(name="BodyText2", fontName="Body", fontSize=10.5, leading=14.5, textColor=NAVY, alignment=TA_JUSTIFY, spaceAfter=6))
    base.add(ParagraphStyle(name="Small", fontName="Body", fontSize=8.5, leading=11.5, textColor=NAVY, alignment=TA_LEFT))
    base.add(ParagraphStyle(name="Caption", fontName="Body-Italic", fontSize=9, leading=12, textColor=TEAL, alignment=TA_CENTER, spaceBefore=3, spaceAfter=10))
    base.add(ParagraphStyle(name="Th", fontName="Body-Bold", fontSize=8.2, leading=11, textColor=colors.white, alignment=TA_LEFT))
    base.add(ParagraphStyle(name="Td", fontName="Body", fontSize=8.2, leading=11, textColor=NAVY, alignment=TA_LEFT))
    base.add(ParagraphStyle(name="Toc", fontName="Body", fontSize=11, leading=16, textColor=NAVY, leftIndent=8, spaceAfter=3))
    return base


S = styles()


def header_footer(canvas, doc):
    canvas.saveState()
    canvas.setFillColor(TEAL)
    canvas.rect(0, A4[1] - 12 * mm, A4[0], 12 * mm, fill=1, stroke=0)
    canvas.setFillColor(colors.white)
    canvas.setFont("Body", 8.5)
    canvas.drawString(18 * mm, A4[1] - 8 * mm, "AtlasMaint  ·  Rapport DevOps individuel  ·  EMSI 2026")
    canvas.setFillColor(SAND)
    canvas.rect(0, 0, A4[0], 12 * mm, fill=1, stroke=0)
    canvas.setFillColor(NAVY)
    canvas.setFont("Body", 8.5)
    canvas.drawString(18 * mm, 5 * mm, "Badreddine Oussaih")
    canvas.drawRightString(A4[0] - 18 * mm, 5 * mm, f"Page {doc.page}")
    canvas.restoreState()


def p(text, style="BodyText2"):
    return Paragraph(text, S[style])


def table(headers, rows, col_widths):
    head = [Paragraph(h, S["Th"]) for h in headers]
    body = [[Paragraph(str(c), S["Td"]) for c in row] for row in rows]
    data = [head] + body
    t = Table(data, colWidths=col_widths, repeatRows=1)
    t.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), TEAL),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("BACKGROUND", (0, 1), (-1, -1), colors.white),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, SAND]),
                ("GRID", (0, 0), (-1, -1), 0.3, LINE),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("LEFTPADDING", (0, 0), (-1, -1), 4),
                ("RIGHTPADDING", (0, 0), (-1, -1), 4),
                ("TOPPADDING", (0, 0), (-1, -1), 4),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
            ]
        )
    )
    return t


def shot(name, caption, width=16.6 * cm):
    path = ROOT / name
    if not path.exists():
        raise FileNotFoundError(f"Capture manquante : {path}")
    with PILImage.open(path) as im:
        w, h = im.size
    height = width * (h / float(w))
    max_h = 11.2 * cm
    if height > max_h:
        height = max_h
        width = height * (w / float(h))
    img = Image(str(path), width=width, height=height)
    img.hAlign = "CENTER"
    return KeepTogether([img, Paragraph(caption, S["Caption"])])


def bullets(items):
    return ListFlowable(
        [ListItem(Paragraph(i, S["BodyText2"]), leftIndent=8) for i in items],
        bulletType="bullet",
        start="•",
        leftIndent=12,
        spaceAfter=8,
    )


def inline(text):
    """Convertit le gras, le code et les liens Markdown en balises ReportLab."""
    text = escape(text, quote=False)
    text = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", text)
    text = re.sub(r"`(.+?)`", r'<font name="Courier" size="-1">\1</font>', text)
    return re.sub(r"\[(.+?)\]\((.+?)\)", r'<link href="\2">\1</link>', text)


def column_widths(rows):
    total = 17.6 * cm
    weights = [max(min(max(len(row[i]) for row in rows), 60) + 6, 16) for i in range(len(rows[0]))]
    return [total * w / sum(weights) for w in weights]


def markdown(text):
    story = []
    lines = text.split("\n")
    i = 0
    while i < len(lines):
        line = lines[i].rstrip()
        image = re.match(r"!\[(.*)\]\((.*)\)", line)
        if not line:
            i += 1
        elif line.startswith("# "):
            story.append(p(inline(line[2:]), "CoverTitle"))
            i += 1
            while i < len(lines) and not lines[i].startswith("## "):
                if lines[i].strip():
                    story.append(p(inline(lines[i].strip()), "CoverSub"))
                i += 1
        elif line.startswith("## "):
            story.append(p(inline(line[3:]), "H1"))
            i += 1
        elif image:
            story.append(shot(image.group(2), inline(image.group(1))))
            i += 1
        elif line.startswith("|"):
            rows = []
            while i < len(lines) and lines[i].startswith("|"):
                cells = [c.strip() for c in lines[i].strip().strip("|").split("|")]
                if not all(set(c) <= {"-", ":"} for c in cells):
                    rows.append(cells)
                i += 1
            html = [[inline(c) for c in row] for row in rows]
            story += [table(html[0], html[1:], column_widths(rows)), Spacer(1, 0.3 * cm)]
        elif re.match(r"(- |\d+\. )", line):
            items = []
            while i < len(lines) and re.match(r"(- |\d+\. )", lines[i]):
                items.append(inline(re.sub(r"^(- |\d+\. )", "", lines[i].rstrip())))
                i += 1
            story.append(bullets(items))
        else:
            story.append(p(inline(line)))
            i += 1
    return story


def build():
    doc = SimpleDocTemplate(
        str(OUT),
        pagesize=A4,
        leftMargin=1.7 * cm,
        rightMargin=1.7 * cm,
        topMargin=2.0 * cm,
        bottomMargin=1.8 * cm,
        title="Rapport DevOps AtlasMaint",
        author="Badreddine Oussaih",
    )
    doc.build(markdown(SRC.read_text(encoding="utf-8")), onFirstPage=header_footer, onLaterPages=header_footer)
    print(OUT)


if __name__ == "__main__":
    build()

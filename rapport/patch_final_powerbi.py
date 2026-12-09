# -*- coding: utf-8 -*-
"""Met à jour AtlasMaint_Rapport_PFA_Final_9.docx : O5 / Power BI + captures."""
from __future__ import annotations

from pathlib import Path

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.shared import Inches, Pt, RGBColor
from docx.text.paragraph import Paragraph

ROOT = Path(__file__).resolve().parent
DOC = ROOT / "AtlasMaint_Rapport_PFA_Final_9.docx"
CAPS = ROOT / "captures"
PETROLE = RGBColor(0x1D, 0x5C, 0x5A)

REPLACEMENTS = [
    (
        "absence de fichier .pbix versionné",
        "Les limites relevées concernent le préchauffage du modèle au premier appel (environ 70 s) et un faux refus lors de l’évaluation. "
        "Le rapport Power BI est versionné sous bi/AtlasMaint.pbip (pages Direction, Fiabilité, Redondance). "
        "Ce rapport présente le contexte, l’analyse, la conception UML, les choix techniques, la mise en œuvre (interfaces, code, DevOps) et les perspectives.",
    ),
    (
        "absence of a versioned .pbix file",
        "The limitations identified are the model warm-up on the first call (about 70 s) and one false refusal during the evaluation. "
        "The Power BI report is versioned as bi/AtlasMaint.pbip (Direction, Reliability, Redundancy pages). "
        "This report presents the context, the analysis, the UML design, the technical choices, the implementation (interfaces, code, DevOps) and the perspectives.",
    ),
    (
        "O5, relatif aux indicateurs de direction",
        "Six objectifs (O1 à O6) ont guidé ce travail mené en huit semaines par jalons ; ils sont atteints, y compris O5 : "
        "les KPI de direction sont exposés dans l’application et dans le rapport Power BI versionné bi/AtlasMaint.pbip. "
        "L’évaluation du RAG atteint 85,7 % et 44 tests Maven valident l’application.",
    ),
    (
        "aucun fichier .pbix",
        "Limites. Le premier appel à l’assistant nécessite le préchauffage du modèle (environ 70 s, puis de l’ordre de 10 s par réponse "
        "en usage courant, contre une latence moyenne de 26,9 s mesurée sur les 35 questions de l’évaluation, la durée dépendant de la longueur de la réponse) ; "
        "l’évaluation relève un faux refus parmi les questions documentaires. "
        "Le rapport Power BI est versionné sous bi/AtlasMaint.pbip (pages Direction, Fiabilité, Redondance), branché sur les vues SQL et le rôle atlas_bi.",
    ),
    (
        "Versionner un fichier .pbix",
        "Publier le rapport Power BI avec un rafraîchissement planifié.",
    ),
]


def rewrite_paragraph(p: Paragraph, text: str) -> None:
    if p.runs:
        p.runs[0].text = text
        for r in p.runs[1:]:
            r.text = ""
    else:
        run = p.add_run(text)
        run.font.name = "Times New Roman"
        run.font.size = Pt(12)


def replace_in_paragraphs(doc: Document) -> int:
    count = 0
    for p in doc.paragraphs:
        original = p.text
        for needle, full in REPLACEMENTS:
            if needle in original:
                rewrite_paragraph(p, full)
                count += 1
                break
    return count


def styled_paragraph(doc: Document, text: str, *, italic=False, bold=False, center=False, size=12) -> Paragraph:
    p = doc.add_paragraph()
    if center:
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run(text)
    run.font.name = "Times New Roman"
    run.font.size = Pt(size)
    run.bold = bold
    run.italic = italic
    if bold:
        run.font.color.rgb = PETROLE
    return p


def picture_paragraph(doc: Document, path: Path, width=5.8) -> Paragraph:
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.add_run().add_picture(str(path), width=Inches(width))
    return p


def move_element_before(element, before_element) -> None:
    before_element.addprevious(element)


def insert_powerbi_figures(doc: Document) -> bool:
    for p in doc.paragraphs:
        if "Figure 22b — Power BI" in p.text:
            return True

    anchor = None
    for p in doc.paragraphs:
        if p.text.startswith("Les tableaux de bord comptent quatre pages"):
            anchor = p
            break
    if anchor is None:
        return False

    figures = [
        (
            CAPS / "powerbi-direction.png",
            "Figure 22b — Power BI · page Direction (disponibilité, MTBF, MTTR, coût total)",
            "Le projet bi/AtlasMaint.pbip consomme les vues v_dim_* / v_fact_* via le compte atlas_bi. "
            "La page Direction reprend les KPI de pilotage (disponibilité 99,8 %, MTBF, MTTR, coût total) "
            "et l’évolution mensuelle préventif / correctif.",
        ),
        (
            CAPS / "powerbi-fiabilite.png",
            "Figure 22c — Power BI · page Fiabilité (pannes, MTBF/MTTR, matrice équipement × mois)",
            "La page Fiabilité détaille les pannes par code, le MTBF/MTTR par modèle et la matrice "
            "équipement × mois, sur la même fenêtre historique que l’API KPI.",
        ),
        (
            CAPS / "powerbi-redondance.png",
            "Figure 22d — Power BI · page Redondance (heures ORANGE/ROUGE, dérogations)",
            "La page Redondance expose les heures de redondance dégradée (ORANGE / ROUGE) par groupe et "
            "par zone, ainsi que la liste des dérogations justifiées.",
        ),
    ]

    # Créer les blocs en fin de document (relations image correctes), puis les déplacer après l’ancre.
    created = []
    intro = styled_paragraph(
        doc,
        "Le même modèle alimente le rapport Power BI Desktop versionné dans le dépôt (bi/AtlasMaint.pbip) : "
        "trois pages Direction, Fiabilité et Redondance, filtrées sur la période historique AtlasDC.",
    )
    created.append(intro._p)
    for path, caption, note in figures:
        if not path.exists():
            raise FileNotFoundError(path)
        pic = picture_paragraph(doc, path)
        cap = styled_paragraph(doc, caption, italic=True, center=True, size=10)
        note_p = styled_paragraph(doc, note)
        created.extend([pic._p, cap._p, note_p._p])

    # Insérer juste après l’ancre, dans l’ordre.
    cursor = anchor._p
    for el in created:
        cursor.addnext(el)
        cursor = el
    return True


def main() -> None:
    if not DOC.exists():
        raise SystemExit(f"Document introuvable : {DOC}")
    doc = Document(str(DOC))
    n = replace_in_paragraphs(doc)
    ok = insert_powerbi_figures(doc)
    doc.save(str(DOC))
    print(f"Remplacements : {n}")
    print(f"Figures Power BI : {'ok' if ok else 'ancre introuvable'}")
    print(f"Enregistré : {DOC}")


if __name__ == "__main__":
    main()

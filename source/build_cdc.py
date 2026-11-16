"""Génère Cahier_des_charges_AtlasMaint_v6.pdf à partir de cdc_template.html.

Usage : python build_cdc.py
"""
import re
import subprocess
import tempfile
import time
import unicodedata
from pathlib import Path

from PyPDF2 import PdfReader

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
TEMPLATE = HERE / "cdc_template.html"
HTML_OUT = HERE / "Cahier_des_charges_AtlasMaint_v6.html"
PDF_OUT = ROOT / "Cahier_des_charges_AtlasMaint_v6.pdf"
EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"

WEEKS = 8

# (type, libellé, [(semaine_début, semaine_fin, classe_couleur)])
GANTT = [
    ("phase", "Cadrage et conception"),
    ("task", "Évocation du besoin, cahier des charges", [(1, 1, "cad")]),
    ("task", "Conception UML, maquettes", [(2, 2, "cad")]),
    ("task", "Socle : Docker Compose, Spring Boot, PostgreSQL + pgvector, JWT", [(2, 2, "cad")]),
    ("phase", "Module A - GMAO"),
    ("task", "Patrimoine, ordres de travail, cycle de vie, audit (FA1-FA3, FA8)", [(3, 3, "a")]),
    ("task", "Préventif, stock, coûts, codes de panne (FA4-FA7)", [(4, 4, "a")]),
    ("task", "★ Garde-fou de redondance (FA9)", [(4, 4, "a")]),
    ("task", "Notifications, conflits de planification (FA10, FA11 - S)", [(4, 4, "s")]),
    ("phase", "Données"),
    ("task", "Générateur de données simulées (FD1)", [(3, 4, "d")]),
    ("task", "Corpus documentaire du RAG (FD2)", [(4, 5, "d")]),
    ("phase", "Module B - Assistant IA local"),
    ("task", "Ollama, ingestion, embeddings, pgvector (FB1)", [(5, 5, "b")]),
    ("task", "Chat sourcé, contexte d'intervention, refus motivé (FB2-FB4)", [(6, 6, "b")]),
    ("task", "Évaluation sur 30 questions (FB5)", [(6, 6, "b")]),
    ("task", "Réinjection des rapports, cause probable (FB6, FB7 - S)", [(6, 6, "sb")]),
    ("phase", "Module C - Décisionnel"),
    ("task", "Vues SQL, modèle en étoile, DAX, KPIs de continuité (FC1-FC5)", [(7, 7, "c")]),
    ("phase", "Transverse"),
    ("task", "Tests unitaires et d'intégration", [(3, 8, "t")]),
    ("task", "Rédaction du rapport (un chapitre par semaine)", [(2, 8, "t")]),
    ("phase", "Livraison"),
    ("task", "Intégration, CI/CD, sécurité, OpenAPI, démo CRAH-12, livraison", [(8, 8, "f")]),
    ("milestones", "Jalons", {1: "J1", 2: "J2", 4: "J3", 6: "J4", 7: "J5", 8: "J6"}),
]


def gantt_html() -> str:
    head = "".join(f"<th>S{w}</th>" for w in range(1, WEEKS + 1))
    rows = []
    for item in GANTT:
        kind = item[0]
        if kind == "phase":
            rows.append(f'<tr class="phase"><td colspan="{WEEKS + 1}">{item[1]}</td></tr>')
        elif kind == "task":
            _, label, spans = item
            cells = []
            for w in range(1, WEEKS + 1):
                bar = ""
                for start, end, cls in spans:
                    if start <= w <= end:
                        extra = (" first" if w == start else "") + (" last" if w == end else "")
                        bar = f'<div class="bar k-{cls}{extra}"></div>'
                cells.append(f"<td>{bar}</td>")
            rows.append(f'<tr><td class="lbl">{label}</td>{"".join(cells)}</tr>')
        elif kind == "milestones":
            _, label, ms = item
            cells = "".join(
                f'<td class="ms">{"◆ " + ms[w] if w in ms else ""}</td>' for w in range(1, WEEKS + 1)
            )
            rows.append(f'<tr><td class="lbl"><b>{label}</b></td>{cells}</tr>')
    return (
        '<table class="gantt"><thead><tr><th>Activité</th>' + head + "</tr></thead><tbody>"
        + "".join(rows)
        + "</tbody></table>"
        + '<div class="caption" style="margin-bottom:2px">Figure 1 - Diagramme de Gantt du projet (S1 à S8)</div>'
    )


def render(html: str) -> None:
    HTML_OUT.write_text(html, encoding="utf-8")
    if PDF_OUT.exists():
        PDF_OUT.unlink()
    with tempfile.TemporaryDirectory() as profile:
        proc = subprocess.Popen(
            [
                EDGE,
                "--headless=new",
                "--disable-gpu",
                "--no-first-run",
                "--no-pdf-header-footer",
                f"--user-data-dir={profile}",
                f"--print-to-pdf={PDF_OUT}",
                HTML_OUT.as_uri(),
            ],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        deadline = time.time() + 60
        last_size = -1
        while time.time() < deadline:
            if proc.poll() is not None:
                break
            if PDF_OUT.exists():
                size = PDF_OUT.stat().st_size
                if size > 0 and size == last_size:
                    break
                last_size = size
            time.sleep(1.5)
        subprocess.run(["taskkill", "/PID", str(proc.pid), "/T", "/F"], capture_output=True)
        time.sleep(1)
    if not PDF_OUT.exists():
        raise RuntimeError("Edge n'a pas produit le PDF")


def norm(s: str) -> str:
    s = unicodedata.normalize("NFKD", s)
    s = "".join(c for c in s if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9]", "", s.lower())


HEADINGS = {
    "P1": "1. Contexte et problématique",
    "P2": "2. Objectifs",
    "P3": "3. Périmètre",
    "P4": "4. Acteurs et rôles",
    "P5": "5. Besoins fonctionnels",
    "P6": "6. Besoins non fonctionnels",
    "P7": "7. Architecture technique",
    "P8": "8. Modèle de données (tables principales)",
    "P9": "9. Étude de l'existant",
    "P10": "10. Planning : diagramme de Gantt",
    "P11": "11. Livrables finaux",
    "P12": "12. Risques et parades",
    "P13": "13. Critères d'acceptation",
    "P14": "14. Glossaire",
}


def page_numbers() -> dict:
    reader = PdfReader(str(PDF_OUT))
    texts = [norm(p.extract_text() or "") for p in reader.pages]
    found = {}
    for key, title in HEADINGS.items():
        needle = norm(title)
        for idx in range(2, len(texts)):
            if needle in texts[idx]:
                found[key] = idx + 1
                break
        else:
            found[key] = "?"
    return found, len(reader.pages)


def main() -> None:
    base = TEMPLATE.read_text(encoding="utf-8").replace("<!--GANTT-->", gantt_html())
    render(re.sub(r"\{\{P\d+\}\}", "0", base))
    pages, total = page_numbers()
    final = base
    for key, num in pages.items():
        final = final.replace("{{" + key + "}}", str(num))
    render(final)
    print(f"PDF généré : {PDF_OUT} ({total} pages)")
    print(pages)


if __name__ == "__main__":
    main()

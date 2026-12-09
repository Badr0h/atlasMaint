# -*- coding: utf-8 -*-
"""Rapport PFA AtlasMaint — version complète (architecture stricte + captures + UML + code)."""
from __future__ import annotations

from pathlib import Path

from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_LINE_SPACING
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Inches, Pt, RGBColor

ROOT = Path(__file__).resolve().parents[1]
OUT = Path(__file__).resolve().parent / "Rapport_PFA_AtlasMaint_COMPLET.docx"
FIG = Path(__file__).resolve().parent / "figures"
CAPS = Path(__file__).resolve().parent / "captures"
UML = FIG / "uml"
PETROLE = RGBColor(0x1D, 0x5C, 0x5A)
GRAPHITE = RGBColor(0x1E, 0x26, 0x28)
FONT = "Times New Roman"


def font(run, size=12, bold=False, italic=False, color=None, name=FONT):
    run.font.name = name
    run._element.rPr.rFonts.set(qn("w:eastAsia"), name)
    run.font.size = Pt(size)
    run.bold = bold
    run.italic = italic
    if color:
        run.font.color.rgb = color


def pf(p, align=WD_ALIGN_PARAGRAPH.JUSTIFY, before=0, after=8, indent=True):
    f = p.paragraph_format
    f.alignment = align
    f.space_before = Pt(before)
    f.space_after = Pt(after)
    f.line_spacing_rule = WD_LINE_SPACING.ONE_POINT_FIVE
    f.first_line_indent = Cm(0.75) if indent and align == WD_ALIGN_PARAGRAPH.JUSTIFY else Cm(0)


def P(doc, text, *, size=12, bold=False, italic=False, align=WD_ALIGN_PARAGRAPH.JUSTIFY, indent=True, after=8):
    p = doc.add_paragraph()
    pf(p, align=align, after=after, indent=indent)
    # simple **bold**
    parts = text.split("**")
    for i, part in enumerate(parts):
        if not part:
            continue
        r = p.add_run(part)
        font(r, size=size, bold=bold or (i % 2 == 1), italic=italic)
    return p


def H(doc, text, level=1):
    sizes = {0: 20, 1: 16, 2: 14, 3: 12}
    p = doc.add_paragraph()
    pf(p, align=WD_ALIGN_PARAGRAPH.CENTER if level <= 1 else WD_ALIGN_PARAGRAPH.LEFT,
       before=16, after=10, indent=False)
    r = p.add_run(text)
    font(r, size=sizes.get(level, 12), bold=True, color=PETROLE if level <= 2 else GRAPHITE)
    return p


def page(doc):
    doc.add_page_break()


def img(doc, path: Path, caption: str, width=5.9):
    if not path.exists():
        P(doc, f"[Figure manquante : {path.name}]", italic=True, indent=False, align=WD_ALIGN_PARAGRAPH.CENTER)
        return
    p = doc.add_paragraph()
    pf(p, align=WD_ALIGN_PARAGRAPH.CENTER, indent=False, after=4)
    p.add_run().add_picture(str(path), width=Inches(width))
    c = doc.add_paragraph()
    pf(c, align=WD_ALIGN_PARAGRAPH.CENTER, indent=False, after=12)
    r = c.add_run(caption)
    font(r, size=10, italic=True)


def code_block(doc, title: str, body: str):
    P(doc, title, bold=True, indent=False, after=4, size=11)
    p = doc.add_paragraph()
    pf(p, align=WD_ALIGN_PARAGRAPH.LEFT, indent=False, after=10)
    r = p.add_run(body.strip("\n"))
    font(r, size=8, name="Consolas")


def table(doc, headers, rows):
    t = doc.add_table(rows=1 + len(rows), cols=len(headers))
    t.style = "Table Grid"
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    for i, h in enumerate(headers):
        cell = t.rows[0].cells[i]
        cell.text = ""
        p = cell.paragraphs[0]
        pf(p, align=WD_ALIGN_PARAGRAPH.CENTER, indent=False, after=2)
        r = p.add_run(h)
        font(r, size=10, bold=True, color=RGBColor(0xFF, 0xFF, 0xFF))
        sh = OxmlElement("w:shd")
        sh.set(qn("w:fill"), "1D5C5A")
        sh.set(qn("w:val"), "clear")
        cell._tc.get_or_add_tcPr().append(sh)
    for ri, row in enumerate(rows):
        for ci, val in enumerate(row):
            cell = t.rows[ri + 1].cells[ci]
            cell.text = ""
            p = cell.paragraphs[0]
            pf(p, align=WD_ALIGN_PARAGRAPH.LEFT, indent=False, after=2)
            r = p.add_run(str(val))
            font(r, size=10)
    doc.add_paragraph()


def bullet(doc, items):
    for it in items:
        p = doc.add_paragraph()
        pf(p, indent=False, after=4)
        r = p.add_run("• " + it)
        font(r, size=12)


def footer(doc):
    sec = doc.sections[0]
    sec.top_margin = Cm(2.2)
    sec.bottom_margin = Cm(2.2)
    sec.left_margin = Cm(2.2)
    sec.right_margin = Cm(2.2)
    fp = sec.footer.paragraphs[0]
    fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = fp.add_run("AtlasMaint — PFA EMSI 2026–2027 — Rapport complet")
    font(r, size=8, italic=True, color=RGBColor(0x66, 0x66, 0x66))
    p2 = sec.footer.add_paragraph()
    p2.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p2.add_run()
    begin = OxmlElement("w:fldChar"); begin.set(qn("w:fldCharType"), "begin")
    instr = OxmlElement("w:instrText"); instr.set(qn("xml:space"), "preserve"); instr.text = " PAGE "
    sep = OxmlElement("w:fldChar"); sep.set(qn("w:fldCharType"), "separate")
    end = OxmlElement("w:fldChar"); end.set(qn("w:fldCharType"), "end")
    run._r.extend([begin, instr, sep, end])


def cover(doc):
    for _ in range(2):
        doc.add_paragraph()
    for t, s, b in [
        ("Royaume du Maroc", 12, False),
        ("École Marocaine des Sciences de l’Ingénieur — EMSI", 12, True),
    ]:
        p = doc.add_paragraph(); pf(p, align=WD_ALIGN_PARAGRAPH.CENTER, indent=False, after=4)
        r = p.add_run(t); font(r, size=s, bold=b)
    doc.add_paragraph()
    p = doc.add_paragraph(); pf(p, align=WD_ALIGN_PARAGRAPH.CENTER, indent=False)
    r = p.add_run("Projet de Fin d’Année"); font(r, size=14, bold=True, color=PETROLE)
    p = doc.add_paragraph(); pf(p, align=WD_ALIGN_PARAGRAPH.CENTER, indent=False, before=14, after=6)
    r = p.add_run("AtlasMaint"); font(r, size=28, bold=True, color=GRAPHITE)
    for t in [
        "GMAO intelligente pour data center",
        "Garde-fou de redondance · Assistant RAG local · Pilotage décisionnel",
    ]:
        p = doc.add_paragraph(); pf(p, align=WD_ALIGN_PARAGRAPH.CENTER, indent=False, after=4)
        r = p.add_run(t); font(r, size=12, italic=True)
    doc.add_paragraph()
    for lab, val in [
        ("Réalisé par", "Salaheddine Merchich\nBadreddine Oussaih"),
        ("Filière", "Ingénierie Informatique"),
        ("Encadrante", "Mme Ounacer Soumia"),
        ("Année universitaire", "2026 – 2027"),
        ("Cas d’étude", "AtlasDC — data center Tier III (Casablanca), données fictives"),
    ]:
        p = doc.add_paragraph(); pf(p, align=WD_ALIGN_PARAGRAPH.CENTER, indent=False, after=2)
        r = p.add_run(lab); font(r, size=11, bold=True, color=PETROLE)
        for line in val.split("\n"):
            p2 = doc.add_paragraph(); pf(p2, align=WD_ALIGN_PARAGRAPH.CENTER, indent=False, after=2)
            r2 = p2.add_run(line); font(r2, size=12)
    page(doc)


def build():
    doc = Document()
    style = doc.styles["Normal"]
    style.font.name = FONT
    style.font.size = Pt(12)
    style._element.rPr.rFonts.set(qn("w:eastAsia"), FONT)
    footer(doc)
    cover(doc)

    # --- PRELIM ---
    H(doc, "DÉDICACES", 0)
    P(doc, "i", italic=True, align=WD_ALIGN_PARAGRAPH.CENTER, indent=False)
    P(doc, "[À compléter — texte personnel de dédicace]", italic=True, indent=False)
    page(doc)

    H(doc, "REMERCIEMENTS", 0)
    P(doc, "ii", italic=True, align=WD_ALIGN_PARAGRAPH.CENTER, indent=False)
    P(doc, "Nous adressons nos remerciements les plus sincères à **Mme Ounacer Soumia**, pour la qualité de son encadrement, la rigueur de ses remarques et sa disponibilité tout au long de ce Projet de Fin d’Année.")
    P(doc, "Nous remercions le corps professoral de l’EMSI, dont les enseignements en génie logiciel, bases de données, sécurité et systèmes d’information ont directement nourri les choix d’architecture et de conception d’AtlasMaint.")
    P(doc, "[À compléter — remerciements personnels : famille, binôme, personnes ressources]", italic=True, indent=False)
    P(doc, "Enfin, nous remercions celles et ceux qui ont relu ce rapport et rejoué le scénario de démonstration CRAH-12 : leurs retours ont permis d’aligner le discours sur l’application réellement livrée.")
    page(doc)

    H(doc, "RÉSUMÉ", 0)
    P(doc, "iii", italic=True, align=WD_ALIGN_PARAGRAPH.CENTER, indent=False)
    P(doc, "Les data centers Tier III maintiennent la continuité de service grâce à des architectures redondantes (N+1, 2N). Pourtant, l’exploitation quotidienne repose souvent sur des outils dispersés — tableurs, procédures PDF, mémoire des techniciens — qui n’empêchent pas deux arrêts simultanés dans un même groupe critique. AtlasMaint répond à ce risque sur le cas d’étude AtlasDC (Casablanca) : une GMAO qui centralise le patrimoine, les ordres de travail, le préventif et le stock ; un garde-fou de redondance (VERT / ORANGE / ROUGE) avant tout démarrage avec coupure ; un assistant RAG local (Ollama qwen2.5:7b, embeddings bge-m3, pgvector) ; et un pilotage décisionnel aligné sur Power BI.")
    P(doc, "La solution livrée s’appuie sur Spring Boot 4 / Java 21, React 19, PostgreSQL 17 et Docker Compose. L’évaluation documentaire de l’assistant atteint **85,7 %** (24/28) de réponses correctes, au-delà de l’objectif de 70 % du cahier des charges. Ce rapport présente le contexte, l’analyse, la conception UML, les choix techniques, la mise en œuvre (interfaces, code, DevOps) et les perspectives.")
    P(doc, "**Mots-clés :** GMAO, redondance, RAG, data center, OT, KPI", indent=False)
    page(doc)

    H(doc, "ABSTRACT", 0)
    P(doc, "iv", italic=True, align=WD_ALIGN_PARAGRAPH.CENTER, indent=False)
    P(doc, "Tier III data centers rely on redundant topologies (N+1, 2N). Day-to-day operations, however, often depend on spreadsheets and tribal knowledge that do not prevent concurrent outages in the same critical group. AtlasMaint addresses that gap for the AtlasDC case study: a CMMS with redundancy guardrails (GREEN / ORANGE / RED), a local RAG assistant (Ollama, pgvector), and KPIs shared with Power BI.")
    P(doc, "The delivered stack uses Spring Boot 4 / Java 21, React 19, PostgreSQL 17 and Docker Compose. Documentary RAG evaluation reaches **85.7%** correct answers, above the 70% target. This report covers context, requirements, UML design, technical choices and end-to-end implementation.")
    P(doc, "**Keywords:** CMMS, redundancy, RAG, data center, work order, KPI", indent=False)
    page(doc)

    H(doc, "LISTE DES ABRÉVIATIONS", 0)
    P(doc, "v", italic=True, align=WD_ALIGN_PARAGRAPH.CENTER, indent=False)
    table(doc,
          ["Abréviation", "Signification"],
          [
              ["API", "Application Programming Interface"],
              ["BI", "Business Intelligence"],
              ["CDC", "Cahier des charges"],
              ["CHL", "Groupe froid (chiller)"],
              ["CI", "Continuous Integration"],
              ["CMMS / GMAO", "Computerized Maintenance Management System"],
              ["CRAH", "Computer Room Air Handler"],
              ["JWT", "JSON Web Token"],
              ["KPI", "Key Performance Indicator"],
              ["MTBF / MTTR", "Mean Time Between Failures / Mean Time To Repair"],
              ["OT", "Ordre de travail"],
              ["PFA", "Projet de Fin d’Année"],
              ["RAG", "Retrieval-Augmented Generation"],
              ["RRF", "Reciprocal Rank Fusion"],
              ["SSE", "Server-Sent Events"],
              ["UML", "Unified Modeling Language"],
              ["UPS", "Uninterruptible Power Supply"],
          ])
    page(doc)

    H(doc, "LISTE DES FIGURES", 0)
    figs = [
        "Figure 1 — Planning prévisionnel (Gantt)",
        "Figure 2 — UC01 Cas d’utilisation global",
        "Figure 3 — UC02 Module A GMAO",
        "Figure 4 — UC03 Module B RAG",
        "Figure 5 — UC04 Module C BI",
        "Figure 6 — Activité : cycle OT et garde",
        "Figure 7 — Activité : pipeline RAG",
        "Figure 8 — Classes du domaine (CL01)",
        "Figure 9 — Packages / architecture logique (CL02)",
        "Figure 10 — Architecture technique déployée",
        "Figure 11 — Page de connexion (mode sombre)",
        "Figure 12 — Accueil technicien + rail de redondance",
        "Figure 13 — Patrimoine (18 équipements, groupes)",
        "Figure 14 — Ordres de travail (OT-2026-0142, garde orange)",
        "Figure 15 — Maintenance préventive",
        "Figure 16 — Pièces de rechange (seuil FILT-HUILE-C32)",
        "Figure 17 — Assistant RAG (réponse sourcée CRAH-12)",
        "Figure 18 — Profil utilisateur (thème sombre)",
        "Figure 19 — Tableaux de bord direction (vue d’ensemble)",
        "Figure 20 — Continuité de service (heures ORANGE/ROUGE)",
        "Figure 21 — Journal d’audit",
        "Figure 22 — Administration — comptes",
        "Figure 23 — Administration — corpus indexé",
        "Figure 24 — Évaluation RAG (24/28 — 85,7 %)",
        "Figure 25 — Séquence BN : démarrer OT",
        "Figure 26 — Séquence BB : assistant",
        "Figure 27 — Activité scénario CRAH-12",
    ]
    bullet(doc, figs)
    page(doc)

    H(doc, "LISTE DES TABLEAUX", 0)
    bullet(doc, [
        "Tableau 1 — Objectifs O1–O6",
        "Tableau 2 — Besoins non fonctionnels",
        "Tableau 3 — Règles de la garde de redondance",
        "Tableau 4 — Stack logicielle livrée",
        "Tableau 5 — Planning détaillé par semaine",
    ])
    page(doc)

    H(doc, "TABLE DES MATIÈRES", 0)
    P(doc, "Introduction générale", indent=False)
    P(doc, "Chapitre 1 — Contexte général du projet", indent=False)
    P(doc, "    I — Présentation du projet (I-1 Problématique · I-2 Solution proposée)", indent=False)
    P(doc, "    II — Méthodologie de travail et planification (II-1 Outils · II-2 Diagramme de Gantt)", indent=False)
    P(doc, "Chapitre 2 — Analyse et conception", indent=False)
    P(doc, "    I — Étude fonctionnelle · II — Étude conceptuelle (Règles de gestion · UML)", indent=False)
    P(doc, "Chapitre 3 — Étude technique", indent=False)
    P(doc, "    I — Architecture · II — Technologies · III — Environnement de travail", indent=False)
    P(doc, "Chapitre 4 — Mise en œuvre", indent=False)
    P(doc, "    I — Réalisation · II — DevOps", indent=False)
    P(doc, "Conclusion générale et perspectives · Références · Annexes", indent=False)
    page(doc)

    # --- INTRO ---
    H(doc, "INTRODUCTION GÉNÉRALE", 0)
    P(doc, "Un data center de niveau Tier III est conçu pour être maintenu sans interrompre la charge informatique. Cette promesse repose sur la redondance : climatisation en N+1, onduleurs en 2N, groupes électrogènes et production d’eau glacée avec marge. Or, la maintenance quotidienne — correctifs, préventifs, pièces, consignations — se déroule souvent hors système. Le risque n’est alors plus seulement la panne d’un équipement : c’est la **perte simultanée de la marge** dans un groupe critique.")
    P(doc, "AtlasMaint est né de ce constat, dans le cadre d’un Projet de Fin d’Année à l’EMSI. Le cas d’étude AtlasDC (Casablanca, code site ATLASDC) fournit un patrimoine fictif mais crédible : cinq zones, dix-huit équipements, cinq groupes de redondance. Le projet livre une GMAO opérationnelle, un garde-fou de redondance, un assistant documentaire local, et une couche décisionnelle alignée sur Power BI.")
    P(doc, "Ce rapport suit une architecture fixe, conforme au plan validé. Le **chapitre 1** situe le problème, la solution et la méthode. Le **chapitre 2** formalise les besoins, les règles de gestion et les diagrammes UML. Le **chapitre 3** détaille l’architecture et la stack. Le **chapitre 4** présente la réalisation — interfaces en mode sombre, extraits de code, DevOps. Une conclusion générale ouvre des perspectives.")
    P(doc, "Sauf mention contraire, le texte décrit **l’application livrée** (18 équipements, qwen2.5:7b, client HTTP Ollama), et non les hypothèses plus larges du cahier des charges initial.")
    page(doc)

    # ========== CHAPITRE 1 ==========
    H(doc, "CHAPITRE 1 — Contexte général du projet", 0)
    H(doc, "Intro", 2)
    P(doc, "Avant l’analyse détaillée, ce chapitre ancre AtlasMaint dans son terrain : pourquoi une GMAO générique ne suffit pas dans un data center redondant, quelle réponse le projet propose, et comment le binôme a organisé huit semaines de travail.")

    H(doc, "I — Présentation du projet", 1)
    H(doc, "I-1 Problématique", 2)
    P(doc, "Sur un site comme AtlasDC, chaque famille critique (CRAH, UPS, GE, CHL) est dimensionnée pour tolérer l’arrêt d’une unité — parfois d’une chaîne entière. Cette tolérance disparaît dès qu’une deuxième intervention coupe le même groupe pendant que la première est encore ouverte. Les outils du marché gèrent bien les ordres de travail et le stock ; ils savent rarement **calculer, au moment du démarrage**, s’il restera assez d’unités disponibles par rapport au besoin N du groupe.")
    P(doc, "Trois freins se cumulent : (1) un savoir technique dispersé dans des PDF et la mémoire des techniciens ; (2) un pilotage opaque sans indicateurs homogènes (disponibilité, MTBF, MTTR, heures en redondance dégradée, dérogations) ; (3) une exigence de souveraineté qui interdit d’envoyer les procédures internes vers un assistant cloud.")
    P(doc, "La problématique se formule ainsi : *comment centraliser la maintenance d’un data center, empêcher les démarrages qui cassent la redondance, accélérer le diagnostic sans exporter les données, et donner à la direction des indicateurs fiables ?*")

    H(doc, "I-2 Solution proposée", 2)
    P(doc, "AtlasMaint répond par **trois modules** autour d’un même référentiel métier.")
    P(doc, "**Module A — GMAO et garde-fou.** Patrimoine (zones SI1, SI2, ELEC, GE, TOIT ; 18 équipements ; groupes N / N+1 / 2N), cycle des OT, plans préventifs, stock, audit. Avant tout démarrage avec coupure : VERT (marge), ORANGE (confirmation), ROUGE (blocage 409 ; dérogation du responsable maintenance uniquement).")
    P(doc, "**Module B — Assistant RAG local.** Corpus AtlasDC indexé (pgvector) ; recherche hybride + RRF ; génération via Ollama (`qwen2.5:7b`) ; citations `[n]` et faits live `[Dn]`. Si Ollama est arrêté, la GMAO et la garde restent disponibles.")
    P(doc, "**Module C — Décisionnel.** Quatre pages KPI dans l’application et un modèle en étoile pour Power BI (vues SQL, compte `atlas_bi`). Une seule vérité métrique.")
    table(doc, ["Code", "Objectif"], [
        ["O1", "Centraliser OT, stock et préventif"],
        ["O2", "Protéger la continuité (garde-fou)"],
        ["O3", "Accélérer le diagnostic (assistant sourcé)"],
        ["O4", "Mesurer la qualité du RAG (≥ 70 %)"],
        ["O5", "Fournir des KPI de direction cohérents (app + Power BI bi/AtlasMaint.pbip)"],
        ["O6", "Garantir sécurité, audit et IA locale"],
    ])

    H(doc, "II — Méthodologie de travail et planification", 1)
    H(doc, "II-1 Outils", 2)
    P(doc, "L’outillage a été volontairement resserré autour des livrables : StarUML et PlantUML pour la conception (26 diagrammes) ; IntelliJ / VS Code, Java 21, Maven, Node 24, Vite pour le développement ; PostgreSQL 17 + pgvector et Ollama pour les données et l’IA ; JUnit, oxlint et GitHub Actions pour la qualité ; Power BI Desktop pour le décisionnel ; Docker Compose pour l’exécution reproductible.")
    H(doc, "II-2 Diagramme de Gantt", 2)
    table(doc, ["Semaine", "Phase", "Contenu"], [
        ["S1–S2", "Cadrage", "Besoin, CDC, périmètre AtlasDC, rôles"],
        ["S2–S3", "Conception", "UML, maquettes, socle Docker / auth"],
        ["S3–S4", "Module A", "Patrimoine, OT, garde, stock, préventif, audit"],
        ["S5–S6", "Module B", "Corpus, ingestion, RAG, évaluation"],
        ["S7", "Module C", "KPI API, vues BI, seed historique"],
        ["S8", "Intégration", "SSE, polish UI, CI, scénario CRAH-12"],
    ])
    img(doc, FIG / "fig01_gantt.png", "Figure 1 — Planning prévisionnel AtlasMaint (8 semaines)")
    P(doc, "Les jalons J1 à J6 ont servi de points de bascule : pas de Module B tant que le cycle OT et la garde n’étaient pas démontrables ; pas de polish UI tant que l’évaluation RAG n’avait pas dépassé le seuil du CDC.")
    H(doc, "Conclusion du chapitre 1", 2)
    P(doc, "AtlasMaint s’attaque à un risque concret de data center en combinant GMAO, garde-fou, assistant local et pilotage. La méthode en huit semaines a permis de livrer un système cohérent plutôt qu’une collection de prototypes.")
    page(doc)

    # ========== CHAPITRE 2 ==========
    H(doc, "CHAPITRE 2 — Analyse et conception", 0)
    H(doc, "Intro", 2)
    P(doc, "Ce chapitre traduit le besoin métier en exigences, puis en règles de gestion et en modèles UML. L’étude fonctionnelle fixe *quoi* ; l’étude conceptuelle fixe *comment le métier décide* et *comment les acteurs dialoguent avec le système*.")

    H(doc, "I — Étude fonctionnelle", 1)
    H(doc, "I-1 Analyse des besoins fonctionnels", 2)
    P(doc, "Les besoins s’organisent autour de quatre acteurs (Technicien, Responsable maintenance, Direction, Administrateur) et des trois modules. Ils couvrent : authentification JWT et profil (thème clair/sombre) ; patrimoine et groupes de redondance ; cycle OT complet avec garde ; préventif ; pièces ; assistant conversationnel sourcé ; notifications SSE ; tableaux de bord ; audit append-only ; administration des comptes et du corpus.")
    H(doc, "I-2 Analyse des besoins non fonctionnels", 2)
    table(doc, ["Domaine", "Exigence retenue"], [
        ["Sécurité", "JWT, rôles, BCrypt, validation, throttle login 5/5 min"],
        ["Traçabilité", "Audit sur forçages, statuts, clôtures, annulations, admin"],
        ["Performance", "Garde < 1 s ; assistant en streaming"],
        ["Résilience", "GMAO/garde/KPI si Ollama down"],
        ["Souveraineté", "IA 100 % locale (Ollama hôte)"],
        ["Portabilité", "docker compose up -d --build"],
        ["Maintenabilité", "Couches Java, OpenAPI, 44 tests, CI"],
        ["Ergonomie", "FR, thème clair/sombre, verdicts couleur + libellé"],
    ])

    H(doc, "II — Étude conceptuelle", 1)
    H(doc, "II-1 Règles de gestion", 2)
    P(doc, "Les règles ne sont pas des slogans : elles sont codées et documentées dans le corpus (`PROC_Cycle_OT_et_Garde`, `INV_Equipements_Groupes`, `ORG_Roles_AtlasMaint`, `REF_Indicateurs`).")
    P(doc, "**Cycle OT.** Créé → Affecté → En cours → Clôturé ; Annulé sort du flux. Retard = créé/affecté + fin planifiée dépassée. Annulation : motif ≥ 15 caractères côté UI, audit ; si en cours avec coupure, l’équipement redevient opérationnel.")
    P(doc, "**Disponibilité.** Opérationnel ou dégradé = disponible. En panne / hors service / en maintenance = hors décompte.")
    table(doc, ["Verdict", "Condition", "Effet"], [
        ["VERT", "disponibles restants > N", "Démarrage immédiat"],
        ["ORANGE", "disponibles restants = N", "Confirmation explicite"],
        ["ROUGE", "disponibles restants < N", "HTTP 409 ; dérogation manager ≥ 15 car."],
    ])
    P(doc, "La dérogation est **réservée au rôle MAINTENANCE_MANAGER**. L’administrateur ne peut pas forcer un démarrage ROUGE.")
    code_block(doc, "Extrait — RedundancyRule.java (règle unique du garde-fou)", """
public static Verdict verdict(int availableAfter, int requiredCount) {
    if (availableAfter > requiredCount) return Verdict.VERT;
    if (availableAfter == requiredCount) return Verdict.ORANGE;
    return Verdict.ROUGE;
}

public static Decision decide(Verdict verdict, boolean warningConfirmed, boolean overrideGranted) {
    return switch (verdict) {
        case VERT -> Decision.ALLOW;
        case ORANGE -> warningConfirmed || overrideGranted
                ? Decision.ALLOW : Decision.NEEDS_CONFIRMATION;
        case ROUGE -> overrideGranted ? Decision.ALLOW : Decision.BLOCKED;
    };
}
""")

    H(doc, "II-2 Diagrammes UML", 2)
    P(doc, "La conception compte **26 diagrammes** (cas d’utilisation, classes, séquences boîte noire/blanche, activités). Sources : `conception/` et `Conception_UML_AtlasMaint.pdf`.")
    H(doc, "Cas d’utilisation", 3)
    img(doc, UML / "UC01_Global.png", "Figure 2 — UC01 Cas d’utilisation global", 5.5)
    img(doc, UML / "UC02_ModuleA_GMAO.png", "Figure 3 — UC02 Module A GMAO", 5.5)
    img(doc, UML / "UC03_ModuleB_RAG.png", "Figure 4 — UC03 Module B Assistant RAG", 5.2)
    img(doc, UML / "UC04_ModuleC_BI.png", "Figure 5 — UC04 Module C Décisionnel", 5.2)
    P(doc, "Règle structurante : la direction **lit** ; elle ne démarre pas d’intervention et ne signe pas de dérogation.")

    H(doc, "Activité", 3)
    img(doc, UML / "ACT_01_CycleOT_Redondance.png", "Figure 6 — Activité : cycle OT et garde de redondance", 5.4)
    img(doc, UML / "ACT_02_PipelineRAG.png", "Figure 7 — Activité : pipeline RAG", 5.2)

    H(doc, "Classe", 3)
    img(doc, UML / "CL01_Domaine.png", "Figure 8 — Diagramme de classes du domaine (CL01)", 5.8)
    img(doc, UML / "CL02_Packages.png", "Figure 9 — Packages / architecture logique (CL02)", 5.0)
    P(doc, "Le modèle lie OT → équipement → groupe de redondance, condition sine qua non du calcul de garde. Les packages Java `ma.emsi.atlasmaint.*` reprennent la séparation présentation / application / domaine / infrastructure.")
    H(doc, "Conclusion du chapitre 2", 2)
    P(doc, "L’analyse a produit un périmètre fonctionnel net, des exigences non fonctionnelles actionnables, et un corps de règles — garde, OT, rôles, indicateurs — qui structure toute l’implémentation.")
    page(doc)

    # ========== CHAPITRE 3 ==========
    H(doc, "CHAPITRE 3 — Étude technique", 0)
    H(doc, "Intro", 2)
    P(doc, "Ce chapitre présente l’architecture déployée, les technologies réellement utilisées et l’environnement de travail. Les versions citées correspondent au dépôt livré.")

    H(doc, "I — Architecture du projet", 1)
    img(doc, FIG / "fig10_architecture.png", "Figure 10 — Architecture technique déployée")
    P(doc, "Trois conteneurs Docker (postgres + pgvector, API Spring Boot, frontend nginx) et Ollama sur l’hôte. Le front proxyfie `/api` vers l’API. Les vues BI (`v_dim_*`, `v_fact_*`) alimentent à la fois `GET /api/kpis` et Power BI. Le temps réel passe par SSE (`GET /api/stream`) pour les notifications et le streaming de l’assistant.")

    H(doc, "II — Technologies utilisées", 1)
    table(doc, ["Couche", "Choix", "Motif"], [
        ["API", "Java 21 / Spring Boot 4", "LTS, Security, JPA, validation"],
        ["Auth", "JWT (jjwt 0.12.6)", "SPA stateless"],
        ["Base", "PostgreSQL 17 + pgvector", "Relationnel + similarité"],
        ["Front", "React 19 / Vite 8 / MUI 9", "SPA moderne"],
        ["IA", "Ollama qwen2.5:7b + bge-m3", "Local, sans cloud"],
        ["Run", "Docker Compose + nginx", "Parité démo / CI"],
        ["BI", "Power BI + vues SQL", "Attendu direction"],
    ])
    code_block(doc, "Extrait — tokens.ts (identité visuelle)", """
graphite: '#1E2628'
petrol:   '#1D5C5A'
canvas:   '#EEF0EF'
ok:       '#3A7A47'   // VERT
warn:     '#A86A12'   // ORANGE
crit:     '#A8321F'   // ROUGE
""")
    code_block(doc, "Extrait — KpiMath.java (formules partagées avec Power BI)", """
public static Double mtbf(double calendarHours, double downtimeHours, int failures) {
    return failures == 0 ? null
        : round(Math.max(0, calendarHours - downtimeHours) / failures, 1);
}
public static double availabilityPct(double calendarHours, double downtimeHours) {
    if (calendarHours <= 0) return 100;
    return round(100 * (1 - Math.min(downtimeHours, calendarHours) / calendarHours), 3);
}
""")

    H(doc, "III — Environnement de travail", 1)
    P(doc, "Windows + Docker Desktop + Ollama hôte ; ports front 3000, API 8082, Postgres 5434. Comptes démo `*@atlasmaint.local` / `AtlasMaint2026!`. Quarante-quatre tests Maven (H2) ; lint et build frontend ; CI GitHub Actions. Corpus : 23+ documents indexés sous `corpus/atlasdc/`.")
    H(doc, "Conclusion du chapitre 3", 2)
    P(doc, "L’architecture privilégie la clarté opérationnelle et la souveraineté de l’IA. Les technologies ont été choisies pour tenir la démo PFA, non pour maximiser le nombre de logos.")
    page(doc)

    # ========== CHAPITRE 4 ==========
    H(doc, "CHAPITRE 4 — Mise en œuvre", 0)
    H(doc, "Intro", 2)
    P(doc, "La mise en œuvre convertit conception et architecture en produit utilisable. Cette section présente d’abord les interfaces réalisées (**mode sombre**), puis les mécanismes clés en code, enfin le socle DevOps.")

    H(doc, "I — Réalisation", 1)
    H(doc, "I-1 Authentification et shell applicatif", 2)
    img(doc, FIG / "dark_08_login.png", "Figure 11 — Page de connexion (mode sombre)")
    P(doc, "La page de connexion présente d’emblée la logique métier : visualisation des groupes (en service / secours / maintenance) avant même l’authentification. Après cinq échecs, le compte est verrouillé cinq minutes.")
    code_block(doc, "Extrait — LoginAttemptService.java", """
static final int MAX_FAILURES = 5;
static final Duration LOCK = Duration.ofMinutes(5);
// 5 échecs → lockedUntil = now + 5 minutes
""")

    H(doc, "I-2 Accueil technicien et rail de redondance", 2)
    img(doc, FIG / "dark_01_accueil_tech.png", "Figure 12 — Accueil Karim Technicien (CRAH-SI2 en capacité insuffisante)")
    P(doc, "L’accueil s’adapte au rôle. Le technicien voit ses OT et l’état du site. Le rail de redondance (barre supérieure, SSE) reprend les verdicts live : ici CRAH-SI2 en ROUGE (4/6, besoin N=5) pendant que OT-2026-0142 est en cours sur CRAH-12 (garde orange).")

    H(doc, "I-3 Patrimoine", 2)
    img(doc, FIG / "dark_02_patrimoine.png", "Figure 13 — Patrimoine : groupes et 18 équipements")
    P(doc, "Cinq cartes de groupes affichent le verdict de garde, le besoin N et le mode (N+1 ou 2N). La table liste les 18 équipements (Liebert CRV, Symmetra PX, Caterpillar C32, AquaForce 30XA) avec zone, criticité et statut.")

    H(doc, "I-4 Ordres de travail et garde-fou", 2)
    img(doc, FIG / "dark_03_ordres.png", "Figure 14 — Ordres de travail : OT-2026-0142 en cours, garde orange")
    P(doc, "Le cycle complet est branché : création, affectation, démarrage avec garde, clôture avec pièces, annulation motivée. Le scénario de soutenance repose sur OT-2026-0142 (ORANGE) et un second OT qui bascule en ROUGE.")
    code_block(doc, "Extrait — WorkOrderService.java (démarrage + dérogation)", """
// Après évaluation de la garde :
if (decision == Decision.BLOCKED) {
    audit.logIndependent("GUARD_BLOCKED", ...);
    throw new BusinessException("REDUNDANCY_BLOCKED", ...);
}
if (decision == Decision.NEEDS_CONFIRMATION) {
    throw new BusinessException("REDUNDANCY_WARNING", ...);
}
// Dérogation : uniquement si verdict ROUGE + justification ≥ 15 caractères
if (justification == null || justification.trim().length() < 15) {
    throw new IllegalArgumentException(
        "Le motif de dérogation doit faire au moins 15 caractères");
}
""")
    img(doc, UML / "SEQ_BN_02_DemarrerOT.png", "Figure 25 — Séquence boîte noire : démarrer un OT", 5.0)
    img(doc, UML / "ACT_06_Scenario_CRAH12.png", "Figure 27 — Activité : scénario de démonstration CRAH-12", 5.2)

    H(doc, "I-5 Préventif et pièces", 2)
    img(doc, FIG / "dark_04_preventif.png", "Figure 15 — Plans de maintenance préventive")
    img(doc, FIG / "dark_05_pieces.png", "Figure 16 — Pièces : stock valorisé, alerte FILT-HUILE-C32")
    P(doc, "Les plans (filtres G4 90 j, essai GE 30 j, batteries UPS 90 j, CHL 180 j) génèrent des OT sans doublon (cron 6 h + bouton manuel). Le stock affiche la référence sous seuil `FILT-HUILE-C32` (3 en stock pour un seuil de 4).")

    H(doc, "I-6 Assistant RAG — réponse sourcée", 2)
    img(doc, FIG / "dark_06_assistant_rag.png", "Figure 17 — Assistant : alarme température CRAH-12, sources citées, causes probables")
    P(doc, "L’écran en trois colonnes (historique, conversation, contexte) montre une réponse **GROUNDED** : procédures Liebert CRV citées `[1][2]`, inventaire des groupes, rappel du verdict ROUGE sur CRAH-SI2, panneau des causes fréquentes (ventilateur EC 46 %, filtre 27 %, etc.). Moteur : `qwen2.5:7b` + `bge-m3`, corpus indexé.")
    code_block(doc, "Extrait — RagAssistUseCase.java (modes de réponse)", """
public static final String GROUNDED = "GROUNDED";
public static final String LIVE_DATA = "LIVE_DATA";
public static final String GENERAL = "GENERAL";
public static final String UNAVAILABLE = "UNAVAILABLE";
// Pipeline : cache → intention → faits live → retrieve hybride + RRF → LLM
""")
    img(doc, UML / "SEQ_BB_02_Assistant.png", "Figure 26 — Séquence boîte blanche : assistant RAG", 5.0)

    H(doc, "I-7 Profil, dashboards, audit, administration", 2)
    img(doc, FIG / "dark_07_profil.png", "Figure 18 — Profil : thème sombre persisté sur le compte")
    img(doc, FIG / "dark_09_dashboards.png", "Figure 19 — Tableaux de bord direction (disponibilité 99,8 %, MTBF, MTTR, coûts)")
    img(doc, FIG / "dark_10_continuite.png", "Figure 20 — Continuité : 336,8 h de redondance dégradée, 3 dérogations")
    P(doc, "Les mêmes vues SQL alimentent le rapport Power BI Desktop versionné sous `bi/AtlasMaint.pbip` (trois pages : Direction, Fiabilité, Redondance), via le compte lecture seule `atlas_bi`.")
    img(doc, CAPS / "powerbi-direction.png", "Figure 19b — Power BI · Direction (disponibilité, MTBF, MTTR, coût total)")
    img(doc, CAPS / "powerbi-fiabilite.png", "Figure 19c — Power BI · Fiabilité (pannes, MTBF/MTTR, matrice équipement × mois)")
    img(doc, CAPS / "powerbi-redondance.png", "Figure 19d — Power BI · Redondance (heures ORANGE/ROUGE, dérogations)")
    img(doc, FIG / "dark_11_audit.png", "Figure 21 — Journal d’audit append-only (WO_*, PLAN_*, GUARD_*)")
    img(doc, FIG / "dark_12_admin.png", "Figure 22 — Administration : comptes et rôles")
    img(doc, FIG / "dark_13_corpus.png", "Figure 23 — Corpus : 29 documents indexés pour l’assistant")
    img(doc, FIG / "dark_14_eval_rag.png", "Figure 24 — Évaluation RAG : 24/28 (85,7 %), refus 7/7, latence ~26,9 s")
    P(doc, "L’évaluation du 7 décembre 2026 confirme le dépassement de l’objectif CDC (70 %). Les écarts restants sont des formulations du modèle (mots-clés attendus non repris), pas une absence de sources.")

    H(doc, "I-8 Routes frontend", 2)
    code_block(doc, "Extrait — App.tsx (routage et garde de rôles)", """
<Route path="/login" element={<LoginPage />} />
<Route element={<ProtectedRoute />}>
  <Route element={<AppShell />}>
    <Route index element={<HomePage />} />
    <Route path="patrimoine" element={<PatrimoinePage />} />
    <Route path="ordres" element={<WorkOrdersPage />} />
    <Route path="preventif" element={<PreventivePage />} />
    <Route path="stock" element={<StockPage />} />
    <Route path="assistant" element={<AssistantPage />} />
    <Route path="dashboards" element={<DashboardsPage />} />
    <Route path="audit" element={<AuditPage />} />
    <Route path="admin" element={<AdminPage />} />
  </Route>
</Route>
""")

    H(doc, "II — DevOps (implémentation)", 1)
    P(doc, "Le fichier `docker-compose.yml` définit postgres (`pgvector/pgvector:pg17`), api (build Maven) et frontend (nginx). Une commande démarre la démo : `docker compose up -d --build`. Le corpus est monté en lecture seule. Ollama reste sur l’hôte (`host.docker.internal:11434`) pour l’accès GPU.")
    P(doc, "La CI GitHub Actions (`.github/workflows/ci.yml`) lance en parallèle : Temurin 21 + `mvn test` ; Node 24 + lint + build. Pas de déploiement cloud automatique : la livraison PFA est la stack Compose locale, cohérente avec l’IA sur GPU hôte.")
    code_block(doc, "Extrait — docker-compose.yml (services)", """
services:
  postgres:  # pgvector/pgvector:pg17 → :5434
  api:       # Spring Boot → :8082, OLLAMA_BASE_URL=host.docker.internal
  frontend:  # nginx → :3000
""")

    H(doc, "Conclusion du chapitre 4", 2)
    P(doc, "La réalisation couvre le parcours complet de l’opérateur : de la connexion au forçage tracé, de l’assistant sourcé aux KPI de direction et à l’évaluation RAG. Le DevOps rend la démo rejouable.")
    page(doc)

    # ========== CONCLUSION ==========
    H(doc, "CONCLUSION GÉNÉRALE ET PERSPECTIVES", 0)
    P(doc, "AtlasMaint démontre qu’une GMAO de data center peut intégrer, dans un même produit, la discipline des ordres de travail, un **garde-fou de redondance** non négociable, un **assistant documentaire local**, et un **pilotage** aligné sur Power BI. Sur AtlasDC, le système empêche le scénario à éviter — deux arrêts simultanés sous le besoin N — tout en laissant au responsable une dérogation motivée et auditable.")
    P(doc, "Le travail a respecté une trajectoire classique de PFA (cadrage, UML, réalisation itérative, évaluation) sans sacrifier le rendu opérationnel : 44 tests verts, CI, évaluation RAG à 85,7 %, scénario CRAH-12 démontrable.")
    P(doc, "**Perspectives.** (1) Publier le rapport `bi/AtlasMaint.pbip` avec rafraîchissement planifié. (2) Étendre le patrimoine multi-sites. (3) Raffiner le RAG (chunking, warmup). (4) Connecteurs DCIM / alarmes. (5) Secrets managés et déploiement serveur avec Ollama dédié.")
    page(doc)

    H(doc, "RÉFÉRENCES", 0)
    bullet(doc, [
        "Cahier des charges AtlasMaint, v6.1, novembre 2026.",
        "Conception UML AtlasMaint — Conception_UML_AtlasMaint.pdf et conception/.",
        "README.md et HANDOFF.md (état au 7 décembre 2026).",
        "Corpus métier AtlasDC — corpus/atlasdc/.",
        "bi/README.md — vues étoile, rôle atlas_bi, mesures DAX.",
        "Spring Boot 4 Reference Documentation.",
        "PostgreSQL 17 Documentation ; extension pgvector.",
        "Ollama — documentation modèles et API HTTP.",
        "React 19 ; Vite ; MUI 9.",
        "Power BI Desktop — modèle en étoile et DAX.",
        "Uptime Institute — notions de Tier III.",
        "Dépôt : https://github.com/Badr0h/atlasMaint",
    ])
    page(doc)

    H(doc, "ANNEXES", 0)
    H(doc, "Annexe A — Comptes de démonstration", 2)
    P(doc, "Mot de passe : `AtlasMaint2026!` — admin@, responsable@, technicien@, technicien2@, direction@ — domaine atlasmaint.local.", indent=False)
    H(doc, "Annexe B — Scénario CRAH-12", 2)
    bullet(doc, [
        "Technicien → OT-2026-0142 (CRAH-12) → Démarrer → ORANGE → confirmer.",
        "Assistant → alarme haute température → réponse citée.",
        "Second OT sur le même groupe → ROUGE refusé.",
        "Responsable → Forcer (≥ 15 car.) → audit.",
        "Clôture → stock + RETEX.",
        "Direction → Tableaux de bord.",
    ])
    H(doc, "Annexe C — Inventaire UML (26)", 2)
    P(doc, "UC01–UC04 · CL01–CL02 · 8 séquences BN · 6 séquences BB · 6 activités. Exports dans conception/png/ et rapport/figures/uml/.", indent=False)
    H(doc, "Annexe D — Endpoints thématiques", 2)
    P(doc, "/api/auth · /api/assets · /api/work-orders · /api/redundancy · /api/preventive · /api/stock · /api/assistant · /api/stream · /api/notifications · /api/kpis · /api/audit · /api/admin/* · /api/health", indent=False)

    doc.save(OUT)
    print(f"OK → {OUT} ({OUT.stat().st_size // 1024} Ko)")


if __name__ == "__main__":
    build()

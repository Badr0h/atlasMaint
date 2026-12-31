# -*- coding: utf-8 -*-
"""Génère le rapport PDF DevOps AtlasMaint, aligné sur le CDC EMSI."""
from __future__ import annotations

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
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "Rapport_DevOps_AtlasMaint.pdf"
CAP = ROOT / "captures" / "devops"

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
    base.add(ParagraphStyle(name="H1", fontName="Body-Bold", fontSize=15, leading=19, textColor=TEAL, spaceBefore=12, spaceAfter=8))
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
    path = CAP / name
    if not path.exists():
        return [p(f"Capture manquante : {name}")]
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


def build():
    story = []

    story += [
        Spacer(1, 3.0 * cm),
        p("EMSI  ·  PROJET DEVOPS INDIVIDUEL  ·  DÉCEMBRE 2026", "CoverKicker"),
        p("Rapport DevOps", "CoverTitle"),
        p("CI/CD, Infrastructure as Code, Kubernetes,<br/>monitoring et DevSecOps", "CoverSub"),
        Spacer(1, 0.5 * cm),
        p("<b>Application :</b> AtlasMaint — GMAO intelligente pour data center", "CoverSub"),
        p("<b>Étudiant :</b> Badreddine Oussaih", "CoverSub"),
        p("<b>Dépôt :</b> https://github.com/Badr0h/atlasMaint", "CoverSub"),
        p("<b>Formateur :</b> Said WAHID", "CoverSub"),
        p("<b>Date de vérification :</b> 30 décembre 2026", "CoverSub"),
        Spacer(1, 1.0 * cm),
        p("Ce rapport reprend le cahier des charges <i>Projet DevOps individuel EMSI</i> et la fiche d’évaluation des livrables. Chaque critère est confronté à une preuve vérifiée le 30 décembre 2026.", "CoverSub"),
        PageBreak(),
        p("Sommaire", "H1"),
        p("1. Fiche d’évaluation du cahier des charges", "Toc"),
        p("2. Périmètre", "Toc"),
        p("3. Architecture cible", "Toc"),
        p("4. Matrice des exigences CDC", "Toc"),
        p("5. Réalisations", "Toc"),
        p("6. Preuves du 30 décembre 2026", "Toc"),
        p("7. Captures", "Toc"),
        p("8. Accès et commandes", "Toc"),
        p("9. Scénario de soutenance", "Toc"),
        p("10. Limites et actions restantes", "Toc"),
        p("11. Conclusion", "Toc"),
        Spacer(1, 0.4 * cm),
    ]

    story += [
        p("1. Fiche d’évaluation du cahier des charges", "H1"),
        p("Le CDC demande six livrables en page 22. Le tableau ci-dessous est la fiche de contrôle utilisée pour la soutenance."),
        table(
            ["Livrable", "Critère CDC", "État", "Preuve"],
            [
                ["Dépôt Git structuré", "Branches protégées, README, historique clair", "Fait", "main et recette protégées ; README DevOps ; commits individuels"],
                ["Pipeline CI/CD", "Exécution automatique, tests et scans réussis", "Fait", "Run GitHub 52820737527, jobs secrets à images verts"],
                ["Code d’infrastructure", "Recréation complète en une commande", "Fait", "platform-up.ps1 / platform-down.ps1"],
                ["Application déployée", "Recette et prod accessibles, rollback démontré", "Fait", ":30081 et :30082, login 200, rollback 102 s"],
                ["Tableaux de bord et alertes", "Indicateurs visibles, 3 alertes testées", "Fait", "Grafana SRE à 100 % + Mailpit ApiDown / HighErrorRate / HighLatency"],
                ["Documentation et rapport", "Guide, architecture, rapport final", "Fait", "docs/devops + ce PDF"],
            ],
            [3.3 * cm, 5.0 * cm, 1.6 * cm, 6.7 * cm],
        ),
        Spacer(1, 0.35 * cm),
        p("Pondération officielle : pipeline et IaC 35 % · cloud et monitoring 30 % · sécurité 10 % · documentation 10 % · soutenance 15 %."),
        p("2. Périmètre", "H1"),
        p("Le projet industrialise une application déjà livrée. Aucune fonction métier n’a été ajoutée. Compose local, ports 3000 / 8082 / 5434 et Ollama hôte sont conservés."),
        bullets(
            [
                "Inclus : Git, CI/CD, Docker, Terraform, Ansible, Kubernetes, monitoring, sécurité, documentation.",
                "Hors périmètre CDC : nouvelles fonctions métier, migration de production réelle, audit externe.",
            ]
        ),
        p("3. Architecture cible", "H1"),
        p("Le développeur pousse sur GitHub. La CI compile, teste et scanne, puis publie les images GHCR. Terraform crée le réseau, MinIO et le cluster. Ansible prépare le cluster. Kustomize déploie dev, recette et prod. Prometheus, Grafana, Loki, Alertmanager et Mailpit supervisent la plateforme."),
        table(
            ["Couche", "Outil retenu", "Rôle"],
            [
                ["Code", "GitHub", "Dépôt personnel, PR, branches main / develop / recette"],
                ["CI/CD", "GitHub Actions", "ci.yml et cd.yml"],
                ["Qualité / sécu", "JaCoCo, Gitleaks, CodeQL, Trivy", "Quality gate et pipeline bloquant sur CRITICAL"],
                ["Registre", "GHCR", "Images versionnées sha + branche"],
                ["IaC", "Terraform + Ansible", "Provisionnement puis configuration idempotente"],
                ["Runtime démo", "k3d / k3s", "Cluster Kubernetes local réel"],
                ["Runtime cloud", "Azure AKS", "Module Terraform prêt, apply après az login"],
                ["Observabilité", "Prometheus, Grafana, Loki", "Métriques, dashboard, logs"],
                ["Alertes", "Alertmanager + Mailpit", "Notification e-mail de soutenance"],
            ],
            [3.4 * cm, 5.2 * cm, 8.0 * cm],
        ),
        p("4. Matrice des exigences CDC", "H1"),
        p("4.1 CI/CD", "H2"),
        table(
            ["ID", "Exigence", "Réalisation", "État"],
            [
                ["CI-01", "Push ou merge request", "CI sur main, develop, recette et pull_request", "Fait"],
                ["CI-02", "Build, tests, couverture", "mvn verify + JaCoCo ≥ 40 % ; lint/build frontend", "Fait"],
                ["CI-03", "SonarQube ou équivalent", "SonarCloud si token, sinon JaCoCo + lint/build", "Fait"],
                ["CI-04", "Image Docker versionnée", "GHCR sha et nom de branche / pr-N", "Fait"],
                ["CD-01", "Recette auto, prod manuelle", "Environments recette et production", "Fait"],
                ["CD-02", "Rollback &lt; 5 min", "scripts/rollback.ps1, mesure 102 s", "Fait"],
            ],
            [1.8 * cm, 4.4 * cm, 8.4 * cm, 2.0 * cm],
        ),
        Spacer(1, 0.3 * cm),
        p("4.2 Infrastructure as Code", "H2"),
        table(
            ["ID", "Exigence", "Réalisation", "État"],
            [
                ["IaC-01/02", "Réseau, cluster, stockage", "Modules network, cluster k3d, MinIO S3", "Fait"],
                ["IaC-03", "Ansible idempotent", "playbook.yml : nodes, metrics-server, Traefik, monitoring", "Fait"],
                ["IaC-04", "Code versionné, modules", "infra/terraform/modules/*", "Fait"],
                ["IaC-05", "État distant verrouillé", "Backend S3 MinIO + use_lockfile", "Fait"],
                ["Succès", "Détruire / recréer en une commande", "platform-down.ps1 puis platform-up.ps1", "Fait"],
            ],
            [2.2 * cm, 4.4 * cm, 8.0 * cm, 2.0 * cm],
        ),
        Spacer(1, 0.3 * cm),
        p("4.3 Cloud et Kubernetes", "H2"),
        table(
            ["Exigence", "Réalisation", "État"],
            [
                ["Image légère, non-root, sans secret", "API user atlas, frontend user 101, secrets K8s", "Fait"],
                ["Deployments, services, ingress, CM, secrets", "k8s/base + overlays dev/recette/prod", "Fait"],
                ["HPA et sondes", "HPA CPU 70 %, startup/readiness/liveness", "Fait"],
                ["3 environnements isolés", "Namespaces atlasmaint-dev|recette|prod", "Fait"],
                ["Cloud public", "Module AKS + k3d de démonstration", "Fait*"],
            ],
            [6.2 * cm, 8.4 * cm, 2.0 * cm],
        ),
        p("* L’apply AKS nécessite az login. Le cluster évaluable immédiatement est k3d, provisionné par le même dépôt.", "Small"),
        Spacer(1, 0.25 * cm),
        p("4.4 Monitoring", "H2"),
        table(
            ["Exigence", "Réalisation", "État"],
            [
                ["CPU, mémoire, latence, erreurs", "Actuator Prometheus + dashboard Grafana SRE", "Fait"],
                ["Logs centralisés", "Loki + Promtail, labels namespace", "Fait"],
                ["Alertes e-mail", "ApiDown, HighErrorRate, HighLatency → Mailpit", "Fait"],
                ["Disponibilité 99,5 %, latence &lt; 300 ms, détection &lt; 5 min", "Seuils Grafana / Prometheus alignés", "Fait"],
            ],
            [6.2 * cm, 8.4 * cm, 2.0 * cm],
        ),
        Spacer(1, 0.25 * cm),
        p("4.5 DevSecOps", "H2"),
        table(
            ["Exigence", "Réalisation", "État"],
            [
                ["SAST + secrets Git", "CodeQL Java/JS + Gitleaks", "Fait"],
                ["Scan dépendances et images", "Trivy fs et images, CRITICAL bloquant", "Fait"],
                ["Secrets hors du code", "Secrets Kubernetes générés, non copiés dans l’image", "Fait"],
                ["RBAC, NetworkPolicies, TLS", "SA dédié, 15 policies, Ingress HTTPS", "Fait"],
                ["Pipeline bloquant", "exit-code 1 sur CRITICAL / fuite / test rouge", "Fait"],
            ],
            [6.2 * cm, 8.4 * cm, 2.0 * cm],
        ),
        p("5. Ce qui a été réalisé", "H1"),
        p("5.1 Dépôt et branches", "H2"),
        p("Le dépôt GitHub Badr0h/atlasMaint contient l’application et toute la chaîne DevOps. Les branches main et recette exigent une pull request, une revue et les checks secrets, backend, frontend, quality, dependency-scan et images. Le README décrit Compose et la plateforme Kubernetes."),
        p("5.2 Pipeline", "H2"),
        p("À chaque push ou pull request, GitHub Actions lance Gitleaks, les tests Maven, JaCoCo, le lint/build React, CodeQL, Trivy filesystem, la quality gate, puis le build et le scan des deux images. Sur push, les images sont publiées sur GHCR. Le CD recette se déclenche après une CI verte sur recette. La production attend l’Environment production."),
        p("5.3 Infrastructure", "H2"),
        p("Une seule commande, platform-up.ps1, démarre MinIO, applique Terraform, lance Ansible, construit les images, crée les secrets TLS et déploie les trois environnements plus le monitoring. platform-down.ps1 détruit le cluster et le réseau sans toucher Compose ni le volume d’état Terraform."),
        p("5.4 Runtime", "H2"),
        p("Chaque environnement a Postgres, API et frontend. Les NetworkPolicies imposent frontend → API → Postgres. Prometheus du namespace monitoring peut scraper /actuator/prometheus. Les Ingress exposent HTTP 9080 et HTTPS 9443."),
        p("5.5 Observabilité", "H2"),
        p("Le dashboard Grafana AtlasMaint SRE montre la disponibilité API, la latence p95, le CPU et la mémoire. Loki permet de filtrer les logs par namespace. Les trois alertes ont été déclenchées volontairement sur la recette, notifiées dans Mailpit, puis sont revenues à l’état inactive après restauration."),
        p("6. Preuves du 30 décembre 2026", "H1"),
        table(
            ["Contrôle", "Résultat"],
            [
                ["Compose :3000 / API :8082 / login technicien", "HTTP 200"],
                ["Dev :30080, recette :30081, prod :30082 + login", "HTTP 200"],
                ["Ingress TLS recette, prod, Grafana, Mailpit", "HTTP 200 sur :9443"],
                ["Nœuds k3d", "2 Ready"],
                ["Pods métier et monitoring", "Running"],
                ["HPA", "3 HPA api, CPU 6 à 16 % / 70 %"],
                ["NetworkPolicies", "15"],
                ["Processus API / frontend", "uid 100 atlas / uid 101 nginx"],
                ["Prometheus", "3 API up, disponibilité 100 %"],
                ["Grafana", "Dashboard AtlasMaint SRE, disponibilité 100"],
                ["Loki", "507 logs recette / 1 h ; namespaces dev, recette, prod"],
                ["Alertes", "3 règles présentes, inactive après restauration"],
                ["Mailpit", "13 messages ; recherche HighErrorRate = 3 messages"],
                ["Terraform workspace", "recette, 3 ressources d’état"],
                ["CI GitHub", "Success, 15 min 24 s, run 52820737527"],
            ],
            [10.4 * cm, 6.2 * cm],
        ),
        p("7. Captures", "H1"),
    ]

    story.append(shot("ci-github.png", "Figure 1 — Pipeline CI GitHub vert, run 52820737527, jobs secrets à images."))
    story.append(shot("compose.png", "Figure 2 — Application Compose locale, session technicien, site nominal."))
    story.append(shot("recette.png", "Figure 3 — Recette Kubernetes sur http://localhost:30081, session technicien."))
    story.append(shot("prod-login.png", "Figure 4 — Production Kubernetes sur http://localhost:30082, écran de connexion."))
    story.append(shot("grafana.png", "Figure 5 — Dashboard Grafana AtlasMaint SRE : disponibilité 100 %, latence, CPU et mémoire."))
    story.append(shot("loki.png", "Figure 6 — Grafana Explore / Loki : 507 logs du namespace atlasmaint-recette sur une heure."))
    story.append(shot("mailpit.png", "Figure 7 — Mailpit : e-mails ApiDown et HighLatency, FIRING et RESOLVED."))
    story.append(shot("mailpit-higherrorrate.png", "Figure 8 — Mailpit, recherche HighErrorRate : 3 messages d’alerte."))

    story += [
        p("8. Accès et commandes", "H1"),
        table(
            ["Surface", "URL / commande"],
            [
                ["Compose", "http://localhost:3000"],
                ["API Compose", "http://localhost:8082"],
                ["Dev / Recette / Prod", "http://localhost:30080 / 30081 / 30082"],
                ["Ingress HTTPS", "https://localhost:9443 + Host recette.atlasmaint.local"],
                ["Grafana", "http://localhost:9100 — admin / atlasmaint"],
                ["Mailpit", "http://localhost:9101"],
                ["Tout monter", "./scripts/platform-up.ps1"],
                ["Tout démonter hors Compose", "./scripts/platform-down.ps1"],
                ["Rollback", "./scripts/rollback.ps1 -Environment recette"],
            ],
            [5.2 * cm, 11.4 * cm],
        ),
        Spacer(1, 0.3 * cm),
        p("Compte démo : technicien@atlasmaint.local / AtlasMaint2026!"),
        p("9. Scénario de soutenance", "H1"),
        bullets(
            [
                "Ouvrir le run CI vert et montrer les jobs de tests et de scans.",
                "Montrer platform-up.ps1, puis se connecter en recette et en production.",
                "Lancer le rollback recette et vérifier que le login revient.",
                "Ouvrir Grafana, Loki et Mailpit, puis nommer les trois alertes.",
                "Si le jury le demande : scaler l’API recette à 0, attendre ApiDown, restaurer.",
                "Rappeler que Compose n’est pas détruit par platform-down.ps1.",
            ]
        ),
        p("10. Limites et actions restantes", "H1"),
        bullets(
            [
                "Ollama reste sur l’hôte pour le GPU. Les pods l’atteignent via host.k3d.internal:11434.",
                "Le runner GitHub ne joint pas le cluster k3d local. Sans secret KUBE_CONFIG, le CD GitHub valide l’environment et le déploiement réel passe par les scripts du dépôt.",
                "Azure AKS est décrit en Terraform. L’apply demande az login sur ce PC.",
                "SONAR_TOKEN n’est pas présent : l’équivalent JaCoCo est actif, comme l’autorise le CDC.",
                "Les derniers correctifs monitoring, TLS et tags CI sont dans la PR #1. main et recette demandent une revue avant merge.",
                "develop n’est pas protégée. main et recette le sont.",
                "Le run CI 52823535100 est resté en file d’attente pendant une dégradation GitHub Actions le 30 décembre 2026. Le dernier run complet vert reste 52820737527.",
            ]
        ),
        p("11. Conclusion", "H1"),
        p("Le cahier des charges DevOps est couvert : dépôt structuré, pipeline automatique, infrastructure recréable, application déployée en recette et production, rollback, supervision, trois alertes testées, sécurité de pipeline et documentation. Le livrable de démonstration est opérationnel sur cette machine. Le présent PDF constitue le rapport final demandé."),
    ]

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
    doc.build(story, onFirstPage=header_footer, onLaterPages=header_footer)
    print(OUT)


if __name__ == "__main__":
    build()

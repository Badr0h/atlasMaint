# AtlasMaint

**GMAO intelligente pour data center**  
Projet de Fin d’Année — École Marocaine des Sciences de l’Ingénieur (EMSI)

---

<div style="page-break-after: always;"></div>

# PAGE DE GARDE

**Royaume du Maroc**  
**École Marocaine des Sciences de l’Ingénieur — EMSI**

---

**Projet de Fin d’Année**

# AtlasMaint  
### GMAO intelligente pour data center  
#### Garde-fou de redondance · Assistant RAG local · Pilotage décisionnel

---

**Réalisé par**  
Salaheddine Merchich  
Badreddine Oussaih

**Filière**  
Ingénierie Informatique

**Encadrante**  
Mme Ounacer Soumia

**Année universitaire**  
2026 – 2027

**Cas d’étude**  
AtlasDC — data center Tier III (Casablanca), données fictives

---

<div style="page-break-after: always;"></div>

# DÉDICACES

*i*

[À compléter — texte personnel de dédicace]

---

<div style="page-break-after: always;"></div>

# REMERCIEMENTS

*ii*

Nous tenons à exprimer notre reconnaissance à **Mme Ounacer Soumia**, pour son encadrement, ses remarques exigeantes et sa disponibilité tout au long de ce Projet de Fin d’Année.

Nous remercions également le corps professoral de l’EMSI, dont les enseignements en génie logiciel, bases de données et systèmes d’information ont nourri les choix techniques et méthodologiques d’AtlasMaint.

[À compléter — remerciements personnels : famille, binôme, personnes ressources]

Enfin, nous remercions celles et ceux qui ont relu ce rapport et testé les scénarios de démonstration : leurs retours ont permis d’aligner le discours sur l’application réellement livrée.

---

<div style="page-break-after: always;"></div>

# RÉSUMÉ

*iii*

Les data centers maintiennent la continuité de service grâce à des architectures redondantes (N+1, 2N). Pourtant, l’exploitation quotidienne repose souvent sur des outils dispersés — tableurs, procédures PDF, mémoire des techniciens — qui n’empêchent pas deux arrêts simultanés dans un même groupe critique. AtlasMaint répond à ce risque par une GMAO conçue pour le cas d’étude AtlasDC (Tier III, Casablanca) : elle centralise le patrimoine, les ordres de travail, le préventif et le stock ; elle évalue automatiquement la redondance avant toute intervention avec coupure (verdicts VERT, ORANGE, ROUGE) ; elle accélère le diagnostic via un assistant RAG local (Ollama, embeddings pgvector) ; et elle expose des indicateurs de pilotage, en application comme en Power BI.

La solution livrée s’appuie sur Spring Boot 4 / Java 21, React 19, PostgreSQL 17 et Docker Compose. L’évaluation documentaire de l’assistant atteint 85,7 % de réponses correctes sur le corpus AtlasDC, au-delà de l’objectif de 70 % du cahier des charges. Ce rapport présente le contexte, l’analyse, la conception, les choix techniques et la mise en œuvre de bout en bout.

**Mots-clés :** GMAO, redondance, RAG, data center, OT, KPI

---

<div style="page-break-after: always;"></div>

# ABSTRACT

*iv*

Data centers rely on redundant topologies (N+1, 2N) to keep IT load available during maintenance. Day-to-day operations, however, often depend on spreadsheets, PDF procedures and tribal knowledge that do not prevent two concurrent outages in the same critical group. AtlasMaint addresses that gap for the AtlasDC case study (Tier III, Casablanca): a CMMS that consolidates assets, work orders, preventive plans and spare parts; that evaluates redundancy before any outage-related start (GREEN, ORANGE, RED); that speeds diagnosis with a local RAG assistant (Ollama, pgvector); and that exposes operational KPIs both in-app and through Power BI.

The delivered stack uses Spring Boot 4 / Java 21, React 19, PostgreSQL 17 and Docker Compose. Documentary RAG evaluation reaches 85.7 % correct answers on the AtlasDC corpus, above the 70 % target. This report covers context, requirements, conceptual design, technical choices and end-to-end implementation.

**Keywords:** CMMS, redundancy, RAG, data center, work order, KPI

---

<div style="page-break-after: always;"></div>

# LISTE DES ABRÉVIATIONS

*v*

| Abréviation | Signification |
|---|---|
| API | Application Programming Interface |
| BI | Business Intelligence |
| CDC | Cahier des charges |
| CHL | Groupe froid (chiller) |
| CI | Continuous Integration |
| CMMS | Computerized Maintenance Management System |
| CRAH | Computer Room Air Handler |
| DAX | Data Analysis Expressions (Power BI) |
| EMSI | École Marocaine des Sciences de l’Ingénieur |
| GE | Groupe électrogène |
| GMAO | Gestion de Maintenance Assistée par Ordinateur |
| JWT | JSON Web Token |
| KPI | Key Performance Indicator |
| MTBF | Mean Time Between Failures |
| MTTR | Mean Time To Repair |
| OT | Ordre de travail |
| PFA | Projet de Fin d’Année |
| RAG | Retrieval-Augmented Generation |
| RETEX | Retour d’expérience |
| RRF | Reciprocal Rank Fusion |
| SSE | Server-Sent Events |
| UML | Unified Modeling Language |
| UPS | Uninterruptible Power Supply |

---

<div style="page-break-after: always;"></div>

# LISTE DES FIGURES

- Figure 1 — Planning prévisionnel (diagramme de Gantt)  
- Figure 2 — Cas d’utilisation global (UC01)  
- Figure 3 — Cas d’utilisation Module A — GMAO (UC02)  
- Figure 4 — Cas d’utilisation Module B — Assistant RAG (UC03)  
- Figure 5 — Cas d’utilisation Module C — Décisionnel (UC04)  
- Figure 6 — Diagramme d’activité — cycle OT et garde de redondance  
- Figure 7 — Diagramme d’activité — pipeline RAG  
- Figure 8 — Diagramme de classes du domaine (CL01)  
- Figure 9 — Architecture logique des packages (CL02)  
- Figure 10 — Architecture technique déployée (Docker Compose)  
- Figure 11 — Accueil technicien et rail de redondance  
- Figure 12 — Ordres de travail et scénario CRAH-12

*Les figures UML correspondent aux exports PNG du dossier `conception/png/` et au document `Conception_UML_AtlasMaint.pdf`.*

---

# LISTE DES TABLEAUX

- Tableau 1 — Objectifs du projet (O1–O6)  
- Tableau 2 — Exigences non fonctionnelles retenues  
- Tableau 3 — Règles de gestion de la garde de redondance  
- Tableau 4 — Stack logicielle livrée  

*Le rapport privilégie la prose structurée ; les tableaux ci-dessus restent ponctuels et métier.*

---

<div style="page-break-after: always;"></div>

# TABLE DES MATIÈRES

**Introduction générale** ………………………………………………………… 1

**Chapitre 1 — Contexte général du projet**  
 Intro  
 I — Présentation du projet  
  I-1 Problématique  
  I-2 Solution proposée  
 II — Méthodologie de travail et planification  
  II-1 Outils  
  II-2 Diagramme de Gantt  
 Conclusion

**Chapitre 2 — Analyse et conception**  
 Intro  
 I — Étude fonctionnelle  
  I-1 Analyse des besoins fonctionnels  
  I-2 Analyse des besoins non fonctionnels  
 II — Étude conceptuelle  
  II-1 Règles de gestion  
  II-2 Diagrammes UML  
    Cas d’utilisation · Activité · Classe  
 Conclusion

**Chapitre 3 — Étude technique**  
 Intro  
 I — Architecture du projet  
 II — Technologies utilisées  
 III — Environnement de travail  
 Conclusion

**Chapitre 4 — Mise en œuvre**  
 Intro  
 I — Réalisation  
 II — DevOps (implémentation)  
 Conclusion

**Conclusion générale et perspectives**  
**Références**  
**Annexes**

---

<div style="page-break-after: always;"></div>

# INTRODUCTION GÉNÉRALE

Un data center Tier III est conçu pour être maintenu sans interrompre la charge informatique. Cette promesse repose sur la redondance : climatisation en N+1, onduleurs en 2N, groupes électrogènes et production d’eau glacée avec marge. Or, la maintenance quotidienne — correctifs, préventifs, pièces, consignations — se déroule souvent hors système, dans des fichiers partagés et des échanges oraux. Le risque n’est alors plus seulement la panne d’un équipement : c’est la **perte simultanée de la marge** dans un groupe critique.

AtlasMaint est né de ce constat, dans le cadre d’un Projet de Fin d’Année à l’EMSI. Le cas d’étude AtlasDC (Casablanca, code site `ATLASDC`) fournit un patrimoine fictif mais crédible : cinq zones, dix-huit équipements, cinq groupes de redondance. Le projet ne cherche pas à remplacer un DCIM complet ; il livre une GMAO opérationnelle, un garde-fou de redondance avant démarrage avec coupure, un assistant documentaire local, et un couche décisionnelle alignée sur les mêmes formules que Power BI.

Ce rapport suit une architecture fixe. Le **chapitre 1** situe le problème, la solution et la méthode de travail. Le **chapitre 2** formalise les besoins et la conception (règles de gestion, UML). Le **chapitre 3** détaille l’architecture et la stack. Le **chapitre 4** décrit la réalisation et le DevOps. Une conclusion générale ouvre des perspectives, suivie des références et des annexes.

Sauf mention contraire, le texte décrit **l’application livrée** — et non les hypothèses plus larges du cahier des charges initial (parc élargi, autre modèle de langage). Les écarts sont signalés lorsqu’ils éclairent un choix.

---

<div style="page-break-after: always;"></div>

# CHAPITRE 1  
## Contexte général du projet

### Intro

Avant d’entrer dans l’analyse détaillée, ce chapitre ancre AtlasMaint dans son terrain : pourquoi une GMAO « classique » ne suffit pas dans un data center redondant, quelle réponse le projet propose, et comment le binôme a organisé le travail sur huit semaines.

---

## I — Présentation du projet

### I-1 Problématique

Sur un site comme AtlasDC, chaque famille critique (CRAH, UPS, GE, CHL) est dimensionnée pour tolérer l’arrêt d’une unité — parfois d’une chaîne entière. Cette tolérance disparaît dès qu’une deuxième intervention coupe le même groupe pendant que la première est encore ouverte. Les outils du marché gèrent bien les ordres de travail et le stock ; ils savent rarement **calculer, au moment du démarrage**, s’il restera assez d’unités disponibles par rapport au besoin N du groupe.

Trois autres freins se cumulent sur le terrain :

1. **Savoir dispersé.** Les procédures, RETEX et consignations vivent en PDF ou dans la tête des techniciens. Le diagnostic d’une alarme haute température sur un Liebert CRV dépend alors de la présence de la bonne personne.
2. **Pilotage opaque.** Sans indicateurs homogènes (disponibilité, MTBF, MTTR, heures en redondance dégradée, dérogations), la direction ne voit le risque qu’après l’incident.
3. **Souci de souveraineté.** Confier les procédures internes à un assistant cloud n’est pas acceptable pour un site critique : l’IA doit rester locale.

La problématique peut donc se formuler ainsi : *comment centraliser la maintenance d’un data center, empêcher les démarrages qui cassent la redondance, accélérer le diagnostic sans exporter les données, et donner à la direction des indicateurs fiables ?*

### I-2 Solution proposée

AtlasMaint répond par **trois modules cohérents** autour d’un même référentiel métier.

**Module A — GMAO et garde-fou.** Patrimoine (zones, équipements, groupes N / N+1 / 2N), cycle des ordres de travail (création, affectation, démarrage, clôture, annulation), plans préventifs, stock de pièces, journal d’audit. Avant tout démarrage avec coupure, le serveur évalue le groupe : VERT (marge conservée), ORANGE (plus de marge, confirmation obligatoire), ROUGE (capacité insuffisante, HTTP 409 — seule une dérogation du responsable maintenance, justifiée, peut forcer).

**Module B — Assistant RAG local.** Corpus AtlasDC indexé dans PostgreSQL avec pgvector ; recherche hybride et fusion RRF ; génération via Ollama (`qwen2.5:7b`) sur la machine hôte ; citations documentaires `[n]` et faits live `[Dn]` lus en base selon le rôle. Si Ollama est indisponible, la GMAO et la garde restent opérationnelles.

**Module C — Décisionnel.** Quatre pages de tableaux de bord dans l’application (`GET /api/kpis`) et un modèle en étoile pour Power BI (vues `v_dim_*` / `v_fact_*`, compte `atlas_bi` en lecture seule). Les formules sont partagées : application et BI ne divergent pas.

Ces modules servent quatre rôles : technicien, responsable maintenance, direction et administrateur. L’accueil, les menus et les notifications s’adaptent au profil.

**Tableau 1 — Objectifs du projet (O1–O6)**

| Code | Intention |
|---|---|
| O1 | Centraliser OT, stock et préventif sur un référentiel unique |
| O2 | Protéger la continuité par le garde-fou de redondance |
| O3 | Accélérer le diagnostic via l’assistant sourcé |
| O4 | Mesurer la qualité du RAG (objectif ≥ 70 %) |
| O5 | Fournir des KPI de direction cohérents (app + Power BI `bi/AtlasMaint.pbip`) |
| O6 | Garantir sécurité, audit et IA locale |

---

## II — Méthodologie de travail et planification

Le projet s’est déroulé sur **huit semaines**, du cadrage à la démonstration. La méthode a privilégié des livrables visibles à chaque jalon plutôt qu’une conception figée puis un grand bang de code. Les branches Git ont suivi les lots fonctionnels ; la revue croisée entre les deux membres du binôme a précédé chaque fusion locale significative.

### II-1 Outils

Le travail s’est appuyé sur un outillage volontairement resserré, choisi pour coller aux livrables du PFA :

- **Cadrage et exigence** : rédaction du cahier des charges, inventaire du site AtlasDC, glossaire métier.  
- **Conception** : StarUML (`AtlasMaint.mdj`) et PlantUML (26 diagrammes exportés en PNG, dossier PDF de conception).  
- **Développement** : IntelliJ / VS Code, Java 21, Maven, Node 24, Vite.  
- **Données et IA** : PostgreSQL 17 + pgvector, Ollama (`qwen2.5:7b`, embeddings `bge-m3`).  
- **Qualité** : JUnit (profil H2), oxlint, build front TypeScript strict, GitHub Actions.  
- **Décisionnel** : Power BI Desktop sur les vues SQL documentées.  
- **Exécution** : Docker Compose (postgres, api, frontend nginx).  
- **Documentation produit** : README, HANDOFF, corpus `corpus/atlasdc/` consommé aussi par l’assistant.

Aucun outil n’a été introduit « pour le dossier » : chacun apparaît dans la chaîne de fabrication ou dans la démonstration.

### II-2 Diagramme de Gantt

Le planning prévisionnel découpe le projet en six phases enchaînées, avec un chevauchement contrôlé entre conception et premier code.

| Semaine | Phase | Contenu principal |
|---|---|---|
| S1–S2 | Cadrage | Besoin, CDC, périmètre AtlasDC, rôles |
| S2–S3 | Conception | UML, maquettes, socle Docker / auth |
| S3–S4 | Module A | Patrimoine, OT, garde, stock, préventif, audit |
| S5–S6 | Module B | Corpus, ingestion, RAG, évaluation |
| S7 | Module C | KPI API, vues BI, seed historique |
| S8 | Intégration | SSE, polish UI, CI, scénario CRAH-12, démo |

**Figure 1 — Planning prévisionnel (vue Gantt)**

Les jalons J1 à J6 ont servi de points de bascule : pas de « Module B » tant que le cycle OT et la garde n’étaient pas démontrables ; pas de polish UI tant que l’évaluation RAG n’avait pas dépassé le seuil du CDC.

---

### Conclusion du chapitre 1

AtlasMaint s’attaque à un risque concret de data center — la perte de redondance sous maintenance concurrente — en combinant GMAO, garde-fou, assistant local et pilotage. La méthode en huit semaines, outillée sans superflu, a permis de livrer un système cohérent plutôt qu’une collection de prototypes. Le chapitre suivant formalise ce que le système doit faire et comment il a été conçu.

---

<div style="page-break-after: always;"></div>

# CHAPITRE 2  
## Analyse et conception

### Intro

Ce chapitre traduit le besoin métier en exigences, puis en règles et en modèles UML. L’étude fonctionnelle fixe *quoi* ; l’étude conceptuelle fixe *comment le métier décide* et *comment les acteurs dialoguent avec le système*.

---

## I — Étude fonctionnelle

### I-1 Analyse des besoins fonctionnels

Les besoins s’organisent autour des quatre acteurs et des trois modules.

**Authentification et profil.** Connexion JWT, gestion du profil (nom, mot de passe, thème clair/sombre). Après cinq échecs de login, le compte est temporairement verrouillé cinq minutes.

**Patrimoine.** Consultation des zones (SI1, SI2, ELEC, GE, TOIT), des dix-huit équipements et des cinq groupes de redondance, avec historique d’interventions. Les liens profonds `?group=` ouvrent directement un groupe.

**Ordres de travail.** Création, affectation, démarrage, clôture (code panne pour un correctif, rapport non vide, pièces consommées) et annulation (responsable ou administrateur, motif saisi dans une fenêtre dédiée, journalisé). Vues liste et par statut ; deep link `?wo=`.

**Garde de redondance.** Évaluation serveur au démarrage si l’OT exige une coupure ; confirmation ORANGE ; blocage ROUGE ; dérogation réservée au responsable maintenance.

**Préventif.** Plans périodiques ; génération des OT échus (cron matinal et déclenchement manuel) sans doublon le même jour.

**Pièces.** Références, seuils, mouvements, valeur de stock ; sortie automatique à la clôture ; réceptions côté responsable / admin.

**Assistant.** Conversation sourcée, historique, contexte équipement ; modes `GROUNDED`, `LIVE_DATA`, `GENERAL`, `UNAVAILABLE` ; streaming SSE ; droits différenciés selon le rôle.

**Notifications temps réel.** Cloche alimentée par SSE (affectations, verdicts de garde, stock sous seuil), avec navigation vers l’entité concernée.

**Tableaux de bord.** Quatre pages — vue d’ensemble, fiabilité, continuité, coûts — sur des périodes 1 / 3 / 6 / 12 mois, avec écart par rapport à la période précédente.

**Audit et administration.** Journal append-only des actions sensibles ; gestion des utilisateurs et du corpus ; lancement de l’évaluation RAG.

### I-2 Analyse des besoins non fonctionnels

**Tableau 2 — Exigences non fonctionnelles retenues**

| Domaine | Exigence retenue dans la livraison |
|---|---|
| Sécurité | JWT, rôles Spring Security, BCrypt, validation des entrées, throttling login, compte BI lecture seule |
| Traçabilité | Audit sur forçages, changements de statut, clôtures, annulations, administration |
| Performance | Garde sous la seconde ; pages interactives ; assistant en streaming (warmup plus long, réponses suivantes plus courtes) |
| Disponibilité partielle | GMAO, garde et KPI utilisables si Ollama est arrêté |
| Souveraineté | Aucun appel cloud pour l’IA ; Ollama sur l’hôte |
| Portabilité | Démarrage par `docker compose up -d --build` |
| Maintenabilité | Couches backend, OpenAPI (springdoc), 44 tests Maven, CI GitHub Actions |
| Ergonomie | Interface en français, thème clair/sombre, verdicts couleur *et* libellé |
| Conformité pédagogique | Données 100 % fictives |

Ces exigences ont guidé des arbitrages concrets : client HTTP Ollama plutôt qu’un couplage cloud ; SSE plutôt que WebSocket pour les notifications unidirectionnelles ; vues SQL partagées plutôt que deux calculs KPI divergents.

---

## II — Étude conceptuelle

### II-1 Règles de gestion

Les règles de gestion d’AtlasMaint ne sont pas des slogans : elles sont codées et documentées dans le corpus (`PROC_Cycle_OT_et_Garde`, `PROC_Preventif_et_Stock`, `ORG_Roles_AtlasMaint`, `INV_Equipements_Groupes`, `REF_Indicateurs`).

**Cycle de vie d’un OT.** Un ordre passe par *Créé*, *Affecté*, *En cours*, *Clôturé* ; *Annulé* sort du flux. Un OT est en retard s’il est encore créé ou affecté et que sa fin planifiée est dépassée ; un OT *en cours* n’est pas compté en retard. L’annulation exige un motif d’au moins quinze caractères côté interface et écrit l’événement dans l’audit ; si l’intervention était en cours avec coupure, l’équipement redevient opérationnel.

**Disponibilité dans un groupe.** Un équipement compte comme disponible s’il est *opérationnel* ou *dégradé*. *En panne* ou *hors service* ne comptent plus. Après un démarrage avec coupure, l’unité arrêtée sort du décompte.

**Tableau 3 — Règles de la garde de redondance**

| Verdict | Condition (disponibles restants vs N) | Effet |
|---|---|---|
| VERT | reste > N | Démarrage immédiat |
| ORANGE | reste = N | Confirmation explicite obligatoire |
| ROUGE | reste < N | Refus serveur (409) ; dérogation manager + justification ≥ 15 caractères |

La dérogation est **réservée au rôle `MAINTENANCE_MANAGER`**. L’administrateur, bien que puissant sur le reste du système, ne peut pas forcer un démarrage ROUGE : la séparation des pouvoirs est volontaire.

**Clôture.** Code panne obligatoire pour un correctif ; rapport non vide ; pièces → sortie de stock au prix figé ; alerte si quantité ≤ seuil ; rapport réinjecté dans la base de connaissances.

**Préventif.** Génération idempotente : pas de second OT le même jour pour le même plan échu.

**Indicateurs.** Disponibilité = 1 − (heures d’arrêt / heures-équipement) ; MTBF et MTTR non affichés s’il n’y a aucune panne sur la période ; part du préventif = P / (P+C) sur les démarrages ; heures ORANGE et ROUGE suivies ; écart relatif vs période précédente, avec mention « stable » si l’écart est négligeable.

**Droits de l’assistant live.** Le technicien voit ses OT, pas les KPI agrégés ; la direction voit les agrégats, pas le détail des OT d’autrui ; le responsable et l’admin voient l’ensemble. Une question d’électricité rappelle la consignation AtlasDC, même en mode réponse générale.

### II-2 Diagrammes UML

La conception UML d’AtlasMaint compte **vingt-six diagrammes** (cas d’utilisation, classes, séquences boîte noire et boîte blanche, activités). Le présent rapport met en avant les trois familles demandées par l’architecture du mémoire : cas d’utilisation, activité et classe. Les sources et exports se trouvent dans `conception/` ; le dossier PDF `Conception_UML_AtlasMaint.pdf` regroupe le rendu de présentation.

#### Cas d’utilisation

Quatre diagrammes découpent le système.

- **UC01 — Global** : vue d’ensemble des acteurs (Technicien, Responsable maintenance, Administrateur, Direction) et des grands paquets fonctionnels.  
- **UC02 — Module A (GMAO)** : patrimoine, OT, garde, dérogation (responsable), préventif, stock, audit.  
- **UC03 — Module B (RAG)** : chat assistant (tech / resp / admin), ingestion et évaluation (admin).  
- **UC04 — Module C (BI)** : consultation des tableaux de bord (responsable, direction, admin).

**Figure 2 — Cas d’utilisation global (UC01)**  
*Source : `conception/png/UC01_Global.png`*

**Figure 3 — Module A GMAO (UC02)**  
*Source : `conception/png/UC02_ModuleA_GMAO.png`*

**Figure 4 — Module B RAG (UC03)**  
*Source : `conception/png/UC03_ModuleB_RAG.png`*

**Figure 5 — Module C BI (UC04)**  
*Source : `conception/png/UC04_ModuleC_BI.png`*

Ces diagrammes fixent une règle structurante : la direction **lit** ; elle ne démarre pas d’intervention et ne signe pas de dérogation. L’administrateur configure et audite ; il n’usurpe pas le pouvoir de forçage du responsable.

#### Activité

Les diagrammes d’activité capturent les enchaînements où l’erreur humaine est coûteuse.

**Figure 6 — Cycle OT et garde de redondance**  
*Source : `conception/png/` — activité ACT_01 (cycle OT + garde)*  
Le flux montre le point de décision VERT / ORANGE / ROUGE au démarrage, la boucle de confirmation ORANGE, et la branche de dérogation ROUGE.

**Figure 7 — Pipeline RAG**  
*Source : activité ACT_02 (pipeline RAG)*  
Une question traverse le cache (exact ou sémantique), la détection d’intention, la collecte de faits live, la retrieval hybride + RRF, puis le choix du mode de réponse. Les réponses live ne sont pas mises en cache ; seules les réponses documentaires sourcées non refusées le sont.

D’autres activités documentent la dérogation, la clôture avec stock, le chat avec refus, et le scénario de démonstration CRAH-12 — utile pour la soutenance autant que pour le développement.

#### Classe

**Figure 8 — Diagramme de classes du domaine (CL01)**  
*Source : `conception/png/CL01_Domaine.png`*

Le modèle regroupe notamment : `User` et `Role` ; `Site`, `Equipment`, `RedundancyGroup` ; `WorkOrder`, `Intervention`, `FailureCode` ; `MaintenancePlan` ; `SparePart`, `StockMovement` ; `RedundancyOverride` ; `Document` / chunks de connaissance ; sessions et messages d’assistant ; `AuditLog`. Les associations expriment la composition patrimoine (site → équipements / groupes) et le lien OT → équipement → groupe, indispensable au calcul de garde.

**Figure 9 — Packages / architecture logique (CL02)**  
*Source : `conception/png/CL02_Packages.png`*

CL02 sépare présentation, application, domaine et infrastructure — miroir de l’organisation des packages Java `ma.emsi.atlasmaint.*`. Cette séparation a permis d’isoler le cas d’usage RAG (`RagAssistUseCase`) des adaptateurs Ollama et pgvector.

Les diagrammes de séquence (authentification JWT, démarrer OT, dérogation, clôturer, assistant, ingestion, dashboards, préventif), en boîte noire puis boîte blanche, complètent le dossier de conception sans être reproduits ici en entier : ils sont disponibles dans le PDF UML et dans `conception/png/`.

---

### Conclusion du chapitre 2

L’analyse a produit un périmètre fonctionnel net, des exigences non fonctionnelles actionnables, et surtout un corps de règles de gestion — garde, OT, rôles, indicateurs — qui structure tout le reste du projet. Les UML ne décorent pas le rapport : ils ont guidé l’implémentation et le scénario de démo. Le chapitre 3 décrit comment ces modèles se matérialisent techniquement.

---

<div style="page-break-after: always;"></div>

# CHAPITRE 3  
## Étude technique

### Intro

Ce chapitre présente l’architecture déployée, les technologies réellement utilisées et l’environnement dans lequel le binôme a construit et vérifié AtlasMaint. Les versions citées correspondent au dépôt livré, non à des intentions abandonnées du CDC.

---

## I — Architecture du projet

AtlasMaint suit une architecture en trois conteneurs orchestrés par Docker Compose, plus un service d’IA sur l’hôte.

**Figure 10 — Architecture technique déployée**

**Frontend.** SPA React routée (accueil par rôle, patrimoine, OT, préventif, pièces, assistant plein écran, tableaux de bord, audit, administration, profil). L’`AppShell` impose un menu permanent de 232 px ; le rail de redondance vit dans la barre supérieure et se met à jour par SSE.

**Backend.** API REST structurée par domaines (`auth`, `asset`, `workorder`, `redundancy`, `preventive`, `stock`, `kpi`, `audit`, `notification`, `realtime`, `knowledge`, `user`). Les cas d’usage applicatifs appellent le domaine ; l’infrastructure porte JPA, Flyway, le hub SSE et le client Ollama.

**Données.** Migrations Flyway V1 à V9 : schéma métier, seed AtlasDC, knowledge/RAG, historique simulé (mai–novembre 2026, graine `setseed(0.42)`), vues BI, temps réel / assistant, liens de notifications, thème utilisateur.

**Temps réel.** Un hub SSE (`GET /api/stream`) pousse les événements de notification et le streaming des réponses assistant. Ce choix évite la complexité d’un canal bidirectionnel là où le serveur est la seule source d’événements.

**Décisionnel.** Les vues `v_dim_*` et `v_fact_*` alimentent à la fois `GET /api/kpis` et Power BI. Une seule vérité métrique.

---

## II — Technologies utilisées

**Tableau 4 — Stack logicielle livrée**

| Couche | Choix | Motif court |
|---|---|---|
| Langage API | Java 21 | LTS, records, virtual threads prêts |
| Framework | Spring Boot 4.0.x | Security, Data JPA, validation |
| Auth | JWT (jjwt 0.12.6) | Stateless, adapté à la SPA |
| API docs | springdoc 2.8.x | Contrat OpenAPI pour tests et démo |
| Base | PostgreSQL 17 + pgvector | Relationnel + similarité vectorielle |
| Front | React 19.3, Vite 8.3, TypeScript | SPA moderne, build rapide |
| UI | MUI 9, Archivo Variable | Composants solides, identité propre |
| Charts | Recharts 3.x | KPI intégrés |
| IA | Ollama + qwen2.5:7b + bge-m3 | Local, sans cloud |
| Conteneurs | Docker Compose, nginx 1.27, Node 24 | Parité démo / CI |
| BI | Power BI + SQL étoile | Attendu direction / PFA |

Le cahier des charges évoquait Ministral et Spring AI. La livraison a tranché pour un **client HTTP Ollama** et le modèle `qwen2.5:7b` : plus simple à opérer sur poste étudiant, suffisant pour l’objectif de 70 %, mesuré à **85,7 %** sur les questions documentaires. Les embeddings `bge-m3` tournent en CPU (`OLLAMA_EMBEDDING_NUM_GPU=0`) pour éviter des `NaN` observés sur certains GPU en FP16.

Côté documents métier, PDFBox et Apache POI permettent l’ingestion PDF/DOCX du corpus. L’identité visuelle (graphite `#1E2628`, pétrole `#1D5C5A`, toile `#EEF0EF`) est centralisée dans `frontend/src/tokens.ts`.

---

## III — Environnement de travail

L’environnement de développement et de démonstration est volontairement reproductible.

**Machine de développement.** Windows 10/11, Docker Desktop, Ollama installé sur l’hôte (accès GPU pour la génération), JDK 21 et Node 24 en local pour le mode hors compose si besoin.

**Ports.** Frontend `3000`, API `8082`, PostgreSQL `5434`, Ollama `11434` (hôte). Le conteneur API joint Ollama via `host.docker.internal`.

**Comptes de démonstration.** Cinq comptes `*@atlasmaint.local` (admin, responsable Sara, techniciens Karim et Youssef, direction Nadia), mot de passe commun de démo — à remplacer en exploitation réelle.

**Qualité.** Quarante-quatre tests Maven sur profil H2 (sans Ollama) ; lint et build frontend ; workflow GitHub Actions sur push/PR vers `main`.

**Corpus.** Vingt-trois documents indexés (procédures PDF/DOCX et guides Markdown) sous `corpus/atlasdc/`, montés en lecture seule dans le conteneur API. L’évaluation repose sur `corpus/eval/questions.json` (35 questions).

**Conception.** StarUML + PlantUML + exports PNG/PDF. Les maquettes d’écrans (`maquettes/`) ont précédé le branchement API.

---

### Conclusion du chapitre 3

L’architecture privilégie la clarté opérationnelle : trois services Docker, une IA locale sur l’hôte, une base unique pour métier, RAG et BI. Les technologies ont été choisies pour tenir la démo PFA et les contraintes de souveraineté, non pour maximiser le nombre de logos. Le chapitre 4 montre ce que cette base a permis de réaliser.

---

<div style="page-break-after: always;"></div>

# CHAPITRE 4  
## Mise en œuvre

### Intro

La mise en œuvre convertit conception et architecture en produit utilisable. Ce chapitre décrit d’abord les réalisations fonctionnelles visibles à l’écran et dans l’API, puis le socle DevOps qui les rend reproductibles.

---

## I — Réalisation

### Socle et sécurité

L’API authentifie par JWT après `POST /api/auth/login`. Les rôles Spring Security protègent les routes ; le service de tentatives de connexion applique le verrouillage temporaire. Le profil utilisateur (`/profil`) permet de changer nom, mot de passe et thème ; l’administrateur peut réinitialiser un compte tiers depuis `/admin`.

### Exploitation GMAO

**Accueil par rôle.** Le technicien voit ses OT *En cours* et *À traiter*. Le responsable voit les files d’attente décisionnelles : OT bloqués ROUGE, sans technicien, en retard, pièces sous seuil. La direction accède directement aux tableaux de bord, avec le bandeau de redondance.

**Patrimoine.** Les dix-huit équipements (Liebert CRV, Symmetra PX, Caterpillar C32, AquaForce 30XA) et les groupes `CRAH-SI1`, `CRAH-SI2`, `UPS-2N`, `GE-N1`, `CHL-N1` sont consultables ; le rail de redondance reflète l’état live.

**Ordres de travail.** Le cycle complet est branché : création, affectation, démarrage avec garde, clôture avec pièces, annulation motivée. Les scénarios `OT-2026-0142` (CRAH-12, ORANGE) et `OT-2026-0143` (CRAH-14, ROUGE) structurent la démonstration de soutenance.

**Figure 11 — Accueil technicien et rail de redondance**

L’accueil de Karim Technicien affiche l’état du site (ici capacité insuffisante sur CRAH-SI2), le détail des groupes et l’intervention en cours OT-2026-0142 (CRAH-12, garde orange). Le rail de redondance dans la barre supérieure reprend les mêmes verdicts en temps réel.

**Préventif et pièces.** Les plans (filtres G4, batteries UPS, essai GE, etc.) génèrent des OT sans doublon. Le stock affiche notamment la référence démo sous seuil `FILT-HUILE-C32`.

**Figure 12 — Ordres de travail et scénario CRAH-12**

L’écran *Ordres de travail* montre OT-2026-0142 en cours sur CRAH-12, type correctif, priorité haute, garde orange. Groupe `CRAH-SI2` : six unités, N = 5. Démarrer CRAH-12 seul → ORANGE (5/5). Si un second CRAH du groupe est déjà arrêté, un nouveau démarrage tombe en ROUGE ; seul le responsable force avec justification tracée. La clôture remet l’équipement en service, décrémente le stock et enrichit la base de connaissances.

### Assistant et temps réel

L’écran assistant occupe trois colonnes : historique daté, conversation, panneau de contexte (équipement, causes, état du moteur). Le pipeline implémenté suit :

1. cache exact / sémantique (hors faits live et hors fil déjà engagé) ;  
2. détection d’intention (`QuestionIntent`) ;  
3. collecte de faits (`LiveDataService`) selon le rôle ;  
4. retrieval hybride + RRF ;  
5. rendu `LIVE_DATA` direct, ou appel LLM grounded / general.

Le streaming SSE permet de changer de page pendant qu’une réponse longue arrive ; une pastille rappelle qu’une génération est en cours. L’évaluation du 7 décembre 2026 : **24/28** réponses documentaires correctes (**85,7 %**), **7/7** refus ou réponses générales justifiés. L’objectif CDC de 70 % est atteint.

### Pilotage

Les quatre pages KPI consomment `GET /api/kpis` sur les mêmes vues que Power BI. Les écarts vs période précédente aident la direction à lire une tendance sans ouvrir un fichier externe. Le journal d’audit conserve forçages, annulations et actions d’administration.

Le rapport Power BI Desktop est versionné sous `bi/AtlasMaint.pbip` (pages Direction, Fiabilité, Redondance). Captures : `rapport/captures/powerbi-direction.png`, `powerbi-fiabilite.png`, `powerbi-redondance.png`.

### Écarts assumés avec le CDC v6.1

Le cahier des charges imaginait un parc plus large (~80 équipements) et une autre stack IA. La livraison recentre le discours sur **18 équipements**, **5 groupes**, **5 zones**, et le couple **qwen2.5:7b + client HTTP Ollama**. Le rapport Power BI est versionné sous `bi/AtlasMaint.pbip` (pages Direction, Fiabilité, Redondance), branché sur les mêmes vues et le rôle `atlas_bi`. Ces écarts ne diminuent pas la démonstration : ils la rendent exécutable sur un poste étudiant.

---

## II — DevOps (implémentation)

### Conteneurisation

Le fichier `docker-compose.yml` définit trois services :

- **postgres** — image `pgvector/pgvector:pg17`, volume nommé, healthcheck `pg_isready` ;  
- **api** — build Maven multi-stage, variables JWT / Ollama / corpus, montage lecture seule de `./corpus` ;  
- **frontend** — build Node puis nginx servant le bundle et proxyfiant `/api`.

Une commande suffit à la démo :

```bash
docker compose up -d --build
```

La remise à zéro du jeu de données (`docker compose down -v`) régénère le seed et réindexe le corpus — utile avant une soutenance, à éviter en plein scénario.

### Intégration continue

Le workflow `.github/workflows/ci.yml` lance deux jobs en parallèle sur push/PR :

- backend : Temurin 21, `mvn -B test`, publication des Surefire en cas d’échec ;  
- frontend : Node 24, `npm ci`, lint, build.

Il n’y a pas de déploiement cloud automatique : le mode de livraison du PFA est la stack Compose locale, ce qui colle à la contrainte d’IA sur GPU hôte.

### Configuration

Les secrets et réglages passent par l’environnement (`.env.example`) : identifiants Postgres, `JWT_SECRET`, origines CORS, URL Ollama, seuil de similarité RAG (0,55), chemin du corpus et fichier d’évaluation. Le cron préventif (`0 0 6 * * *`) et le taux horaire de coût (`HOURLY_RATE`) sont paramétrables côté API.

### Pratiques de livraison

Branches par lot fonctionnel, commits thématiques (socle, GMAO, garde, RAG, KPI, SSE, polish). Helpers PowerShell (`scripts/api.ps1`) pour les appels API de vérification. Rebuild isolé du front sans redémarrer l’API : `docker compose up -d --no-deps --build frontend` — détail opérationnel qui a évité d’interrompre des évaluations RAG en mémoire.

---

### Conclusion du chapitre 4

La réalisation couvre le parcours complet de l’opérateur : de l’accueil contextualisé au forçage tracé, de l’assistant sourcé aux KPI de direction. Le DevOps ne se limite pas à « ça tourne chez nous » : Compose, CI et paramétrage rendent la démo rejouable. Il reste des perspectives d’industrialisation — abordées en conclusion générale.

---

<div style="page-break-after: always;"></div>

# CONCLUSION GÉNÉRALE ET PERSPECTIVES

AtlasMaint démontre qu’une GMAO de data center peut intégrer, dans un même produit, la discipline des ordres de travail, un **garde-fou de redondance** non négociable au démarrage, un **assistant documentaire local**, et un **pilotage** aligné sur Power BI. Sur le cas AtlasDC, le système empêche concrètement le scénario à éviter — deux arrêts simultanés sous le besoin N — tout en laissant au responsable maintenance la possibilité d’une dérogation motivée et auditable.

Le travail a respecté une trajectoire classique de PFA (cadrage, conception UML, réalisation itérative, évaluation) sans sacrifier le rendu opérationnel : quarante-quatre tests verts, CI GitHub Actions, évaluation RAG à 85,7 %, scénario CRAH-12 démontrable.

**Perspectives.** Plusieurs prolongements naturels s’offrent après le PFA :

1. **Industrialisation BI** — publier le rapport `bi/AtlasMaint.pbip` avec rafraîchissement planifié.  
2. **Périmètre patrimoine** — étendre le nombre d’équipements et de sites sans changer le modèle de groupes.  
3. **RAG** — réduire les écarts restants d’évaluation (formulations du modèle), raffiner le chunking, explorer un modèle plus léger pour le warmup.  
4. **Intégrations** — connecteurs vers un DCIM ou une GMAO existante, webhooks d’alarmes.  
5. **Exploitation** — politiques de mots de passe individuels, secrets managés, éventuel déploiement serveur avec Ollama dédié.

AtlasMaint n’est pas une maquette d’écrans : c’est une application complète, contrainte par des règles métier de data center, prête à être présentée, critiquée et prolongée.

---

<div style="page-break-after: always;"></div>

# RÉFÉRENCES

[1] Cahier des charges AtlasMaint, version 6.1, novembre 2026.  
[2] Conception UML AtlasMaint — `Conception_UML_AtlasMaint.pdf` et sources `conception/`.  
[3] Documentation produit — `README.md`, `HANDOFF.md` (état au 7 décembre 2026).  
[4] Corpus métier AtlasDC — `corpus/atlasdc/` (SITE, INV, ORG, PROC, REF, GUIDE, GLOSSAIRE).  
[5] Module BI — `bi/README.md` (vues étoile, rôle `atlas_bi`, mesures DAX).  
[6] Spring Boot Reference Documentation, version 4.x.  
[7] PostgreSQL 17 Documentation ; extension pgvector.  
[8] Ollama — documentation modèles et API HTTP.  
[9] React Documentation (v19) ; Vite ; MUI.  
[10] Power BI Desktop — modèle en étoile et DAX.  
[11] Uptime Institute — notions de Tier (maintenance concurrente, Tier III).  
[12] Gamma et al., *Design Patterns* — inspiration de séparation couches / ports-adaptateurs.  
[13] Dépôt source — https://github.com/Badr0h/atlasMaint  

---

<div style="page-break-after: always;"></div>

# ANNEXES

## Annexe A — Comptes de démonstration

Mot de passe commun de démo : `AtlasMaint2026!`  
`admin@atlasmaint.local` · `responsable@atlasmaint.local` · `technicien@atlasmaint.local` · `technicien2@atlasmaint.local` · `direction@atlasmaint.local`

## Annexe B — Scénario de démonstration CRAH-12 (résumé opératoire)

1. Technicien → OT-2026-0142 (CRAH-12) → Démarrer → ORANGE → confirmer.  
2. Assistant depuis l’OT → question alarme haute température CRAH → réponse citée.  
3. Technicien → OT-2026-0143 (CRAH-14) → Démarrer → ROUGE refusé.  
4. Responsable → Forcer avec justification ≥ 15 caractères → audit.  
5. Clôture OT-2026-0142 → stock, RETEX, équipement opérationnel.  
6. Direction → Tableaux de bord (1 / 3 / 6 / 12 mois).

## Annexe C — Inventaire des diagrammes UML (26)

Cas d’utilisation : UC01 à UC04.  
Classes : CL01, CL02.  
Séquences boîte noire : 8.  
Séquences boîte blanche : 6.  
Activités : 6.  
Détail et exports : `conception/README.md`.

## Annexe D — Endpoints thématiques

`/api/auth` · `/api/assets` · `/api/work-orders` · `/api/redundancy` · `/api/preventive` · `/api/stock` · `/api/assistant` · `/api/stream` · `/api/notifications` · `/api/kpis` · `/api/audit` · `/api/admin/*` · `/api/health`

## Annexe E — Glossaire métier court

**Garde** — contrôle automatique de redondance au démarrage avec coupure.  
**Dérogation** — autorisation motivée du responsable malgré un verdict ROUGE.  
**Consignation** — procédure de mise hors tension sécurisée (documents SEC_*).  
**Corpus** — ensemble des documents indexés pour l’assistant.

---

*Fin du rapport — AtlasMaint — PFA EMSI 2026–2027*

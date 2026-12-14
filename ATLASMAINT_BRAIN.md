# AtlasMaint — cerveau projet (contexte unique pour IA)

> **Rôle de ce fichier.** Il est **autonome**. Une IA qui ne lit que ce document doit pouvoir comprendre le produit, le métier, la stack, les features, les règles, les fichiers clés, comment lancer, quoi ne pas casser, et l’état réel livré.  
> **Date de vérité :** 7 décembre 2026.  
> **Priorité :** décrire l’**application livrée**, pas les hypothèses abandonnées du CDC v6.1.

---

## 0. En une phrase

**AtlasMaint** est une **GMAO intelligente pour data center** (PFA EMSI) : ordres de travail + **garde-fou de redondance** (VERT/ORANGE/ROUGE) + **assistant RAG local** (Ollama) + **KPI / Power BI**, sur le cas fictif **AtlasDC** (Tier III, Casablanca).

---

## 1. Identité projet

| Champ | Valeur |
|--------|--------|
| Nom | AtlasMaint |
| Type | PFA — Projet de Fin d’Année |
| École | EMSI (École Marocaine des Sciences de l’Ingénieur) |
| Année | 2026–2027 |
| Binôme | Salaheddine Merchich · Badreddine Oussaih |
| Encadrante | Mme Ounacer Soumia |
| Dépôt | https://github.com/Badr0h/atlasMaint |
| Cas d’étude | AtlasDC (`ATLASDC`) — data center Tier III fictif, Casablanca |
| Données | 100 % fictives / simulées |
| Rapport PFA | `rapport/AtlasMaint_Rapport_PFA_Final_10.docx` (+ sources MD/scripts) |
| Handoff court | `HANDOFF.md` (état git / pièges) |
| README run | `README.md` |

### Écarts CDC v6.1 ↔ livré (IMPORTANT)

| CDC v6.1 | Livré |
|----------|--------|
| ~80 équipements, ~15 groupes | **18** équipements, **5** groupes, **5** zones |
| Ministral + Spring AI | **qwen2.5:7b** + client HTTP Ollama |
| Eval 30 questions | **35** questions ; **24/28 = 85,7 %** doc |
| Fichier Power BI | Projet texte `bi/AtlasMaint.pbip` (Direction, Fiabilité, Redondance) |
| 4 zones | **5** zones : SI1, SI2, ELEC, GE, TOIT |

**Toujours parler du livré** dans le rapport, la démo, les réponses IA.

---

## 2. Problème métier & solution

### Problème
Dans un DC redondant (N+1, 2N), deux interventions avec coupure sur le **même groupe** peuvent faire passer sous le besoin **N** → risque d’incident. Les GMAO classiques gèrent OT/stock mais **ne calculent pas la redondance au démarrage**. Le savoir est en PDF ; le pilotage est opaque ; l’IA cloud n’est pas acceptable.

### Solution — 3 modules
1. **Module A — GMAO + garde-fou** : patrimoine, OT, préventif, stock, audit, verdict VERT/ORANGE/ROUGE avant démarrage avec coupure.
2. **Module B — Assistant RAG local** : corpus indexé (pgvector), hybrid retrieve + RRF, Ollama local, citations `[n]` + faits live `[Dn]`.
3. **Module C — Décisionnel** : `GET /api/kpis` (4 pages UI) + vues SQL étoile pour Power BI (`atlas_bi`).

---

## 3. Stack exacte (livrée)

| Couche | Techno |
|--------|--------|
| Frontend | React **19.3**, Vite **8.3**, TypeScript, MUI **9**, Recharts, Archivo Variable |
| Backend | Java **21**, Spring Boot **4.x**, Flyway, JPA, springdoc, jjwt **0.12.6** |
| Auth | JWT + Spring Security ; rôles multi-valués |
| Base | PostgreSQL **17** + **pgvector** (`pgvector/pgvector:pg17`) |
| IA | Ollama hôte : chat `qwen2.5:7b`, embeddings `bge-m3` (CPU forcé) |
| BI | Vues `v_dim_*` / `v_fact_*` + Power BI Desktop |
| Run | Docker Compose : `postgres` + `api` + `frontend` (nginx) |
| CI | GitHub Actions : `mvn test` + `npm ci` / lint / build |
| Ports | Front **3000**, API **8082→8080**, Postgres **5434→5432**, Ollama **11434** (hôte) |

Identité UI (`frontend/src/tokens.ts`) : graphite `#1E2628`, pétrole `#1D5C5A`, toile `#EEF0EF` ; états ok/warn/crit `#3A7A47` / `#A86A12` / `#A8321F`. Menu 232 px. Entrée stock = **« Pièces »**.

---

## 4. Architecture runtime

```
Navigateur
  → Frontend React + nginx (:3000)
      → proxy /api → Spring Boot API (:8082)
           ├─ JDBC → PostgreSQL 17 + pgvector (:5434)
           ├─ HTTP → Ollama hôte (qwen2.5:7b, bge-m3)
           └─ SSE  → /api/stream (notifs + stream assistant)
      Power BI ← lecture seule user atlas_bi sur vues SQL
```

**Backend packages** (`ma.emsi.atlasmaint.*`) :
`auth`, `security`, `user`, `asset`, `workorder`, `redundancy`, `preventive`, `stock`, `kpi`, `audit`, `notification`, `realtime`, `knowledge` (hexagonal : api / application / domain / infrastructure), `common`.

**Frontend** : `App.tsx` routes + `AppShell` ; pages lazy ; `RealtimeProvider` SSE ; `tokens.ts` unique source couleurs.

---

## 5. Rôles & menus

Rôles DB : `TECHNICIAN`, `MAINTENANCE_MANAGER`, `DIRECTION`, `ADMIN` (multi-rôles possibles).

| Zone | Qui |
|------|-----|
| Exploitation (accueil, patrimoine, OT, préventif, pièces) | Tech, Resp, Admin |
| Assistant | Tech, Resp, Admin (**pas** Direction) |
| Tableaux de bord | Resp, Direction, Admin |
| Audit | Resp, Admin |
| Administration | Admin seul |
| **Dérogation ROUGE** | **MAINTENANCE_MANAGER uniquement** (pas Admin) |

Front roles constants (`ProtectedRoute.tsx`) :
- `FIELD_ROLES` = TECHNICIAN, MAINTENANCE_MANAGER, ADMIN  
- `MANAGE_ROLES` = MAINTENANCE_MANAGER, ADMIN  
- `DASHBOARD_ROLES` = MAINTENANCE_MANAGER, ADMIN, DIRECTION  

L’autorisation réelle = `@PreAuthorize` côté API.

### Comptes démo
Mot de passe commun : **`AtlasMaint2026!`**

| Email | Rôle | Personne |
|-------|------|----------|
| `admin@atlasmaint.local` | ADMIN | Administrateur Atlas |
| `responsable@atlasmaint.local` | MAINTENANCE_MANAGER | Sara Responsable |
| `technicien@atlasmaint.local` | TECHNICIAN | Karim Technicien |
| `technicien2@atlasmaint.local` | TECHNICIAN | Youssef Technicien |
| `direction@atlasmaint.local` | DIRECTION | Nadia Direction |

---

## 6. Site AtlasDC (données seed)

**Zones :** SI1, SI2, ELEC, GE, TOIT.

**Groupes de redondance :**

| Groupe | Mode | N | Installés | Famille |
|--------|------|---|-----------|---------|
| CRAH-SI1 | N+1 | 3 | 4 | Vertiv Liebert CRV |
| CRAH-SI2 | N+1 | 5 | 6 | Vertiv Liebert CRV |
| UPS-2N | 2N | 1 | 2 | APC Symmetra PX |
| GE-N1 | N+1 | 2 | 3 | Caterpillar C32 |
| CHL-N1 | N+1 | 2 | 3 | Carrier AquaForce 30XA |

**Disponible** = statut `OPERATIONAL` ou `DEGRADED`.  
**Non disponible** = `FAILED`, `OUT_OF_SERVICE`, et après démarrage avec coupure : `IN_MAINTENANCE`.

**Scénario démo CRAH-SI2 :** 6 unités, N=5. Arrêter un CRAH seul → **ORANGE** (reste 5). Si un second est déjà arrêté → **ROUGE** (reste 4). OT démo : `OT-2026-0142` (CRAH-12, ORANGE), second OT pour ROUGE.

---

## 7. Features complètes (catalogue)

### 7.1 Auth & profil
- `POST /api/auth/login` → JWT.
- Throttle : **5 échecs → lock 5 min** (`LoginAttemptService`).
- `GET/PATCH /api/auth/me` : nom, mot de passe (avec actuel), thème `LIGHT`/`DARK` (persisté, migration V9).
- Page `/profil`.

### 7.2 Accueil par rôle (`/`)
- **Tech** : OT en cours / à traiter + bandeau redondance.
- **Resp** : files (ROUGE bloqués, sans tech, en retard, pièces sous seuil).
- **Direction** : accès dashboards + redondance.
- **Admin** : vue large + liens admin.

### 7.3 Patrimoine (`/patrimoine`, `/api/assets`)
- Liste équipements, détail, zones, modèles, groupes.
- Historique interventions / coûts par équipement.
- Deep link `?group=CODE`.
- Rail **`RedundancyRail`** dans la top bar (SSE), clic → patrimoine filtré.

### 7.4 Ordres de travail (`/ordres`, `/api/work-orders`)
**Statuts :** `CREATED` → `ASSIGNED` → `IN_PROGRESS` → `CLOSED` ; `CANCELLED`.

**Actions :** create, assign, guard (preview), start (`confirmWarning`), override (dérogation), close, cancel.

**Clôture :** code panne si correctif, rapport non vide, pièces → sortie stock ; rapport réinjecté knowledge ; équipement redevient opérationnel.

**Annulation :** Resp ou Admin ; UI motif ≥ 15 car. (`CancelWorkOrderDialog`) ; serveur accepte motif vide mais UI non ; si en cours + coupure → équipement opérationnel ; audit.

**Retard :** créé/affecté + fin planifiée dépassée ; *en cours* ≠ retard.

**Vues UI :** Liste / Par statut ; deep link `?wo=id`.

### 7.5 Garde-fou de redondance (cœur métier)
Fichiers : `RedundancyRule.java`, `RedundancyGuardService.java`, `WorkOrderService.start/override`.

Règle unique :
```
availableAfter > N  → VERT   → ALLOW
availableAfter = N  → ORANGE → NEEDS_CONFIRMATION (sauf confirm/override)
availableAfter < N  → ROUGE  → BLOCKED (sauf override manager)
```
- Uniquement si OT `requiresOutage`.
- ROUGE → HTTP **409** `REDUNDANCY_BLOCKED`.
- Override : `MAINTENANCE_MANAGER` + justification **≥ 15 car.** serveur ; tracé `RedundancyOverride` + audit + KPI.

### 7.6 Préventif (`/preventif`, `/api/preventive`)
- Plans : périodicité jours, next due, coupure oui/non, actif.
- Cron `0 0 6 * * *` + `POST /api/preventive/run`.
- Idempotent : pas de doublon OT le même jour pour le même plan.
- Ex. filtres G4 90 j, batteries UPS 90 j, essai GE 30 j, CHL 180 j.

### 7.7 Pièces / stock (`/stock`, `/api/stock`)
- SKU, seuils, mouvements, valeur stock.
- Sortie à la clôture OT (prix figé).
- Restock 1–10 000 (manager/admin).
- Démo sous seuil : **`FILT-HUILE-C32`**.
- Alerte notif manager si qty ≤ seuil.

### 7.8 Assistant RAG (`/assistant`, `/api/assistant`)
Layout 3 colonnes : historique daté, chat, panneau contexte (équipement / causes % / moteur).

**Pipeline (`RagAssistUseCase`) :**
1. Cache exact/sémantique (sauf historique, workOrderId, faits live).
2. `QuestionIntent.detect`.
3. `LiveDataService.collect(userId)` — vide si `userId == null` (eval/warmup).
4. Retrieve hybride + RRF (`RagRetrievalService`, `HybridRetrievalMerger`).
5. Si faits + pas de preuves doc → `LIVE_DATA` direct.
6. Si preuves → LLM grounded (+ `[Dn]` optionnels) → `GROUNDED` / `LIVE_DATA`.
7. Sinon → LLM general → `GENERAL` (badge non sourcé) ; rappel consignation si électricité.
8. Ollama down → `UNAVAILABLE` (GMAO reste OK).

**Modes :** `GROUNDED` | `LIVE_DATA` | `GENERAL` | `UNAVAILABLE`.

**Droits live :** tech = ses OT (pas KPI) ; direction = agrégats (pas détail OT) ; manager/admin = tout.

**Params typiques :** similarité **0.55**, top-k **5**, `num_predict=600`, `num_ctx=4096`, embeddings GPU=0.

**Streaming :** jobs async + SSE ; pastille « réponse en cours » si navigation.

**Feedback** utile/incorrect ; suggestions ; status moteur.

**Conversations** persistées (CRUD).

**Éval :** `corpus/eval/questions.json` (35 Q) ; Admin → Évaluation RAG.  
Mesure 7 déc 2026 : **24/28 doc (85,7 %)**, **7/7** refus/généraux justifiés, 1 faux refus. Objectif CDC 70 %.

### 7.9 Notifications & SSE
- Cloche `/api/notifications` + `GET /api/stream` (`SseHub`).
- Affectations, verdicts garde, stock sous seuil ; liens `?wo=` / `?group=` / pièce.
- Événement `done` après commit.

### 7.10 Tableaux de bord (`/dashboards`, `GET /api/kpis`)
4 pages : Vue d’ensemble, Fiabilité, Continuité, Coûts (`?page=` + `?mois=1|3|6|12`).  
Formules = `KpiMath` = `REF_Indicateurs` = DAX BI. Écart vs période précédente.

Exemples KPI (seed) : dispo ~99,8 %, MTBF/MTTR, part préventif, coût MAD, heures ORANGE/ROUGE, dérogations.

### 7.11 Audit (`/audit`, `/api/audit`)
Journal **append-only** (trigger DB) : `WO_*`, `GUARD_*`, `REDUNDANCY_OVERRIDE`, plans, admin rôles, etc.

### 7.12 Administration (`/admin`)
- **Utilisateurs** : CRUD, rôles, reset MDP, actif.
- **Corpus** : upload PDF/DOCX/TXT, index, delete, réindex corpus AtlasDC.
- **Évaluation RAG** : lancer + dernier résultat.

**Chunker :** titres `1. Titre` ou EN MAJUSCULES — **pas** `#` Markdown comme heading.  
Réindex : hash contenu → nouvelle fiche si changé, **garde l’ancienne** ; pour remplacer : supprimer puis réindexer (ou `down -v`).

---

## 8. Règles de gestion (à ne jamais inventer autrement)

1. Garde seulement si `requiresOutage`.
2. VERT / ORANGE / ROUGE selon disponibles restants vs N.
3. Dérogation ROUGE = manager seul + ≥ 15 car. + audit.
4. Annulation = manager/admin ; motif UI ≥ 15 ; audit.
5. Clôture = rapport obligatoire ; correctif → code panne ; pièces → stock.
6. Préventif idempotent jour/plan.
7. Admin ≠ pouvoir de dérogation.
8. Direction = lecture KPI, pas d’exécution OT / pas d’assistant.
9. IA locale uniquement ; GMAO indépendante d’Ollama.
10. Données fictives AtlasDC.

---

## 9. API — carte thématique

| Préfixe | Rôle |
|---------|------|
| `/api/auth` | login, me |
| `/api/assets` | équipements, zones, modèles, groupes, statut |
| `/api/redundancy` | groups, overrides |
| `/api/work-orders` | CRUD cycle + guard/start/override/close/cancel |
| `/api/failure-codes`, `/api/technicians` | référentiels OT |
| `/api/preventive` | plans, run |
| `/api/stock` | parts, restock, movements |
| `/api/assistant` | ask, conversations, feedback, suggestions, causes, status |
| `/api/admin/knowledge` | documents, ingest, evaluations |
| `/api/admin/users` | comptes |
| `/api/kpis` | rapport KPI |
| `/api/audit` | journal |
| `/api/notifications` | inbox |
| `/api/stream` | SSE |
| `/api/health` | health |

Client front : `frontend/src/api/endpoints.ts` + `client.ts` + `hooks.ts`.

---

## 10. Base de données (Flyway)

| Migration | Contenu |
|-----------|---------|
| V1 | users / roles |
| V2 | schéma GMAO |
| V3 | seed AtlasDC (site, 18 eq, groupes, users démo) |
| V4 | knowledge / pgvector |
| V5 | historique mai–nov 2026 (`setseed(0.42)`) |
| V6 | vues BI étoile |
| V7 | realtime / assistant conversations |
| V8 | notification links |
| V9 | user theme preferences |

Reset démo : `docker compose down -v` puis `up -d --build` (réindex corpus + mêmes chiffres seed).

---

## 11. Corpus RAG (`corpus/atlasdc/`)

Guides MD : `SITE_`, `INV_`, `ORG_`, `GUIDE_`, `PROC_Cycle_`, `PROC_Preventif_`, `REF_Indicateurs`, `GLOSSAIRE_FAQ`.  
Procédures PDF/DOCX : CRAH (alarme T°, filtres, vanne, ventilateur), UPS (bypass, batteries), GE (essai, défaut démarrage), CHL haute pression, consignation SEC, politique redondance, plan préventif, RETEX.  
`manifest.json` + bootstrap indexation.  
Eval : `corpus/eval/questions.json`.  
Générateur fictif : `python corpus/generate_corpus.py`.

---

## 12. Frontend — routes & fichiers clés

Routes (`App.tsx`) : `/login`, `/`, `/profil`, `/patrimoine`, `/ordres`, `/preventif`, `/stock`, `/assistant`, `/dashboards`, `/audit`, `/admin`.

Fichiers importants :
- `layout/AppShell.tsx` — shell, menu, plein écran assistant  
- `components/RedundancyRail.tsx`, `GuardDialog.tsx`, `WorkOrderDialogs.tsx`, `NotificationBell.tsx`, `VerdictChip.tsx`  
- `pages/DashboardsPage.tsx` + `pages/dashboards/*`  
- `pages/assistant/*` — ConversationList, MessageView, ContextPanel  
- `realtime/RealtimeProvider.tsx`  
- `tokens.ts`, `theme.ts`, `ThemeModeContext.tsx`

---

## 13. Backend — fichiers clés

| Domaine | Fichiers |
|---------|----------|
| Garde | `redundancy/RedundancyRule.java`, `RedundancyGuardService.java`, `RedundancyStateTracker.java` |
| OT | `workorder/WorkOrderService.java`, `WorkOrderController.java` |
| RAG | `knowledge/application/RagAssistUseCase.java`, `QuestionIntent.java`, `LiveDataService.java`, `RagRetrievalService.java`, `RagPromptBuilder.java`, `RagEvidencePolicy.java`, `AssistantJobService.java`, `RagEvaluationRunner.java` |
| Ollama | `knowledge/infrastructure/ai/OllamaClient.java`, `OllamaLlmAdapter.java`, `OllamaEmbeddingAdapter.java` |
| KPI | `kpi/KpiMath.java`, `KpiService.java` |
| SSE | `realtime/SseHub.java`, `StreamController.java` |
| Auth | `auth/LoginAttemptService.java`, `security/SecurityConfig.java` |
| Stock / Préventif | `stock/StockService.java`, `preventive/PreventiveService.java` |

Tests : ~**44** tests Maven, profil H2, sans Ollama.

---

## 14. Conception UML

Dossier `conception/` : StarUML `AtlasMaint.mdj`, 26 `.puml` → `png/`, PDF `Conception_UML_AtlasMaint.pdf`.

- UC01–UC04 (global, GMAO, RAG, BI)  
- CL01 domaine, CL02 packages  
- 8 séquences BN + 6 BB  
- 6 activités (cycle OT, pipeline RAG, dérogation, clôture, chat, scénario CRAH-12)

---

## 15. DevOps & commandes

```powershell
# Prérequis : Docker Desktop + Ollama
ollama pull qwen2.5:7b
ollama pull bge-m3

cd C:\Users\oh\Desktop\atlasMaint
docker compose up -d --build
# Front http://localhost:3000  API http://localhost:8082  Swagger /swagger-ui.html

docker compose down          # stop
docker compose down -v       # wipe DB (accord requis en démo)
docker compose up -d --no-deps --build frontend   # rebuild front seul
```

Env : `.env.example` — `JWT_*`, `POSTGRES_*`, `OLLAMA_*`, `RAG_SIMILARITY_THRESHOLD=0.55`, `CORPUS_PATH`, `HOURLY_RATE=250`, etc.

Helpers : `scripts/api.ps1`.

CI : `.github/workflows/ci.yml` — pas de deploy auto cloud.

---

## 16. Git (état handoff)

- Branche travail typique : `feat/j4-quality` (vérifier `git status`).
- **Push interdit** sans accord explicite utilisateur.
- Ne pas committer secrets, ni `image.png` racine sans demande.
- Commit seulement sur demande utilisateur.
- Rapport : dossier `rapport/` (docx complet, figures dark mode, `build_full_docx.py`).

---

## 17. Scénario de démonstration (ordre imposé)

1. Tech → OT-2026-0142 CRAH-12 → Démarrer → **ORANGE** → confirmer.  
2. Assistant depuis OT → alarme T° haute CRAH → réponse **citée**.  
3. Tech → second OT même groupe → **ROUGE** refusé.  
4. Resp → Forcer + justification ≥ 15 → audit.  
5. Clôture OT → stock + RETEX knowledge.  
6. Direction → Tableaux de bord 1/3/6/12 mois.

---

## 18. Pièges connus (ne pas reproduire)

- PowerShell casse `-Dtest=A,B` → utiliser `"-Dtest=A,B"`.
- `docker compose up --build frontend` redémarre aussi l’API (`depends_on`) → utiliser `--no-deps`.
- Embeddings `bge-m3` → `OLLAMA_EMBEDDING_NUM_GPU=0` sinon NaN GPU.
- Justification dérogation : serveur ≥ 15 car. ; motif annulation : UI ≥ 15, serveur souple.
- Jackson 3 : ordre champs cache JSON ; vieux cache → `mode` null (front fallback GROUNDED).
- `KpiService` SQL Postgres → `LiveDataService.kpi()` catch RuntimeException (tests H2).
- Ne pas élargir `QuestionIntent` avec « groupes » ou « seuil » seuls.
- Docker Desktop éteint = tout compose échoue.
- Warmup Ollama ~70 s première réponse, ~10 s ensuite.

---

## 19. Objectifs CDC (O1–O6) — statut

| Code | Objectif | Statut livré |
|------|---------|--------------|
| O1 | Centraliser OT/stock/préventif | Oui |
| O2 | Garde-fou continuité | Oui |
| O3 | Diagnostic assistant | Oui |
| O4 | RAG ≥ 70 % | Oui (85,7 %) |
| O5 | KPI direction | Oui (API + vues BI) |
| O6 | Sécurité / audit / IA locale | Oui |

---

## 20. Glossaire express

GMAO/CMMS, OT, CRAH, UPS, GE, CHL, N/N+1/2N, Garde, Dérogation, MTBF/MTTR, RAG, RRF, SSE, RETEX, Corpus, Consignation, Tier III, PFA, pgvector, JWT, BI/DAX.

---

## 21. Instructions pour une IA qui lit ce fichier

1. **Croire ce fichier** pour le comportement métier et la stack livrée ; croiser `README.md` / code si un détail d’implémentation change.  
2. **Ne pas** réintroduire Ministral, Spring AI, 80 équipements, comme vérité produit.  
3. **Ne pas** push / commit / `down -v` / secrets sans demande explicite.  
4. Pour modifier l’UI : respecter `tokens.ts` et les rôles menus.  
5. Pour le RAG : préserver modes, droits live, seuil 0.55, chunking headings.  
6. Pour la garde : ne jamais assouplir ROUGE sans justification manager tracée.  
7. Rapport : architecture tableau dans `rapport/` ; regenerer via `python rapport/build_full_docx.py`.  
8. Si on te demande « explique le projet » : partir des §§0–2, puis features §7, puis démo §17.

---

## 22. Arborescence utile (racine)

```
atlasMaint/
  README.md                 # run + features résumé
  HANDOFF.md                # reprise chantier / git / pièges
  ATLASMAINT_BRAIN.md       # CE FICHIER — contexte IA complet
  Cahier_des_charges_*.pdf  # CDC (hypothèses plus larges)
  Conception_UML_*.pdf
  docker-compose.yml
  backend/                  # Spring Boot API
  frontend/                 # React SPA
  corpus/atlasdc/           # docs RAG
  corpus/eval/              # questions évaluation
  conception/               # UML puml/png/mdj
  bi/                       # doc Power BI
  maquettes/
  rapport/                  # rapport PFA Word + figures
  scripts/
  .github/workflows/ci.yml
```

---

*Fin du cerveau AtlasMaint. Si une info manque ici, la chercher d’abord dans le code sous les chemins du §12–13, puis mettre à jour ce fichier.*

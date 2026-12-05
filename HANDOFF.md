# AtlasMaint — handoff (5 décembre 2026)

Document de reprise pour un **nouveau chat Cursor**. Lire ceci avant de coder.
Plan source (ne pas le modifier) : `C:\Users\oh\.cursor\plans\atlasmaint_final_readiness_f6c8e490.plan.md`.

## État git (critique)

| Item | Valeur |
|------|--------|
| Branche active | `feat/j4-quality` |
| Dernier commit | `6bf7e9b` (J4 SSE / assistant / dashboards — **avant** ce lot RAG+identité) |
| `main` | `44da5aa` — **n’inclut pas** `feat/j4-quality` |
| Push | **interdit** sans accord explicite de Badreddine |
| Travail en cours | **non commité** : dizaines de fichiers modifiés + nouveaux (corpus `.md`, `LiveDataService`, `QuestionIntent`, `RedundancyRail`, tests, etc.) |

**Action priorité 1 pour le prochain chat** : committer tout le lot sur `feat/j4-quality`, puis fusion **locale** dans `main`, puis demander avant push.

Message de commit suggéré :

```
feat: RAG live+général, corpus AtlasDC, identité visuelle, dashboards lisibles

Assistant : intentions + LiveDataService (faits citables [Dn], droits par rôle),
mode GENERAL/LIVE_DATA/GROUNDED, warmup ~16, num_ctx/predict resserrés.
UI : palette Fès/cyan, IBM Plex auto-hébergé, rail de redondance SSE,
OT liste/board, admin sous-nav, markdown assistant, lecture rapide KPI.
```

## Ce qui a été fait (plan final readiness)

### Corpus RAG (fait)
8 nouveaux `.md` dans `corpus/atlasdc/` + entrées dans `manifest.json` (23 docs au total : 15 PDF/DOCX + 8 md) :

| Fichier | Contenu |
|---------|---------|
| `SITE_AtlasDC.md` | Site Tier III Casablanca, salles, chaînes |
| `INV_Equipements_Groupes.md` | Inventaire + groupes N / N+1 / 2N |
| `ORG_Roles_AtlasMaint.md` | Rôles, menus, qui voit quoi |
| `GUIDE_AtlasMaint.md` | Guide page par page |
| `PROC_Cycle_OT_et_Garde.md` | Cycle OT + VERT/ORANGE/ROUGE |
| `PROC_Preventif_et_Stock.md` | Plans + stock (FILT-HUILE-C32 sous seuil) |
| `REF_Indicateurs.md` | Formules = `KpiMath` |
| `GLOSSAIRE_FAQ.md` | Glossaire + FAQ |

**Attention chunker** : les titres doivent être numérotés (`1. Titre`) ou EN MAJUSCULES — pas de `#` Markdown comme heading.

### Assistant — live data + général (fait)
- `QuestionIntent.java` : codes équipement/groupe/OT/pièce + mots-clés (retard, stock, mtbf/disponibilité, préventif, redondance…).
- `LiveDataService.java` : faits datés Africa/Casablanca, sources `live:base-atlasmaint`, cités `[D1]`.
- Droits : technicien = ses OT, pas les KPI ; direction = comptes pas le détail OT ; manager/admin = tout.
- `userId == null` (warmup / eval) → **aucun** fait live (évite de polluer cache et eval).
- `RagAssistUseCase` modes : `GROUNDED` \| `LIVE_DATA` \| `GENERAL` \| `UNAVAILABLE`.
- Cache **uniquement** les réponses `GROUNDED` non refusées ; live et général **non cachés**.
- Sans preuve doc + avec faits → réponse déterministe `LiveDataService.render` (mode `LIVE_DATA`).
- Sans preuve + sans faits → prompt général + badge « Réponse générale, non sourcée » + rappel consignation si électricité.
- Warmup : ~16 suggestions ; celles `needsLiveData()` sont **skippées** au warm-up.
- `num_predict=600`, `num_ctx=4096` (`RAG_NUM_PREDICT` / `RAG_NUM_CTX`).
- Eval : `questions.json` Q01–Q35 ; scoring accepte `GENERAL` pour les non-répondables.

### Identité visuelle + pages (fait)
- Palette : indigo `#27348B`, cyan `#169BC4`, papier `#F4F6FA`, encre `#1A2238` ; états `#1E8E5A` / `#C77700` / `#C62E2E`.
- IBM Plex Sans / Condensed / Mono via `@fontsource` (pas Google Fonts).
- Sidebar groupée (Exploitation / Savoir / Pilotage / Administration) + icônes.
- `RedundancyRail` dans la barre du haut (SSE, clic → `/patrimoine?group=`).
- Login brandé (panneau indigo→cyan + formulaire).
- OT : vue Liste / Par statut.
- Admin : sous-nav Utilisateurs / Corpus / Évaluation RAG.
- Assistant : `react-markdown` + badges de mode.
- Anciens hex (`#1565A8`…) remplacés dans le front.

### Dashboards (fait)
- Bloc « Lecture rapide » (4 phrases générées).
- Sections en questions (« Le parc est-il disponible ? », etc.).
- KPI : sparklines, cibles, formules en tooltip, deltas.
- Charts un peu plus hauts + annotation du pic.

### Tests partiels
- Nouveaux : `QuestionIntentTest`, `LiveDataAndPromptTest` — verts isolément.
- Suite complète Maven : a tourné ; 3 erreurs sur le 1er jet des nouveaux tests, **corrigées** ensuite. **Relancer `mvn test` complet** pour confirmer 100 % vert.
- Frontend : `tsc -b` OK ; `npm run lint` OK (warnings préexistants oxlint seulement).
- Docker : rebuild api+frontend réussi le **3 déc** ; corpus md avait commencé à s’indexer (`SITE_AtlasDC`, `INV_…`).
- Navigateur : passe 1 **amorcée** (login, home, rail, cloche) puis session coupée. Passes 2 et 3 **non faites**.
- Évaluation RAG 35 questions : **pas rejouée** après le nouveau corpus (à lancer depuis Admin une fois Ollama chaud, ~10+ min).

## Ce qui reste (ordre recommandé)

1. **Commit** tout le working tree sur `feat/j4-quality` (ne pas committer `.env` / secrets).
2. **Relancer** `docker run … mvn -B test` (suite complète) et corriger si rouge.
3. **Démarrer** Docker Desktop + `ollama serve` + `docker compose up -d` (rebuild si le commit n’est pas encore dans l’image).
4. **Attendre** fin d’indexation corpus (`Corpus AtlasDC : N indexé(s)…`) + warmup.
5. **Trois passes navigateur courtes** (limite de temps chacune, ne pas lancer un agent infini) :
   - Accueil + cloche + assistant (doc, live, général, async).
   - Pages métier + deep links (`?wo=`, `?group=`).
   - Dashboards par rôle + cohérence des chiffres.
6. **Éval RAG** Admin → noter le score dans le README.
7. **Merge local** `feat/j4-quality` → `main`.
8. **Demander** avant tout `git push`.

## Comment démarrer l’app

```powershell
# 1. Docker Desktop allumé
# 2. Ollama
Start-Process ollama serve   # si besoin
ollama pull qwen2.5:7b
ollama pull bge-m3

# 3. Stack
cd C:\Users\oh\Desktop\atlasMaint
docker compose up -d --build

# Front http://localhost:3000  API http://localhost:8082  PG 5434
```

Mot de passe démo : `AtlasMaint2026!`  
Comptes : `technicien@` / `responsable@` / `direction@` / `admin@` **atlasmaint.local**  
(+ `technicien2@`, `badreddine.oussaih@emsi-edu.ma`).

Helpers API : `scripts/api.ps1` — `$env:ATLAS_API='http://localhost:3000'; . .\scripts\api.ps1`

Remise à zéro démo : `docker compose down -v` puis `up -d --build` (réindexe tout le corpus, long sur CPU).

## Architecture assistant (à ne pas casser)

```
Question
  → cache exact/sémantique (seulement si pas d’historique, pas de workOrderId, pas de faits live)
  → QuestionIntent.detect
  → LiveDataService.collect(userId)   # vide si userId null
  → hybrid retrieve + RRF
  → si faits + pas de preuves doc → render direct LIVE_DATA
  → si preuves → LLM grounded (+ [Dn] optionnels) → GROUNDED ou LIVE_DATA
  → si rien → LLM general → GENERAL
```

Fichiers clés :
- `backend/.../QuestionIntent.java`
- `backend/.../LiveDataService.java`
- `backend/.../RagAssistUseCase.java`
- `backend/.../RagPromptBuilder.java`
- `backend/.../AssistantWarmup.java`
- `frontend/src/pages/assistant/MessageView.tsx`
- `frontend/src/components/RedundancyRail.tsx`
- `frontend/src/theme.ts` / `index.css` / `layout/AppShell.tsx`

## Pièges déjà connus

- PowerShell casse `-Dtest=A,B` → utiliser `"-Dtest=A,B"`.
- PowerShell + `docker exec … "psql -c \"…\""` → préférer pipe : `'SELECT …' | docker exec -i atlasmaint-postgres psql -U atlas -d atlasmaint -At`.
- Jackson 3 : `AssistAnswer.mode` en dernier ; vieux cache JSON → `mode` null (front = GROUNDED).
- `KpiService` SQL Postgres-only → `LiveDataService.kpi()` catch RuntimeException (H2 tests).
- Ne pas élargir `QuestionIntent` avec « groupes » ou « seuil » seuls (pollue les questions procédures).
- SSE assistant : événement `done` **après** commit de transaction (déjà corrigé en J4).
- Base démo peut être sale (ex. CRAH-SI2 vu ROUGE 4/6 avec OT en cours) → `down -v` avant la soutenance.
- Docker Desktop éteint = tous les `docker compose` échouent (état constaté le 5 déc).

## Stack rappel

Spring Boot 4 / Java 21 / Jackson 3 (`tools.jackson`) · Flyway · Postgres 17+pgvector · React 19 · MUI 9 · TS strict · nginx front :3000 · api :8082 · Ollama host `qwen2.5:7b` + `bge-m3` (`num_gpu=0` embeddings).

## Docs du repo

| Fichier | Rôle |
|---------|------|
| `README.md` | Démarrage, comptes, scénario démo, features |
| **`HANDOFF.md`** | **Ce fichier — reprise de chat** |
| `bi/README.md` | Power BI |
| `conception/README.md` | UML |
| `corpus/atlasdc/*.md` | Corpus indexé (pas de doc produit) |
| Plan Cursor | `atlasmaint_final_readiness_f6c8e490.plan.md` |

## Prompt de reprise (coller dans le prochain chat)

```
Lis HANDOFF.md à la racine d’atlasMaint. Branche feat/j4-quality, gros lot
non commité (RAG live+général, corpus md, identité visuelle, dashboards).
Priorité : committer, mvn test complet, docker up, finir les 3 passes navigateur
courtes + éval RAG, merge local dans main, NE PAS push sans mon accord.
Ne pas éditer le fichier plan. Continuer les todos tests puis ship.
```

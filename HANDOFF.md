# AtlasMaint — reprise DevOps (arrêt du 31 décembre 2026)

## Où on en est

| Sujet | État |
|---|---|
| `main` | `a0816f4` (PR #2 fusionnée), CI verte à la 2e tentative ([run 52975336287](https://github.com/Badr0h/atlasMaint/actions/runs/52975336287)) |
| PR [#3](https://github.com/Badr0h/atlasMaint/pull/3) main → `recette`, [#4](https://github.com/Badr0h/atlasMaint/pull/4) main → `develop` | Ouvertes, CI verte (20/20), **pas fusionnées** |
| VM Azure `atlasmaint-cloud-vm` (Denmark East) | **Éteinte (désallouée)**, IP publique conservée (dans `infra/secrets/public-ip.txt`) |
| Déploiement continu | **En pause** (`CLOUD_DEPLOY=false`) ; le run production en attente a été annulé |
| SonarCloud | Branché ; quality gate de `main` : OK ; 21 remarques sur le code existant |
| Documentation | Branche `docs/reprise`, poussée, sans PR |

## Reprendre, dans l'ordre

```powershell
az login
az vm start -g atlasmaint-cloud-rg -n atlasmaint-cloud-vm
```

1. Si l'adresse IP publique du poste a changé (le site ne répond pas) : démarrer Docker Desktop, puis `.\scripts\cloud-up.ps1` et `.\scripts\cloud-publish.ps1` (réactive le CD).
2. Sinon, réactiver seulement le CD : `gh variable set CLOUD_DEPLOY --body true --repo Badr0h/atlasMaint`
3. Vérifier : `https://recette.<IP>.nip.io/api/health` doit répondre `UP`.
4. Fusionner les PR #3 et #4 (`gh pr merge 3 --merge --admin`) : recette et dev se déploient.
5. Production : GitHub → Actions → CD → *Run workflow* (`deploy`, `prod`), puis approuver.
6. Chronométrer un retour arrière cloud (même écran, action `rollback`).

## Reste à faire ensuite

- Ajouter au rapport les preuves du déploiement automatique, du retour arrière cloud et des captures cloud.
- Rejouer `platform-down.ps1` puis `platform-up.ps1` (détruit le cluster local et ses données : accord requis).
- Fusionner `docs/reprise` dans `main` (PR).
- GitHub → Settings → Applications : limiter l'application SonarCloud au seul dépôt `atlasMaint`.
- Remarques SonarCloud à regarder si on touche au métier : risque de `NullPointerException` dans `PreventiveService.java:85`.
- Après la soutenance : `.\scripts\cloud-down.ps1` (coût zéro).

## À savoir

- Coût : VM allumée environ 2,5 $ par jour ; éteinte, seuls les disques et l'IP sont facturés (estimations, à vérifier sur le portail Azure, crédit étudiant de 100 $).
- `infra/secrets/` (ignoré par Git) : mots de passe Grafana (`grafana-password.txt` en local, `grafana-password-azure.txt` sur Azure), clé SSH et kubeconfigs. Ne pas supprimer ni commiter.
- Si la fenêtre de `az login` n'apparaît pas : `$env:AZURE_CORE_ENABLE_BROKER_ON_WINDOWS = 'false'` avant `az login`.
- Le plan gratuit de SonarCloud n'analyse que `main` et les pull requests.
- La plateforme locale est arrêtée, données conservées. Pour la relancer (Docker Desktop démarré) : `docker compose start`, `k3d cluster start atlasmaint`, `docker start atlasmaint-tfstate`.

## Prompt pour un nouveau chat

> Lis `HANDOFF.md`, puis reprends le DevOps d'AtlasMaint à l'étape « Reprendre, dans l'ordre ». Demande mon accord avant toute action payante ou destructive.

---

# Historique (7 décembre 2026, état applicatif)

Document de reprise. Le produit est utilisable de bout en bout.
**Contexte IA complet du projet (tout comprendre sans autre fichier)** → [`ATLASMAINT_BRAIN.md`](ATLASMAINT_BRAIN.md).
Plan source (ne pas le modifier) : `C:\Users\oh\.cursor\plans\atlasmaint_final_readiness_f6c8e490.plan.md`.

## État git

| Item | Valeur |
|------|--------|
| Branche active | `feat/j4-quality` (pas de remote suivi) |
| Dernier commit | `0826229` — RAG live + corpus + dashboards |
| `main` | `44da5aa` — **3 commits derrière** (`bc6aa7e`, `6bf7e9b`, `0826229`) |
| Push | **interdit** sans accord explicite |
| Non commité | refonte visuelle (graphite / pétrole / Archivo), tableaux de bord en quatre pages, correctif de mise en page, fenêtre d'annulation d'OT, documentation alignée |

Le lot RAG est déjà dans `0826229`. Ne pas le recommiter. La refonte et la fenêtre d'annulation sont locales. Fusion dans `main` et push : seulement sur demande. Ne pas versionner `image.png` à la racine.

Message de commit suggéré, si on le demande :

```
feat: identité graphite, tableaux de bord et annulation d'OT dans l'application

Palette pétrole, Archivo, pages KPI alignées sur les vues BI.
L'annulation demande un motif dans une fenêtre du site, versé à l'audit.
```

## Ce qui est en place

### Corpus RAG
8 guides `.md` dans `corpus/atlasdc/` + `manifest.json` (23 docs : 15 PDF/DOCX + 8 md) :

| Fichier | Contenu |
|---------|---------|
| `SITE_AtlasDC.md` | Site Tier III Casablanca, salles, chaînes |
| `INV_Equipements_Groupes.md` | Inventaire + groupes N / N+1 / 2N |
| `ORG_Roles_AtlasMaint.md` | Rôles, menus, qui voit quoi |
| `GUIDE_AtlasMaint.md` | Guide page par page |
| `PROC_Cycle_OT_et_Garde.md` | Cycle OT + VERT/ORANGE/ROUGE + annulation |
| `PROC_Preventif_et_Stock.md` | Plans + stock (FILT-HUILE-C32 sous seuil) |
| `REF_Indicateurs.md` | Formules = `KpiMath` |
| `GLOSSAIRE_FAQ.md` | Glossaire + FAQ |

**Chunker** : les titres doivent être numérotés (`1. Titre`) ou EN MAJUSCULES — pas de `#` Markdown comme heading.

Les guides `GUIDE`, `PROC_Cycle`, `ORG`, `GLOSSAIRE` et `REF_Indicateurs` décrivent la fenêtre d'annulation et les quatre pages de tableaux de bord. L'index ne se met pas à jour tout seul. « Réindexer » ajoute une nouvelle fiche quand le fichier a changé et **garde l'ancienne** (le contrôle est le hash du contenu). Pour remplacer : retirer les anciennes fiches dans Administration, puis réindexer. Une base recréée avec `down -v` réindexe le corpus du disque.

### Assistant
- `QuestionIntent.java` : codes équipement/groupe/OT/pièce + mots-clés.
- `LiveDataService.java` : faits datés Africa/Casablanca, sources `live:base-atlasmaint`, cités `[D1]`.
- Droits : technicien = ses OT, pas les KPI ; direction = comptes, pas le détail OT ; manager/admin = tout.
- `userId == null` (warmup / eval) → **aucun** fait live.
- Modes : `GROUNDED` | `LIVE_DATA` | `GENERAL` | `UNAVAILABLE`.
- Cache **uniquement** les réponses `GROUNDED` non refusées.
- Sans preuve doc + avec faits → rendu direct `LIVE_DATA`.
- Sans preuve + sans faits → badge « Réponse générale, non sourcée » + rappel consignation si électricité.
- Warmup : les suggestions `needsLiveData()` sont sautées.
- `num_predict=600`, `num_ctx=4096`.
- Eval : 35 questions. Une question documentaire est correcte si le mode est `GROUNDED` ou `LIVE_DATA`, non refusée, avec la source et le mot-clé attendus. Une question sans réponse dans le corpus est correcte si elle est `GENERAL` ou refusée.

### Interface
- Couleurs dans `frontend/src/tokens.ts` : graphite `#1E2628`, pétrole `#1D5C5A`, toile `#EEF0EF`. États `#3A7A47` / `#A86A12` / `#A8321F`.
- Police Archivo Variable, auto-hébergée (`@fontsource-variable/archivo` dans `main.tsx`).
- Menu permanent 232 px, groupes Exploitation / Savoir / Pilotage / Administration. L'entrée stock s'appelle **Pièces**.
- `RedundancyRail` dans la barre du haut (SSE, clic → `/patrimoine?group=`).
- Login : panneau graphite + formulaire + bascule clair/sombre.
- Profil (`/profil`) : nom, mot de passe (avec mot de passe actuel), thème LIGHT/DARK persisté en base (`users.theme`, migration V9).
- Admin : Modifier un compte (nom, reset mot de passe, rôles). API `PUT /api/admin/users/{id}` et `PATCH /api/auth/me`.
- Assistant : layout 3 colonnes plein écran (historique groupé par date, chat type conversation, panneau droit équipement / causes / moteur).
- OT : Liste / Par statut. Annulation : `CancelWorkOrderDialog` (motif, 15 caractères minimum à l'écran, bouton rouge). Le serveur accepte un motif vide ; l'écran, non.
- Tableaux de bord : Vue d'ensemble, Fiabilité, Continuité de service, Coûts (`?page=` et `?mois=`).
- Grilles à deux colonnes à partir de `lg`, pour ne pas déborder à côté du menu.
- Admin : Utilisateurs / Corpus / Évaluation RAG. Le retrait d'un document du corpus passe encore par `window.confirm`.

### Vérifié le 7 décembre 2026
- Suite Maven : **44 tests, 0 échec**.
- Stack : postgres `:5434`, API `:8082`, front `:3000`. Corpus : 23 documents, 0 erreur. Ollama `qwen2.5:7b` + `bge-m3`.
- Navigateur : technicien (accueil, cloche, OT, assistant sourcé CRAH-12, patrimoine, stock, préventif), direction (tableaux de bord = `GET /api/kpis`), responsable (fenêtre d'annulation de OT-2026-0204, fermée sans confirmer).
- Évaluation RAG : **24/28 (85,7 %)**, refus justifiés **7/7**, 1 faux refus. Q17 (« 1 heure » au lieu de « 30 minutes »), Q19 (pas les mots batterie/gasoil), Q23 (refus à tort), Q24 (blocage rotor au lieu de « roulement »). Objectif CDC : 70 %.

## Ce qui reste

1. Committer le travail local, seulement si on le demande.
2. Fusion locale `feat/j4-quality` → `main`, puis push, seulement sur demande.
3. Remettre l'index du corpus au niveau des guides (retirer les anciennes fiches puis réindexer, ou `down -v`). Sans ça, l'assistant cite encore le texte d'avant la fenêtre d'annulation.
4. Le rapport Power BI est versionné : `bi/AtlasMaint.pbip` (pages Direction, Fiabilité, Redondance). Captures : `rapport/captures/`. Connexion : `bi/README.md`.
5. **Rapport PFA** : `rapport/AtlasMaint_Rapport_PFA_Final_10.docx`. Il décrit l'application livrée (18 équipements, `qwen2.5:7b`, client Ollama), pas le CDC v6.1.

## Démarrage

```powershell
# Docker Desktop allumé, puis Ollama sur l'hôte
ollama pull qwen2.5:7b
ollama pull bge-m3

cd C:\Users\oh\Desktop\atlasMaint
docker compose up -d --build
```

Front http://localhost:3000 — API http://localhost:8082 — Postgres 5434.

Mot de passe démo : `AtlasMaint2026!`
Comptes : `technicien@` (Karim), `technicien2@` (Youssef), `responsable@` (Sara), `direction@` (Nadia), `admin@` — domaine `atlasmaint.local`.

Helpers API : `scripts/api.ps1` (défaut `http://localhost:8082`).

Remise à zéro démo : `docker compose down -v` puis `up -d --build`. Ne pas le faire sans accord : la base de démo est volontairement en cours de scénario (CRAH-SI2 peut être ROUGE).

Rebuild du seul front, sans redémarrer l'API : `docker compose up -d --no-deps --build frontend`.

## Architecture assistant

```
Question
  → cache exact/sémantique (seulement si pas d'historique, pas de workOrderId, pas de faits live)
  → QuestionIntent.detect
  → LiveDataService.collect(userId)   # vide si userId null
  → hybrid retrieve + RRF
  → si faits + pas de preuves doc → render direct LIVE_DATA
  → si preuves → LLM grounded (+ [Dn] optionnels) → GROUNDED ou LIVE_DATA
  → si rien → LLM general → GENERAL
```

Fichiers clés : `QuestionIntent.java`, `LiveDataService.java`, `RagAssistUseCase.java`, `RagPromptBuilder.java`, `AssistantWarmup.java`, `frontend/src/tokens.ts`, `frontend/src/pages/AssistantPage.tsx`, `frontend/src/pages/assistant/*` (historique, messages, ContextPanel), `frontend/src/components/WorkOrderDialogs.tsx`, `frontend/src/components/RedundancyRail.tsx`, `frontend/src/layout/AppShell.tsx` (plein écran sur `/assistant`).

## Pièges

- PowerShell casse `-Dtest=A,B` → `"-Dtest=A,B"`. `$HOME` est en lecture seule.
- PowerShell + `docker exec … "psql -c \"…\""` → préférer un pipe vers `docker exec -i atlasmaint-postgres psql -U atlas -d atlasmaint -At`.
- `docker compose up --build frontend` redémarre aussi l'API (`depends_on`) et coupe une éval RAG en mémoire. Utiliser `--no-deps`.
- Jackson 3 : `AssistAnswer.mode` en dernier ; vieux cache JSON → `mode` null (le front lit GROUNDED).
- `KpiService` est du SQL Postgres → `LiveDataService.kpi()` attrape `RuntimeException` (tests H2).
- Ne pas élargir `QuestionIntent` avec « groupes » ou « seuil » seuls.
- L'événement SSE `done` part après le commit.
- Embeddings `bge-m3` forcés sur CPU (`OLLAMA_EMBEDDING_NUM_GPU=0`) : sinon des `NaN` sur certains GPU.
- La justification de dérogation est refusée par le serveur sous 15 caractères. Le motif d'annulation ne l'est pas : seul l'écran l'exige.
- Docker Desktop éteint = tous les `docker compose` échouent.

## Stack

Spring Boot 4 / Java 21 / Jackson 3 (`tools.jackson`) · Flyway · Postgres 17+pgvector · React 19 · MUI 9 · TS strict · nginx front :3000 · api :8082 · Ollama hôte `qwen2.5:7b` + `bge-m3`.

## Prompt de reprise

```
Lis HANDOFF.md et README.md. L'application est vérifiée (tests verts, stack, navigateur, éval RAG 85,7 %).
La documentation décrit l'interface graphite / pétrole et la fenêtre d'annulation.
Ne pas relancer le chantier. Ne pas écrire le rapport PFA sans demande.
Ne pas push sans accord. Ne pas éditer le fichier plan.
Si l'assistant doit citer l'annulation, réindexer le corpus depuis l'administration.
```

# AtlasMaint

GMAO intelligente pour data center (PFA EMSI) — garde-fou de redondance, assistant RAG local (Ollama), reporting Power BI.

[![CI](https://github.com/Badr0h/atlasMaint/actions/workflows/ci.yml/badge.svg)](https://github.com/Badr0h/atlasMaint/actions/workflows/ci.yml)

> **Reprise de chat / état du chantier** → [`HANDOFF.md`](HANDOFF.md) (fait, reste, git, pièges, prompt de reprise).

## Stack

| Couche | Techno |
|--------|--------|
| Frontend | React 19 + Vite + MUI 9 (TypeScript) |
| Backend | Spring Boot 4 / Java 21, Flyway, JPA |
| Auth | JWT + 4 rôles (ADMIN, MAINTENANCE_MANAGER, TECHNICIAN, DIRECTION) |
| Base | PostgreSQL 17 + pgvector |
| IA | Ollama local : `qwen2.5:7b` (génération), `bge-m3` (embeddings) |
| BI | Vues SQL en étoile + rôle `atlas_bi` en lecture seule (Power BI) |
| Run | Docker Compose (postgres + api + frontend nginx) |

## Fonctionnalités

- **Patrimoine** : zones, équipements, groupes de redondance (N, N+1, 2N), historique d'interventions et coûts par équipement.
- **Ordres de travail** : création, affectation, démarrage, clôture avec code panne, rapport et pièces consommées (sortie de stock automatique).
- **Garde-fou de redondance** : avant tout démarrage avec mise hors service, le groupe est évalué — VERT (marge), ORANGE (plus de marge, confirmation explicite), ROUGE (capacité insuffisante, blocage 409 ; seul le responsable maintenance peut forcer avec une justification tracée).
- **Maintenance préventive** : plans périodiques, génération des OT échus.
- **Stock** : pièces, seuils d'alerte, mouvements.
- **Assistant** : une question sur le site passe par trois niveaux. Le cache exact ou sémantique répond tout de suite. Sinon la recherche hybride cite les procédures `[n]`. Si la question porte sur l'état du site (équipement, groupe, OT, stock, échéances, indicateurs), les faits sont lus dans la base à l'instant de la question et cités `[D1]`, selon le rôle connecté ; ces réponses ne sont pas mises en cache. Sans document ni donnée, le modèle répond quand même et la réponse est marquée « Réponse générale, non sourcée ». Une question électricité rappelle que seule la consignation AtlasDC autorise l'intervention. Les réponses longues arrivent en arrière-plan (SSE) et se poursuivent en changeant de page.
- **Notifications** : cloche en temps réel (SSE) pour les affectations, les verdicts de garde et les pièces sous le seuil.
- **Tableaux de bord** : lecture rapide, MTBF, MTTR, disponibilité, ratio préventif, coûts, heures en redondance dégradée, forçages (`GET /api/kpis`). Chaque indicateur affiche sa formule, l'écart avec la période précédente et une courbe des mois.
- **Audit** : journal des actions sensibles (forçages, changements de statut, administration).

## Démarrage

### 1. Ollama (sur l'hôte)

```bash
ollama pull qwen2.5:7b
ollama pull bge-m3
```

Le conteneur `api` joint Ollama via `http://host.docker.internal:11434`.

> Les embeddings `bge-m3` sont forcés sur CPU (`OLLAMA_EMBEDDING_NUM_GPU=0`) : sur certains GPU (ex. RTX 2070, FP16) le modèle renvoie des `NaN`. La génération reste sur GPU. Compter ~70 s pour la première réponse (chargement du modèle), ~10 s ensuite.

### 2. Application

```bash
docker compose up -d --build
```

| Service | URL |
|---------|-----|
| Application | http://localhost:3000 |
| API | http://localhost:8082 |
| Swagger | http://localhost:8082/swagger-ui.html |
| Postgres | localhost:5434 |

Au premier démarrage, Flyway crée le schéma, charge le site AtlasDC et six mois d'historique simulé ; le corpus `corpus/atlasdc` est indexé automatiquement.

```bash
docker compose down        # arrêt
docker compose down -v     # arrêt + remise à zéro de la base (avant une démo)
```

## Comptes démo

Mot de passe : `AtlasMaint2026!`

| Email | Rôle |
|-------|------|
| `admin@atlasmaint.local` | ADMIN |
| `responsable@atlasmaint.local` | MAINTENANCE_MANAGER |
| `technicien@atlasmaint.local` | TECHNICIAN |
| `direction@atlasmaint.local` | DIRECTION |

## Scénario de démonstration — CRAH-12

Groupe `CRAH-SI2` : 6 CRAH installés, 5 nécessaires (N+1).

1. **Technicien** → *Ordres de travail* → `OT-2026-0142` (CRAH-12, alarme température) → *Démarrer* : verdict **ORANGE** (5/5, plus de marge). Cocher la confirmation → l'OT passe *En cours*, CRAH-12 *En maintenance*.
2. Bouton *Assistant* depuis l'OT : « Que faire en cas d'alarme haute température sur un CRAH ? » → réponse citée depuis la procédure et le RETEX CRAH-12.
3. **Technicien** → `OT-2026-0143` (CRAH-14, filtres) → *Démarrer* : verdict **ROUGE** (4/5), démarrage refusé par le serveur.
4. **Responsable** → même OT → *Forcer* avec une justification (≥ 15 caractères) → démarrage tracé dans *Audit*.
5. **Technicien** → clôture de `OT-2026-0142` avec code panne, rapport et pièces → stock décrémenté, équipement de nouveau opérationnel, rapport réinjecté dans la base de connaissances.
6. **Direction** → *Tableaux de bord* : indicateurs sur 1 / 3 / 6 / 12 mois.

## Évaluation RAG

`corpus/eval/questions.json` : 35 questions (documents, données live, culture générale, hors sujet). Lancement depuis *Administration → Évaluation du RAG*. Une question documentaire est correcte si elle est sourcée et contient le mot-clé attendu. Une question sans réponse dans le corpus est correcte si elle est refusée ou marquée réponse générale. Les questions live ne sont pas notées contre la base : l'évaluation tourne sans utilisateur, donc sans faits.

Régénérer le corpus fictif : `python corpus/generate_corpus.py` (requiert `reportlab` et `python-docx`).

## Power BI

Voir `bi/README.md` (connexion PostgreSQL `localhost:5434`, rôle `atlas_bi`, modèle en étoile, mesures DAX).

## Tests

```bash
cd backend && mvn test          # profil H2, sans Ollama
cd frontend && npm run lint && npm run build
```

Sans Maven local :

```bash
docker run --rm -v "$PWD/backend:/app" -w /app maven:3.9-eclipse-temurin-21-alpine mvn -B test
```

La CI GitHub Actions (`.github/workflows/ci.yml`) exécute les deux.

## Documentation

| Document | Contenu |
|----------|---------|
| **[`HANDOFF.md`](HANDOFF.md)** | Reprise de travail : fait / reste, git, pièges, prompt pour un nouveau chat |
| `Cahier_des_charges_AtlasMaint.pdf` | CDC |
| `Conception_UML_AtlasMaint.pdf` | Conception |
| `conception/AtlasMaint.mdj` | Modèle StarUML |
| `bi/README.md` | Power BI (vues étoile, rôle `atlas_bi`) |
| `corpus/atlasdc/` | Corpus AtlasDC (procédures PDF/DOCX + guides `.md`) |

Identité visuelle (résumé) : indigo Fès `#27348B`, cyan froid `#169BC4`, papier `#F4F6FA`, IBM Plex auto-hébergé, rail de redondance en barre du haut.

## Développement local (optionnel)

```bash
cp .env.example .env
docker compose up -d postgres
cd backend && mvn spring-boot:run
cd frontend && npm install && npm run dev
```

Le front Vite (`5173`) pointe vers l'API `8082` via `frontend/.env`.

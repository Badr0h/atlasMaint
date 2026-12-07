# Conception UML — AtlasMaint

## Contenu

| Élément | Description |
|---|---|
| `AtlasMaint.mdj` | Projet StarUML (modèle + diagrammes vides à compléter / coller) |
| `plantuml/*.puml` | 26 sources PlantUML (charte proche StarUML) |
| `png/*.png` | Exports PNG des 26 diagrammes |
| `../Conception_UML_AtlasMaint.pdf` | Dossier de conception à présenter |

## Inventaire (26 diagrammes)

### Cas d'utilisation (4)
- UC01 Global (Admin inclut dashboards, users, corpus, patrimoine)
- UC02 Module A GMAO (config patrimoine = Admin ; dérogation = Responsable)
- UC03 Module B RAG (ingestion/éval = Admin ; chat = Tech/Resp/Admin)
- UC04 Module C BI (Resp / Admin / Direction en lecture)

### Classes (2)
- CL01 Domaine métier (`-` privé, `+` public ; association / agrégation / composition)
- CL02 Packages / architecture logique

### Séquences boîte noire (8)
- Authentification, Démarrer OT + redondance, Dérogation, Clôturer, Assistant, Ingestion, Dashboards, Préventif

### Séquences boîte blanche (6)
- Auth JWT, Démarrer OT, Dérogation, Clôturer, Chat RAG, Ingestion

### Activités (6)
- Cycle OT + garde-fou, Dérogation, Clôture/stock, Pipeline RAG, Chat + refus, Scénario CRAH-12

## Ouvrir dans StarUML

1. Installer [StarUML](https://staruml.io/).
2. Ouvrir `AtlasMaint.mdj`.
3. Option recommandée pour le rendu final : extension **PlantUML** (ou coller le contenu des `.puml` dans un outil PlantUML) — les PNG / le PDF sont déjà prêts pour la séance.
4. Régénérer : `python generate_uml.py`

## Application réalisée (7 décembre 2026)

Les diagrammes décrivent la conception. L'application qui tourne est plus petite que certaines hypothèses du cahier des charges : un site, 18 équipements, génération par `qwen2.5:7b` via un client HTTP Ollama (pas Spring AI, pas Ministral). L'annulation d'un OT se fait dans une fenêtre de l'application, avec un motif versé à l'audit. L'identité visuelle est dans `frontend/src/tokens.ts`. Le détail d'exécution est dans le [`README`](../README.md) racine.

## Note pédagogique

- **Boîte noire** : l'acteur dialogue avec le système AtlasMaint vu comme une seule boîte.
- **Boîte blanche** : les messages passent entre Controller → Service → Repository / Ollama / pgvector.

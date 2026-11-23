# Maquettes S2 — AtlasMaint

Livrable J2 : maquettes interactives intégrées à l’application React (pas de Figma séparé).

## Lancer

```bash
docker compose up -d --build
```

Ouvrir http://localhost:3000

## Écrans

| Route | Contenu maquette |
|-------|------------------|
| `/login` | Authentification JWT |
| `/` | Accueil + parcours démo |
| `/patrimoine` | Équipements + groupes redondance VERT/ORANGE/ROUGE |
| `/ordres` | OT + simulation démarrage garde-fou |
| `/assistant` | Chat RAG (citation + refus) |
| `/dashboards` | KPI Power BI (aperçu) |
| `/admin` | Users / rôles |

Comptes : `*@atlasmaint.local` / `AtlasMaint2026!`

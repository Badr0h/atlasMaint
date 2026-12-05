# AtlasMaint — frontend

React 19 + Vite + MUI 9 + TypeScript strict. L’app est servie par nginx en Docker sur le port **3000** (proxy API + SSE).

## Scripts

```bash
npm install
npm run dev      # http://localhost:5173 (proxy → API 8082 via .env)
npm run build    # tsc -b && vite build
npm run lint     # oxlint
```

## Structure utile

| Chemin | Rôle |
|--------|------|
| `src/theme.ts`, `src/index.css` | Palette AtlasMaint + IBM Plex |
| `src/layout/AppShell.tsx` | Nav groupée + barre du haut |
| `src/components/RedundancyRail.tsx` | Cellules de redondance live (SSE) |
| `src/pages/assistant/` | Conversations, markdown, badges de mode |
| `src/pages/DashboardsPage.tsx` | Lecture rapide + KPI + charts |
| `src/pages/WorkOrdersPage.tsx` | Liste / board par statut |
| `src/pages/AdminPage.tsx` | Sous-nav Utilisateurs / Corpus / Éval |

## Polices

Auto-hébergées via `@fontsource/ibm-plex-sans`, `ibm-plex-sans-condensed`, `ibm-plex-mono` (importées dans `main.tsx`). Pas de Google Fonts.

## Doc projet

Voir le [`README`](../README.md) racine et surtout [`HANDOFF.md`](../HANDOFF.md) pour l’état du chantier et la reprise.

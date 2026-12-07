# AtlasMaint — frontend

React 19 + Vite + MUI 9 + TypeScript strict. L'application est servie par nginx en Docker sur le port **3000** (proxy API + SSE).

## Scripts

```bash
npm install
npm run dev      # http://localhost:5173 (proxy → API 8082 via .env)
npm run build    # tsc -b && vite build
npm run lint     # oxlint
```

## Identité

Une seule source de couleurs et de police : `src/tokens.ts`.

| Jeton | Valeur |
|-------|--------|
| Graphite (menu, texte) | `#1E2628` |
| Pétrole (action) | `#1D5C5A` |
| Toile | `#EEF0EF` |
| Police | Archivo Variable, auto-hébergée (`@fontsource-variable/archivo` dans `main.tsx`) |

Le thème MUI est dans `src/theme.ts`. Le menu permanent fait 232 px (`AppShell`). Les pages à deux colonnes passent en une colonne sous le breakpoint `lg`.

## Structure

| Chemin | Rôle |
|--------|------|
| `src/tokens.ts` | Couleurs et police |
| `src/layout/AppShell.tsx` | Menu groupé + barre du haut |
| `src/components/RedundancyRail.tsx` | Cellules de redondance (SSE) |
| `src/components/WorkOrderDialogs.tsx` | Démarrage, clôture, **annulation avec motif** |
| `src/components/GuardDialog.tsx` | VERT / ORANGE / ROUGE et dérogation |
| `src/components/bi/` | Cartes, graphiques et tableaux des indicateurs |
| `src/pages/dashboards/` | Vue d'ensemble, fiabilité, continuité, coûts |
| `src/pages/AssistantPage.tsx` | Layout 3 colonnes plein écran |
| `src/pages/assistant/` | Historique, messages, panneau contexte (équipement, causes, moteur) |
| `src/pages/WorkOrdersPage.tsx` | Liste / board par statut |
| `src/pages/AdminPage.tsx` | Utilisateurs / Corpus / Éval |

L'annulation d'un OT ouvert (responsable ou administrateur) ouvre une fenêtre du site. Le motif fait au moins 15 caractères à l'écran et part dans le journal d'audit. Le retrait d'un document du corpus utilise encore la confirmation du navigateur.

## Doc projet

[`README`](../README.md) racine et [`HANDOFF.md`](../HANDOFF.md).

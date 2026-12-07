# Écrans AtlasMaint

Les écrans sont l'application React servie sur http://localhost:3000 (`docker compose up -d --build`). Il n'y a pas de maquettes Figma à part.

## Carte

| Route | Écran | Qui |
|-------|--------|-----|
| `/login` | Connexion | tout le monde |
| `/profil` | Profil (nom, mot de passe, thème clair/sombre) | tous les rôles |
| `/` | Accueil selon le rôle | tous les rôles |
| `/patrimoine` | Équipements et groupes de redondance | terrain |
| `/ordres` | Ordres de travail, garde-fou, annulation avec motif | terrain (annuler : responsable ou admin) |
| `/preventif` | Plans et génération des OT échus | terrain |
| `/stock` | Pièces, seuils, mouvements (menu : **Pièces**) | terrain |
| `/assistant` | Assistant plein écran : historique · conversation · contexte équipement / moteur | terrain |
| `/dashboards` | Quatre pages d'indicateurs (`?page=synthese\|fiabilite\|continuite\|couts`, `?mois=1\|3\|6\|12`) | responsable, direction, admin |
| `/audit` | Journal d'audit | responsable, admin |
| `/admin` | Comptes, corpus, évaluation RAG | admin |

Terrain = technicien, responsable, administrateur. La direction ne voit que l'accueil et les tableaux de bord.

Lien profond : `/ordres?wo=` ouvre un OT, `/patrimoine?group=` ouvre un groupe.

Comptes : `*@atlasmaint.local` / `AtlasMaint2026!`. Détail des rôles et du scénario : [`README`](../README.md).

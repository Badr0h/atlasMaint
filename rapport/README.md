# Rapport PFA — AtlasMaint

## Fichier à utiliser

**`Rapport_PFA_AtlasMaint_COMPLET.docx`** — version complète (~2,5 Mo) :

- Architecture du tableau respectée à la lettre
- 14 captures **mode sombre** (login → admin / RAG)
- 3 captures **Power BI** (`rapport/captures/`)
- Diagrammes UML (UC, activités, classes, séquences)
- Extraits de code (garde, OT, RAG, KPI, login, routes, Docker)
- Prose enrichie (pas générique)

Le livrable Word final est **`AtlasMaint_Rapport_PFA_Final_9.docx`** (avec les pages Power BI intégrées). L’ancien `Rapport_PFA_AtlasMaint.docx` peut être ignoré.

## Régénérer

```powershell
cd C:\Users\oh\Desktop\atlasMaint
# (optionnel) nouvelles captures déjà dans rapport/figures/
python rapport\build_full_docx.py
```

## Contenu `figures/`

| Préfixe | Contenu |
|---|---|
| `dark_*.png` | Écrans site en mode sombre |
| `fig01_`, `fig10_` | Gantt + architecture |
| `uml/` | 26 diagrammes PlantUML exportés |

## À finaliser à la main

1. Dédicaces / remerciements personnels  
2. Logo EMSI page de garde  
3. Table des matières Word automatique (Références → TdM)  
4. Couper / réordonner si un jury veut moins de captures  

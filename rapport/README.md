# Rapport PFA — AtlasMaint

## Rapport DevOps

Le livrable DevOps individuel est **`Rapport_DevOps_AtlasMaint.pdf`**, généré par `python rapport\build_devops_pdf.py`. La source Markdown est `Rapport_DevOps_AtlasMaint.md`. Les captures sont dans `captures/devops/`.

## Fichier PFA à utiliser

**`AtlasMaint_Rapport_PFA_Final_10.docx`** — livrable Word.

Les brouillons précédents (`Final_9`, `COMPLET`, `Rapport_PFA_AtlasMaint.docx` et le PDF) ont été retirés. Le Markdown, les figures et les scripts restent pour régénérer un brouillon ; ils n’écrasent pas `Final_10`.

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

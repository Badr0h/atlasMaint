# Module BI — Power BI sur AtlasMaint

Les indicateurs sont calculés à partir d'un schéma en étoile exposé en **vues PostgreSQL** (migration `V6__bi_views.sql`).
Les mêmes vues alimentent l'API `GET /api/kpis` (tableaux de bord intégrés) : application et Power BI affichent donc les mêmes chiffres.

## Connexion

| Paramètre | Valeur |
| --- | --- |
| Serveur | `localhost:5434` |
| Base | `atlasmaint` |
| Utilisateur | `atlas_bi` (lecture seule sur les vues) |
| Mot de passe | `AtlasBI2026!` |

Power BI Desktop → *Obtenir des données* → *Base de données PostgreSQL* → mode **Import**, puis sélectionner les vues `v_dim_*` et `v_fact_*`.

## Modèle

Dimensions : `v_dim_equipment`, `v_dim_date`, `v_dim_technician`, `v_dim_failure_type`, `v_dim_redundancy_group`.

Faits : `v_fact_interventions`, `v_fact_failures`, `v_fact_parts_consumption`, `v_fact_degraded_redundancy`, `v_fact_overrides`.

Relations (cardinalité plusieurs-à-un, filtrage simple) :

- `fact[equipment_id]` → `v_dim_equipment[equipment_id]`
- `fact[date_key]` → `v_dim_date[date_key]` (marquer `v_dim_date` comme table de dates)
- `v_fact_interventions[technician_id]` → `v_dim_technician[technician_id]`
- `v_fact_interventions[failure_code_id]`, `v_fact_failures[failure_code_id]` → `v_dim_failure_type[failure_code_id]`
- `v_fact_degraded_redundancy[redundancy_group_id]`, `v_fact_overrides[redundancy_group_id]` → `v_dim_redundancy_group[redundancy_group_id]`

## Mesures DAX

```dax
Nb pannes = COUNTROWS ( v_fact_failures )

Heures calendaires =
    COUNTROWS ( v_dim_date ) * 24 * DISTINCTCOUNT ( v_dim_equipment[equipment_id] )

Temps d'arrêt (h) = SUM ( v_fact_failures[repair_hours] )

MTTR (h) = DIVIDE ( [Temps d'arrêt (h)], [Nb pannes] )

MTBF (h) = DIVIDE ( [Heures calendaires] - [Temps d'arrêt (h)], [Nb pannes] )

Disponibilité % = 100 * ( 1 - DIVIDE ( [Temps d'arrêt (h)], [Heures calendaires] ) )

Nb préventif = CALCULATE ( COUNTROWS ( v_fact_interventions ), v_fact_interventions[type] = "PREVENTIVE" )
Nb correctif = CALCULATE ( COUNTROWS ( v_fact_interventions ), v_fact_interventions[type] = "CORRECTIVE" )
Ratio préventif % = 100 * DIVIDE ( [Nb préventif], [Nb préventif] + [Nb correctif] )

Coût total (MAD) = SUM ( v_fact_interventions[total_cost] )
Coût pièces (MAD) = SUM ( v_fact_parts_consumption[amount] )

Heures redondance dégradée = SUM ( v_fact_degraded_redundancy[hours] )
Heures ROUGE = CALCULATE ( [Heures redondance dégradée], v_fact_degraded_redundancy[state] = "ROUGE" )

Nb dérogations = COUNTROWS ( v_fact_overrides )
```

`Heures calendaires` dépend de la période filtrée par `v_dim_date` : filtrer le rapport sur une plage de dates (segment *Entre*) pour que MTBF et disponibilité soient cohérents.

## Pages suggérées

1. **Direction** : disponibilité, MTBF, MTTR, coût total (cartes) ; évolution mensuelle préventif / correctif ; coût par équipement.
2. **Fiabilité** : top codes panne, MTBF / MTTR par modèle, matrice équipement × mois.
3. **Redondance** (indicateur propre au data center) : heures ORANGE / ROUGE par groupe et par zone, liste des dérogations avec justification.

## Données

L'historique de mai à novembre 2026 est généré par `V5__seed_history.sql` avec une graine fixe (`setseed(0.42)`) : une base recréée avec `docker compose down -v` produit exactement les mêmes chiffres.

`Disponibilité %` et `Ratio préventif %` sont sur 100, comme `KpiMath` et l'écran Tableaux de bord.

Le rapport est le projet Power BI `AtlasMaint.pbip` (dossier texte, ouvert par Power BI Desktop). Trois pages : Direction, Fiabilité, Redondance. Le segment Période est préfiltré de mai à décembre 2026, la fenêtre de l'historique AtlasDC. Identifiants au premier rafraîchissement : utilisateur `atlas_bi`, mot de passe `AtlasBI2026!`. Postgres doit écouter sur `localhost:5434`.

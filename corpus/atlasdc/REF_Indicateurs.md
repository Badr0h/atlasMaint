Définition des indicateurs de pilotage AtlasDC
Les tableaux de bord appliquent exactement les formules ci-dessous. Un indicateur sans formule ici n'existe pas.

1. La période

L'écran se partage en quatre pages : vue d'ensemble, fiabilité, continuité de service, coûts. Par défaut, les six derniers mois civils, mois en cours inclus, du premier jour du premier mois à aujourd'hui. Les autres choix sont le mois en cours, 3 mois et 12 mois. Les heures situées après l'instant présent ne comptent pas. La comparaison se fait avec la période immédiatement précédente, de même durée. Un mois sans activité apparaît quand même, avec des zéros. Les OT ouverts, en cours et en retard affichés en tête sont l'état à l'instant de la consultation : ils ne dépendent pas de la période.

2. Disponibilité du parc

Disponibilité = 1 − (heures d'arrêt sur panne ÷ heures-équipement de la période), exprimée en pourcentage. Les heures-équipement sont le nombre d'équipements suivis multiplié par la durée de la période. L'arrêt d'une panne est le temps de réparation, rogné à la fin de la période si la réparation se termine après. Une baisse de disponibilité est défavorable.

3. MTBF et MTTR

Le MTBF, temps moyen entre pannes, vaut (heures-équipement − heures d'arrêt) ÷ nombre de pannes. Le MTTR, temps moyen de réparation, vaut heures d'arrêt ÷ nombre de pannes. Sans aucune panne sur la période, les deux ne sont pas calculés : on n'affiche pas un infini. Une hausse du MTBF est favorable, une hausse du MTTR est défavorable.

4. Pannes et part du préventif

Le nombre de pannes est celui des défaillances enregistrées sur la période, pas celui des interventions. Une intervention corrective peut exister sans code panne, et l'inverse n'est pas le même compteur. La part du préventif vaut le nombre d'interventions préventives divisé par la somme des interventions préventives et correctives démarrées sur la période. Une intervention est rattachée au mois de son démarrage.

5. Coûts

Le coût de maintenance est la somme du coût de main-d'œuvre et du coût des pièces des interventions démarrées sur la période. Le coût des pièces est celui enregistré lors de la sortie de stock. La part d'un équipement est son coût divisé par le coût total de la période. Une hausse de coût n'est pas en soi une dégradation : elle se lit avec la part du préventif et le nombre de pannes.

6. Continuité et dérogations

Les heures de redondance dégradée additionnent le temps passé en ORANGE et le temps passé en ROUGE, pour chaque groupe, en ne comptant que la portion comprise dans la période. Une dérogation est un démarrage accordé alors que la garde était ROUGE. On en compte le nombre, et chacune reste lisible avec sa date, son OT, son équipement, son auteur et sa justification. Moins il y en a, mieux la continuité est respectée.

7. Lecture d'un écart

L'écart avec la période précédente est un pourcentage relatif pour les grandeurs (pannes, coûts, heures) et un écart en points pour les pourcentages (disponibilité, part du préventif). Un écart inférieur à un demi pour cent, ou à un vingtième de point, est affiché comme stable. La couleur dit si l'écart va dans le bon sens, pas s'il est positif.

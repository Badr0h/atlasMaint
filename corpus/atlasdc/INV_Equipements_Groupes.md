Inventaire des équipements et des groupes de redondance AtlasDC
Document interne. L'état du jour (opérationnel, dégradé, en panne, hors service) est celui affiché par AtlasMaint, pas celui de ce document.

1. Comment lire un groupe

Chaque groupe a un effectif installé, un besoin N et un mode. Un équipement compte comme disponible s'il est opérationnel ou dégradé. Un équipement en panne ou hors service ne compte pas. Après un arrêt pour travaux, le nombre de disponibles restants est comparé à N.

VERT : après l'arrêt, il reste strictement plus que N. La marge est conservée, le démarrage est libre.
ORANGE : après l'arrêt, il reste exactement N. Plus aucune marge. Le démarrage demande une confirmation explicite.
ROUGE : après l'arrêt, il resterait moins que N. La charge n'est plus couverte. Le démarrage est bloqué, sauf dérogation motivée du responsable maintenance.

Les modes du site : N+1 (une unité de marge), 2N (deux chaînes indépendantes, une seule suffit).

2. Groupe CRAH-SI2

Climatisation de la salle informatique 2. Mode N+1, besoin N = 5, six unités installées, zone SI2. Modèle Vertiv Liebert CRV, criticité haute.

CRAH-11, mis en service le 15 mars 2021, série LCRV-21011.
CRAH-12, mis en service le 15 mars 2021, série LCRV-21012.
CRAH-13, mis en service le 15 mars 2021, série LCRV-21013.
CRAH-14, mis en service le 15 mars 2021, série LCRV-21014.
CRAH-15, mis en service le 15 mars 2021, série LCRV-21015.
CRAH-16, mis en service le 10 janvier 2022, série LCRV-21016.

Conséquence : on peut arrêter un seul CRAH de SI2 (il en reste 5, soit N : verdict ORANGE). En arrêter un deuxième pendant que le premier est déjà arrêté passe sous N : verdict ROUGE.

3. Groupe CRAH-SI1

Climatisation de la salle informatique 1. Mode N+1, besoin N = 3, quatre unités installées, zone SI1. Modèle Vertiv Liebert CRV, criticité haute.

CRAH-01, CRAH-02 et CRAH-03, mis en service le 1er juin 2019, séries LCRV-19001 à LCRV-19003.
CRAH-04, même modèle et même date, série LCRV-19004, est hors service dans le jeu de démonstration. Tant qu'il ne compte pas, la salle n'a plus de marge : trois disponibles pour un besoin de trois.

4. Groupe UPS-2N

Onduleurs des chaînes A et B. Mode 2N, besoin N = 1, deux unités, zone ELEC (local électrique). Modèle APC Symmetra PX, criticité critique.

UPS-A1, chaîne A, série SYPX-A1-2020, mis en service le 20 février 2020.
UPS-B1, chaîne B, série SYPX-B1-2020, mis en service le 20 février 2020.

Une seule chaîne porte la charge. Arrêter un onduleur laisse l'autre chaîne : le résultat dépend du nombre encore disponible par rapport à N = 1. Les deux chaînes ne se secourent que si chacune est réellement disponible.

5. Groupe GE-N1

Groupes électrogènes. Mode N+1, besoin N = 2, trois unités, zone GE. Modèle Caterpillar C32, criticité critique. GE-01, GE-02 et GE-03, séries CAT32-0001 à CAT32-0003, mis en service le 12 janvier 2019. Deux groupes suffisent lors d'une coupure réseau. En arrêter un laisse la marge à zéro (ORANGE) si les deux autres sont disponibles.

6. Groupe CHL-N1

Groupes froids de toiture. Mode N+1, besoin N = 2, trois unités, zone TOIT. Modèle Carrier AquaForce 30XA, criticité haute. CHL-01, CHL-02 et CHL-03, séries AQF-30XA-01 à AQF-30XA-03, mis en service le 5 mai 2019. Deux groupes suffisent à la production d'eau glacée.

7. Familles et procédures

CRAH Liebert CRV : filtres G4, ventilateur EC, vanne d'eau glacée, alarme de température de reprise haute.
Onduleur Symmetra PX : bypass de maintenance, modules batteries.
Groupe électrogène C32 : essai mensuel, défaut de démarrage.
Groupe froid AquaForce 30XA : alarme haute pression.

Chaque famille a ses procédures dans le corpus. L'inventaire ne remplace pas la procédure.

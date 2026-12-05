Site AtlasDC — présentation du data center
Document interne AtlasMaint. Les valeurs d'exploitation du jour (états, compteurs) se lisent dans l'application ; ce document décrit le site tel qu'il est construit.

1. Identité du site

AtlasDC est un data center de niveau Tier III situé à Casablanca. Le code site dans AtlasMaint est ATLASDC. Le site est conçu pour être maintenu sans arrêter la charge informatique : chaque fonction critique (froid des salles, onduleurs, groupes électrogènes, production d'eau glacée) dispose d'une redondance. Le niveau Tier III signifie qu'une voie de maintenance peut être isolée pendant que l'autre porte la charge. Il ne signifie pas que l'on peut arrêter n'importe quel équipement : la politique de redondance et la garde AtlasMaint décident, équipement par équipement.

2. Les zones

Le site compte cinq zones.

Salle informatique 1, code SI1. Quatre armoires de climatisation de salle (CRAH), groupe de redondance CRAH-SI1. Trois unités suffisent à la charge thermique de la salle, la quatrième est la marge.

Salle informatique 2, code SI2. Six CRAH, groupe CRAH-SI2. Cinq unités sont nécessaires, la sixième est la marge. C'est la salle la plus chargée du site.

Local électrique, code ELEC. Les deux onduleurs des chaînes A et B, groupe UPS-2N. Chaque chaîne peut porter seule la charge informatique.

Zone groupes électrogènes, code GE. Trois groupes Caterpillar, groupe GE-N1. Deux groupes suffisent en cas de coupure du réseau, le troisième est la marge.

Toiture technique, code TOIT. Trois groupes froids Carrier, groupe CHL-N1. Deux groupes suffisent à produire l'eau glacée des salles, le troisième est la marge.

3. La chaîne électrique

Le réseau alimente le site. En cas de coupure, les groupes électrogènes GE-01, GE-02 et GE-03 démarrent et reprennent la charge. Entre la coupure et la reprise par les groupes, les onduleurs UPS-A1 (chaîne A) et UPS-B1 (chaîne B) portent la charge informatique sur leurs batteries. Les deux chaînes sont indépendantes : perdre une chaîne ne coupe pas les salles. Toute intervention sur un tableau, un disjoncteur ou un onduleur suit la consignation électrique AtlasDC (document SEC_Consignation_Electrique_AtlasDC).

4. La chaîne de froid

Les groupes froids CHL-01, CHL-02 et CHL-03 produisent l'eau glacée en toiture. L'eau circule vers les vannes des CRAH des salles SI1 et SI2. Chaque CRAH souffle l'air repris de la salle à travers ses filtres et sa batterie froide, puis le renvoie vers les allées froides. Une vanne bloquée, un filtre encrassé ou un ventilateur arrêté se voit d'abord sur la température de reprise de la salle. Le diagnostic se fait avec la procédure de l'alarme concernée, pas de mémoire.

5. Ce que ce document ne contient pas

Les seuils chiffrés (pression, température, perte de charge, autonomie) sont dans les procédures de chaque modèle : Liebert CRV, Symmetra PX, Caterpillar C32, AquaForce 30XA. En cas d'écart entre un repère général et une procédure AtlasDC, la procédure AtlasDC fait foi.

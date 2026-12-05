Maintenance préventive et pièces de rechange à AtlasDC
Document interne. Les échéances et les quantités du jour sont celles de l'application.

1. Pourquoi le préventif existe

Le préventif remplace ou contrôle un composant avant la panne, à intervalle fixe. Le correctif répare après la panne. Un taux de préventif élevé, à iso qualité, veut dire que les arrêts sont choisis et non subis. L'indicateur « part du préventif » rapporte le nombre d'interventions préventives à la somme des préventives et des correctives de la période.

2. Les plans en place

Les plans de démonstration, périodicité et objet :

Remplacement des filtres G4 des CRAH, tous les 90 jours, avec coupure : CRAH-13, CRAH-15, CRAH-01.
Contrôle trimestriel des batteries d'onduleur, tous les 90 jours, sans coupure : UPS-A1 et UPS-B1.
Essai mensuel en charge des groupes électrogènes, tous les 30 jours, sans coupure de la charge informatique : GE-01, GE-02, GE-03.
Maintenance semestrielle d'un groupe froid, tous les 180 jours, avec coupure : CHL-01.

Un plan se crée avec l'équipement, le titre, la périodicité en jours, la première échéance, et le fait qu'il exige une coupure. Le bouton « Générer les OT échus » traite immédiatement ce que le traitement du matin n'a pas encore fait. Générer deux fois le même jour ne crée pas de doublon : l'échéance a déjà été décalée.

3. Les références de stock

Filtre G4 Liebert CRV, référence FIL-CRV-G4, prix unitaire 450 MAD, seuil minimal 6.
Ventilateur EC Liebert CRV, référence VENT-EC-CRV, 8 900 MAD, seuil 1.
Sonde de température de reprise CRV, référence SONDE-T-CRV, 650 MAD, seuil 2.
Module batterie Symmetra PX, référence BATT-SYPX, 4 200 MAD, seuil 4.
Module de puissance Symmetra PX, référence MOD-PWR-SYPX, 15 500 MAD, seuil 1.
Filtre à huile Caterpillar C32, référence FILT-HUILE-C32, 320 MAD, seuil 4. Cette référence est volontairement sous son seuil dans le jeu de démonstration pour montrer l'alerte.
Batterie de démarrage 24 V des C32, référence BATT-DEM-C32, 1 900 MAD, seuil 2.
Courroie de ventilateur AquaForce 30XA, référence COURROIE-30XA, 540 MAD, seuil 2.

4. Les mouvements

Une sortie est toujours rattachée à un OT et à la personne qui clôture. Une entrée est une réception saisie par le responsable ou l'administrateur, d'une quantité entière comprise entre 1 et 10 000. La valeur du stock est la somme des prix unitaires multipliés par les quantités. Le prix d'une pièce consommée est celui enregistré au moment de la sortie.

5. Que faire d'une alerte de seuil

L'alerte nomme la référence et ouvre sa ligne dans l'écran des pièces. On vérifie les OT ouverts qui pourraient la consommer, puis on passe commande et on saisit la réception. L'alerte ne se retire que lorsque la quantité repasse au-dessus du seuil.

Rôles et responsabilités dans AtlasMaint
Document interne. Quatre rôles existent. Un compte a un ou plusieurs rôles. Le mot de passe de démonstration est commun ; en exploitation réelle chaque personne a le sien.

1. Le technicien

Le technicien exécute les ordres de travail qui lui sont affectés. Il voit ses OT en cours et à traiter dès l'accueil. Il peut consulter le patrimoine, le préventif, le stock et l'assistant (historique, conversation, contexte équipement). Il démarre une intervention : si la garde répond ORANGE, il doit confirmer qu'il a lu l'avertissement ; si elle répond ROUGE, il ne peut pas démarrer. Il ne crée pas de dérogation. Il clôture son OT avec un code panne, un rapport et les pièces sorties du stock. Il ne voit pas les tableaux de bord de pilotage, ni l'administration, ni le journal d'audit. Comptes de démonstration : technicien@atlasmaint.local (Karim Technicien) et technicien2@atlasmaint.local (Youssef Technicien).

2. Le responsable maintenance

Le responsable pilote l'équipe. Son accueil montre ce qui attend une décision : OT bloqués par une garde ROUGE, OT sans technicien, OT en retard, pièces sous leur seuil. Il crée les OT, les affecte, les annule (motif écrit dans la fenêtre d'annulation, au moins 15 caractères, versé à l'audit), lance la génération du préventif, enregistre les réceptions de stock et accorde — lui seul — une dérogation de redondance, toujours avec une justification écrite. Il consulte les tableaux de bord et le journal d'audit. Il ne gère pas les comptes ni le corpus documentaire. Compte de démonstration : responsable@atlasmaint.local (Sara Responsable).

3. La direction

La direction lit, elle n'intervient pas. Son accueil résume la redondance du site et ouvre les tableaux de bord : disponibilité, fiabilité, continuité, coûts, avec la comparaison à la période précédente. Elle ne crée pas d'OT, ne démarre pas d'intervention, ne touche ni au stock ni au préventif. Compte de démonstration : direction@atlasmaint.local (Nadia Direction).

4. L'administrateur

L'administrateur a les droits du responsable sur l'exploitation, y compris l'annulation d'un OT avec motif, plus la gestion des comptes (création, rôles, activation) et du corpus de l'assistant (documents, ingestion, jeu d'évaluation). Il consulte l'audit. La dérogation de redondance reste réservée au responsable maintenance : l'administrateur ne se substitue pas à lui pour un démarrage ROUGE. Compte de démonstration : admin@atlasmaint.local.

5. Ce que chacun voit dans le menu

Exploitation (accueil, patrimoine, ordres de travail, préventif, pièces) : technicien, responsable, administrateur. Le menu affiche « Pièces » pour le stock.
Assistant : les mêmes, pas la direction.
Tableaux de bord : responsable, direction, administrateur.
Journal d'audit : responsable et administrateur.
Administration : administrateur seul.

6. Notifications

Chacun reçoit les notifications de son rôle, en temps réel, dans la cloche en haut de l'écran. Une notification de redondance ouvre le groupe concerné, une notification d'OT ouvre l'ordre, une alerte de stock ouvre la pièce. La direction reçoit les alertes de continuité, pas le détail d'exécution des OT.

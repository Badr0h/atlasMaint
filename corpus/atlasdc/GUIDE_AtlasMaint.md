Guide d'utilisation d'AtlasMaint
AtlasMaint est la GMAO du site AtlasDC. Elle se consulte dans le navigateur. Ce guide décrit chaque écran et ce qu'on y fait. Les chiffres affichés viennent de la base, pas de ce texte.

1. Se connecter et se repérer

La page de connexion demande l'adresse professionnelle et le mot de passe. Cinq échecs de suite verrouillent la connexion pendant cinq minutes. Une fois entré, le menu de gauche regroupe les écrans par domaine : Exploitation, Savoir, Pilotage, Administration. Seuls les écrans du rôle connecté apparaissent. La barre du haut porte le rail de redondance (une cellule par unité de chaque groupe, colorée selon l'état), le point de connexion temps réel, et la cloche des notifications.

2. L'accueil

L'accueil dépend du rôle. Le technicien y trouve ses interventions en cours et ses OT à traiter, triés par urgence. Le responsable y trouve quatre compteurs (bloqués par la garde, sans technicien, en retard, pièces sous le seuil) et les listes correspondantes. La direction y trouve un accès direct aux tableaux de bord. Tout le monde voit le bandeau de redondance : vert si chaque groupe a sa marge, sinon la liste des groupes ORANGE ou ROUGE avec un lien vers le patrimoine.

3. Le patrimoine

L'écran Patrimoine montre les groupes de redondance puis la liste des équipements. Cliquer un groupe filtre la liste sur ses membres. Cliquer un équipement ouvre son dossier : identité, statut, historique d'OT. Changer un statut (opérationnel, dégradé, en panne, hors service) recalcule immédiatement la redondance du groupe et peut envoyer une notification. Une unité dégradée compte encore comme disponible ; une unité en panne ou hors service ne compte plus.

4. Les ordres de travail

Un ordre de travail (OT) décrit une intervention sur un équipement. On le crée avec un type (préventif ou correctif), une priorité, un titre, et l'indication qu'il demande ou non une coupure. Le cycle est : créé, affecté à un technicien, en cours, clôturé. L'annulation est possible tant qu'il n'est pas clôturé. Démarrer un OT qui demande une coupure interroge la garde de redondance. Clôturer demande un code panne (pour un correctif), un rapport et les pièces consommées : le stock est décrémenté à ce moment-là, et le rapport rejoint la base de connaissance.

5. Le préventif

Un plan préventif fixe un équipement, un titre, une périodicité en jours et une prochaine échéance. Chaque matin, et aussi via le bouton « Générer les OT échus », AtlasMaint crée un OT préventif pour chaque plan actif dont l'échéance est atteinte, puis décale l'échéance de la périodicité. Un plan peut exiger une coupure : l'OT généré passera alors par la garde au moment du démarrage. Un plan inactif ne génère rien.

6. Les pièces de rechange

Chaque référence a un prix, un stock et un seuil minimal. Passer sous le seuil envoie une alerte au responsable. Les sorties se font à la clôture des OT ; les entrées se font par une réception, dont la quantité est contrôlée. L'écran affiche aussi la valeur du stock et les derniers mouvements.

7. L'assistant

L'assistant répond à partir de la documentation AtlasDC, des données de l'application et, à défaut, de connaissances générales clairement signalées. Chaque réponse de la documentation cite ses sources. Une question déjà traitée revient tout de suite. La réponse continue même si l'on change de page : une pastille « réponse en cours » puis un message « réponse prête » permettent d'y revenir. L'historique des conversations est personnel.

8. Les tableaux de bord

Réservés au responsable, à la direction et à l'administrateur. Quatre lectures : le parc est-il disponible, qu'est-ce qui tombe en panne, la continuité est-elle assurée, combien ça coûte. La période se choisit en mois civils. Chaque indicateur se compare à la période précédente de même durée. Les définitions exactes sont dans le document des indicateurs.

9. L'audit et l'administration

Le journal d'audit liste les actions sensibles : changements de statut, dérogations, clôtures. L'administration, réservée à l'administrateur, gère les comptes, les documents du corpus et le jeu d'évaluation de l'assistant.

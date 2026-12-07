Glossaire et questions fréquentes AtlasDC
Les réponses courtes renvoient aux documents de référence. Pour un seuil chiffré, la procédure du modèle fait foi.

1. Glossaire

CRAH : armoire de climatisation de salle informatique. À AtlasDC, modèle Vertiv Liebert CRV.
Groupe froid : produit l'eau glacée en toiture. Modèle Carrier AquaForce 30XA.
Onduleur : porte la charge informatique sur batteries le temps que les groupes électrogènes démarrent. Modèle APC Symmetra PX, deux chaînes A et B.
Groupe électrogène : reprend l'alimentation du site en cas de coupure réseau. Modèle Caterpillar C32.
N : nombre d'unités nécessaires pour couvrir la charge. N+1 ajoute une unité de marge. 2N double la chaîne.
Garde de redondance : contrôle automatique, au démarrage d'un OT avec coupure, qu'il restera au moins N unités disponibles.
Dérogation : accord écrit du responsable maintenance pour démarrer malgré un verdict ROUGE.
OT : ordre de travail. Préventif ou correctif.
MTBF : temps moyen de bon fonctionnement entre deux pannes.
MTTR : temps moyen de réparation.
Consignation : procédure qui met un ouvrage électrique hors tension, condamné et vérifié, avant toute intervention. Document SEC_Consignation_Electrique_AtlasDC.
RETEX : retour d'expérience rédigé après une intervention marquante. Il complète la procédure, il ne la remplace pas.
Corpus : l'ensemble des documents que l'assistant a le droit de citer.

2. Questions fréquentes sur le site

Où est AtlasDC ? Data center Tier III à Casablanca, code site ATLASDC.
Combien de salles informatiques ? Deux : SI1 avec quatre CRAH, SI2 avec six CRAH.
Que se passe-t-il en cas de coupure électrique ? Les onduleurs portent la charge, les groupes électrogènes démarrent et reprennent le site. Deux groupes sur trois suffisent.
Pourquoi CRAH-04 n'est-il pas disponible ? Il est hors service. La salle SI1 se retrouve alors à trois disponibles pour un besoin de trois, sans marge.

3. Questions fréquentes sur l'application

Comment savoir si je peux arrêter un équipement ? On crée ou on ouvre l'OT, on demande le démarrage : la garde répond VERT, ORANGE ou ROUGE. On ne calcule pas de tête ce que l'écran calcule.
Comment annuler un ordre de travail ? Le responsable ou l'administrateur choisit Annuler. Une fenêtre de l'application demande le motif, au moins 15 caractères. Le motif reste dans le journal d'audit. Le technicien et la direction n'annulent pas. Si l'OT était en cours avec coupure, l'équipement redevient opérationnel.
Qui peut débloquer un ROUGE ? Uniquement le responsable maintenance, avec une justification. Ni le technicien, ni la direction, ni l'administrateur.
Où voir mes OT ? Technicien : l'accueil, sections « En cours » et « À traiter ». Responsable : l'accueil pour les décisions, l'écran des ordres de travail pour le reste.
Pourquoi une réponse de l'assistant est-elle immédiate ? La question, ou une question équivalente, a déjà été traitée : la réponse est servie depuis le cache et marquée comme connue.
Comment orienter l'assistant vers un équipement ? Avant de poser la première question, on choisit l'équipement dans le panneau de droite. Les causes fréquentes du modèle apparaissent alors. Une fois la conversation démarrée, le contexte reste fixé.
Pourquoi une réponse est-elle marquée « générale, non sourcée » ? Ni la documentation ni les données de l'application ne contiennent la réponse. C'est une aide, pas une consigne AtlasDC. Pour une intervention, on suit la procédure.
Une alerte de stock veut dire quoi ? La quantité est passée sous le seuil minimal. La référence FILT-HUILE-C32 est dans ce cas dans le jeu de démonstration.

4. Questions fréquentes sur la sécurité

Peut-on intervenir sur un TGBT ou un onduleur sans consignation ? Non. La consignation électrique AtlasDC s'applique, et l'assistant le rappelle même quand il répond hors documentation. Le port des EPI et la vérification d'absence de tension ne se déduisent pas d'une réponse générale.
Qui décide du diagnostic ? Le technicien. L'assistant propose des pistes citées, il ne pose pas de diagnostic définitif.

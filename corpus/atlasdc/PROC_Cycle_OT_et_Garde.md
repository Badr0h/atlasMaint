Cycle de vie d'un ordre de travail et garde de redondance
Document de référence AtlasDC. La règle de calcul est unique et ne se négocie pas au cas par cas.

1. Les statuts d'un ordre de travail

Créé : l'OT existe, personne n'est encore chargé de le faire.
Affecté : un technicien est nommé, l'intervention n'a pas commencé. La garde n'a pas encore tranché, elle tranchera au démarrage, parce que l'état du groupe peut changer entre-temps.
En cours : l'équipement est arrêté pour l'intervention si l'OT demande une coupure. Il ne compte plus parmi les disponibles de son groupe.
Clôturé : le rapport est saisi, les pièces sont sorties, l'équipement retrouve un statut. Le rapport est versé à la base de connaissance.
Annulé : l'OT n'aura pas lieu. Le responsable maintenance ou l'administrateur écrit le motif dans la fenêtre d'annulation de l'application, au moins 15 caractères, puis confirme. Le motif est versé au journal d'audit. Le technicien et la direction n'annulent pas. Si l'intervention avait déjà démarré avec coupure, l'équipement redevient opérationnel.

Un OT est en retard quand il est encore créé ou affecté et que sa fin planifiée est dépassée. Un OT en cours n'est pas compté comme en retard : il est déjà pris en charge.

2. La garde au démarrage

La garde ne s'applique qu'aux OT qui demandent une coupure. Elle compte les unités qui resteront disponibles dans le groupe après l'arrêt de l'équipement concerné, et les compare au besoin N.

VERT : il restera plus que N. Démarrage immédiat.
ORANGE : il restera exactement N. L'écran affiche l'avertissement et demande une confirmation. Sans confirmation, rien ne démarre. Avec confirmation, l'arrêt est tracé.
ROUGE : il resterait moins que N. Le bouton de démarrage est refusé. Seul le responsable maintenance peut accorder une dérogation, et seulement avec une justification écrite. La dérogation, son auteur et son motif restent visibles dans les tableaux de bord et dans l'audit.

Exemple du site : le groupe CRAH-SI2 a six unités pour un besoin de cinq. Arrêter CRAH-12 seul laisse cinq disponibles, soit N : verdict ORANGE. Si CRAH-14 est déjà arrêté, arrêter CRAH-12 n'en laisserait que quatre : verdict ROUGE.

3. Qui fait quoi

Le technicien demande le démarrage et confirme un avertissement ORANGE. Il ne contourne pas un ROUGE. Le responsable affecte, arbitre les OT bloqués et signe les dérogations. La direction voit les dérogations dans les tableaux de bord, elle n'en signe pas. L'administrateur n'a pas le droit de dérogation.

4. La clôture

La clôture enregistre le code panne (obligatoire pour un correctif), le rapport d'intervention et les pièces consommées avec leur quantité. Le stock baisse à cet instant. Si une référence passe sous son seuil, le responsable est notifié. Un rapport vide n'est pas accepté : c'est lui qui servira au prochain diagnostic.

5. Liens utiles dans l'application

Depuis une notification ou l'accueil, l'adresse se termine par ?wo= suivi de l'identifiant pour ouvrir directement l'OT, et par ?group= suivi du code pour ouvrir le groupe dans le patrimoine.

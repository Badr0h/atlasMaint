"""Génère le corpus documentaire fictif AtlasDC (PDF + DOCX) et son manifest.json.

Usage : python corpus/generate_corpus.py   (dépendances : reportlab, python-docx)
Le contenu est fictif mais cohérent avec le seed V3 (modèles, codes équipements, groupes de redondance).
"""
import json
from pathlib import Path

from docx import Document
from docx.shared import Pt
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.platypus import PageBreak, Paragraph, SimpleDocTemplate, Spacer, Table

OUT = Path(__file__).parent / "atlasdc"

# Chaque document : sections (titre, [paragraphes | ("table", lignes)]), "page" = saut de page avant la section.
DOCS = [
    {
        "file": "PROC_CRAH_Remplacement_Filtres_LiebertCRV.pdf",
        "title": "Procédure de remplacement des filtres - CRAH Vertiv Liebert CRV",
        "type": "PROCEDURE",
        "model": "Liebert CRV",
        "sections": [
            ("1. Objet et domaine d'application", [
                "La présente procédure AT-PROC-CLIM-01 décrit le remplacement des filtres à air des unités de "
                "climatisation de précision Vertiv Liebert CRV installées dans les salles informatiques SI1 et SI2 "
                "d'AtlasDC (CRAH-01 à CRAH-04 et CRAH-11 à CRAH-16).",
                "Les filtres d'origine sont de classe G4 (référence magasin FIL-CRV-G4). Chaque unité Liebert CRV "
                "contient 4 filtres G4 au format 592 x 490 x 48 mm.",
            ]),
            ("2. Périodicité et critères de remplacement", [
                "Le remplacement préventif des filtres est réalisé tous les 3 mois (plan préventif trimestriel). "
                "Un remplacement anticipé est requis dès que la perte de charge mesurée aux bornes des filtres "
                "dépasse 150 Pa, ou lorsque l'alarme \"Filtre encrassé\" (Clogged Filter) apparaît sur l'afficheur iCOM.",
                "Une perte de charge supérieure à 250 Pa entraîne une baisse sensible du débit d'air soufflé et doit "
                "être traitée sous 24 heures.",
            ]),
            ("3. Prérequis de sécurité", [
                "Avant toute intervention, vérifier dans AtlasMaint l'état du groupe de redondance de l'unité. "
                "La mise à l'arrêt d'un CRAH de la salle SI2 n'est autorisée que si le groupe CRAH-SI2 conserve au "
                "moins 5 unités disponibles.",
                "Porter gants de protection et masque FFP2 : les filtres usagés contiennent des poussières fines.",
            ]),
            ("4. Mode opératoire", [
                "Étape 1 : passer l'unité en mode arrêt depuis l'afficheur iCOM puis attendre l'arrêt complet des "
                "ventilateurs EC (environ 60 secondes).",
                "Étape 2 : ouvrir les panneaux d'accès frontaux à l'aide de la clé quart de tour.",
                "Étape 3 : retirer les 4 filtres usagés en les faisant glisser hors des glissières, sans secouer "
                "les filtres au-dessus de l'unité.",
                "Étape 4 : installer les filtres neufs G4 en respectant le sens de circulation de l'air indiqué par "
                "la flèche sur le cadre.",
                "Étape 5 : refermer les panneaux, remettre l'unité en marche et réinitialiser le compteur d'heures "
                "filtre dans le menu Service de l'iCOM.",
                "Étape 6 : contrôler que la perte de charge mesurée est inférieure à 60 Pa avec des filtres neufs.",
            ]),
            ("5. Clôture de l'intervention", [
                "Déclarer la consommation des filtres (FIL-CRV-G4) dans l'ordre de travail AtlasMaint et indiquer "
                "la perte de charge relevée avant et après remplacement. Durée standard : 45 minutes par unité.",
            ]),
        ],
    },
    {
        "file": "PROC_CRAH_Alarme_Temperature_Haute_LiebertCRV.pdf",
        "title": "Diagnostic alarme température de reprise haute - Liebert CRV",
        "type": "PROCEDURE",
        "model": "Liebert CRV",
        "sections": [
            ("1. Description de l'alarme", [
                "L'alarme \"High Return Temperature\" se déclenche lorsque la température de reprise mesurée par "
                "l'unité Liebert CRV dépasse 27 °C pendant plus de 5 minutes. La consigne de soufflage standard "
                "AtlasDC est de 22 °C.",
                "Au-delà de 32 °C en reprise, l'alarme passe en criticité majeure et l'astreinte doit être prévenue.",
            ]),
            ("2. Causes probables", [
                "Les causes les plus fréquentes sont : filtres encrassés, défaut d'un ventilateur EC, vanne d'eau "
                "glacée bloquée en position fermée, eau glacée trop chaude (supérieure à 12 °C en départ) ou dérive "
                "de la sonde de température de reprise.",
            ]),
            ("3. Diagnostic pas à pas", [
                "Étape 1 : consulter l'historique d'alarmes iCOM et vérifier si d'autres unités du même groupe "
                "présentent la même alarme. Si plusieurs unités sont concernées, suspecter la production d'eau "
                "glacée (groupes froids CHL-01 à CHL-03).",
                "Étape 2 : vérifier la température de départ d'eau glacée ; la valeur nominale est de 10 °C.",
                "Étape 3 : contrôler l'ouverture de la vanne d'eau glacée : le signal de commande 0-10 V doit être "
                "proche de 10 V quand la demande de froid est maximale.",
                "Étape 4 : contrôler la vitesse des ventilateurs EC et l'absence d'alarme ventilateur.",
                "Étape 5 : comparer la sonde de reprise à un thermomètre de référence ; un écart supérieur à 1,5 °C "
                "impose le remplacement de la sonde (référence SONDE-T-CRV).",
            ]),
            ("4. Actions correctives", [
                "Selon la cause identifiée, appliquer la procédure dédiée (remplacement filtres, ventilateur EC, "
                "vanne eau glacée). Renseigner le code panne correspondant lors de la clôture de l'OT : "
                "CLIM-FILTRE, CLIM-VENTIL, CLIM-VANNE ou CLIM-SONDE.",
            ]),
        ],
    },
    {
        "file": "PROC_CRAH_Ventilateur_EC_LiebertCRV.docx",
        "title": "Remplacement d'un ventilateur EC - Liebert CRV",
        "type": "PROCEDURE",
        "model": "Liebert CRV",
        "sections": [
            ("1. Symptômes", [
                "Un défaut de ventilateur EC se manifeste par l'alarme \"Fan Failure\" sur l'iCOM, un bruit "
                "anormal de roulement, ou une vitesse mesurée inférieure de plus de 20 % à la consigne.",
                "Les codes défaut du variateur intégré les plus courants sont : E1 (surintensité), E3 (blocage "
                "rotor) et E6 (surchauffe électronique).",
            ]),
            ("2. Consignation", [
                "Le remplacement impose la consignation électrique de l'unité selon la procédure AT-SEC-01 : "
                "ouvrir le sectionneur général de l'unité, cadenasser, puis vérifier l'absence de tension. "
                "Attendre 5 minutes pour la décharge des condensateurs du variateur EC.",
            ]),
            ("3. Remplacement", [
                "Étape 1 : déconnecter le connecteur de puissance et le câble de commande Modbus du ventilateur.",
                "Étape 2 : déposer les 4 vis de fixation du ventilateur sur la platine. Le ventilateur pèse "
                "environ 28 kg : la dépose s'effectue à deux techniciens.",
                "Étape 3 : monter le ventilateur neuf (référence magasin VENT-EC-CRV) et serrer les vis au couple "
                "de 12 N.m.",
                "Étape 4 : reconnecter, déconsigner, puis attribuer l'adresse Modbus du ventilateur remplacé "
                "depuis le menu Service de l'iCOM.",
            ]),
            ("4. Durée et clôture", [
                "Durée standard d'intervention : 2 heures pour deux techniciens. Code panne à saisir : CLIM-VENTIL.",
            ]),
        ],
    },
    {
        "file": "PROC_CRAH_Vanne_Eau_Glacee_LiebertCRV.pdf",
        "title": "Vanne d'eau glacée bloquée - Liebert CRV",
        "type": "PROCEDURE",
        "model": "Liebert CRV",
        "sections": [
            ("1. Principe", [
                "Chaque unité Liebert CRV est équipée d'une vanne trois voies motorisée régulant le débit d'eau "
                "glacée dans la batterie froide. Le servomoteur est piloté par un signal 0-10 V.",
            ]),
            ("2. Diagnostic", [
                "Comparer le signal de commande affiché sur l'iCOM avec la position mécanique de l'indicateur du "
                "servomoteur. Si le signal est à 10 V et que l'indicateur reste en position fermée, la vanne ou "
                "le servomoteur est bloqué.",
                "Mesurer la différence de température entre l'entrée et la sortie de la batterie : un écart "
                "inférieur à 2 °C en pleine demande confirme l'absence de circulation d'eau glacée.",
            ]),
            ("3. Déblocage manuel", [
                "Débrayer le servomoteur avec le bouton de débrayage manuel, puis manœuvrer la vanne à la main sur "
                "toute sa course trois fois. Si la vanne reste dure, isoler la batterie par ses vannes d'isolement "
                "et remplacer le corps de vanne.",
            ]),
            ("4. Clôture", [
                "Code panne : CLIM-VANNE. Vérifier l'absence de fuite après intervention ; toute fuite doit être "
                "déclarée avec le code CLIM-FUITE.",
            ]),
        ],
    },
    {
        "file": "PROC_Chiller_Haute_Pression_AquaForce30XA.pdf",
        "title": "Alarme haute pression - Groupe froid Carrier AquaForce 30XA",
        "type": "PROCEDURE",
        "model": "AquaForce 30XA",
        "sections": [
            ("1. Description", [
                "Les groupes froids Carrier AquaForce 30XA (CHL-01, CHL-02, CHL-03) fonctionnent au R-134a. "
                "Le pressostat de sécurité haute pression coupe le circuit concerné lorsque la pression de "
                "refoulement atteint 21,5 bar. Le réarmement est manuel.",
            ]),
            ("2. Causes probables", [
                "Batteries de condenseur encrassées, ventilateur de condenseur à l'arrêt, température d'air "
                "extérieur supérieure à 46 °C, surcharge de fluide frigorigène ou présence d'incondensables.",
            ]),
            ("3. Diagnostic", [
                "Étape 1 : relever sur l'interface Touch Pilot la pression de refoulement et la température d'air "
                "extérieur au moment du déclenchement.",
                "Étape 2 : contrôler visuellement l'état des batteries de condenseur microcanaux et le "
                "fonctionnement de tous les ventilateurs du circuit.",
                "Étape 3 : si les batteries sont encrassées, procéder à un nettoyage à l'eau basse pression "
                "(maximum 4 bar) du haut vers le bas, sans produit chimique agressif.",
            ]),
            ("4. Remise en service", [
                "Après correction, réarmer le pressostat puis acquitter l'alarme sur le Touch Pilot. Surveiller la "
                "pression de refoulement pendant 30 minutes. Le code panne à saisir est FROID-HP.",
                "Rappel : le groupe CHL-N1 nécessite 2 groupes froids disponibles sur 3. La mise à l'arrêt d'un "
                "second groupe froid est bloquée par le garde-fou de redondance.",
            ]),
        ],
    },
    {
        "file": "PROC_UPS_Bypass_Maintenance_SymmetraPX.pdf",
        "title": "Passage en bypass de maintenance - Onduleur APC Symmetra PX",
        "type": "PROCEDURE",
        "model": "Symmetra PX",
        "sections": [
            ("1. Objet", [
                "Cette procédure décrit le transfert de la charge d'un onduleur APC Symmetra PX (UPS-A1 ou UPS-B1) "
                "sur le bypass de maintenance externe, afin de permettre une intervention sur l'onduleur sans "
                "coupure de la charge informatique.",
            ]),
            ("2. Prérequis", [
                "L'architecture électrique AtlasDC est en 2N : les chaînes A et B sont indépendantes. Avant tout "
                "passage en bypass de la chaîne A, vérifier que la chaîne B (UPS-B1) est en fonctionnement normal "
                "et que sa charge est inférieure à 45 %.",
                "Pendant le bypass, la charge de la chaîne concernée est alimentée directement par le réseau, sans "
                "protection onduleur : l'intervention doit être planifiée hors période d'orage et le groupe GE-N1 "
                "doit être disponible.",
                "L'opération est réalisée par un technicien habilité B2V-BR et nécessite un second intervenant.",
            ]),
            ("3. Transfert sur bypass", [
                "Étape 1 : depuis l'afficheur, commander \"Transfert vers bypass statique\" et vérifier que le "
                "voyant bypass est allumé.",
                "Étape 2 : fermer l'interrupteur de bypass de maintenance (MBB) dans l'armoire de bypass externe.",
                "Étape 3 : ouvrir l'interrupteur de sortie de l'onduleur (UOB), puis l'interrupteur d'entrée (UIB).",
                "Étape 4 : l'onduleur est isolé ; la charge est alimentée par le MBB.",
            ]),
            ("4. Retour en fonctionnement normal", [
                "Procéder dans l'ordre inverse : fermer UIB, attendre le démarrage de l'onduleur en bypass statique, "
                "fermer UOB, ouvrir MBB, puis commander le retour en mode onduleur. Ne jamais ouvrir le MBB avant "
                "la fermeture de UOB : cela provoquerait une coupure de la charge.",
            ]),
        ],
    },
    {
        "file": "PROC_UPS_Batteries_SymmetraPX.docx",
        "title": "Contrôle et remplacement des modules batteries - Symmetra PX",
        "type": "PROCEDURE",
        "model": "Symmetra PX",
        "sections": [
            ("1. Contrôle semestriel", [
                "Un test d'autonomie est réalisé tous les 6 mois sur chaque onduleur Symmetra PX. Le test est "
                "lancé depuis l'afficheur (menu Diagnostics, test d'autonomie) à une charge représentative.",
                "Les modules batteries doivent être remplacés si l'autonomie mesurée est inférieure à 8 minutes à "
                "la charge nominale, ou si un module est signalé \"défectueux\" par l'onduleur.",
            ]),
            ("2. Conditions d'exploitation", [
                "La température du local batteries doit être maintenue entre 20 °C et 25 °C. Chaque augmentation "
                "de 10 °C au-delà de 25 °C divise approximativement par deux la durée de vie des batteries.",
                "La durée de vie prévisionnelle des modules est de 4 à 5 ans.",
            ]),
            ("3. Remplacement d'un module", [
                "Les modules batteries Symmetra PX sont remplaçables à chaud. Étape 1 : déverrouiller le module "
                "en façade. Étape 2 : le tirer jusqu'à la butée, puis le retirer à deux mains (environ 25 kg). "
                "Étape 3 : insérer le module neuf (référence BATT-SYPX) et le verrouiller. Étape 4 : attendre la "
                "reconnaissance du module par l'onduleur puis relancer un test d'autonomie après 24 heures de "
                "charge.",
                "Code panne : UPS-BATT. Les modules usagés sont des déchets dangereux à remettre au prestataire agréé.",
            ]),
        ],
    },
    {
        "file": "PROC_GE_Essai_Mensuel_CAT_C32.pdf",
        "title": "Essai mensuel des groupes électrogènes Caterpillar C32",
        "type": "PROCEDURE",
        "model": "C32",
        "sections": [
            ("1. Objet", [
                "Chaque groupe électrogène Caterpillar C32 (GE-01, GE-02, GE-03) fait l'objet d'un essai mensuel "
                "en charge afin de garantir son démarrage en cas de coupure du réseau.",
            ]),
            ("2. Contrôles avant démarrage", [
                "Vérifier le niveau d'huile moteur (entre les repères MIN et MAX de la jauge), le niveau de liquide "
                "de refroidissement, le niveau de la cuve journalière de gasoil (au moins 75 %) et la tension des "
                "batteries de démarrage 24 V (au moins 25,2 V au repos).",
                "Vérifier que le préchauffage du bloc moteur maintient le liquide de refroidissement à environ 40 °C.",
            ]),
            ("3. Déroulement de l'essai", [
                "Étape 1 : démarrer le groupe depuis le contrôleur EMCP 4. Le groupe doit atteindre la tension et "
                "la fréquence nominales (400 V, 50 Hz) en moins de 10 secondes.",
                "Étape 2 : prendre la charge sur le banc de charge ou la charge réelle pour une durée de "
                "30 minutes, à au moins 40 % de la puissance nominale, afin d'éviter l'encrassement (wet stacking).",
                "Étape 3 : relever pression d'huile, température de liquide de refroidissement, tension, fréquence "
                "et puissance débitée toutes les 10 minutes.",
                "Étape 4 : arrêter le groupe avec une période de refroidissement à vide de 5 minutes.",
            ]),
            ("4. Critères de conformité", [
                "L'essai est conforme si le démarrage a lieu en moins de 10 secondes, si aucune alarme n'est "
                "apparue et si la pression d'huile reste supérieure à 3 bar en charge. Une non-conformité donne "
                "lieu à un OT correctif avec le code GE-DEMAR ou GE-CARBU selon le cas.",
            ]),
        ],
    },
    {
        "file": "PROC_GE_Defaut_Demarrage_CAT_C32.docx",
        "title": "Défaut de démarrage - Groupe électrogène Caterpillar C32",
        "type": "PROCEDURE",
        "model": "C32",
        "sections": [
            ("1. Symptômes", [
                "Le contrôleur EMCP 4 affiche l'alarme \"Overcrank\" (échec de démarrage) après 3 tentatives de "
                "lancement de 10 secondes chacune.",
            ]),
            ("2. Diagnostic", [
                "Étape 1 : mesurer la tension des batteries de démarrage. Une tension inférieure à 24 V au repos ou "
                "inférieure à 18 V pendant le lancement indique des batteries défaillantes (référence BATT-DEM-C32).",
                "Étape 2 : vérifier l'alimentation en gasoil : niveau de la cuve journalière, position des vannes, "
                "colmatage des préfiltres à gasoil, présence d'eau dans le séparateur.",
                "Étape 3 : purger l'air du circuit de gasoil avec la pompe d'amorçage manuelle si le groupe a "
                "manqué de carburant.",
                "Étape 4 : contrôler le démarreur et ses connexions ; un clic sans rotation indique un défaut du "
                "relais ou du démarreur.",
            ]),
            ("3. Actions", [
                "Remplacer les batteries si nécessaire, nettoyer ou remplacer les préfiltres, purger le circuit. "
                "Réaliser ensuite un essai de démarrage et un essai en charge de 30 minutes. Codes panne : "
                "GE-DEMAR (batterie, démarreur) ou GE-CARBU (alimentation carburant).",
            ]),
        ],
    },
    {
        "file": "SEC_Consignation_Electrique_AtlasDC.pdf",
        "title": "Consignation électrique - Règles AtlasDC",
        "type": "SAFETY",
        "model": None,
        "sections": [
            ("1. Principe", [
                "Toute intervention sur un équipement électrique ou sur un équipement comportant des parties "
                "électriques accessibles impose une consignation préalable (procédure AT-SEC-01). Le chargé de "
                "consignation doit être habilité BC ; l'intervenant doit être au minimum habilité B1V ou BR.",
            ]),
            ("2. Les cinq étapes de la consignation", [
                "Étape 1 - Séparation : ouvrir l'organe de coupure de l'équipement.",
                "Étape 2 - Condamnation : verrouiller l'organe de coupure avec un cadenas personnel et poser la "
                "pancarte \"Ne pas manœuvrer - travaux en cours\".",
                "Étape 3 - Identification : s'assurer que l'organe consigné correspond bien à l'équipement visé.",
                "Étape 4 - Vérification d'absence de tension (VAT) avec un VAT testé avant et après la mesure.",
                "Étape 5 - Mise à la terre et en court-circuit lorsque l'installation le requiert.",
            ]),
            ("3. Déconsignation", [
                "La déconsignation ne peut être faite que par le chargé de consignation, après restitution de "
                "l'attestation de fin de travaux par l'intervenant et vérification que le personnel est éloigné.",
            ]),
            ("4. Équipements de protection individuelle", [
                "Pour les travaux au voisinage de pièces nues sous tension en basse tension : gants isolants "
                "classe 0, écran facial anti-UV, vêtements non propagateurs de flamme et tapis isolant.",
            ]),
        ],
    },
    {
        "file": "POL_Redondance_AtlasDC.pdf",
        "title": "Politique de redondance et de mise à l'arrêt des équipements critiques",
        "type": "POLICY",
        "model": None,
        "sections": [
            ("1. Objet", [
                "Ce document définit les règles de mise à l'arrêt d'un équipement appartenant à un groupe de "
                "redondance d'AtlasDC. Ces règles sont appliquées automatiquement par le garde-fou de redondance "
                "d'AtlasMaint au démarrage de tout ordre de travail nécessitant un arrêt.",
            ]),
            ("2. Groupes de redondance", [
                ("table", [
                    ["Groupe", "Équipements", "Mode", "Besoin N"],
                    ["CRAH-SI2", "CRAH-11 à CRAH-16 (6 unités)", "N+1", "5"],
                    ["CRAH-SI1", "CRAH-01 à CRAH-04 (4 unités)", "N+1", "3"],
                    ["UPS-2N", "UPS-A1, UPS-B1", "2N", "1"],
                    ["GE-N1", "GE-01 à GE-03", "N+1", "2"],
                    ["CHL-N1", "CHL-01 à CHL-03", "N+1", "2"],
                ]),
                "Un équipement est compté comme disponible lorsqu'il est opérationnel ou en mode dégradé.",
            ]),
            ("3. Règle de décision", [
                "VERT : après l'arrêt, le nombre d'équipements disponibles reste strictement supérieur au besoin N. "
                "L'intervention peut démarrer.",
                "ORANGE : après l'arrêt, le groupe fonctionne exactement à N, sans aucune marge. Le démarrage exige "
                "une confirmation explicite du technicien, qui reconnaît que la redondance est perdue pendant "
                "l'intervention.",
                "ROUGE : après l'arrêt, le nombre d'équipements disponibles devient inférieur à N. Le démarrage est "
                "bloqué. Seul un responsable maintenance peut accorder une dérogation, avec une justification d'au "
                "moins 15 caractères, tracée dans le journal d'audit.",
            ]),
            ("4. Conflits de planification", [
                "Deux ordres de travail avec arrêt planifiés en même temps sur le même groupe de redondance sont "
                "signalés comme conflit. Le responsable maintenance doit décaler l'un des deux ou accepter "
                "explicitement le risque.",
            ]),
            ("5. Exemple", [
                "Dans la salle SI2, si CRAH-14 est déjà à l'arrêt pour maintenance, la mise à l'arrêt de CRAH-12 "
                "laisse 4 unités disponibles pour un besoin de 5 : le verdict est ROUGE et le démarrage est refusé "
                "au technicien.",
            ]),
        ],
    },
    {
        "file": "PLAN_Maintenance_Preventive_AtlasDC_2026.docx",
        "title": "Plan de maintenance préventive AtlasDC 2026",
        "type": "PLAN",
        "model": None,
        "sections": [
            ("1. Organisation", [
                "Le plan de maintenance préventive 2026 d'AtlasDC est géré dans AtlasMaint : les ordres de travail "
                "préventifs sont générés automatiquement chaque jour à 6 h lorsque l'échéance d'un plan est atteinte.",
            ]),
            ("2. Gammes et périodicités", [
                ("table", [
                    ["Équipements", "Gamme", "Périodicité", "Durée"],
                    ["CRAH Liebert CRV", "Remplacement filtres G4", "3 mois", "45 min"],
                    ["CRAH Liebert CRV", "Contrôle ventilateurs EC et vanne eau glacée", "6 mois", "1 h 30"],
                    ["Onduleurs Symmetra PX", "Test d'autonomie batteries", "6 mois", "2 h"],
                    ["Onduleurs Symmetra PX", "Maintenance constructeur annuelle", "12 mois", "4 h"],
                    ["Groupes électrogènes C32", "Essai mensuel en charge", "1 mois", "1 h"],
                    ["Groupes électrogènes C32", "Vidange et filtres", "12 mois ou 500 h", "4 h"],
                    ["Groupes froids 30XA", "Nettoyage batteries condenseur", "6 mois", "3 h"],
                ]),
            ]),
            ("3. Règles de planification", [
                "Les interventions préventives sur un même groupe de redondance sont planifiées sur des jours "
                "différents. Les essais des groupes électrogènes sont réalisés le premier mardi de chaque mois.",
                "La vidange des groupes électrogènes C32 utilise une huile 15W-40 Cat DEO, environ 100 litres par "
                "moteur, avec remplacement du filtre à huile (référence FILT-HUILE-C32).",
            ]),
        ],
    },
    {
        "file": "RETEX_CRAH-12_Ventilateur_2026-02.docx",
        "title": "Retour d'expérience - Défaut ventilateur EC sur CRAH-12",
        "type": "REPORT",
        "model": "Liebert CRV",
        "sections": [
            ("1. Description de l'incident", [
                "Le 12 février 2026, l'unité CRAH-12 de la salle SI2 a remonté l'alarme \"Fan Failure\" sur son "
                "ventilateur EC n°2 avec le code défaut E3 (blocage rotor). La température de reprise de la salle "
                "est montée à 28,5 °C localement.",
            ]),
            ("2. Analyse", [
                "Le démontage a révélé un roulement grippé. La cause racine retenue est l'usure prématurée du "
                "roulement, aggravée par un fonctionnement prolongé à 100 % de vitesse lié à des filtres encrassés "
                "(perte de charge relevée à 210 Pa).",
            ]),
            ("3. Actions réalisées", [
                "Remplacement du ventilateur EC (VENT-EC-CRV) et des 4 filtres G4. Durée réelle : 2 h 30 à deux "
                "techniciens. Code panne : CLIM-VENTIL.",
            ]),
            ("4. Recommandations", [
                "Ne pas dépasser 150 Pa de perte de charge filtre sur les CRAH de la salle SI2 et vérifier le bruit "
                "des roulements lors de chaque remplacement trimestriel des filtres.",
            ]),
        ],
    },
    {
        "file": "RETEX_UPS-A1_Bypass_2025-11.docx",
        "title": "Retour d'expérience - Basculement bypass intempestif UPS-A1",
        "type": "REPORT",
        "model": "Symmetra PX",
        "sections": [
            ("1. Description de l'incident", [
                "Le 18 novembre 2025, l'onduleur UPS-A1 a basculé trois fois sur bypass statique en 2 heures, "
                "avec l'alarme \"Module de puissance en défaut\".",
            ]),
            ("2. Analyse", [
                "Le diagnostic a identifié un module de puissance défectueux en position 3 (température IGBT "
                "excessive). La redondance interne N+1 des modules a permis de maintenir la protection, mais "
                "chaque basculement exposait la chaîne A au réseau.",
            ]),
            ("3. Actions réalisées", [
                "Remplacement à chaud du module de puissance (MOD-PWR-SYPX), nettoyage des filtres d'aération de "
                "l'armoire et contrôle de la température du local (24 °C). Code panne : UPS-MODULE.",
            ]),
            ("4. Recommandations", [
                "Maintenir un module de puissance de rechange en stock en permanence et contrôler l'encrassement "
                "des grilles d'aération à chaque maintenance semestrielle.",
            ]),
        ],
    },
    {
        "file": "RETEX_GE-02_Demarrage_2026-01.docx",
        "title": "Retour d'expérience - Échec de démarrage GE-02 lors de l'essai mensuel",
        "type": "REPORT",
        "model": "C32",
        "sections": [
            ("1. Description de l'incident", [
                "Lors de l'essai mensuel du 6 janvier 2026, le groupe électrogène GE-02 n'a pas démarré : alarme "
                "Overcrank après 3 tentatives.",
            ]),
            ("2. Analyse", [
                "La tension des batteries de démarrage mesurée pendant le lancement est descendue à 16,8 V. Les "
                "batteries, installées depuis 4 ans, présentaient une capacité réduite à cause des températures "
                "basses du local GE en hiver.",
            ]),
            ("3. Actions réalisées", [
                "Remplacement des deux batteries de démarrage 24 V (BATT-DEM-C32), puis essai en charge de "
                "30 minutes conforme. Code panne : GE-DEMAR.",
            ]),
            ("4. Recommandations", [
                "Remplacer préventivement les batteries de démarrage tous les 3 ans et ajouter un contrôle de "
                "tension de lancement à l'essai mensuel.",
            ]),
        ],
    },
]


def build_pdf(doc, path):
    styles = getSampleStyleSheet()
    story = [Paragraph(doc["title"], styles["Title"]), Paragraph("AtlasDC - Document fictif à usage pédagogique",
                                                                 styles["Italic"]), Spacer(1, 0.5 * cm)]
    for i, (heading, blocks) in enumerate(doc["sections"]):
        if i and i % 2 == 0:
            story.append(PageBreak())
        story.append(Paragraph(heading, styles["Heading2"]))
        for block in blocks:
            if isinstance(block, tuple):
                story.append(Table(block[1]))
            else:
                story.append(Paragraph(block, styles["BodyText"]))
            story.append(Spacer(1, 0.2 * cm))
    SimpleDocTemplate(str(path), pagesize=A4, title=doc["title"], author="AtlasDC").build(story)


def build_docx(doc, path):
    d = Document()
    d.styles["Normal"].font.size = Pt(11)
    d.add_heading(doc["title"], level=0)
    d.add_paragraph("AtlasDC - Document fictif à usage pédagogique")
    for heading, blocks in doc["sections"]:
        d.add_heading(heading, level=1)
        for block in blocks:
            if isinstance(block, tuple):
                rows = block[1]
                table = d.add_table(rows=len(rows), cols=len(rows[0]))
                for r, row in enumerate(rows):
                    for c, value in enumerate(row):
                        table.cell(r, c).text = value
            else:
                d.add_paragraph(block)
    d.save(str(path))


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    manifest = []
    for doc in DOCS:
        path = OUT / doc["file"]
        (build_pdf if path.suffix == ".pdf" else build_docx)(doc, path)
        manifest.append({"file": doc["file"], "title": doc["title"], "type": doc["type"], "model": doc["model"]})
    (OUT / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"{len(manifest)} documents générés dans {OUT}")


if __name__ == "__main__":
    main()

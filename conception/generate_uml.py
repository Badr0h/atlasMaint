"""Génère les sources PlantUML, les PNG (style StarUML) et le PDF de conception."""
from __future__ import annotations

import re
import subprocess
import tempfile
import time
import unicodedata
from pathlib import Path

HERE = Path(__file__).resolve().parent
PUML = HERE / "plantuml"
PNG = HERE / "png"
PDF_OUT = HERE.parent / "Conception_UML_AtlasMaint.pdf"
HTML_OUT = HERE / "Conception_UML_AtlasMaint.html"
JAR = HERE / "plantuml.jar"
EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
SKIN_FILE = HERE / "skin.puml"
SKIN = SKIN_FILE.read_text(encoding="utf-8") if SKIN_FILE.exists() else ""

DIAGRAMS: dict[str, str] = {}


def add(name: str, body: str) -> None:
    DIAGRAMS[name] = f"@startuml {name}\n{SKIN}\n{body.strip()}\n@enduml\n"


# ---------------------------------------------------------------------------
# USE CASES
# ---------------------------------------------------------------------------
add(
    "UC01_Global",
    r"""
title UC01 - Diagramme de cas d'utilisation global
left to right direction

actor "Technicien" as Tech
actor "Responsable\nmaintenance" as Resp
actor "Administrateur" as Admin
actor "Direction" as Dir

rectangle "AtlasMaint" {
  usecase "S'authentifier" as UC_Auth
  usecase "Gérer les utilisateurs" as UC_Users
  usecase "Gérer le patrimoine" as UC_Pat
  usecase "Gérer les ordres de travail" as UC_OT
  usecase "Contrôler la redondance" as UC_Red
  usecase "Gérer le stock" as UC_Stock
  usecase "Interroger l'assistant IA" as UC_IA
  usecase "Gérer le corpus documentaire" as UC_Doc
  usecase "Consulter les dashboards" as UC_BI
}

Tech --> UC_Auth
Tech --> UC_Pat
Tech --> UC_OT
Tech --> UC_Stock
Tech --> UC_IA

Resp --> UC_Auth
Resp --> UC_Pat
Resp --> UC_OT
Resp --> UC_Red
Resp --> UC_Stock
Resp --> UC_IA
Resp --> UC_BI

Admin --> UC_Auth
Admin --> UC_Users
Admin --> UC_Pat
Admin --> UC_OT
Admin --> UC_Red
Admin --> UC_Doc
Admin --> UC_IA
Admin --> UC_BI

Dir --> UC_Auth
Dir --> UC_BI

UC_OT ..> UC_Red : <<include>>
UC_OT ..> UC_Auth : <<include>>
UC_IA ..> UC_Auth : <<include>>
UC_BI ..> UC_Auth : <<include>>
UC_Users ..> UC_Auth : <<include>>
""",
)

add(
    "UC02_ModuleA_GMAO",
    r"""
title UC02 - Module A : GMAO et garde-fou de redondance
left to right direction

actor "Technicien" as Tech
actor "Responsable\nmaintenance" as Resp
actor "Administrateur" as Admin

rectangle "Module A - GMAO" {
  usecase "Consulter le patrimoine" as UC1
  usecase "Configurer équipements\net groupes de redondance" as UC1b
  usecase "Créer un ordre de travail" as UC2
  usecase "Affecter un ordre de travail" as UC3
  usecase "Démarrer une intervention" as UC4
  usecase "Contrôler la redondance" as UC5
  usecase "Accorder une dérogation" as UC6
  usecase "Clôturer une intervention" as UC7
  usecase "Consommer des pièces" as UC8
  usecase "Gérer les plans préventifs" as UC9
  usecase "Consulter le journal d'audit" as UC10
  usecase "Détecter un conflit de planification" as UC11
}

Tech --> UC1
Tech --> UC4
Tech --> UC7
Tech --> UC8

Resp --> UC1
Resp --> UC2
Resp --> UC3
Resp --> UC4
Resp --> UC5
Resp --> UC6
Resp --> UC7
Resp --> UC8
Resp --> UC9
Resp --> UC10
Resp --> UC11

Admin --> UC1
Admin --> UC1b
Admin --> UC2
Admin --> UC3
Admin --> UC4
Admin --> UC5
Admin --> UC7
Admin --> UC8
Admin --> UC9
Admin --> UC10
Admin --> UC11

UC4 ..> UC5 : <<include>>
UC5 <.. UC6 : <<extend>>\nverdict rouge
UC7 ..> UC8 : <<include>>
UC9 ..> UC2 : <<include>>
""",
)

add(
    "UC03_ModuleB_RAG",
    r"""
title UC03 - Module B : Assistant IA (RAG local)
left to right direction

actor "Technicien" as Tech
actor "Responsable\nmaintenance" as Resp
actor "Administrateur" as Admin

rectangle "Module B - RAG local" {
  usecase "Ingérer un document" as UC1
  usecase "Interroger l'assistant" as UC2
  usecase "Obtenir une réponse citée" as UC3
  usecase "Recevoir un refus motivé" as UC4
  usecase "Filtrer par équipement" as UC5
  usecase "Suggérer une cause probable" as UC6
  usecase "Réinjecter un rapport" as UC7
  usecase "Évaluer le RAG" as UC8
}

Tech --> UC2
Tech --> UC6

Resp --> UC2
Resp --> UC6

Admin --> UC1
Admin --> UC2
Admin --> UC8

UC2 ..> UC5 : <<include>>
UC2 <.. UC3 : <<extend>>\npassage trouvé
UC2 <.. UC4 : <<extend>>\nseuil non atteint
UC7 ..> UC1 : <<include>>
""",
)

add(
    "UC04_ModuleC_BI",
    r"""
title UC04 - Module C : Décisionnel Power BI
left to right direction

actor "Responsable\nmaintenance" as Resp
actor "Administrateur" as Admin
actor "Direction" as Dir
actor "Power BI\nDesktop" as PBI <<system>>

rectangle "Module C - Décisionnel" {
  usecase "Actualiser le modèle" as UC1
  usecase "Consulter MTBF / MTTR" as UC2
  usecase "Consulter les heures de\nredondance dégradée" as UC3
  usecase "Analyser les coûts" as UC4
  usecase "Drill-through par équipement" as UC5
}

Resp --> UC1
Resp --> UC2
Resp --> UC3
Resp --> UC4
Resp --> UC5

Admin --> UC2
Admin --> UC3
Admin --> UC4
Admin --> UC5

Dir --> UC2
Dir --> UC3
Dir --> UC4
Dir --> UC5

PBI --> UC1
UC1 ..> UC2 : <<include>>
UC1 ..> UC3 : <<include>>
""",
)

# ---------------------------------------------------------------------------
# CLASS DIAGRAM
# ---------------------------------------------------------------------------
add(
    "CL01_Domaine",
    r"""
title CL01 - Diagramme de classes (domaine métier)
skinparam classAttributeIconSize 0
hide circle

class User {
  -id: Long
  -email: String
  -passwordHash: String
  -fullName: String
  -active: boolean
  --
  +hasRole(code: String): boolean
  +activate(): void
  +deactivate(): void
}

class Role {
  -id: Long
  -code: String
  -label: String
  --
  +getCode(): String
}

class Site {
  -id: Long
  -name: String
  -code: String
  --
  +addEquipment(e: Equipment): void
}

class Equipment {
  -id: Long
  -code: String
  -name: String
  -manufacturer: String
  -model: String
  -criticality: String
  -status: String
  --
  +isOutOfService(): boolean
  +markOutOfService(): void
  +markOperational(): void
}

class RedundancyGroup {
  -id: Long
  -name: String
  -type: String
  -requiredCount: int
  --
  +availableCount(): int
  +evaluate(target: Equipment): String
}

class WorkOrder {
  -id: Long
  -reference: String
  -type: String
  -priority: String
  -status: String
  -requiresOutage: boolean
  -description: String
  -createdAt: Date
  --
  +assign(user: User): void
  +canStart(): boolean
  +start(): void
  +complete(): void
}

class Intervention {
  -id: Long
  -startedAt: Date
  -endedAt: Date
  -laborMinutes: int
  -report: String
  --
  +close(report: String, code: FailureCode): void
  +addConsumption(m: StockMovement): void
}

class FailureCode {
  -id: Long
  -code: String
  -label: String
  -category: String
  --
  +getLabel(): String
}

class MaintenancePlan {
  -id: Long
  -periodDays: int
  -nextDueAt: Date
  -active: boolean
  --
  +isDue(on: Date): boolean
  +generateWorkOrder(): WorkOrder
  +advanceNextDue(): void
}

class SparePart {
  -id: Long
  -sku: String
  -name: String
  -quantity: int
  -minThreshold: int
  -unitCost: Decimal
  --
  +isBelowThreshold(): boolean
  +consume(qty: int): void
}

class StockMovement {
  -id: Long
  -quantity: int
  -type: String
  -movedAt: Date
  --
  +isOutbound(): boolean
}

class RedundancyOverride {
  -id: Long
  -reason: String
  -grantedAt: Date
  --
  +isGranted(): boolean
}

class Document {
  -id: Long
  -title: String
  -fileName: String
  -mimeType: String
  -equipmentModel: String
  -ingestedAt: Date
  --
  +isIngested(): boolean
}

class ChatSession {
  -id: Long
  -startedAt: Date
  --
  +addMessage(m: ChatMessage): void
}

class ChatMessage {
  -id: Long
  -role: String
  -content: String
  -sourcesJson: String
  -useful: Boolean
  --
  +markUseful(value: boolean): void
  +hasSources(): boolean
}

class AuditLog {
  -id: Long
  -action: String
  -entityType: String
  -entityId: Long
  -details: String
  -createdAt: Date
  --
  +describe(): String
}

' Association -- | Agrégation o-- | Composition *--

User "*" -- "*" Role : possède
Site "1" *-- "*" Equipment : composition
Equipment "*" -- "0..1" Equipment : parent
RedundancyGroup "1" o-- "*" Equipment : agrégation
User "1" -- "*" WorkOrder : assignee
Equipment "1" -- "*" WorkOrder : concerne
WorkOrder "1" *-- "0..1" Intervention : composition
Intervention "*" -- "0..1" FailureCode : classifiée par
Intervention "1" *-- "*" StockMovement : composition
SparePart "1" -- "*" StockMovement : mouvement de
MaintenancePlan "*" -- "1" Equipment : planifie
WorkOrder "1" *-- "0..1" RedundancyOverride : composition
RedundancyOverride "*" -- "1" User : grantedBy
Document "*" -- "0..1" Equipment : documente
User "1" o-- "*" ChatSession : agrégation
ChatSession "1" *-- "*" ChatMessage : composition
ChatSession "*" -- "0..1" WorkOrder : contexte
User "1" -- "*" AuditLog : trace
""",
)

add(
    "CL02_Packages",
    r"""
title CL02 - Architecture logique (packages)
skinparam classAttributeIconSize 0
hide circle

package "presentation" {
  class AuthController
  class EquipmentController
  class WorkOrderController
  class RedundancyController
  class StockController
  class RagController
  class DocumentController
  class AdminController
}

package "application" {
  class AuthService
  class EquipmentService
  class WorkOrderService
  class RedundancyGuardService
  class StockService
  class RagChatService
  class DocumentIngestionService
  class AuditService
  class UserAdminService
}

package "domain" {
  class User
  class Equipment
  class WorkOrder
  class RedundancyGroup
  class Intervention
  class Document
}

package "infrastructure" {
  class JpaRepositories
  class PgVectorStoreAdapter
  class OllamaChatClient
  class SecurityConfig
  class FlywayMigrations
}

presentation ..> application : dépend
application ..> domain : utilise
application ..> infrastructure : utilise
infrastructure ..> domain : persiste
""",
)

# ---------------------------------------------------------------------------
# SEQUENCE BLACK BOX
# ---------------------------------------------------------------------------
add(
    "SEQ_BN_01_Authentification",
    r"""
title SEQ-BN-01 - S'authentifier (boîte noire)

actor Utilisateur
participant "AtlasMaint" as S

Utilisateur -> S : POST /api/auth/login (email, password)
activate S
S --> Utilisateur : 401 Unauthorized
note right of S : identifiants invalides

Utilisateur -> S : POST /api/auth/login (email, password)
S --> Utilisateur : 200 + JWT + rôles
deactivate S
""",
)

add(
    "SEQ_BN_02_DemarrerOT",
    r"""
title SEQ-BN-02 - Démarrer une intervention avec contrôle de redondance (boîte noire)

actor Technicien
participant "AtlasMaint" as S

Technicien -> S : Ouvrir l'ordre de travail assigné
activate S
S --> Technicien : Détails OT + équipement + groupe de redondance

Technicien -> S : Démarrer l'intervention (mise hors service)
S -> S : Contrôler la redondance du groupe

alt Verdict VERT
  S --> Technicien : Intervention démarrée\n(redondance conservée)
else Verdict ORANGE
  S --> Technicien : Avertissement + démarrage autorisé\n(plus de secours)
  S -> S : Tracer l'avertissement dans l'audit
else Verdict ROUGE
  S --> Technicien : Démarrage bloqué\n(capacité insuffisante)
end
deactivate S
""",
)

add(
    "SEQ_BN_03_Derogation",
    r"""
title SEQ-BN-03 - Accorder une dérogation de redondance (boîte noire)

actor "Responsable\nmaintenance" as Resp
participant "AtlasMaint" as S

Resp -> S : Consulter OT bloqué (verdict ROUGE)
activate S
S --> Resp : Verdict + équipements déjà indisponibles

Resp -> S : Accorder dérogation (motif obligatoire)
S -> S : Enregistrer RedundancyOverride + audit
S --> Resp : OT débloqué, démarrage possible
deactivate S
""",
)

add(
    "SEQ_BN_04_Cloturer",
    r"""
title SEQ-BN-04 - Clôturer une intervention (boîte noire)

actor Technicien
participant "AtlasMaint" as S

Technicien -> S : Saisir rapport + code de panne + pièces
activate S
S -> S : Valider stock disponible
S -> S : Décrémenter stock / créer mouvements
S -> S : Passer OT à TERMINÉ / libérer équipement
S -> S : Journaliser la clôture
S --> Technicien : Intervention clôturée
deactivate S
""",
)

add(
    "SEQ_BN_05_Assistant",
    r"""
title SEQ-BN-05 - Interroger l'assistant IA (boîte noire)

actor Technicien
participant "AtlasMaint" as S

Technicien -> S : Ouvrir le chat depuis l'OT CRAH-12
activate S
S --> Technicien : Contexte équipement + état de redondance

Technicien -> S : Poser une question de diagnostic
S -> S : Recherche vectorielle filtrée + génération locale

alt Passage pertinent trouvé
  S --> Technicien : Réponse + sources (document, page, extrait)
else Seuil de similarité non atteint
  S --> Technicien : « Information introuvable dans le corpus »
end
deactivate S
""",
)

add(
    "SEQ_BN_06_Ingestion",
    r"""
title SEQ-BN-06 - Ingérer un document (boîte noire)

actor Administrateur
participant "AtlasMaint" as S

Administrateur -> S : Uploader PDF/DOCX + modèle d'équipement
activate S
S -> S : Extraire, segmenter, calculer embeddings, stocker
S --> Administrateur : Document indexé (nb segments)
deactivate S
""",
)

add(
    "SEQ_BN_07_Dashboards",
    r"""
title SEQ-BN-07 - Consulter les dashboards (boîte noire)

actor "Lecteur dashboard\n(Resp / Admin / Direction)" as Lecteur
participant "Power BI\nDesktop" as PBI
participant "AtlasMaint\n(PostgreSQL)" as DB

Lecteur -> PBI : Ouvrir le fichier .pbix
activate PBI
PBI -> DB : Actualiser via vues SQL (lecture seule)
activate DB
DB --> PBI : Faits + dimensions
deactivate DB
PBI --> Lecteur : MTBF, MTTR, coûts,\nheures en redondance dégradée
deactivate PBI
""",
)

add(
    "SEQ_BN_08_Preventif",
    r"""
title SEQ-BN-08 - Générer les ordres préventifs (boîte noire)

actor "Responsable\nmaintenance" as Resp
participant "AtlasMaint" as S

Resp -> S : Lancer la génération des échéances
activate S
S -> S : Parcourir les plans dont nextDueAt <= aujourd'hui
S -> S : Créer les OT préventifs + avancer nextDueAt
S --> Resp : Liste des OT générés / alertes
deactivate S
""",
)

# ---------------------------------------------------------------------------
# SEQUENCE WHITE BOX
# ---------------------------------------------------------------------------
add(
    "SEQ_BB_01_DemarrerOT",
    r"""
title SEQ-BB-01 - Démarrer une intervention (boîte blanche)

actor Technicien
participant "WorkOrder\nController" as C
participant "WorkOrder\nService" as S
participant "Redundancy\nGuardService" as R
participant "Audit\nService" as A
database "PostgreSQL" as DB

Technicien -> C : POST /work-orders/{id}/start
activate C
C -> S : start(id, user)
activate S
S -> DB : load WorkOrder + Equipment + Group
DB --> S : agrégats
S -> R : evaluate(group, equipmentId)
activate R
R -> DB : count available in group
DB --> R : availableCount
R --> S : Verdict (GREEN|ORANGE|RED)
deactivate R

alt RED sans dérogation
  S --> C : 409 Conflict
  C --> Technicien : Démarrage bloqué
else GREEN ou ORANGE ou dérogation
  S -> DB : status=IN_PROGRESS, equipment OUT_OF_SERVICE
  S -> A : log(START, verdict)
  activate A
  A -> DB : insert audit_logs
  deactivate A
  S --> C : Intervention démarrée
  C --> Technicien : 200 OK + verdict
end
deactivate S
deactivate C
""",
)

add(
    "SEQ_BB_02_Assistant",
    r"""
title SEQ-BB-02 - Interroger l'assistant IA (boîte blanche)

actor Technicien
participant "Rag\nController" as C
participant "RagChat\nService" as S
participant "PgVector\nStore" as V
participant "Ollama\nChatClient" as L
database "PostgreSQL" as DB

Technicien -> C : POST /rag/chat {question, workOrderId}
activate C
C -> S : ask(question, context)
activate S
S -> DB : load Equipment + RedundancyGroup de l'OT
DB --> S : contexte
S -> V : similaritySearch(question, filter=equipmentModel, topK)
activate V
V -> DB : SELECT ... ORDER BY embedding <=> query
DB --> V : chunks + scores
V --> S : passages
deactivate V

alt score max < seuil
  S --> C : refus motivé
  C --> Technicien : Information introuvable
else passages retenus
  S -> L : chat(system+context+question)
  activate L
  L --> S : réponse générée
  deactivate L
  S -> DB : save ChatMessage + sources
  S --> C : answer + citations
  C --> Technicien : Réponse sourcée
end
deactivate S
deactivate C
""",
)

add(
    "SEQ_BB_03_Ingestion",
    r"""
title SEQ-BB-03 - Ingérer un document (boîte blanche)

actor Administrateur
participant "Document\nController" as C
participant "Document\nIngestionService" as S
participant "Document\nReader" as R
participant "Embedding\nModel" as E
participant "PgVector\nStore" as V
database "PostgreSQL" as DB

Administrateur -> C : POST /documents (file, model)
activate C
C -> S : ingest(file, model)
activate S
S -> R : extract(file)
activate R
R --> S : Document + pages
deactivate R
S -> S : TokenTextSplitter.split(...)
S -> E : embed(chunks)
activate E
E --> S : vecteurs 1024d
deactivate E
S -> V : add(chunks, metadata)
activate V
V -> DB : INSERT vector_store / documents
deactivate V
S --> C : DocumentResponse
C --> Administrateur : 201 Created
deactivate S
deactivate C
""",
)

add(
    "SEQ_BB_04_Cloturer",
    r"""
title SEQ-BB-04 - Clôturer une intervention (boîte blanche)

actor Technicien
participant "WorkOrder\nController" as C
participant "WorkOrder\nService" as S
participant "Stock\nService" as St
participant "Audit\nService" as A
database "PostgreSQL" as DB

Technicien -> C : POST /work-orders/{id}/complete
activate C
C -> S : complete(id, report, failureCode, parts)
activate S
S -> St : consume(parts, interventionId)
activate St
St -> DB : check quantity / insert stock_movements
St --> S : OK
deactivate St
S -> DB : update intervention + OT COMPLETED\n+ equipment OPERATIONAL
S -> A : log(CLOSE)
activate A
A -> DB : insert audit_logs
deactivate A
S --> C : ClosedWorkOrder
C --> Technicien : 200 OK
deactivate S
deactivate C
""",
)

add(
    "SEQ_BB_05_Auth",
    r"""
title SEQ-BB-05 - Authentification JWT (boîte blanche)

actor Utilisateur
participant "Auth\nController" as C
participant "Auth\nService" as S
participant "Jwt\nService" as J
database "PostgreSQL" as DB

Utilisateur -> C : POST /api/auth/login
activate C
C -> S : authenticate(email, password)
activate S
S -> DB : find user + roles
DB --> S : User
S -> S : BCrypt.matches(password, hash)

alt invalide
  S --> C : BadCredentials
  C --> Utilisateur : 401
else valide
  S -> J : generateToken(user, roles)
  activate J
  J --> S : JWT
  deactivate J
  S --> C : AuthResponse
  C --> Utilisateur : 200 + token
end
deactivate S
deactivate C
""",
)

add(
    "SEQ_BB_06_Derogation",
    r"""
title SEQ-BB-06 - Dérogation de redondance (boîte blanche)

actor "Responsable\nmaintenance" as Resp
participant "Redundancy\nController" as C
participant "Redundancy\nGuardService" as R
participant "Audit\nService" as A
database "PostgreSQL" as DB

Resp -> C : POST /work-orders/{id}/override {reason}
activate C
C -> R : grantOverride(id, reason, user)
activate R
R -> DB : load OT + verdict courant
R -> DB : insert redundancy_overrides
R -> A : log(OVERRIDE, reason)
activate A
A -> DB : insert audit_logs
deactivate A
R --> C : OverrideGranted
C --> Resp : 200 OK
deactivate R
deactivate C
""",
)

# ---------------------------------------------------------------------------
# ACTIVITY DIAGRAMS
# ---------------------------------------------------------------------------
add(
    "ACT_01_CycleOT_Redondance",
    r"""
title ACT01 - Cycle de vie d'un ordre de travail avec garde-fou

|Responsable|
start
:Créer / affecter l'OT;
|Technicien|
:Ouvrir l'OT assigné;
:Demander le démarrage;

|Système|
:Contrôler la redondance;

if (Verdict ?) then (VERT)
  :Démarrer l'intervention;
elseif (ORANGE) then
  :Afficher avertissement;
  :Tracer l'audit;
  :Démarrer l'intervention;
else (ROUGE)
  :Bloquer le démarrage;
  |Responsable|
  if (Dérogation ?) then (oui)
    :Saisir le motif;
    |Système|
    :Enregistrer dérogation + audit;
    :Démarrer l'intervention;
  else (non)
    stop
  endif
endif

|Technicien|
:Réaliser l'intervention;
:Saisir rapport, code panne, pièces;

|Système|
:Mettre à jour stock et OT;
:Libérer l'équipement;
:Journaliser la clôture;
stop
""",
)

add(
    "ACT_02_PipelineRAG",
    r"""
title ACT02 - Pipeline d'ingestion documentaire (RAG)

start
:Sélectionner PDF/DOCX + modèle d'équipement;
:Extraire le texte (PagePdf / Tika);

if (Extraction OK ?) then (oui)
  :Découper en segments (chunks);
  :Calculer les embeddings (bge-m3);
  :Stocker dans pgvector + métadonnées;
  :Confirmer l'indexation;
else (non)
  :Signaler l'échec d'extraction;
endif
stop
""",
)

add(
    "ACT_03_ChatRAG",
    r"""
title ACT03 - Chat assistant avec refus motivé

start
:Ouvrir le chat depuis l'OT;
:Charger contexte équipement + redondance;
:Saisir la question;

:Recherche vectorielle filtrée;

if (Score max >= seuil ?) then (oui)
  :Construire le prompt (passages + question);
  :Appeler le LLM local (Ollama);
  :Retourner réponse + citations;
else (non)
  :Retourner refus motivé\n« Information introuvable »;
endif
stop
""",
)

add(
    "ACT_04_Derogation",
    r"""
title ACT04 - Accorder une dérogation de redondance

|Système|
start
:OT bloqué (verdict ROUGE);

|Responsable|
:Consulter les équipements indisponibles;
:Évaluer le risque opérationnel;

if (Risque accepté ?) then (oui)
  :Saisir un motif obligatoire;
  |Système|
  :Créer RedundancyOverride;
  :Écrire audit_logs;
  :Autoriser le démarrage;
else (non)
  :Maintenir le blocage;
endif
stop
""",
)

add(
    "ACT_05_Cloture",
    r"""
title ACT05 - Clôture d'intervention et consommation de stock

start
:Saisir rapport d'intervention;
:Choisir le code de panne;

while (Pièces à consommer ?) is (oui)
  :Sélectionner pièce + quantité;
  if (Stock suffisant ?) then (oui)
    :Créer StockMovement OUT;
  else (non)
    :Signaler stock insuffisant;
    stop
  endif
endwhile (non)

:Marquer OT TERMINÉ;
:Remettre équipement OPERATIONAL;
:Journaliser la clôture;
stop
""",
)

add(
    "ACT_06_Scenario_CRAH12",
    r"""
title ACT06 - Scénario de référence CRAH-12 (fil rouge)

start
:Alarme température sur CRAH-12;
:Créer OT correctif + affecter technicien;

:Demander démarrage (mise hors service);
:Contrôle redondance salle info 2\n(6 CRAH / N=5);

if (Autre CRAH déjà arrêtée ?) then (oui)
  :Verdict ROUGE;
  :Dérogation responsable (si justifiée);
else (non)
  :Verdict ORANGE\n(plus de secours);
endif

:Interroger l'assistant (docs CRAH-12);
:Diagnostiquer / remplacer pièce;
:Clôturer (code panne + stock);
:Actualiser dashboards\n(+ heures redondance dégradée);
stop
""",
)


def write_sources() -> list[Path]:
    PUML.mkdir(parents=True, exist_ok=True)
    PNG.mkdir(parents=True, exist_ok=True)
    paths = []
    for name, content in DIAGRAMS.items():
        path = PUML / f"{name}.puml"
        path.write_text(content, encoding="utf-8")
        paths.append(path)
    return paths


def render_pngs() -> None:
    print("Rendu PlantUML (fichier par fichier)...")
    errors = []
    for puml in sorted(PUML.glob("*.puml")):
        if puml.name.startswith("_"):
            continue
        cmd = [
            "java",
            "-jar",
            str(JAR),
            "-tpng",
            "-charset",
            "UTF-8",
            "-Playout=smetana",
            "-o",
            str(PNG),
            str(puml),
        ]
        result = subprocess.run(cmd, capture_output=True, text=True)
        if result.returncode != 0:
            cmd2 = [
                "java",
                "-jar",
                str(JAR),
                "-tpng",
                "-charset",
                "UTF-8",
                "-o",
                str(PNG),
                str(puml),
            ]
            result2 = subprocess.run(cmd2, capture_output=True, text=True)
            if result2.returncode != 0:
                errors.append(f"{puml.name}: {result2.stderr or result.stderr}")
                print(f"  ECHEC {puml.name}")
            else:
                print(f"  OK {puml.name} (layout standard)")
        else:
            print(f"  OK {puml.name}")
    print(f"PNG générés : {len(list(PNG.glob('*.png')))}")
    if errors:
        raise RuntimeError("\n".join(errors))


def img_tag(name: str) -> str:
    # PlantUML may emit UC01_Global.png from file UC01_Global.puml
    candidates = list(PNG.glob(f"{name}*.png"))
    if not candidates:
        return f"<p class='err'>Image manquante : {name}</p>"
    uri = candidates[0].as_uri()
    return f'<div class="figure"><img src="{uri}" alt="{name}"></div>'


SECTIONS = [
    (
        "1. Introduction",
        None,
        """
<p>Ce dossier de conception UML décrit AtlasMaint avant la réalisation. Il couvre les cas d'utilisation, le modèle de classes, les diagrammes de séquence en <b>boîte noire</b> (système vu comme un tout) et en <b>boîte blanche</b> (objets internes), ainsi que les diagrammes d'activité métier.</p>
<p>Les diagrammes sont générés au format PlantUML avec une charte visuelle proche de StarUML (fond crème, bordures #A80036). Le projet StarUML <code>AtlasMaint.mdj</code> et les sources <code>.puml</code> sont fournis pour édition dans StarUML.</p>
<table class="recap"><thead><tr><th>Rôle</th><th>Périmètre</th></tr></thead><tbody>
<tr><td>Technicien</td><td>Exécution terrain : démarrer/clôturer OT, stock, assistant IA</td></tr>
<tr><td>Responsable maintenance</td><td>Planification + exécution OT, seule dérogation, préventif, stock, audit, dashboards, assistant</td></tr>
<tr><td>Administrateur</td><td>Users/rôles, config patrimoine, corpus RAG, OT (sauf dérogation), audit, assistant, dashboards</td></tr>
<tr><td>Direction</td><td>Dashboards uniquement (lecture seule)</td></tr>
</tbody></table>
""",
    ),
    (
        "2. Diagrammes de cas d'utilisation",
        [
            ("UC01_Global", "Figure 1 - Vue globale des cas d'utilisation"),
            ("UC02_ModuleA_GMAO", "Figure 2 - Module A : GMAO et garde-fou"),
            ("UC03_ModuleB_RAG", "Figure 3 - Module B : Assistant RAG local"),
            ("UC04_ModuleC_BI", "Figure 4 - Module C : Décisionnel"),
        ],
        "<p><b>include</b> = comportement toujours inclus ; <b>extend</b> = comportement optionnel (ex. dérogation si verdict rouge, réponse citée ou refus selon le score RAG).</p>",
    ),
    (
        "3. Diagrammes de classes",
        [
            ("CL01_Domaine", "Figure 5 - Modèle de domaine"),
            ("CL02_Packages", "Figure 6 - Packages / architecture logique"),
        ],
        """<p>Sur CL01 : <b>-</b> attribut privé, <b>+</b> méthode publique. Relations : <b>association</b> (—), <b>agrégation</b> (◇), <b>composition</b> (◆). Exemples : Site compose Equipment ; RedundancyGroup agrège Equipment ; WorkOrder compose Intervention et RedundancyOverride.</p>""",
    ),
    (
        "4. Diagrammes de séquence — boîte noire",
        [
            ("SEQ_BN_01_Authentification", "Figure 7 - Authentification"),
            ("SEQ_BN_02_DemarrerOT", "Figure 8 - Démarrage OT + redondance"),
            ("SEQ_BN_03_Derogation", "Figure 9 - Dérogation"),
            ("SEQ_BN_04_Cloturer", "Figure 10 - Clôture d'intervention"),
            ("SEQ_BN_05_Assistant", "Figure 11 - Interrogation assistant"),
            ("SEQ_BN_06_Ingestion", "Figure 12 - Ingestion documentaire"),
            ("SEQ_BN_07_Dashboards", "Figure 13 - Consultation dashboards"),
            ("SEQ_BN_08_Preventif", "Figure 14 - Génération préventive"),
        ],
        "<p>La boîte noire montre les interactions entre acteurs et le système AtlasMaint, sans dévoiler les composants internes.</p>",
    ),
    (
        "5. Diagrammes de séquence — boîte blanche",
        [
            ("SEQ_BB_05_Auth", "Figure 15 - Authentification JWT"),
            ("SEQ_BB_01_DemarrerOT", "Figure 16 - Démarrage OT (controllers / services)"),
            ("SEQ_BB_06_Derogation", "Figure 17 - Dérogation (interne)"),
            ("SEQ_BB_04_Cloturer", "Figure 18 - Clôture (interne)"),
            ("SEQ_BB_02_Assistant", "Figure 19 - Chat RAG (VectorStore + Ollama)"),
            ("SEQ_BB_03_Ingestion", "Figure 20 - Pipeline d'ingestion"),
        ],
        "<p>La boîte blanche détaille les messages entre contrôleurs, services métier, adaptateurs et base de données.</p>",
    ),
    (
        "6. Diagrammes d'activité",
        [
            ("ACT_01_CycleOT_Redondance", "Figure 21 - Cycle OT avec garde-fou"),
            ("ACT_04_Derogation", "Figure 22 - Processus de dérogation"),
            ("ACT_05_Cloture", "Figure 23 - Clôture et stock"),
            ("ACT_02_PipelineRAG", "Figure 24 - Ingestion RAG"),
            ("ACT_03_ChatRAG", "Figure 25 - Chat avec refus motivé"),
            ("ACT_06_Scenario_CRAH12", "Figure 26 - Scénario fil rouge CRAH-12"),
        ],
        None,
    ),
]


def build_html() -> str:
    parts = [
        """<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8">
<title>Conception UML - AtlasMaint</title>
<style>
  @page { size: A4; margin: 16mm 14mm 16mm 14mm;
    @top-left { content: "Conception UML - AtlasMaint"; font-family: Arial, sans-serif; font-size: 8.5pt; color: #6b7a90; }
    @top-right { content: "Page " counter(page); font-family: Arial, sans-serif; font-size: 8.5pt; color: #6b7a90; }
    @bottom-center { content: "EMSI - 2026 / 2027"; font-family: Arial, sans-serif; font-size: 8.5pt; color: #6b7a90; }
  }
  @page :first { @top-left { content: none; } @top-right { content: none; } }
  body { font-family: Calibri, Arial, sans-serif; font-size: 10.5pt; color: #222; margin: 0; line-height: 1.35; }
  h1 { font-size: 15pt; color: #1F3864; border-bottom: 2px solid #1F3864; padding-bottom: 3px; margin: 16px 0 8px; break-after: avoid; }
  h2 { font-size: 12pt; color: #2E75B6; margin: 12px 0 6px; break-after: avoid; }
  p { margin: 4px 0 8px; text-align: justify; }
  .cover { height: 250mm; display:flex; flex-direction:column; justify-content:center; text-align:center; break-after: page; }
  .cover .kicker { letter-spacing: 5px; font-size: 12pt; color: #2E75B6; font-weight: 700; }
  .cover .title { font-size: 34pt; color: #1F3864; font-weight: 700; margin: 8px 0; }
  .cover .rule { width: 55mm; height: 3px; background: #C55A11; margin: 8px auto 18px; }
  .cover table { width: 140mm; margin: 0 auto; text-align:left; font-size: 10.5pt; }
  .cover td { border: none; border-bottom: 1px solid #D5DCE6; padding: 6px 8px; }
  .cover td:first-child { width: 48mm; color: #1F3864; font-weight: 700; }
  .break { break-before: page; }
  .figure { text-align: center; margin: 6px 0; break-inside: avoid; }
  .figure img { max-width: 100%; max-height: 230mm; object-fit: contain; }
  .caption { text-align: center; font-size: 9pt; color: #4a5568; font-style: italic; margin: 2px 0 12px; }
  .toc-row { display:flex; align-items:baseline; margin: 6px 0; }
  .toc-row .dots { flex:1; border-bottom: 1px dotted #8a96a8; margin: 0 6px; transform: translateY(-3px); }
  table.recap { width:100%; border-collapse: collapse; font-size: 9.5pt; margin: 8px 0; }
  table.recap th { background:#1F3864; color:#fff; text-align:left; padding:4px 6px; }
  table.recap td { border:1px solid #C3CCDA; padding:4px 6px; }
  code { font-size: 9.5pt; }
</style></head><body>
<section class="cover">
  <div class="kicker">DOSSIER DE CONCEPTION UML</div>
  <div class="title">AtlasMaint</div>
  <div class="rule"></div>
  <p style="max-width:150mm;margin:0 auto 20px;color:#333">Cas d'utilisation · Classes · Séquences boîte noire / boîte blanche · Activités</p>
  <table>
    <tr><td>Établissement</td><td>EMSI</td></tr>
    <tr><td>Réalisé par</td><td>Salaheddine Merchich · Badreddine Oussaih</td></tr>
    <tr><td>Encadrante</td><td>Mme Ounacer Soumia</td></tr>
    <tr><td>Outil</td><td>StarUML (sources PlantUML + projet .mdj)</td></tr>
    <tr><td>Version</td><td>1.0 - novembre 2026</td></tr>
  </table>
</section>
<section>
  <h1>Sommaire</h1>
""",
    ]
    for i, (title, _, _) in enumerate(SECTIONS, 1):
        parts.append(f'<div class="toc-row"><span>{title}</span><span class="dots"></span></div>')
    parts.append(
        """
  <h2>Inventaire des diagrammes</h2>
  <table class="recap"><thead><tr><th>Type</th><th>Nombre</th><th>Identifiants</th></tr></thead><tbody>
  <tr><td>Cas d'utilisation</td><td>4</td><td>UC01 à UC04</td></tr>
  <tr><td>Classes / packages</td><td>2</td><td>CL01, CL02</td></tr>
  <tr><td>Séquence boîte noire</td><td>8</td><td>SEQ-BN-01 à 08</td></tr>
  <tr><td>Séquence boîte blanche</td><td>6</td><td>SEQ-BB-01 à 06</td></tr>
  <tr><td>Activité</td><td>6</td><td>ACT01 à ACT06</td></tr>
  <tr><td><b>Total</b></td><td><b>26</b></td><td></td></tr>
  </tbody></table>
</section>
"""
    )
    for idx, (title, figures, intro) in enumerate(SECTIONS):
        cls = ' class="break"' if idx > 0 else ""
        parts.append(f"<h1{cls}>{title}</h1>")
        if intro:
            parts.append(intro)
        if figures:
            for name, caption in figures:
                parts.append(img_tag(name))
                parts.append(f'<div class="caption">{caption}</div>')
    parts.append("</body></html>")
    return "".join(parts)


def print_pdf(html: str) -> None:
    HTML_OUT.write_text(html, encoding="utf-8")
    if PDF_OUT.exists():
        PDF_OUT.unlink()
    with tempfile.TemporaryDirectory() as profile:
        proc = subprocess.Popen(
            [
                EDGE,
                "--headless=new",
                "--disable-gpu",
                "--no-first-run",
                "--no-pdf-header-footer",
                f"--user-data-dir={profile}",
                f"--print-to-pdf={PDF_OUT}",
                HTML_OUT.as_uri(),
            ],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        deadline = time.time() + 120
        last = -1
        while time.time() < deadline:
            if proc.poll() is not None:
                break
            if PDF_OUT.exists():
                size = PDF_OUT.stat().st_size
                if size > 0 and size == last:
                    break
                last = size
            time.sleep(1.5)
        subprocess.run(["taskkill", "/PID", str(proc.pid), "/T", "/F"], capture_output=True)
        time.sleep(1)
    if not PDF_OUT.exists():
        raise RuntimeError("PDF conception non généré")
    print(f"PDF : {PDF_OUT}")


def main() -> None:
    write_sources()
    print(f"{len(DIAGRAMS)} sources PlantUML écrites")
    render_pngs()
    print_pdf(build_html())


if __name__ == "__main__":
    main()

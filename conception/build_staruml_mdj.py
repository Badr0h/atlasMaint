"""Génère un projet StarUML 5/6 (.mdj) ouvrable avec les éléments de modèle AtlasMaint."""
from __future__ import annotations

import json
import uuid
from pathlib import Path

OUT = Path(__file__).resolve().parent / "AtlasMaint.mdj"


def nid() -> str:
    return uuid.uuid4().hex.upper()[:16]


def actor(name: str) -> dict:
    return {"_type": "UMLActor", "_id": nid(), "name": name}


def usecase(name: str) -> dict:
    return {"_type": "UMLUseCase", "_id": nid(), "name": name}


def klass(name: str, attrs: list[str] | None = None, ops: list[str] | None = None) -> dict:
    el: dict = {"_type": "UMLClass", "_id": nid(), "name": name, "ownedElements": []}
    for a in attrs or []:
        el.setdefault("attributes", []).append(
            {"_type": "UMLAttribute", "_id": nid(), "name": a, "visibility": "private"}
        )
    for o in ops or []:
        el.setdefault("operations", []).append(
            {"_type": "UMLOperation", "_id": nid(), "name": o, "visibility": "public"}
        )
    return el


def assoc(end1: dict, end2: dict, name: str = "") -> dict:
    return {
        "_type": "UMLAssociation",
        "_id": nid(),
        "name": name,
        "end1": {
            "_type": "UMLAssociationEnd",
            "_id": nid(),
            "reference": {"$ref": end1["_id"]},
            "aggregation": "none",
            "multiplicity": "",
        },
        "end2": {
            "_type": "UMLAssociationEnd",
            "_id": nid(),
            "reference": {"$ref": end2["_id"]},
            "aggregation": "none",
            "multiplicity": "",
        },
    }


def include(source: dict, target: dict) -> dict:
    return {
        "_type": "UMLInclude",
        "_id": nid(),
        "source": {"$ref": source["_id"]},
        "target": {"$ref": target["_id"]},
    }


def extend(source: dict, target: dict) -> dict:
    return {
        "_type": "UMLExtend",
        "_id": nid(),
        "source": {"$ref": source["_id"]},
        "target": {"$ref": target["_id"]},
    }


def diagram(dtype: str, name: str, model_ref: str, views: list) -> dict:
    return {
        "_type": dtype,
        "_id": nid(),
        "name": name,
        "ownedViews": views,
        "defaultDiagram": False,
    }


def main() -> None:
    # Actors
    tech = actor("Technicien")
    resp = actor("Responsable maintenance")
    admin = actor("Administrateur")
    direction = actor("Direction")

    # Use cases global
    uc_auth = usecase("S'authentifier")
    uc_pat = usecase("Gérer le patrimoine")
    uc_ot = usecase("Gérer les ordres de travail")
    uc_red = usecase("Contrôler la redondance")
    uc_stock = usecase("Gérer le stock")
    uc_ia = usecase("Interroger l'assistant IA")
    uc_doc = usecase("Gérer le corpus documentaire")
    uc_bi = usecase("Consulter les dashboards")

    uc_model = {
        "_type": "UMLModel",
        "_id": nid(),
        "name": "01_UseCases",
        "ownedElements": [
            tech,
            resp,
            admin,
            direction,
            uc_auth,
            uc_pat,
            uc_ot,
            uc_red,
            uc_stock,
            uc_ia,
            uc_doc,
            uc_bi,
            include(uc_ot, uc_red),
            include(uc_ia, uc_auth),
            {
                "_type": "UMLUseCaseDiagram",
                "_id": nid(),
                "name": "UC01_Global",
                "ownedViews": [],
            },
            {
                "_type": "UMLUseCaseDiagram",
                "_id": nid(),
                "name": "UC02_ModuleA_GMAO",
                "ownedViews": [],
            },
            {
                "_type": "UMLUseCaseDiagram",
                "_id": nid(),
                "name": "UC03_ModuleB_RAG",
                "ownedViews": [],
            },
            {
                "_type": "UMLUseCaseDiagram",
                "_id": nid(),
                "name": "UC04_ModuleC_BI",
                "ownedViews": [],
            },
        ],
    }

    # Domain classes
    classes = [
        klass("User", ["id", "email", "passwordHash", "fullName", "active"], ["hasRole()"]),
        klass("Role", ["id", "code", "label"]),
        klass("Site", ["id", "name", "code"]),
        klass(
            "Equipment",
            ["id", "code", "name", "manufacturer", "model", "criticality", "status"],
            ["isOutOfService()"],
        ),
        klass(
            "RedundancyGroup",
            ["id", "name", "type", "requiredCount"],
            ["availableCount()", "evaluate()"],
        ),
        klass(
            "WorkOrder",
            ["id", "reference", "type", "priority", "status", "requiresOutage", "description"],
            ["canStart()"],
        ),
        klass("Intervention", ["id", "startedAt", "endedAt", "laborMinutes", "report"], ["close()"]),
        klass("FailureCode", ["id", "code", "label", "category"]),
        klass("MaintenancePlan", ["id", "periodDays", "nextDueAt", "active"], ["generateWorkOrder()"]),
        klass(
            "SparePart",
            ["id", "sku", "name", "quantity", "minThreshold", "unitCost"],
            ["isBelowThreshold()"],
        ),
        klass("StockMovement", ["id", "quantity", "type", "movedAt"]),
        klass("RedundancyOverride", ["id", "reason", "grantedAt"]),
        klass("Document", ["id", "title", "fileName", "mimeType", "equipmentModel", "ingestedAt"]),
        klass("ChatSession", ["id", "startedAt"]),
        klass("ChatMessage", ["id", "role", "content", "sourcesJson", "useful"]),
        klass("AuditLog", ["id", "action", "entityType", "entityId", "details", "createdAt"]),
    ]

    class_model = {
        "_type": "UMLModel",
        "_id": nid(),
        "name": "02_Domain",
        "ownedElements": classes
        + [
            {
                "_type": "UMLClassDiagram",
                "_id": nid(),
                "name": "CL01_Domaine",
                "ownedViews": [],
            },
            {
                "_type": "UMLClassDiagram",
                "_id": nid(),
                "name": "CL02_Packages",
                "ownedViews": [],
            },
        ],
    }

    # Collaboration / interactions placeholders for sequences
    interactions = []
    for name in [
        "SEQ_BN_01_Authentification",
        "SEQ_BN_02_DemarrerOT",
        "SEQ_BN_03_Derogation",
        "SEQ_BN_04_Cloturer",
        "SEQ_BN_05_Assistant",
        "SEQ_BN_06_Ingestion",
        "SEQ_BN_07_Dashboards",
        "SEQ_BN_08_Preventif",
        "SEQ_BB_01_DemarrerOT",
        "SEQ_BB_02_Assistant",
        "SEQ_BB_03_Ingestion",
        "SEQ_BB_04_Cloturer",
        "SEQ_BB_05_Auth",
        "SEQ_BB_06_Derogation",
    ]:
        collab_id = nid()
        interactions.append(
            {
                "_type": "UMLCollaboration",
                "_id": collab_id,
                "name": name,
                "ownedElements": [
                    {
                        "_type": "UMLInteraction",
                        "_id": nid(),
                        "name": "Interaction1",
                        "ownedElements": [
                            {
                                "_type": "UMLSequenceDiagram",
                                "_id": nid(),
                                "name": name,
                                "ownedViews": [],
                            }
                        ],
                    }
                ],
            }
        )

    seq_model = {
        "_type": "UMLModel",
        "_id": nid(),
        "name": "03_Sequences",
        "ownedElements": interactions,
    }

    activities = []
    for name in [
        "ACT_01_CycleOT_Redondance",
        "ACT_02_PipelineRAG",
        "ACT_03_ChatRAG",
        "ACT_04_Derogation",
        "ACT_05_Cloture",
        "ACT_06_Scenario_CRAH12",
    ]:
        activities.append(
            {
                "_type": "UMLActivity",
                "_id": nid(),
                "name": name,
                "ownedElements": [
                    {
                        "_type": "UMLActivityDiagram",
                        "_id": nid(),
                        "name": name,
                        "ownedViews": [],
                    }
                ],
            }
        )

    act_model = {
        "_type": "UMLModel",
        "_id": nid(),
        "name": "04_Activities",
        "ownedElements": activities,
    }

    project = {
        "_type": "Project",
        "_id": nid(),
        "name": "AtlasMaint",
        "ownedElements": [
            {
                "_type": "UMLModel",
                "_id": nid(),
                "name": "Model",
                "ownedElements": [uc_model, class_model, seq_model, act_model],
            }
        ],
        "author": "Salaheddine Merchich / Badreddine Oussaih",
        "company": "EMSI",
        "copyright": "PFA 2026-2027",
        "version": "1.0",
    }

    OUT.write_text(json.dumps(project, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Projet StarUML écrit : {OUT}")


if __name__ == "__main__":
    main()

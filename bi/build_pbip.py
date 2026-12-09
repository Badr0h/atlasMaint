"""Génère le projet Power BI (PBIP) AtlasMaint à partir des vues PostgreSQL."""

import json
import uuid
from pathlib import Path

ROOT = Path(__file__).resolve().parent
NAME = "AtlasMaint"
NS = uuid.UUID("a71a5c0e-1b2e-4f3a-9c8d-0e1f2a3b4c5d")

SCHEMA = "https://developer.microsoft.com/json-schemas/fabric/item/report/definition/"
VISUAL_SCHEMA = SCHEMA + "visualContainer/2.7.0/schema.json"

PERIOD_START = "datetime'2026-07-01T00:00:00'"
PERIOD_END = "datetime'2026-12-07T00:00:00'"


def uid(key: str) -> str:
    return str(uuid.uuid5(NS, key))


def write_json(path: Path, data: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def lit(value: str) -> dict:
    return {"expr": {"Literal": {"Value": value}}}


def color(hex_color: str) -> dict:
    return {"solid": {"color": lit(f"'{hex_color}'")}}


def measure_field(name: str, label: str | None = None) -> dict:
    return {
        "field": {
            "Measure": {
                "Expression": {"SourceRef": {"Entity": "Mesures"}},
                "Property": name,
            }
        },
        "queryRef": f"Mesures.{name}",
        "nativeQueryRef": label or name,
        "active": True,
    }


def column_field(table: str, column: str, label: str | None = None) -> dict:
    return {
        "field": {
            "Column": {
                "Expression": {"SourceRef": {"Entity": table}},
                "Property": column,
            }
        },
        "queryRef": f"{table}.{column}",
        "nativeQueryRef": label or column,
        "active": True,
    }


def container(title: str | None = None) -> dict:
    objects: dict = {
        "background": [
            {
                "properties": {
                    "show": lit("true"),
                    "color": color("#FFFFFF"),
                    "transparency": lit("0D"),
                }
            }
        ],
        "border": [
            {
                "properties": {
                    "show": lit("true"),
                    "color": color("#D5DDD6"),
                    "radius": lit("6D"),
                }
            }
        ],
    }
    if title:
        objects["title"] = [
            {
                "properties": {
                    "show": lit("true"),
                    "text": lit(f"'{title}'"),
                    "fontSize": lit("12D"),
                    "fontColor": color("#1B3A2F"),
                }
            }
        ]
    return objects


def visual(name: str, x: int, y: int, w: int, h: int, z: int, body: dict) -> dict:
    return {
        "$schema": VISUAL_SCHEMA,
        "name": name,
        "position": {"x": x, "y": y, "z": z, "width": w, "height": h, "tabOrder": z},
        "visual": body,
    }


def period_filter() -> dict:
    return {
        "Version": 2,
        "From": [{"Name": "d", "Entity": "v_dim_date", "Type": 0}],
        "Where": [
            {
                "Condition": {
                    "Between": {
                        "Expression": {
                            "Column": {
                                "Expression": {"SourceRef": {"Source": "d"}},
                                "Property": "date_key",
                            }
                        },
                        "LowerBound": {"Literal": {"Value": PERIOD_START}},
                        "UpperBound": {"Literal": {"Value": PERIOD_END}},
                    }
                }
            }
        ],
    }


def slicer(name: str, x: int, y: int) -> dict:
    return visual(
        name,
        x,
        y,
        250,
        88,
        1000,
        {
            "visualType": "slicer",
            "query": {"queryState": {"Values": {"projections": [column_field("v_dim_date", "date_key", "Date")]}}},
            "syncGroup": {"groupName": "PeriodeAtlas", "fieldChanges": True, "filterChanges": True},
            "objects": {
                "data": [{"properties": {"mode": lit("'Between'")}}],
                "general": [{"properties": {"filter": {"filter": period_filter()}}}],
            },
            "visualContainerObjects": container("Période"),
            "drillFilterOtherVisuals": True,
        },
    )


def card(name: str, x: int, y: int, measure: str) -> dict:
    return visual(
        name,
        x,
        y,
        230,
        88,
        2000,
        {
            "visualType": "cardVisual",
            "query": {"queryState": {"Data": {"projections": [measure_field(measure)]}}},
            "visualContainerObjects": container(),
            "drillFilterOtherVisuals": True,
        },
    )


def chart(
    name: str,
    x: int,
    y: int,
    w: int,
    h: int,
    visual_type: str,
    category: dict,
    values: list[dict],
    title: str,
    series: dict | None = None,
    sort_field: dict | None = None,
    descending: bool = False,
) -> dict:
    state: dict = {"Category": {"projections": [category]}, "Y": {"projections": values}}
    if series:
        state["Series"] = {"projections": [series]}
    query: dict = {"queryState": state}
    if sort_field:
        query["sortDefinition"] = {
            "sort": [{"field": sort_field, "direction": "Descending" if descending else "Ascending"}],
            "isDefaultSort": True,
        }
    return visual(
        name,
        x,
        y,
        w,
        h,
        3000,
        {
            "visualType": visual_type,
            "query": query,
            "visualContainerObjects": container(title),
            "drillFilterOtherVisuals": True,
        },
    )


def table(name: str, x: int, y: int, w: int, h: int, columns: list[dict], title: str) -> dict:
    return visual(
        name,
        x,
        y,
        w,
        h,
        4000,
        {
            "visualType": "tableEx",
            "query": {"queryState": {"Values": {"projections": columns}}},
            "visualContainerObjects": container(title),
            "drillFilterOtherVisuals": True,
        },
    )


def pivot(name: str, x: int, y: int, w: int, h: int, rows: dict, cols: dict, value: dict, title: str) -> dict:
    return visual(
        name,
        x,
        y,
        w,
        h,
        5000,
        {
            "visualType": "pivotTable",
            "query": {
                "queryState": {
                    "Rows": {"projections": [rows]},
                    "Columns": {"projections": [cols]},
                    "Values": {"projections": [value]},
                }
            },
            "visualContainerObjects": container(title),
            "drillFilterOtherVisuals": True,
        },
    )


# (column, power query type, tmdl dataType, summarize, hidden, extra lines)
PQ = {
    "int": "Int64.Type",
    "text": "type text",
    "bool": "type logical",
    "date": "type date",
    "dt": "type datetime",
    "num": "type number",
}
TMDL = {
    "int": "int64",
    "text": "string",
    "bool": "boolean",
    "date": "dateTime",
    "dt": "dateTime",
    "num": "double",
}

TABLES: dict[str, list[tuple]] = {
    "v_dim_equipment": [
        ("equipment_id", "int", "none", True, True),
        ("code", "text", "none", False, False),
        ("name", "text", "none", False, False),
        ("status", "text", "none", False, False),
        ("criticality", "text", "none", False, False),
        ("serial_number", "text", "none", False, False),
        ("commissioned_on", "date", "none", False, False),
        ("zone_code", "text", "none", False, False),
        ("zone_name", "text", "none", False, False),
        ("site_code", "text", "none", False, False),
        ("site_name", "text", "none", False, False),
        ("manufacturer", "text", "none", False, False),
        ("model_reference", "text", "none", False, False),
        ("model_category", "text", "none", False, False),
        ("redundancy_group_id", "int", "none", True, False),
        ("redundancy_group_code", "text", "none", False, False),
    ],
    "v_dim_date": [
        ("date_key", "date", "none", True, True),
        ("year", "int", "none", False, False),
        ("quarter", "int", "none", False, False),
        ("month", "int", "none", False, False),
        ("month_name", "text", "none", False, False),
        ("year_month", "text", "none", False, False),
        ("iso_week", "int", "none", False, False),
        ("day_of_week", "int", "none", False, False),
    ],
    "v_dim_technician": [
        ("technician_id", "int", "none", True, True),
        ("full_name", "text", "none", False, False),
        ("email", "text", "none", False, False),
        ("active", "bool", "none", False, False),
    ],
    "v_dim_failure_type": [
        ("failure_code_id", "int", "none", True, True),
        ("code", "text", "none", False, False),
        ("label", "text", "none", False, False),
        ("category", "text", "none", False, False),
    ],
    "v_dim_redundancy_group": [
        ("redundancy_group_id", "int", "none", True, True),
        ("code", "text", "none", False, False),
        ("name", "text", "none", False, False),
        ("mode", "text", "none", False, False),
        ("required_count", "int", "sum", False, False),
        ("installed_count", "int", "sum", False, False),
        ("zone_code", "text", "none", False, False),
        ("zone_name", "text", "none", False, False),
    ],
    "v_fact_interventions": [
        ("intervention_id", "int", "none", True, True),
        ("work_order_id", "int", "none", True, False),
        ("reference", "text", "none", False, False),
        ("equipment_id", "int", "none", True, False),
        ("type", "text", "none", False, False),
        ("priority", "text", "none", False, False),
        ("requires_outage", "bool", "none", False, False),
        ("guard_verdict", "text", "none", False, False),
        ("technician_id", "int", "none", True, False),
        ("failure_code_id", "int", "none", True, False),
        ("started_at", "dt", "none", False, False),
        ("ended_at", "dt", "none", False, False),
        ("date_key", "date", "none", True, False),
        ("duration_hours", "num", "sum", False, False),
        ("labor_hours", "num", "sum", False, False),
        ("labor_cost", "num", "sum", False, False),
        ("parts_cost", "num", "sum", False, False),
        ("total_cost", "num", "sum", False, False),
    ],
    "v_fact_failures": [
        ("work_order_id", "int", "none", True, False),
        ("reference", "text", "none", False, False),
        ("equipment_id", "int", "none", True, False),
        ("failure_code_id", "int", "none", True, False),
        ("failure_at", "dt", "none", False, False),
        ("date_key", "date", "none", True, False),
        ("repair_hours", "num", "sum", False, False),
    ],
    "v_fact_parts_consumption": [
        ("movement_id", "int", "none", True, True),
        ("work_order_id", "int", "none", True, False),
        ("equipment_id", "int", "none", True, False),
        ("part_id", "int", "none", True, False),
        ("part_reference", "text", "none", False, False),
        ("part_name", "text", "none", False, False),
        ("quantity", "int", "sum", False, False),
        ("unit_cost", "num", "sum", False, False),
        ("amount", "num", "sum", False, False),
        ("created_at", "dt", "none", False, False),
        ("date_key", "date", "none", True, False),
    ],
    "v_fact_degraded_redundancy": [
        ("period_id", "int", "none", True, True),
        ("redundancy_group_id", "int", "none", True, False),
        ("state", "text", "none", False, False),
        ("started_at", "dt", "none", False, False),
        ("ended_at", "dt", "none", False, False),
        ("date_key", "date", "none", True, False),
        ("hours", "num", "sum", False, False),
    ],
    "v_fact_overrides": [
        ("override_id", "int", "none", True, True),
        ("work_order_id", "int", "none", True, False),
        ("reference", "text", "none", False, False),
        ("equipment_id", "int", "none", True, False),
        ("redundancy_group_id", "int", "none", True, False),
        ("manager_id", "int", "none", True, False),
        ("manager_name", "text", "none", False, False),
        ("verdict", "text", "none", False, False),
        ("justification", "text", "none", False, False),
        ("created_at", "dt", "none", False, False),
        ("date_key", "date", "none", True, False),
    ],
}

KEYS = {
    "v_dim_equipment": "equipment_id",
    "v_dim_date": "date_key",
    "v_dim_technician": "technician_id",
    "v_dim_failure_type": "failure_code_id",
    "v_dim_redundancy_group": "redundancy_group_id",
}

MEASURES = [
    ("Nb pannes", "COUNTROWS ( v_fact_failures )", "#,0"),
    (
        "Heures calendaires",
        "COUNTROWS ( v_dim_date ) * 24 * DISTINCTCOUNT ( v_dim_equipment[equipment_id] )",
        "#,0.00",
    ),
    ("Temps d'arrêt (h)", "SUM ( v_fact_failures[repair_hours] )", "#,0.00"),
    ("MTTR (h)", "DIVIDE ( [Temps d'arrêt (h)], [Nb pannes] )", "#,0.00"),
    ("MTBF (h)", "DIVIDE ( [Heures calendaires] - [Temps d'arrêt (h)], [Nb pannes] )", "#,0.00"),
    (
        "Disponibilité %",
        "100 * ( 1 - DIVIDE ( [Temps d'arrêt (h)], [Heures calendaires] ) )",
        "0.0",
    ),
    (
        "Nb préventif",
        'CALCULATE ( COUNTROWS ( v_fact_interventions ), v_fact_interventions[type] = "PREVENTIVE" )',
        "#,0",
    ),
    (
        "Nb correctif",
        'CALCULATE ( COUNTROWS ( v_fact_interventions ), v_fact_interventions[type] = "CORRECTIVE" )',
        "#,0",
    ),
    (
        "Ratio préventif %",
        "100 * DIVIDE ( [Nb préventif], [Nb préventif] + [Nb correctif] )",
        "0.0",
    ),
    ("Coût total (MAD)", "SUM ( v_fact_interventions[total_cost] )", "#,0.00"),
    ("Coût pièces (MAD)", "SUM ( v_fact_parts_consumption[amount] )", "#,0.00"),
    ("Heures redondance dégradée", "SUM ( v_fact_degraded_redundancy[hours] )", "#,0.00"),
    (
        "Heures ROUGE",
        'CALCULATE ( [Heures redondance dégradée], v_fact_degraded_redundancy[state] = "ROUGE" )',
        "#,0.00",
    ),
    ("Nb dérogations", "COUNTROWS ( v_fact_overrides )", "#,0"),
]

RELS = [
    ("v_fact_interventions", "equipment_id", "v_dim_equipment", "equipment_id"),
    ("v_fact_interventions", "date_key", "v_dim_date", "date_key"),
    ("v_fact_interventions", "technician_id", "v_dim_technician", "technician_id"),
    ("v_fact_interventions", "failure_code_id", "v_dim_failure_type", "failure_code_id"),
    ("v_fact_failures", "equipment_id", "v_dim_equipment", "equipment_id"),
    ("v_fact_failures", "date_key", "v_dim_date", "date_key"),
    ("v_fact_failures", "failure_code_id", "v_dim_failure_type", "failure_code_id"),
    ("v_fact_parts_consumption", "equipment_id", "v_dim_equipment", "equipment_id"),
    ("v_fact_parts_consumption", "date_key", "v_dim_date", "date_key"),
    ("v_fact_degraded_redundancy", "redundancy_group_id", "v_dim_redundancy_group", "redundancy_group_id"),
    ("v_fact_degraded_redundancy", "date_key", "v_dim_date", "date_key"),
    ("v_fact_overrides", "equipment_id", "v_dim_equipment", "equipment_id"),
    ("v_fact_overrides", "redundancy_group_id", "v_dim_redundancy_group", "redundancy_group_id"),
    ("v_fact_overrides", "date_key", "v_dim_date", "date_key"),
]


def column_tmdl(table: str, column: str, kind: str, summarize: str, hidden: bool, key: bool) -> str:
    lines = [f"\tcolumn {column}"]
    if hidden:
        lines.append("\t\tisHidden")
    lines.append(f"\t\tdataType: {TMDL[kind]}")
    if kind == "num":
        lines.append('\t\tformatString: "#,0.00"')
    elif kind == "int" and not key:
        lines.append('\t\tformatString: "#,0"')
    elif kind == "date":
        lines.append("\t\tformatString: Short Date")
    elif kind == "dt":
        lines.append("\t\tformatString: General Date")
    if key:
        lines.append("\t\tisKey")
    lines.append(f"\t\tlineageTag: {uid(table + '.' + column)}")
    lines.append(f"\t\tsummarizeBy: {summarize}")
    lines.append(f"\t\tsourceColumn: {column}")
    if column == "month_name":
        lines.append("\t\tsortByColumn: month")
    lines.append("")
    lines.append("\t\tannotation SummarizationSetBy = Automatic")
    if kind == "date":
        lines.append("")
        lines.append("\t\tannotation UnderlyingDateTimeDataType = Date")
    return "\n".join(lines)


def m_query(table: str, columns: list[tuple]) -> str:
    pairs = ", ".join(f'{{"{name}", {PQ[kind]}}}' for name, kind, *_ in columns)
    body = [
        "let",
        '    Source = PostgreSQL.Database("localhost:5434", "atlasmaint"),',
        f'    Data = Source{{[Schema="public",Item="{table}"]}}[Data],',
        f"    Typed = Table.TransformColumnTypes(Data, {{{pairs}}})",
        "in",
        "    Typed",
    ]
    return "\n".join("\t\t\t\t" + line for line in body)


def table_tmdl(table: str, columns: list[tuple]) -> str:
    key = KEYS.get(table)
    parts = [f"table {table}", f"\tlineageTag: {uid(table)}"]
    if table == "v_dim_date":
        parts.append("\tdataCategory: Time")
    parts.append("")
    for column, kind, summarize, hidden, is_key in columns:
        parts.append(column_tmdl(table, column, kind, summarize, hidden, is_key or column == key))
        parts.append("")
    parts.append(f"\tpartition {table} = m")
    parts.append("\t\tmode: import")
    parts.append("\t\tsource =")
    parts.append(m_query(table, columns))
    parts.append("")
    parts.append("\tannotation PBI_ResultType = Table")
    parts.append("")
    return "\n".join(parts)


def measures_tmdl() -> str:
    lines = ["table Mesures", f"\tlineageTag: {uid('Mesures')}", ""]
    for name, expression, fmt in MEASURES:
        lines.append(f"\tmeasure '{name.replace(chr(39), chr(39) * 2)}' = {expression}")
        lines.append(f'\t\tformatString: "{fmt}"')
        lines.append(f"\t\tlineageTag: {uid('measure.' + name)}")
        lines.append("")
    lines.append("\tcolumn Mesures")
    lines.append("\t\tdataType: string")
    lines.append("\t\tisHidden")
    lines.append(f"\t\tlineageTag: {uid('Mesures.Mesures')}")
    lines.append("\t\tsummarizeBy: none")
    lines.append("\t\tsourceColumn: Mesures")
    lines.append("")
    lines.append("\tpartition Mesures = calculated")
    lines.append("\t\tmode: import")
    lines.append('\t\tsource = ROW ( "Mesures", "KPI" )')
    lines.append("")
    lines.append("\tannotation PBI_ResultType = Table")
    lines.append("")
    return "\n".join(lines)


def model_tmdl() -> str:
    names = list(TABLES) + ["Mesures"]
    order = ", ".join(f'"{name}"' for name in TABLES)
    lines = [
        "model Model",
        "\tculture: fr-FR",
        "\tdefaultPowerBIDataSourceVersion: powerBI_V3",
        "\tsourceQueryCulture: fr-FR",
        "\tdataAccessOptions",
        "\t\tlegacyRedirects",
        "\t\treturnErrorValuesAsNull",
        "",
        f"\tannotation PBI_QueryOrder = [{order}]",
        "",
        "\tannotation __PBI_TimeIntelligenceEnabled = 1",
        "",
        '\tannotation PBI_ProTooling = ["DevMode"]',
        "",
    ]
    for name in names:
        lines.append(f"ref table {name}")
    lines.append("")
    return "\n".join(lines)


def relationships_tmdl() -> str:
    blocks = []
    for fact, fcol, dim, dcol in RELS:
        blocks.append(
            "\n".join(
                [
                    f"relationship {uid(fact + '.' + fcol + '->' + dim)}",
                    "\tfromCardinality: many",
                    "\ttoCardinality: one",
                    f"\tfromColumn: {fact}.{fcol}",
                    f"\ttoColumn: {dim}.{dcol}",
                    "",
                ]
            )
        )
    return "\n".join(blocks)


def platform(kind: str, display: str, logical: str) -> dict:
    return {
        "$schema": "https://developer.microsoft.com/json-schemas/fabric/gitIntegration/platformProperties/2.0.0/schema.json",
        "metadata": {"type": kind, "displayName": display},
        "config": {"version": "2.0", "logicalId": logical},
    }


def pages() -> list[tuple[str, str, list[dict]]]:
    month = column_field("v_dim_date", "year_month", "Mois")
    return [
        (
            "Direction",
            "direction",
            [
                slicer("slicer", 20, 16),
                card("c1", 286, 16, "Disponibilité %"),
                card("c2", 528, 16, "MTBF (h)"),
                card("c3", 770, 16, "MTTR (h)"),
                card("c4", 1012, 16, "Coût total (MAD)"),
                chart(
                    "evol",
                    20,
                    124,
                    760,
                    560,
                    "clusteredColumnChart",
                    month,
                    [measure_field("Nb préventif", "Préventif"), measure_field("Nb correctif", "Correctif")],
                    "Interventions par mois",
                    sort_field=month["field"],
                ),
                chart(
                    "couts",
                    796,
                    124,
                    464,
                    560,
                    "barChart",
                    column_field("v_dim_equipment", "code", "Équipement"),
                    [measure_field("Coût total (MAD)", "Coût")],
                    "Coût par équipement",
                    sort_field=measure_field("Coût total (MAD)")["field"],
                    descending=True,
                ),
            ],
        ),
        (
            "Fiabilité",
            "fiabilite",
            [
                slicer("slicer", 20, 16),
                card("c1", 286, 16, "Nb pannes"),
                card("c2", 528, 16, "MTBF (h)"),
                card("c3", 770, 16, "MTTR (h)"),
                card("c4", 1012, 16, "Ratio préventif %"),
                chart(
                    "codes",
                    20,
                    124,
                    600,
                    360,
                    "barChart",
                    column_field("v_dim_failure_type", "label", "Code panne"),
                    [measure_field("Nb pannes", "Pannes")],
                    "Pannes par code",
                    sort_field=measure_field("Nb pannes")["field"],
                    descending=True,
                ),
                chart(
                    "modeles",
                    636,
                    124,
                    624,
                    360,
                    "clusteredBarChart",
                    column_field("v_dim_equipment", "model_reference", "Modèle"),
                    [measure_field("MTBF (h)", "MTBF"), measure_field("MTTR (h)", "MTTR")],
                    "MTBF et MTTR par modèle",
                ),
                pivot(
                    "matrice",
                    20,
                    500,
                    1240,
                    360,
                    column_field("v_dim_equipment", "code", "Équipement"),
                    month,
                    measure_field("MTBF (h)", "MTBF"),
                    "MTBF par équipement et par mois",
                ),
            ],
        ),
        (
            "Redondance",
            "redondance",
            [
                slicer("slicer", 20, 16),
                card("c1", 286, 16, "Heures redondance dégradée"),
                card("c2", 528, 16, "Heures ROUGE"),
                card("c3", 770, 16, "Nb dérogations"),
                card("c4", 1012, 16, "Nb pannes"),
                chart(
                    "groupes",
                    20,
                    124,
                    620,
                    340,
                    "clusteredColumnChart",
                    column_field("v_dim_redundancy_group", "code", "Groupe"),
                    [measure_field("Heures redondance dégradée", "Heures")],
                    "Heures dégradées par groupe",
                    series=column_field("v_fact_degraded_redundancy", "state", "État"),
                ),
                chart(
                    "zones",
                    656,
                    124,
                    604,
                    340,
                    "clusteredColumnChart",
                    column_field("v_dim_redundancy_group", "zone_name", "Zone"),
                    [measure_field("Heures redondance dégradée", "Heures")],
                    "Heures dégradées par zone",
                    series=column_field("v_fact_degraded_redundancy", "state", "État"),
                ),
                table(
                    "derogations",
                    20,
                    480,
                    1240,
                    280,
                    [
                        column_field("v_fact_overrides", "reference", "OT"),
                        column_field("v_dim_equipment", "code", "Équipement"),
                        column_field("v_dim_redundancy_group", "code", "Groupe"),
                        column_field("v_fact_overrides", "manager_name", "Responsable"),
                        column_field("v_fact_overrides", "verdict", "Verdict"),
                        column_field("v_fact_overrides", "justification", "Justification"),
                        column_field("v_fact_overrides", "created_at", "Date"),
                    ],
                    "Dérogations",
                ),
            ],
        ),
    ]


def build() -> None:
    model = ROOT / f"{NAME}.SemanticModel"
    report = ROOT / f"{NAME}.Report"
    definition = model / "definition"
    (definition / "tables").mkdir(parents=True, exist_ok=True)

    write_json(ROOT / f"{NAME}.pbip", {"version": "1.0", "artifacts": [{"report": {"path": f"{NAME}.Report"}}], "settings": {"enableAutoRecovery": True}})
    write_json(model / ".platform", platform("SemanticModel", NAME, uid("platform.model")))
    write_json(
        model / "definition.pbism",
        {
            "$schema": "https://developer.microsoft.com/json-schemas/fabric/item/semanticModel/definitionProperties/1.0.0/schema.json",
            "version": "4.2",
            "settings": {},
        },
    )
    (definition / "database.tmdl").write_text("database\n\tcompatibilityLevel: 1601\n", encoding="utf-8")
    (definition / "model.tmdl").write_text(model_tmdl(), encoding="utf-8")
    (definition / "relationships.tmdl").write_text(relationships_tmdl(), encoding="utf-8")
    for table, columns in TABLES.items():
        (definition / "tables" / f"{table}.tmdl").write_text(table_tmdl(table, columns), encoding="utf-8")
    (definition / "tables" / "Mesures.tmdl").write_text(measures_tmdl(), encoding="utf-8")

    write_json(report / ".platform", platform("Report", NAME, uid("platform.report")))
    write_json(
        report / "definition.pbir",
        {
            "$schema": "https://developer.microsoft.com/json-schemas/fabric/item/report/definitionProperties/2.0.0/schema.json",
            "version": "4.0",
            "datasetReference": {"byPath": {"path": f"../{NAME}.SemanticModel"}},
        },
    )
    write_json(
        report / "definition" / "version.json",
        {"$schema": SCHEMA + "versionMetadata/1.0.0/schema.json", "version": "2.0.0"},
    )
    write_json(
        report / "definition" / "report.json",
        {
            "$schema": SCHEMA + "report/3.3.0/schema.json",
            "themeCollection": {},
            "settings": {"useEnhancedTooltips": True, "useStylableVisualContainerHeader": True},
        },
    )

    page_ids = []
    for display, seed, visuals in pages():
        page_id = seed
        page_ids.append(page_id)
        folder = report / "definition" / "pages" / page_id
        height = 880 if seed == "direction" else 980
        write_json(
            folder / "page.json",
            {
                "$schema": SCHEMA + "page/2.0.0/schema.json",
                "name": page_id,
                "displayName": display,
                "displayOption": "FitToPage",
                "width": 1280,
                "height": height,
                "objects": {
                    "background": [
                        {"properties": {"color": color("#F3F6F3"), "transparency": lit("0D")}}
                    ]
                },
            },
        )
        for item in visuals:
            write_json(folder / "visuals" / item["name"] / "visual.json", item)
    write_json(
        report / "definition" / "pages" / "pages.json",
        {
            "$schema": SCHEMA + "pagesMetadata/1.0.0/schema.json",
            "pageOrder": page_ids,
            "activePageName": page_ids[0],
        },
    )
    (ROOT / ".gitignore").write_text(".pbi/\n**/.pbi/\n", encoding="utf-8")
    print(f"wrote {ROOT / (NAME + '.pbip')}")


if __name__ == "__main__":
    build()

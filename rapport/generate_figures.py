# -*- coding: utf-8 -*-
"""Génère Figure 1 (Gantt) et Figure 10 (architecture) pour le rapport."""
from __future__ import annotations

from pathlib import Path

import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, FancyArrowPatch

OUT = Path(__file__).resolve().parent / "figures"
OUT.mkdir(exist_ok=True)

PETROLE = "#1D5C5A"
GRAPHITE = "#1E2628"
TOILE = "#EEF0EF"
ORANGE = "#A86A12"


def gantt():
    phases = [
        ("Cadrage (CDC, périmètre)", 0, 2),
        ("Conception UML + socle", 1, 2),
        ("Module A — GMAO + garde", 2, 2),
        ("Module B — RAG local", 4, 2),
        ("Module C — KPI / BI", 6, 1),
        ("Intégration, CI, démo", 7, 1),
    ]
    fig, ax = plt.subplots(figsize=(10, 4.2))
    fig.patch.set_facecolor("white")
    ax.set_facecolor(TOILE)
    for i, (name, start, dur) in enumerate(phases):
        ax.barh(i, dur, left=start, height=0.55, color=PETROLE, edgecolor=GRAPHITE, linewidth=0.6)
        ax.text(start + dur / 2, i, name, va="center", ha="center", color="white", fontsize=9, fontweight="bold")
    ax.set_yticks([])
    ax.set_xlabel("Semaines", fontsize=10, color=GRAPHITE)
    ax.set_xlim(0, 8)
    ax.set_xticks(range(9))
    ax.set_xticklabels([f"S{i}" if i else "" for i in range(9)])
    for j, label in enumerate(["J1 CDC", "J2 UML", "J3 Mod.A", "J4 RAG", "J5 BI", "J6 Démo"]):
        ax.axvline(j + 1 if j < 5 else 8, color=ORANGE, ls=":", lw=0.8, alpha=0.7)
    ax.set_title("Figure 1 — Planning prévisionnel AtlasMaint (8 semaines)", loc="left", fontsize=11, color=GRAPHITE, pad=12)
    ax.invert_yaxis()
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    fig.tight_layout()
    path = OUT / "fig01_gantt.png"
    fig.savefig(path, dpi=160)
    plt.close()
    print("wrote", path)


def architecture():
    fig, ax = plt.subplots(figsize=(10, 5.5))
    fig.patch.set_facecolor("white")
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 7)
    ax.axis("off")
    ax.set_title("Figure 10 — Architecture technique déployée", loc="left", fontsize=11, color=GRAPHITE, pad=8)

    def box(x, y, w, h, title, subtitle, color=PETROLE):
        patch = FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.02,rounding_size=0.15",
                               facecolor=color, edgecolor=GRAPHITE, linewidth=1.0)
        ax.add_patch(patch)
        ax.text(x + w / 2, y + h * 0.62, title, ha="center", va="center", color="white", fontsize=10, fontweight="bold")
        ax.text(x + w / 2, y + h * 0.28, subtitle, ha="center", va="center", color="white", fontsize=8)

    box(3.2, 5.6, 3.6, 0.9, "Navigateur opérateur", "HTTP")
    box(3.2, 4.2, 3.6, 0.9, "Frontend React + nginx", ":3000")
    box(3.2, 2.8, 3.6, 0.9, "API Spring Boot", ":8082 → 8080")
    box(0.6, 1.0, 3.4, 1.1, "PostgreSQL 17 + pgvector", "métier · RAG · vues BI")
    box(6.0, 1.0, 3.4, 1.1, "Ollama (hôte)", "qwen2.5:7b · bge-m3")
    box(0.6, 0.05, 3.4, 0.7, "Power BI Desktop", "compte atlas_bi", color="#3A7A47")

    def arrow(x1, y1, x2, y2):
        ax.add_patch(FancyArrowPatch((x1, y1), (x2, y2), arrowstyle="-|>", mutation_scale=12,
                                     color=GRAPHITE, lw=1.2))

    arrow(5.0, 5.6, 5.0, 5.1)
    arrow(5.0, 4.2, 5.0, 3.7)
    arrow(4.0, 2.8, 2.3, 2.1)
    arrow(6.0, 2.8, 7.7, 2.1)
    arrow(2.3, 1.0, 2.3, 0.75)

    ax.text(5.05, 5.35, "proxy /api", fontsize=7, color=GRAPHITE)
    ax.text(2.5, 2.4, "JDBC", fontsize=7, color=GRAPHITE)
    ax.text(6.8, 2.4, "HTTP", fontsize=7, color=GRAPHITE)

    fig.tight_layout()
    path = OUT / "fig10_architecture.png"
    fig.savefig(path, dpi=160, bbox_inches="tight")
    plt.close()
    print("wrote", path)


if __name__ == "__main__":
    gantt()
    architecture()

"""Shared matplotlib style for post figures, matching the site's notebook palette.

Figure scripts live in src/content/posts/<slug>/figures/<name>.py and are run by `npm run figures`,
which puts this folder on PYTHONPATH:

    from plotstyle import plt, np, COLORS, HIGHLIGHT, save

    fig, ax = plt.subplots()
    ...
    save(fig, __file__)  # writes <name>.svg next to the script
"""

from pathlib import Path

import matplotlib

matplotlib.use("Agg")

import matplotlib.pyplot as plt  # noqa: E402
import numpy as np  # noqa: E402
from cycler import cycler  # noqa: E402

INK = "#2b2e33"
MUTED = "#5d6570"
GRID = "#e3e8df"
HIGHLIGHT = "#f4c430"  # for fills and shaded areas; too light for lines on white
COLORS = ["#2b2e33", "#c2475a", "#3a6ea5", "#d4a20f", "#5b8c5a"]

plt.rcParams.update(
    {
        "figure.figsize": (7, 4),
        "figure.facecolor": "white",
        "axes.facecolor": "white",
        "axes.edgecolor": INK,
        "axes.labelcolor": INK,
        "axes.titlecolor": INK,
        "axes.titlesize": 13,
        "axes.labelsize": 12,
        "axes.prop_cycle": cycler(color=COLORS),
        "axes.spines.top": False,
        "axes.spines.right": False,
        "axes.grid": True,
        "grid.color": GRID,
        "grid.linewidth": 0.8,
        "xtick.color": MUTED,
        "ytick.color": MUTED,
        "lines.linewidth": 2,
        "legend.frameon": False,
        "font.family": "serif",
        "font.serif": ["Source Serif 4", "Source Serif Pro", "DejaVu Serif"],
        "mathtext.fontset": "cm",
        "svg.hashsalt": "all-about-ai",
        "savefig.bbox": "tight",
    }
)


def save(fig, script_file):
    """Write the figure as an SVG next to the script that drew it, with stable output across runs."""
    out = Path(script_file).with_suffix(".svg")
    fig.savefig(out, format="svg", metadata={"Date": None})
    plt.close(fig)
    return out

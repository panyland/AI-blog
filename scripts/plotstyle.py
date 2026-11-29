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


def origin_axes(ax, xlabel="$x$", ylabel="$y$", negative_x=False, negative_y=False):
    """Draw the x and y axes through the origin, so arrows visibly start where the axes cross.

    Call after setting limits and ticks. Without negative_x/negative_y, each axis starts at 0 and the space
    below it is only margin for labels; with them, the axis runs through the middle and shows the negative side.
    """
    x0, x1 = ax.get_xlim()
    y0, y1 = ax.get_ylim()
    ax.spines["left"].set_position(("data", 0))
    ax.spines["bottom"].set_position(("data", 0))
    ax.spines["bottom"].set_bounds(x0 if negative_x else 0, x1)
    ax.spines["left"].set_bounds(y0 if negative_y else 0, y1)
    ax.set_xticks([t for t in ax.get_xticks() if (negative_x or t >= 0) and x0 <= t <= x1])
    ax.set_yticks([t for t in ax.get_yticks() if (negative_y or t >= 0) and y0 <= t <= y1])
    ax.set_xlim(x0, x1)
    ax.set_ylim(y0, y1)
    # One "0" at the origin instead of one on each axis.
    ax.xaxis.set_major_formatter(lambda v, _: "" if v == 0 else f"{v:g}".replace("-", "\u2212"))
    ax.yaxis.set_major_formatter(lambda v, _: "" if v == 0 else f"{v:g}".replace("-", "\u2212"))
    ax.annotate("0", xy=(0, 0), xytext=(-5, -5), textcoords="offset points", ha="right", va="top", color=MUTED)
    ax.set_xlabel("")
    ax.set_ylabel("")
    ax.annotate(xlabel, xy=(1, 0), xycoords=("axes fraction", "data"), xytext=(4, 0), textcoords="offset points",
                ha="left", va="center", fontsize=13, color=INK)
    ax.annotate(ylabel, xy=(0, 1), xycoords=("data", "axes fraction"), xytext=(0, 4), textcoords="offset points",
                ha="center", va="bottom", fontsize=13, color=INK)

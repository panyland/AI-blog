"""Draws the grid world with matplotlib, shared by the static figures of the reinforcement learning post."""
from matplotlib.patches import FancyArrowPatch, Rectangle

from _rl import GOAL, N, PIT, START

INK, MUTED, BLUE, ORANGE, PURPLE = "#2b2e33", "#5d6570", "#0072b2", "#d55e00", "#a0478f"
DIRS = [(0, 1), (1, 0), (0, -1), (-1, 0)]  # up, right, down, left as (dx, dy) in plot coordinates


def xy(r, c):
    return c + 0.5, N - r - 0.5


def grid(ax, title=None):
    for r in range(N):
        for c in range(N):
            fill = BLUE if (r, c) == GOAL else ORANGE if (r, c) == PIT else "none"
            ax.add_patch(Rectangle((c, N - r - 1), 1, 1, facecolor=fill, alpha=0.25 if fill != "none" else 1,
                                   edgecolor="none"))
            ax.add_patch(Rectangle((c, N - r - 1), 1, 1, facecolor="none", edgecolor=MUTED, lw=0.8))
    ax.add_patch(Rectangle((0, 0), N, N, facecolor="none", edgecolor=INK, lw=1.3))
    ax.text(*xy(*GOAL), "+1", ha="center", va="center", fontsize=14, fontweight="bold", color=BLUE)
    ax.text(*xy(*PIT), "−1", ha="center", va="center", fontsize=14, fontweight="bold", color=ORANGE)
    ax.text(START[1] + 0.1, N - START[0] - 0.12, "S", ha="left", va="top", fontsize=12, fontweight="bold", color=INK)
    if title:
        ax.set_title(title, fontsize=12)
    ax.set_xlim(-0.05, N + 0.05)
    ax.set_ylim(-0.05, N + 0.05)
    ax.set_aspect("equal")
    ax.axis("off")


def policy(ax, P):
    """Four arrows per cell, longer and darker for more likely moves."""
    for r in range(N):
        for c in range(N):
            if (r, c) in (GOAL, PIT):
                continue
            x, y = xy(r, c)
            for a, (dx, dy) in enumerate(DIRS):
                p = P[r][c][a]
                L = 0.07 + 0.33 * p
                ax.add_patch(FancyArrowPatch((x + dx * 0.06, y + dy * 0.06), (x + dx * (0.06 + L), y + dy * (0.06 + L)),
                                             arrowstyle="-|>", mutation_scale=5 + 6 * p, color=INK, alpha=0.25 + 0.75 * p,
                                             lw=1.3, shrinkA=0, shrinkB=0))


def path(ax, cells, color=PURPLE):
    pts = [xy(r, c) for r, c in cells]
    ax.plot([p[0] for p in pts], [p[1] for p in pts], color=color, lw=3, alpha=0.6, solid_capstyle="round",
            solid_joinstyle="round", zorder=0.5)

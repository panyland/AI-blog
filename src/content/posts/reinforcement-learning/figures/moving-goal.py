import json
from pathlib import Path

from matplotlib.patches import FancyArrowPatch, Rectangle
from plotstyle import plt, save
from _gridfig import BLUE, DIRS, INK, MUTED, N, xy

R = json.loads(Path(__file__).with_name("_moving_goal.json").read_text())["fig"]
G = tuple(R["goal"])


def board(ax, title):
    for r in range(N):
        for c in range(N):
            if (r, c) == G:
                ax.add_patch(Rectangle((c, N - r - 1), 1, 1, facecolor=BLUE, alpha=0.25, edgecolor="none"))
            ax.add_patch(Rectangle((c, N - r - 1), 1, 1, facecolor="none", edgecolor=MUTED, lw=0.8))
    ax.add_patch(Rectangle((0, 0), N, N, facecolor="none", edgecolor=INK, lw=1.3))
    ax.text(*xy(*G), "+1", ha="center", va="center", fontsize=14, fontweight="bold", color=BLUE)
    ax.set_title(title, fontsize=12)
    ax.set_xlim(-0.05, N + 0.05)
    ax.set_ylim(-0.05, N + 0.05)
    ax.set_aspect("equal")
    ax.axis("off")


def arrow(ax, x, y, dx, dy, L, alpha, size):
    ax.add_patch(FancyArrowPatch((x + dx * 0.06, y + dy * 0.06), (x + dx * (0.06 + L), y + dy * (0.06 + L)),
                                 arrowstyle="-|>", mutation_scale=size, color=INK, alpha=alpha, lw=1.3, shrinkA=0, shrinkB=0))


fig, axs = plt.subplots(1, 2, figsize=(7.0, 3.8))
board(axs[0], "table")
board(axs[1], "policy network")
for r in range(N):
    for c in range(N):
        if (r, c) == G:
            continue
        x, y = xy(r, c)
        for dx, dy in DIRS:  # the table has no scores for this goal: all four moves equally likely
            arrow(axs[0], x, y, dx, dy, 0.15, 0.4, 6.5)
        dx, dy = DIRS[R["net"][r][c]]
        arrow(axs[1], x - dx * 0.2, y - dy * 0.2, dx, dy, 0.34, 1.0, 11)
fig.subplots_adjust(wspace=0.15)
save(fig, __file__)

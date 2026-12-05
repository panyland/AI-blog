from matplotlib.patches import FancyArrowPatch, FancyBboxPatch
from plotstyle import plt, save

INK, BLUE, ORANGE, PURPLE = "#2b2e33", "#0072b2", "#d55e00", "#a0478f"
fig, ax = plt.subplots(figsize=(7.2, 2.9))


def box(x, y, label):
    ax.add_patch(FancyBboxPatch((x, y), 2.4, 0.9, boxstyle="round,pad=0.02,rounding_size=0.15",
                                facecolor="#f4e3b0", edgecolor=INK, lw=1.3))
    ax.text(x + 1.2, y + 0.45, label, ha="center", va="center", fontsize=13)


def arrow(path, color):
    for a, b in zip(path[:-2], path[1:-1]):
        ax.plot([a[0], b[0]], [a[1], b[1]], color=color, lw=1.8, solid_capstyle="round")
    ax.add_patch(FancyArrowPatch(path[-2], path[-1], arrowstyle="-|>", mutation_scale=14, color=color, lw=1.8,
                                 shrinkA=0, shrinkB=0))


box(0.0, 1.0, "agent")
box(5.0, 1.0, "environment")
arrow([(1.2, 1.9), (1.2, 2.7), (6.2, 2.7), (6.2, 1.9)], PURPLE)
ax.text(3.7, 2.8, r"action $a_t$", ha="center", va="bottom", fontsize=12, color=PURPLE)
arrow([(6.0, 1.0), (6.0, 0.3), (1.0, 0.3), (1.0, 1.0)], BLUE)
ax.text(3.5, 0.38, r"new state $s_{t+1}$", ha="center", va="bottom", fontsize=12, color=BLUE)
arrow([(6.4, 1.0), (6.4, -0.3), (1.4, -0.3), (1.4, 1.0)], ORANGE)
ax.text(3.9, -0.22, r"reward $r_{t+1}$", ha="center", va="bottom", fontsize=12, color=ORANGE)

ax.set_xlim(-0.3, 7.7)
ax.set_ylim(-0.5, 3.2)
ax.set_aspect("equal")
ax.axis("off")
save(fig, __file__)

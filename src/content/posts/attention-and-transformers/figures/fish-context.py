from matplotlib.patches import FancyArrowPatch
from plotstyle import plt, MUTED, save, origin_axes

BLUE, ORANGE = "#0072b2", "#d55e00"
fig, ax = plt.subplots(figsize=(5.2, 4.4))


def arrow(xy, color, ls="-"):
    ax.add_patch(FancyArrowPatch((0, 0), xy, arrowstyle="-|>", mutation_scale=16, color=color, lw=2.2,
                                 linestyle=ls, shrinkA=0, shrinkB=0))


arrow((1, 1), MUTED, "--")
ax.text(1.02, 1.04, "value of fish\non its own (1, 1)", color=MUTED, fontsize=11, va="bottom", ha="center")
arrow((0.10, 0.90), BLUE)
ax.text(0.14, 0.93, "output in\n“the cat eats fish”\n(0.10, 0.90)", color=BLUE, fontsize=11, va="bottom")
arrow((0.90, 0.05), ORANGE)
ax.text(0.90, 0.12, "output in\n“the fish sees the cat”\n(0.90, 0.05)", color=ORANGE, fontsize=11, ha="center", va="bottom")

ax.set_xlim(0, 1.3)
ax.set_ylim(0, 1.3)
ax.set_xticks([0, 0.5, 1])
ax.set_yticks([0, 0.5, 1])
ax.set_aspect("equal")
origin_axes(ax, xlabel="animal", ylabel="food")
save(fig, __file__)

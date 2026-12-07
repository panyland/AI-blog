# The 2D space the queries and keys live in, for "fish" looking at the sentence "the cat eats fish".
# The query of "fish" lies along the key of "eats" and at a right angle to the keys of "cat" and "fish".
from matplotlib.patches import Rectangle

from plotstyle import plt, COLORS, MUTED, save, origin_axes

BLUE, RED = COLORS[2], COLORS[1]


def arrow(ax, end, color, lw, alpha=1.0, scale=18):
    ax.annotate("", xy=end, xytext=(0, 0),
                arrowprops=dict(arrowstyle="-|>", color=color, lw=lw, mutation_scale=scale, alpha=alpha, shrinkA=0, shrinkB=0))


fig, ax = plt.subplots(figsize=(7.2, 4.3))
arrow(ax, (2, 0), BLUE, 9, alpha=0.35, scale=30)  # the query, drawn wide so the key on top of it stays visible
arrow(ax, (2, 0), RED, 2.2)
arrow(ax, (0, 2), RED, 2.2)
ax.add_patch(Rectangle((0, 0), 0.18, 0.18, fill=False, ec=MUTED, lw=1))
ax.plot([0], [0], "o", color=RED, ms=7, zorder=5)

ax.text(1.0, -0.42, "query of “fish”  (2, 0)", color=BLUE, ha="center", fontsize=12)
ax.text(0.4, 0.24, "key of “eats”  (2, 0)", color=RED, fontsize=12)
ax.text(2.25, 0.0, "same direction\ndot product 4", color=MUTED, va="center", fontsize=11)
ax.text(0.12, 1.55, "keys of “cat” and “fish”  (0, 2)", color=RED, fontsize=12)
ax.text(0.12, 1.2, "right angle, dot product 0", color=MUTED, fontsize=11)
ax.text(-0.12, -0.42, "key of “the”  (0, 0)", color=RED, ha="right", fontsize=12)

ax.set_xlim(-1.9, 3.6)
ax.set_ylim(-0.75, 2.5)
ax.set_aspect("equal")
ax.set_xticks([1, 2, 3])
ax.set_yticks([1, 2])
origin_axes(ax, xlabel="", ylabel="", negative_x=True, negative_y=True)
save(fig, __file__)

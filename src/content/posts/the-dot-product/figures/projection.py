from plotstyle import plt, COLORS, HIGHLIGHT, save, origin_axes


def arrow(ax, end, color, lw=2.5):
    ax.annotate("", xy=end, xytext=(0, 0), arrowprops=dict(arrowstyle="-|>", color=color, lw=lw, mutation_scale=18))


fig, ax = plt.subplots(figsize=(5, 4))
ax.plot([0, 2], [0, 1], color=HIGHLIGHT, lw=7, solid_capstyle="butt", zorder=1)
arrow(ax, (4, 2), COLORS[2])
arrow(ax, (1, 3), COLORS[1])
ax.plot([1, 2], [3, 1], ls="--", color=COLORS[0], lw=1.2)
# Right-angle mark where the dashed line meets a.
ax.plot([1.821, 1.732, 1.911], [0.911, 1.090, 1.179], color=COLORS[0], lw=1)
ax.text(4.05, 1.55, "$\\mathbf{a} = (4, 2)$", fontsize=13, color=COLORS[2])
ax.text(0.45, 3.2, "$\\mathbf{b} = (1, 3)$", fontsize=13, color=COLORS[1])
ax.text(2.1, 0.5, "$(2, 1)$", fontsize=12, color=COLORS[0])
ax.set_xlim(-0.5, 5.5)
ax.set_ylim(-0.5, 3.8)
ax.set_aspect("equal")
ax.set_yticks(range(0, 4))
origin_axes(ax)
save(fig, __file__)

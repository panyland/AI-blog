from plotstyle import plt, np, COLORS, HIGHLIGHT, save, origin_axes


def arrow(ax, start, end, color, lw=2.5):
    ax.annotate("", xy=end, xytext=start, arrowprops=dict(arrowstyle="-|>", color=color, lw=lw, mutation_scale=20))


fig, ax = plt.subplots(figsize=(5, 5))
arrow(ax, (0, 0), (4, 5), COLORS[2])
arrow(ax, (0, 0), (3, 2), COLORS[1])
arrow(ax, (3, 2), (4, 5), COLORS[4])
ax.text(1.7, 0.75, "$(3, 2)$", fontsize=14, color=COLORS[1])
ax.text(3.6, 3.2, "$(1, 3)$", fontsize=14, color=COLORS[4])
ax.text(0.9, 2.6, "$(4, 5)$", fontsize=14, color=COLORS[2])
ax.set_xlim(-0.5, 5.5)
ax.set_ylim(-0.5, 5.8)
ax.set_aspect("equal")
origin_axes(ax)
save(fig, __file__)

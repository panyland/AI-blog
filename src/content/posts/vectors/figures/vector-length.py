from plotstyle import plt, np, COLORS, HIGHLIGHT, save, origin_axes

fig, ax = plt.subplots(figsize=(5, 5))
ax.fill([0, 3, 3], [0, 0, 4], color=HIGHLIGHT, alpha=0.25, lw=0)
ax.plot([0, 3], [0, 0], color=COLORS[2], lw=2)
ax.plot([3, 3], [0, 4], color=COLORS[2], lw=2)
ax.plot([2.7, 2.7, 3], [0, 0.3, 0.3], color=COLORS[0], lw=1)  # right-angle mark
ax.annotate("", xy=(3, 4), xytext=(0, 0), arrowprops=dict(arrowstyle="-|>", color=COLORS[1], lw=2.5, mutation_scale=20))
ax.text(1.5, -0.25, "3", ha="center", va="top", color=COLORS[2], fontsize=14)
ax.text(3.15, 2, "4", ha="left", va="center", color=COLORS[2], fontsize=14)
ax.text(0.25, 3.3, r"$\sqrt{3^2 + 4^2} = 5$", ha="left", color=COLORS[1], fontsize=14)
ax.text(3.1, 4.1, "$(3, 4)$", fontsize=14, color=COLORS[1])
ax.set_xlim(-1.8, 4.2)
ax.set_ylim(-0.8, 4.8)
ax.set_aspect("equal")
ax.set_xticks(range(0, 5))
ax.set_yticks(range(0, 5))
origin_axes(ax)
save(fig, __file__)

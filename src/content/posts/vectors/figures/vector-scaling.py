from plotstyle import plt, np, COLORS, HIGHLIGHT, save, origin_axes


def arrow(ax, end, color):
    ax.annotate("", xy=end, xytext=(0, 0), arrowprops=dict(arrowstyle="-|>", color=color, lw=2.5, mutation_scale=20))


v = np.array([2, 1])
fig, ax = plt.subplots(figsize=(7, 4.2))
# Longest first, so each shorter arrow is drawn on top and every arrowhead stays visible.
for c, color, label, offset in [
    (2, COLORS[2], r"$2\mathbf{v}$", (0.1, 0.15)),
    (1, COLORS[1], r"$\mathbf{v} = (2, 1)$", (0.1, 0.2)),
    (0.5, COLORS[4], r"$0.5\mathbf{v}$", (-0.2, 0.3)),
    (-1, COLORS[3], r"$-\mathbf{v}$", (-0.5, -0.45)),
]:
    end = c * v
    arrow(ax, end, color)
    ax.text(end[0] + offset[0], end[1] + offset[1], label, fontsize=14, color=color)
ax.set_xlim(-3, 5)
ax.set_ylim(-1.8, 2.8)
ax.set_aspect("equal")
origin_axes(ax, negative_x=True, negative_y=True)
save(fig, __file__)

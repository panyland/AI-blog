from plotstyle import plt, np, COLORS, HIGHLIGHT, save, origin_axes


def arrow(ax, end, color):
    ax.annotate("", xy=end, xytext=(0, 0), arrowprops=dict(arrowstyle="-|>", color=color, lw=2.5, mutation_scale=16))


th = np.radians(30)
panels = [
    ("$A$: area 3", np.array([[2, -1], [1, 1]])),
    ("rotation: area 1", np.array([[np.cos(th), -np.sin(th)], [np.sin(th), np.cos(th)]])),
    ("projection $P$: area 0", np.array([[4, 2], [2, 1]]) / 5),
]
square = np.array([[0, 0], [1, 0], [1, 1], [0, 1]]).T

fig, axes = plt.subplots(1, 3, figsize=(12, 3.8))
for ax, (title, M) in zip(axes, panels):
    ax.fill(*square, color="none", edgecolor=COLORS[0], ls="--", lw=1)
    shape = M @ square
    ax.fill(*shape, color=HIGHLIGHT, alpha=0.45, lw=0)
    ax.plot(*np.column_stack([shape, shape[:, :1]]), color=HIGHLIGHT, lw=3, zorder=1)
    arrow(ax, M @ [1, 0], COLORS[2])
    arrow(ax, M @ [0, 1], COLORS[1])
    ax.set_title(title, pad=22)
    ax.set_xlim(-1.4, 2.4)
    ax.set_ylim(-0.6, 2.4)
    ax.set_aspect("equal")
    ax.set_xticks(range(-1, 3))
    ax.set_yticks(range(0, 3))
    origin_axes(ax, negative_x=True)
save(fig, __file__)

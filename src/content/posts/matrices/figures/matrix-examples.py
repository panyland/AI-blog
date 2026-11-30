from plotstyle import plt, np, COLORS, HIGHLIGHT, save, origin_axes


def arrow(ax, end, color):
    ax.annotate("", xy=end, xytext=(0, 0), arrowprops=dict(arrowstyle="-|>", color=color, lw=2.5, mutation_scale=16))


examples = [
    ("stretch", [[2, 0], [0, 1]]),
    ("rotation by 90°", [[0, -1], [1, 0]]),
    ("flip", [[1, 0], [0, -1]]),
    ("shear", [[1, 1], [0, 1]]),
]
square = np.array([[0, 0], [1, 0], [1, 1], [0, 1]]).T

fig, axes = plt.subplots(1, 4, figsize=(13, 3.6))
for ax, (title, M) in zip(axes, examples):
    M = np.array(M)
    ax.fill(*square, color="none", edgecolor=COLORS[0], ls="--", lw=1)
    ax.fill(*(M @ square), color=HIGHLIGHT, alpha=0.45, lw=0)
    arrow(ax, M @ [1, 0], COLORS[2])
    arrow(ax, M @ [0, 1], COLORS[1])
    ax.set_title(title, pad=22)
    ax.set_xlim(-1.6, 2.4)
    ax.set_ylim(-1.6, 2.4)
    ax.set_aspect("equal")
    ax.set_xticks(range(-1, 3))
    ax.set_yticks(range(-1, 3))
    origin_axes(ax, negative_x=True, negative_y=True)
save(fig, __file__)

from plotstyle import plt, np, COLORS, HIGHLIGHT, save, origin_axes


def arrow(ax, end, color):
    ax.annotate("", xy=end, xytext=(0, 0), arrowprops=dict(arrowstyle="-|>", color=color, lw=2.5, mutation_scale=16))


A = np.array([[1, 1], [0, 1]])  # shear
B = np.array([[0, -1], [1, 0]])  # rotation by 90 degrees
square = np.array([[0, 0], [1, 0], [1, 1], [0, 1]]).T
panels = [
    ("before", np.eye(2)),
    ("rotate, then shear: $AB$", A @ B),
    ("shear, then rotate: $BA$", B @ A),
]

fig, axes = plt.subplots(1, 3, figsize=(12, 4))
for ax, (title, M) in zip(axes, panels):
    ax.fill(*square, color="none", edgecolor=COLORS[0], ls="--", lw=1)
    ax.fill(*(M @ square), color=HIGHLIGHT, alpha=0.45, lw=0)
    arrow(ax, M @ [1, 0], COLORS[2])
    arrow(ax, M @ [0, 1], COLORS[1])
    ax.set_title(title, pad=22)
    ax.set_xlim(-1.6, 1.8)
    ax.set_ylim(-1.3, 2.3)
    ax.set_aspect("equal")
    ax.set_xticks(range(-1, 2))
    ax.set_yticks(range(-1, 3))
    origin_axes(ax, negative_x=True, negative_y=True)
save(fig, __file__)

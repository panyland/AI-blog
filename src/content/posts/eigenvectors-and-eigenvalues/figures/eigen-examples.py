from plotstyle import plt, np, COLORS, HIGHLIGHT, save, origin_axes


def arrow(ax, end, color, lw=2.2, alpha=1.0):
    ax.annotate("", xy=end, xytext=(0, 0),
                arrowprops=dict(arrowstyle="-|>", color=color, lw=lw, mutation_scale=14, alpha=alpha))


s5 = np.sqrt(5)
# (title, matrix, eigenvectors, one ordinary vector that gets turned)
examples = [
    ("reflection across $y = x$", np.array([[0, 1], [1, 0]]), [(1, 1), (1, -1)], (1, 0)),
    ("projection onto $(2, 1)$", np.array([[4, 2], [2, 1]]) / 5, [(2, 1), (-1, 2)], (0, 1)),
    ("shear", np.array([[1, 1], [0, 1]]), [(1, 0)], (0, 1)),
    ("rotation by 90°", np.array([[0, -1], [1, 0]]), [], (1, 0)),
]

fig, axes = plt.subplots(1, 4, figsize=(13, 3.7))
for ax, (title, M, eig, other) in zip(axes, examples):
    for d in eig:
        d = np.array(d) / np.linalg.norm(d)
        ax.plot([-3 * d[0], 3 * d[0]], [-3 * d[1], 3 * d[1]], color=HIGHLIGHT, lw=6, zorder=0, alpha=0.7)
        arrow(ax, d, COLORS[0], lw=1.4, alpha=0.35)
        if np.linalg.norm(M @ d) > 1e-9:
            arrow(ax, M @ d, COLORS[2])
        else:
            ax.plot(0, 0, "o", color=COLORS[2], ms=7, zorder=3)
    arrow(ax, other, COLORS[0], lw=1.4, alpha=0.35)
    arrow(ax, M @ np.array(other), COLORS[1])
    ax.set_title(title, pad=22)
    ax.set_xlim(-1.4, 1.6)
    ax.set_ylim(-1.4, 1.6)
    ax.set_aspect("equal")
    ax.set_xticks(range(-1, 2))
    ax.set_yticks(range(-1, 2))
    origin_axes(ax, negative_x=True, negative_y=True)
save(fig, __file__)

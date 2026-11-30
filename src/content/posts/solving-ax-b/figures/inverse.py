from plotstyle import plt, np, COLORS, save, origin_axes


def arrow(ax, end, color, lw=2.5):
    ax.annotate("", xy=end, xytext=(0, 0), arrowprops=dict(arrowstyle="-|>", color=color, lw=lw, mutation_scale=18))


def grid(ax, M):
    for k in range(-6, 7):
        for p, q in (((k, -6), (k, 6)), ((-6, k), (6, k))):
            p, q = M @ np.array(p), M @ np.array(q)
            ax.plot([p[0], q[0]], [p[1], q[1]], color="#c9d1c3", lw=0.9, zorder=0)


A = np.array([[2, -1], [1, 1]])
fig, axes = plt.subplots(1, 2, figsize=(10, 4.4))
for ax, M, v, label, pos in (
    (axes[0], np.eye(2), (1, 2), "$\\mathbf{x} = (1, 2)$", (1.1, 2.0)),
    (axes[1], A, (0, 3), "$\\mathbf{b} = (0, 3)$", (0.15, 3.1)),
):
    ax.grid(False)
    grid(ax, M)
    arrow(ax, v, COLORS[0])
    ax.text(*pos, label, fontsize=13, color=COLORS[0])
    ax.set_xlim(-2.6, 3.4)
    ax.set_ylim(-0.6, 3.6)
    ax.set_aspect("equal")
    ax.set_xticks(range(-2, 4))
    ax.set_yticks(range(0, 4))
    origin_axes(ax, negative_x=True)

fig.subplots_adjust(wspace=0.35)
fig.text(0.5, 0.66, "$A$", ha="center", fontsize=15, color=COLORS[2])
fig.text(0.5, 0.36, "$A^{-1}$", ha="center", fontsize=15, color=COLORS[1])
fig.patches.append(plt.matplotlib.patches.FancyArrowPatch((0.455, 0.62), (0.545, 0.62), transform=fig.transFigure,
                   arrowstyle="-|>", mutation_scale=18, color=COLORS[2], lw=2))
fig.patches.append(plt.matplotlib.patches.FancyArrowPatch((0.545, 0.46), (0.455, 0.46), transform=fig.transFigure,
                   arrowstyle="-|>", mutation_scale=18, color=COLORS[1], lw=2))
save(fig, __file__)

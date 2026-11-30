from plotstyle import plt, np, COLORS, save, origin_axes


def arrow(ax, end, color, start=(0, 0), lw=2.5):
    ax.annotate("", xy=end, xytext=start, arrowprops=dict(arrowstyle="-|>", color=color, lw=lw, mutation_scale=18))


def grid(ax, A):
    for k in range(-6, 7):
        for p, q in (((k, -6), (k, 6)), ((-6, k), (6, k))):
            p, q = A @ np.array(p), A @ np.array(q)
            ax.plot([p[0], q[0]], [p[1], q[1]], color="#c9d1c3", lw=0.9, zorder=0)


A = np.array([[2, -1], [1, 1]])
I = np.eye(2)

fig, axes = plt.subplots(1, 2, figsize=(10, 4.6))
for ax, M, title in ((axes[0], I, "before"), (axes[1], A, "after multiplying by $A$")):
    ax.grid(False)
    grid(ax, M)
    e1, e2, x = M @ [1, 0], M @ [0, 1], M @ [1, 2]
    arrow(ax, x, COLORS[0], lw=2)
    arrow(ax, e1, COLORS[2])
    arrow(ax, e2, COLORS[1])
    ax.set_title(title, pad=22)
    ax.set_xlim(-2.6, 3.4)
    ax.set_ylim(-0.6, 3.6)
    ax.set_aspect("equal")
    ax.set_xticks(range(-2, 4))
    ax.set_yticks(range(0, 4))
    origin_axes(ax, negative_x=True)

axes[0].text(1.15, 0.15, "$(1, 0)$", fontsize=13, color=COLORS[2])
axes[0].text(-0.95, 1.0, "$(0, 1)$", fontsize=13, color=COLORS[1])
axes[0].text(1.1, 2.0, "$\\mathbf{x} = (1, 2)$", fontsize=13, color=COLORS[0])
axes[1].text(2.05, 0.6, "$(2, 1)$", fontsize=13, color=COLORS[2])
axes[1].text(-2.2, 1.15, "$(-1, 1)$", fontsize=13, color=COLORS[1])
axes[1].text(0.15, 3.1, "$A\\mathbf{x} = (0, 3)$", fontsize=13, color=COLORS[0])
save(fig, __file__)

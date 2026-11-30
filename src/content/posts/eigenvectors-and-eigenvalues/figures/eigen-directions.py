from plotstyle import plt, np, COLORS, HIGHLIGHT, save, origin_axes


def arrow(ax, end, color, lw=2.5, alpha=1.0, ls="-"):
    ax.annotate("", xy=end, xytext=(0, 0),
                arrowprops=dict(arrowstyle="-|>", color=color, lw=lw, mutation_scale=16, alpha=alpha, ls=ls))


A = np.array([[2, 1], [1, 2]])
fig, ax = plt.subplots(figsize=(6, 5.4))
for d in ((1, 1), (1, -1)):
    ax.plot([-4 * d[0], 4 * d[0]], [-4 * d[1], 4 * d[1]], color=HIGHLIGHT, lw=6, zorder=0, alpha=0.7)

pairs = [((1, 1), COLORS[2], "$(1, 1) \\to (3, 3)$", (2.0, 3.2)),
         ((1, -1), COLORS[4], "$(1, -1) \\to (1, -1)$", (1.15, -1.45)),
         ((1, 0), COLORS[1], "$(1, 0) \\to (2, 1)$", (2.1, 0.55))]
for v, color, label, pos in pairs:
    arrow(ax, A @ v, color)
    arrow(ax, v, color, lw=1.6, alpha=0.45)
    ax.text(*pos, label, fontsize=12, color=color)
ax.set_xlim(-1.2, 3.8)
ax.set_ylim(-1.8, 3.6)
ax.set_aspect("equal")
ax.set_xticks(range(-1, 4))
ax.set_yticks(range(-1, 4))
origin_axes(ax, negative_x=True, negative_y=True)
save(fig, __file__)

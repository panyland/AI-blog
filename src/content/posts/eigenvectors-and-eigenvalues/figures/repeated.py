from plotstyle import plt, np, COLORS, HIGHLIGHT, save, origin_axes

A = np.array([[2, 1], [1, 2]])
fig, ax = plt.subplots(figsize=(5, 4.4))
ax.plot([0, 1.6], [0, 1.6], color=HIGHLIGHT, lw=6, zorder=0, alpha=0.7)
v = np.array([1.0, 0.0])
for k in range(5):
    u = v / np.linalg.norm(v)
    ax.annotate("", xy=u, xytext=(0, 0), arrowprops=dict(arrowstyle="-|>", color=COLORS[1], lw=2,
                mutation_scale=14, alpha=0.35 + 0.16 * k))
    if k < 3:
        offset = [(0.06, 0.0), (0.06, -0.02), (0.08, -0.06)][k]
        ax.text(*(u + offset), ["$\\mathbf{x}$", "$A\\mathbf{x}$", "$A^2\\mathbf{x}$"][k], fontsize=12, color=COLORS[1])
    v = A @ v
ax.set_xlim(-0.2, 1.5)
ax.set_ylim(-0.2, 1.3)
ax.set_aspect("equal")
ax.set_xticks([0, 0.5, 1])
ax.set_yticks([0, 0.5, 1])
origin_axes(ax)
ax.text(0.78, 1.05, "$(1, 1)$ direction", fontsize=11, color=COLORS[0])
save(fig, __file__)

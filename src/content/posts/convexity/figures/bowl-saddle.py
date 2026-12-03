from plotstyle import plt, np, COLORS, MUTED, save

x, y = np.meshgrid(np.linspace(-2, 2, 300), np.linspace(-2, 2, 300))
fig, axes = plt.subplots(1, 2, figsize=(9, 4.4))
cases = [
    (x**2 + x * y + y**2, [0.25, 0.75, 1.5, 2.5, 3.5], "bowl: $x^2 + xy + y^2$", (3, 1)),
    (x**2 + 3 * x * y + y**2, [-3, -1.5, -0.5, 0.5, 1.5, 3], "saddle: $x^2 + 3xy + y^2$", (5, -1)),
]
u1, u2 = np.array([1, 1]) / np.sqrt(2), np.array([1, -1]) / np.sqrt(2)
for ax, (z, levels, title, (l1, l2)) in zip(axes, cases):
    ax.contour(x, y, z, levels=levels, colors=MUTED, linewidths=0.9, negative_linestyles="solid")
    for u, lam in ((u1, l1), (u2, l2)):
        c = COLORS[2] if lam > 0 else COLORS[1]
        ax.annotate("", xy=1.5 * u, xytext=(0, 0), arrowprops=dict(arrowstyle="-|>", color=c, lw=2.2, mutation_scale=16))
        ax.text(*(1.62 * u + np.array([0.05, 0.12 if u[1] > 0 else -0.25])), f"$\\lambda = {lam}$", color=c, fontsize=12,
                bbox=dict(facecolor="white", edgecolor="none", pad=1))
    ax.plot(0, 0, "o", color=COLORS[0], ms=5, zorder=5)
    ax.set_title(title, fontsize=12)
    ax.set_xlim(-2, 2)
    ax.set_ylim(-2, 2)
    ax.set_aspect("equal")
    ax.set_xlabel("$x$")
axes[0].set_ylabel("$y$")
save(fig, __file__)

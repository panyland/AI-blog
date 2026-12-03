from plotstyle import plt, np, COLORS, HIGHLIGHT, save

fig = plt.figure(figsize=(10, 4.6))
x, y = np.meshgrid(np.linspace(-1.5, 1.5, 40), np.linspace(-1.5, 1.5, 40))
cases = [
    (lambda x, y: x**2 + x * y + y**2, "bowl: $x^2 + xy + y^2$", (3, 1)),
    (lambda x, y: x**2 + 3 * x * y + y**2, "saddle: $x^2 + 3xy + y^2$", (5, -1)),
]
t = np.linspace(-1.5, 1.5, 100)
for i, (f, title, lams) in enumerate(cases):
    ax = fig.add_subplot(1, 2, i + 1, projection="3d", computed_zorder=False)
    z = f(x, y)
    ax.plot_surface(x, y, z, color=HIGHLIGHT, alpha=0.3, linewidth=0, zorder=0)
    ax.plot_wireframe(x, y, z, rstride=5, cstride=5, color="#c9b56a", lw=0.5, zorder=1)
    # Curves along the eigenvectors (1, 1) and (1, -1), at distance s from the origin.
    for (dx, dy), lam in zip(((1, 1), (1, -1)), lams):
        px, py = t * dx / np.sqrt(2), t * dy / np.sqrt(2)
        c = COLORS[1] if lam < 0 else (COLORS[2] if dy > 0 else COLORS[4])
        ax.plot(px, py, f(px, py), color=c, lw=3, zorder=3, label=f"along $({dx}, {dy})$: $\\lambda = {lam}$")
    ax.plot([0], [0], [0], "o", color=COLORS[0], ms=6, zorder=4)
    ax.set_title(title, fontsize=12)
    ax.legend(loc="upper left", fontsize=10, frameon=False)
    ax.set_xlabel("$x$")
    ax.set_ylabel("$y$")
    ax.set_zlabel("$f$")
    ax.view_init(elev=24, azim=-82)
    ax.set_xticks([-1, 0, 1])
    ax.set_yticks([-1, 0, 1])
save(fig, __file__)

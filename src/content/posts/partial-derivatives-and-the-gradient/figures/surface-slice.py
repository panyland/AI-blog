from plotstyle import plt, np, COLORS, HIGHLIGHT, save

fig = plt.figure(figsize=(6.5, 5))
ax = fig.add_subplot(projection="3d", computed_zorder=False)
x, y = np.meshgrid(np.linspace(-2, 2, 40), np.linspace(-2, 2, 40))
z = x**2 + 3 * y**2
ax.plot_surface(x, y, z, color=HIGHLIGHT, alpha=0.35, linewidth=0, zorder=0)
ax.plot_wireframe(x, y, z, rstride=5, cstride=5, color="#c9b56a", lw=0.5, zorder=1)
t = np.linspace(-2, 2, 100)
ax.plot(t, np.ones_like(t), t**2 + 3, color=COLORS[2], lw=3, zorder=3)
ax.plot([1], [1], [4], "o", color=COLORS[1], ms=7, zorder=4)
# The tangent along x at (1, 1): slope 2.
s = np.linspace(-0.9, 0.9, 2)
ax.plot(1 + s, np.ones_like(s), 4 + 2 * s, color=COLORS[1], lw=2, zorder=4)
ax.text(1.2, 1.0, 5.6, "slope 2", color=COLORS[1], fontsize=12)
ax.text(-2.2, 1.0, 8.8, "$y = 1$ held fixed", color=COLORS[2], fontsize=12)
ax.set_xlabel("$x$")
ax.set_ylabel("$y$")
ax.set_zlabel("$f$")
ax.view_init(elev=24, azim=-58)
ax.set_xticks([-2, 0, 2])
ax.set_yticks([-2, 0, 2])
ax.set_zticks([0, 5, 10, 15])
save(fig, __file__)

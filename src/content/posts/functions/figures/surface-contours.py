from plotstyle import plt, np, COLORS, HIGHLIGHT, MUTED, save

# The bowl f(x, y) = x^2 + 3y^2 drawn twice: as a surface, and from above as contour lines.
levels = [1, 2, 6, 8]
fig = plt.figure(figsize=(11, 4.6))

ax = fig.add_subplot(1, 2, 1, projection="3d", computed_zorder=False)
x, y = np.meshgrid(np.linspace(-2, 2, 40), np.linspace(-1.6, 1.6, 40))
z = x**2 + 3 * y**2
ax.plot_surface(x, y, z, color=HIGHLIGHT, alpha=0.35, linewidth=0, zorder=0)
ax.plot_wireframe(x, y, z, rstride=5, cstride=5, color="#c9b56a", lw=0.5, zorder=1)
# The level f = 4 drawn on the surface, at its height.
t = np.linspace(0, 2 * np.pi, 200)
ax.plot(2 * np.cos(t), 2 / np.sqrt(3) * np.sin(t), np.full_like(t, 4.0), color=COLORS[0], lw=2.5, zorder=3)
ax.plot([1], [1], [4], "o", color=COLORS[1], ms=7, zorder=4)
ax.text(1.1, 1.1, 5.4, "$f(1, 1) = 4$", color=COLORS[1], fontsize=12)
ax.set_xlabel("$x$")
ax.set_ylabel("$y$")
ax.set_zlabel("$f$")
ax.view_init(elev=24, azim=-58)
ax.set_xticks([-2, 0, 2])
ax.set_yticks([-1, 0, 1])
ax.set_zticks([0, 5, 10])

ax2 = fig.add_subplot(1, 2, 2)
x2, y2 = np.meshgrid(np.linspace(-3, 3, 300), np.linspace(-1.9, 1.9, 300))
z2 = x2**2 + 3 * y2**2
cs = ax2.contour(x2, y2, z2, levels=levels, colors=MUTED, linewidths=0.9)
ax2.clabel(cs, fontsize=9, fmt="%g")
c4 = ax2.contour(x2, y2, z2, levels=[4], colors=COLORS[0], linewidths=2.5)
ax2.clabel(c4, fontsize=11, fmt="$f = 4$", manual=[(-1.6, -0.7)])
ax2.plot(1, 1, "o", color=COLORS[1], ms=7, zorder=5)
ax2.text(1.12, 1.12, "$(1, 1)$", color=COLORS[1], fontsize=12)
ax2.set_xlim(-3, 3)
ax2.set_ylim(-1.9, 1.9)
ax2.set_aspect("equal")
ax2.set_xlabel("$x$")
ax2.set_ylabel("$y$")

fig.tight_layout(rect=(0, 0, 1, 0.93))
fig.text(0.25, 0.95, "as a surface", ha="center", fontsize=13)
fig.text(0.74, 0.95, "from above, as contour lines", ha="center", fontsize=13)
save(fig, __file__)

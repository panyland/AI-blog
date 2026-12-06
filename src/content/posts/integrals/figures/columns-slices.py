from plotstyle import plt, np, COLORS, HIGHLIGHT, save

fig = plt.figure(figsize=(11, 4.8))

# Left: columns under the surface f = x + y, each as tall as f at its corner nearest the origin.
ax = fig.add_subplot(1, 2, 1, projection="3d")
n = 5
w = 1 / n
xs, ys = np.meshgrid(np.arange(n) * w, np.arange(n) * w)
xs, ys = xs.ravel(), ys.ravel()
ax.bar3d(xs, ys, 0 * xs, w, w, xs + ys, color=HIGHLIGHT, alpha=0.55, edgecolor="#c9a21f", linewidth=0.5, shade=False)
gx, gy = np.meshgrid(np.linspace(0, 1, 20), np.linspace(0, 1, 20))
ax.plot_wireframe(gx, gy, gx + gy, rstride=3, cstride=3, color=COLORS[2], lw=0.8)
ax.set_title("columns under the surface", pad=4)

# Right: one slice at fixed y, whose area is A(y) = 1/2 + y.
ax2 = fig.add_subplot(1, 2, 2, projection="3d")
ax2.plot_wireframe(gx, gy, gx + gy, rstride=3, cstride=3, color=COLORS[2], lw=0.8)
y0 = 0.6
t = np.linspace(0, 1, 50)
verts = [list(zip(t, np.full_like(t, y0), t + y0)) + [(1, y0, 0), (0, y0, 0)]]
from mpl_toolkits.mplot3d.art3d import Poly3DCollection  # noqa: E402

ax2.add_collection3d(Poly3DCollection(verts, color=COLORS[1], alpha=0.45))
ax2.text(0.15, y0, 1.75, "slice at $y = 0.6$", color=COLORS[1], fontsize=12)
ax2.set_title("one slice at a fixed $y$", pad=4)

for a in (ax, ax2):
    a.set_xlim(0, 1)
    a.set_ylim(0, 1)
    a.set_zlim(0, 2)
    a.set_xlabel("$x$")
    a.set_ylabel("$y$")
    a.set_xticks([0, 0.5, 1])
    a.set_yticks([0, 0.5, 1])
    a.set_zticks([0, 1, 2])
    a.view_init(elev=22, azim=-60)
save(fig, __file__)

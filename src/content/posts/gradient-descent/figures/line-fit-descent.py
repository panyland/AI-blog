from plotstyle import plt, np, COLORS, HIGHLIGHT, save

A = np.array([[1, 0], [1, 1], [1, 2], [1, 3]], float)
b = np.array([1, 2, 2, 4.0])
loss = lambda th: np.sum((A @ th - b) ** 2)


def run(eta, n):
    th, out = np.zeros(2), []
    for _ in range(n + 1):
        out.append(th.copy())
        th = th - eta * 2 * A.T @ (A @ th - b)
    return np.array(out)


fig = plt.figure(figsize=(10, 4.4))
ax = fig.add_subplot(1, 2, 1, projection="3d", computed_zorder=False)
c, m = np.meshgrid(np.linspace(-0.3, 1.9, 40), np.linspace(-0.3, 2.1, 40))
z = np.vectorize(lambda c, m: loss(np.array([c, m])))(c, m)
ax.plot_surface(c, m, z, color=HIGHLIGHT, alpha=0.3, linewidth=0, zorder=0)
ax.plot_wireframe(c, m, z, rstride=5, cstride=5, color="#c9b56a", lw=0.5, zorder=1)
path = run(0.05, 30)
pz = [loss(p) for p in path]
ax.plot(path[:, 0], path[:, 1], pz, "-o", color=COLORS[1], lw=1.6, ms=3.5, zorder=3)
ax.plot([0.9], [0.9], [0.7], "o", color=COLORS[0], ms=6, zorder=4)
ax.set_xlabel("$c$")
ax.set_ylabel("$m$")
ax.set_zlabel("$f$")
ax.view_init(elev=30, azim=-62)
ax.set_title("steps with η = 0.05", fontsize=12)

fig.subplots_adjust(wspace=0.45)
ax2 = fig.add_subplot(1, 2, 2)
for eta, col in ((0.01, COLORS[2]), (0.05, COLORS[1]), (0.06, COLORS[0])):
    p = run(eta, 100)
    ax2.plot([loss(t) - 0.7 for t in p], color=col, lw=2, label=f"η = {eta}")
ax2.set_yscale("log")
ax2.set_ylim(1e-6, 1e3)
ax2.set_xlabel("step")
ax2.set_ylabel("$f - 0.70$ (distance above the minimum)")
ax2.legend(frameon=False)
save(fig, __file__)

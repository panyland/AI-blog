from plotstyle import plt, np, COLORS, save

RED, BLUE = COLORS[1], COLORS[2]
r = np.random.default_rng(0)
n = 60
ang = r.uniform(0, 2 * np.pi, 2 * n)
rad = np.r_[r.uniform(0, 0.9, n), r.uniform(1.4, 2.0, n)]
x1, x2 = rad * np.cos(ang), rad * np.sin(ang)
col = [BLUE] * n + [RED] * n
z = x1 ** 2 + x2 ** 2

fig = plt.figure(figsize=(8.6, 3.9))
ax = fig.add_subplot(1, 2, 1)
ax.scatter(x1, x2, c=col, s=18, edgecolors="white", linewidths=0.5)
t = np.linspace(0, 2 * np.pi, 200)
ax.plot(1.15 * np.cos(t), 1.15 * np.sin(t), color=COLORS[0], lw=1.4, ls="--")
ax.set_aspect("equal")
ax.set_xlim(-2.2, 2.2); ax.set_ylim(-2.2, 2.2)
ax.set_xlabel(r"$x_1$"); ax.set_ylabel(r"$x_2$")
ax.set_title("no line separates the classes", fontsize=11)

ax3 = fig.add_subplot(1, 2, 2, projection="3d")
ax3.scatter(x1, x2, z, c=col, s=16, depthshade=False, edgecolors="white", linewidths=0.4)
g = np.linspace(-2.1, 2.1, 2)
G1, G2 = np.meshgrid(g, g)
ax3.plot_surface(G1, G2, np.full_like(G1, 1.15 ** 2), color="#f4c430", alpha=0.35, edgecolor="none")
ax3.set_xlabel(r"$x_1$"); ax3.set_ylabel(r"$x_2$"); ax3.set_zlabel(r"$x_1^2 + x_2^2$")
ax3.set_xticks([-2, 0, 2]); ax3.set_yticks([-2, 0, 2]); ax3.set_zticks([0, 2, 4])
ax3.view_init(elev=14, azim=-58)
ax3.set_title("a flat plane separates them", fontsize=11)
save(fig, __file__)

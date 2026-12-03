from plotstyle import plt, np, COLORS, MUTED, save

x, y = np.meshgrid(np.linspace(-1.9, 1.9, 400), np.linspace(-1.3, 1.3, 300))
f = lambda x, y: (x**2 - 1) ** 2 + y**2 + 0.3 * x + 0.5
z = f(x, y)
fig, ax = plt.subplots(figsize=(7, 4.8))
ax.contour(x, y, z, levels=[0.3, 0.55, 0.95, 1.25, 1.51, 2, 2.8, 3.8], colors=MUTED, linewidths=0.9)
# Flat points along y = 0: roots of 4x(x^2 - 1) + 0.3.
xs = sorted(np.roots([4, 0, -4, 0.3]).real)
labels = ["global minimum", "saddle", "local minimum"]
colors = [COLORS[1], COLORS[2], COLORS[3]]
for p, lab, c in zip(xs, labels, colors):
    ax.plot(p, 0, "o", color=c, ms=8, zorder=5)
    ax.text(p, -0.12, lab, color=c, ha="center", va="top", fontsize=12,
            bbox=dict(facecolor="white", edgecolor="none", pad=1))
ax.set_xlim(-1.9, 1.9)
ax.set_ylim(-1.3, 1.3)
ax.set_aspect("equal")
ax.set_xlabel(r"$\theta_1$")
ax.set_ylabel(r"$\theta_2$")
save(fig, __file__)

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from plotstyle import plt, np, COLORS, MUTED, save
from _linedata import best, loss_grid, sgd

c, m = np.meshgrid(np.linspace(best[0] - 0.45, best[0] + 0.45, 200), np.linspace(best[1] - 0.35, best[1] + 0.35, 200))
z = loss_grid(c, m)
fig, axes = plt.subplots(1, 3, figsize=(10, 3.4), sharey=True)
cases = [(0.25, 10, "η = 0.25, batch of 10"), (0.05, 10, "η = 0.05, batch of 10"), (0.25, 100, "η = 0.25, batch of 100")]
for ax, (eta, b, title) in zip(axes, cases):
    ax.contour(c, m, z, levels=8, colors=MUTED, linewidths=0.7)
    path = sgd(best, eta, b, 1500)[500:]
    ax.plot(path[:, 0], path[:, 1], "o", color=COLORS[1], ms=2, alpha=0.4)
    ax.plot(*best, "o", color=COLORS[0], ms=6, zorder=5)
    ax.set_title(title, fontsize=12)
    ax.set_aspect("equal")
    ax.set_xlim(best[0] - 0.45, best[0] + 0.45)
    ax.set_ylim(best[1] - 0.35, best[1] + 0.35)
    ax.set_xlabel("$c$")
axes[0].set_ylabel("$m$")
save(fig, __file__)

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from plotstyle import plt, np, COLORS, MUTED, save
from _linedata import A, y, n, best, grad, loss_grid

p0 = np.array([-1.0, 2.0])
full = grad(p0)
rng = np.random.default_rng(3)
c, m = np.meshgrid(np.linspace(-1.6, 2.2, 200), np.linspace(-0.4, 2.6, 200))
z = loss_grid(c, m)
fig, axes = plt.subplots(1, 3, figsize=(10, 3.6), sharey=True)
scale = 0.35
for ax, b in zip(axes, (1, 10, 100)):
    ax.contour(c, m, z, levels=[0.3, 0.6, 1.2, 2, 3, 4.5], colors=MUTED, linewidths=0.8)
    for _ in range(40):
        g = grad(p0, rng.choice(n, b, replace=False))
        ax.annotate("", xy=p0 - scale * g, xytext=p0, arrowprops=dict(arrowstyle="-|>", color=COLORS[1], alpha=0.35, lw=1.2, mutation_scale=9))
    ax.annotate("", xy=p0 - scale * full, xytext=p0, arrowprops=dict(arrowstyle="-|>", color=COLORS[2], lw=2.6, mutation_scale=15))
    ax.plot(*p0, "o", color=COLORS[0], ms=5, zorder=5)
    ax.plot(*best, "o", color=COLORS[0], ms=4)
    ax.set_title(f"batch of {b}", fontsize=12)
    ax.set_aspect("equal")
    ax.set_xlim(-1.6, 2.2)
    ax.set_ylim(-0.4, 2.6)
    ax.set_xlabel("$c$")
axes[0].set_ylabel("$m$")
save(fig, __file__)

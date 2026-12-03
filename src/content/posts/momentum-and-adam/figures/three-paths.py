import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from plotstyle import plt, np, COLORS, MUTED, save
from _valley import K, gd, momentum, adam

x, y = np.meshgrid(np.linspace(-3.3, 1.3, 300), np.linspace(-0.85, 0.85, 200))
fig, axes = plt.subplots(3, 1, figsize=(8, 6.6), sharex=True)
runs = [(gd(n=30), COLORS[2], "gradient descent, η = 0.038"), (momentum(n=30), COLORS[3], "momentum, η = 0.03, β = 0.8"), (adam(n=30), COLORS[1], "Adam, η = 0.3")]
for ax, (path, col, title) in zip(axes, runs):
    ax.contour(x, y, x**2 + K * y**2, levels=[0.1, 0.5, 1.5, 3, 6, 10], colors=MUTED, linewidths=0.8)
    ax.plot(path[:, 0], path[:, 1], "-o", color=col, lw=1.5, ms=3.5)
    ax.plot(0, 0, "o", color=COLORS[0], ms=5)
    ax.set_title(title, fontsize=12, loc="left")
    ax.set_aspect("equal")
    ax.set_ylim(-0.85, 0.85)
    ax.set_ylabel("$y$")
axes[-1].set_xlim(-3.3, 1.3)
axes[-1].set_xlabel("$x$")
save(fig, __file__)

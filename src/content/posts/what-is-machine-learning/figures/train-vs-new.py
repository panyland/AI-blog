import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from plotstyle import plt, np, COLORS, MUTED, save
from _data import t, y, train, test, line, wiggly, mse

g = np.linspace(-1, 2, 600)
fig, axes = plt.subplots(1, 2, figsize=(10, 3.8), sharey=True)
for ax, (fit, name) in zip(axes, [(line, "a straight line"), (wiggly, "a curve through every point")]):
    ax.plot(t[test][::4], y[test][::4], "o", color=MUTED, ms=2.5, alpha=0.35, label="new points")
    ax.plot(g, fit(g), color=COLORS[1], lw=2.2)
    ax.plot(t[train], y[train], "o", color=COLORS[0], ms=7, zorder=5, label="training points")
    ax.set_title(f"{name}\ntraining error {mse(fit, train):.2f}, error on new points {mse(fit, test):.2f}", fontsize=12)
    ax.set_xlim(-1.05, 2.05)
    ax.set_ylim(-1.6, 4.2)
    ax.set_xlabel("$t$")
axes[0].set_ylabel("$y$")
axes[0].legend(loc="upper left", fontsize=10)
save(fig, __file__)

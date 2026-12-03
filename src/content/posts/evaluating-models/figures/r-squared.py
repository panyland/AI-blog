import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from plotstyle import plt, np, COLORS, INK, MUTED, save

# 8 points, the flat line at their mean (left) and the least-squares line (right). Each residual is drawn as a square
# on its vertical miss, so the total shaded area is the sum of squared errors.
rng = np.random.default_rng(4)
x = np.arange(1, 9, dtype=float)
y = 1.5 + 0.75 * x + rng.normal(0, 0.8, 8)
m, c = np.polyfit(x, y, 1)
ybar = y.mean()
sst = np.sum((y - ybar) ** 2)
sse = np.sum((y - (c + m * x)) ** 2)
print("ybar", ybar.round(2), "line", c.round(2), m.round(2), "SST", sst.round(2), "SSE", sse.round(2), "R2", (1 - sse / sst).round(3))

fig, axes = plt.subplots(1, 2, figsize=(9, 4.6))
for ax, (pred, color, title) in zip(axes, [(np.full(8, ybar), COLORS[2], f"the mean: total {sst:.1f}"),
                                          (c + m * x, COLORS[1], f"the model: left over {sse:.1f}")]):
    for xi, yi, pi in zip(x, y, pred):
        r = yi - pi
        ax.add_patch(plt.Rectangle((xi, min(yi, pi)), abs(r), abs(r), fc=color, alpha=0.22, ec=color, lw=0.8))
        ax.plot([xi, xi], [yi, pi], color=color, lw=1.4)
    xs = np.array([0, 10])
    ax.plot(xs, np.full(2, ybar) if pred[0] == pred[1] else c + m * xs, color=color, lw=2)
    ax.plot(x, y, "o", color=INK, ms=6, zorder=5)
    ax.set_title(title, fontsize=12)
    ax.set_xlim(0, 10.5)
    ax.set_ylim(0, 10.5)
    ax.set_aspect("equal")
    ax.set_xlabel("$x$")
axes[0].set_ylabel("$y$")
fig.tight_layout()
save(fig, __file__)

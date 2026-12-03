import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from plotstyle import plt, np, COLORS, MUTED, save
from _spam import links, spam, X, fit, sigmoid

w1 = fit(X[:, :2], spam)
line = np.linalg.lstsq(X[:, :2], spam, rcond=None)[0]
jitter = np.random.default_rng(0).uniform(-0.03, 0.03, len(spam))
g = np.linspace(-0.5, 12, 300)

fig, axes = plt.subplots(1, 2, figsize=(10, 3.6), sharey=True)
for ax, title in zip(axes, ["straight line", "sigmoid of a straight line"]):
    ax.axhspan(0, 1, color="#f4c430", alpha=0.12, lw=0)
    ax.plot(links + jitter * 4, spam + jitter, "o", color=MUTED, ms=5, alpha=0.6)
    ax.set_title(title, fontsize=12)
    ax.set_xlabel("number of links")
    ax.set_xlim(-0.5, 12)
    ax.set_ylim(-0.45, 1.45)
    ax.set_yticks([0, 0.5, 1])
axes[0].plot(g, line[0] + line[1] * g, color=COLORS[1])
axes[1].plot(g, sigmoid(w1[0] + w1[1] * g), color=COLORS[2])
axes[1].axhline(0.5, color=MUTED, lw=0.8, ls="--")
axes[1].axvline(-w1[0] / w1[1], color=MUTED, lw=0.8, ls="--")
axes[0].set_ylabel("spam (1) or not (0)")
print("line", line, "at 12 links", line[0] + 12 * line[1], "boundary", -w1[0] / w1[1])
save(fig, __file__)

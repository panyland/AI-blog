import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from plotstyle import plt, np, COLORS, HIGHLIGHT, INK, MUTED, save

# Two weights w1, w2. The squared error is a bowl with its minimum at the unpenalized fit (the red dot) and elliptical
# contours. A penalty keeps the weights inside a region: a circle for ridge, a diamond for lasso. The penalized fit is
# where the smallest contour touches the region (the blue dot), found by searching the region's boundary.
c = np.array([1.6, 0.75])
A = np.array([[1.0, 0.45], [0.45, 0.6]])
loss = lambda W: np.einsum("...i,ij,...j->...", W - c, A, W - c)
s = np.linspace(0, 2 * np.pi, 4000)
regions = {"ridge: $w_1^2 + w_2^2 \\leq r^2$": np.c_[np.cos(s), np.sin(s)],
           "lasso: $|w_1| + |w_2| \\leq r$": np.c_[np.cos(s), np.sin(s)] / (np.abs(np.cos(s)) + np.abs(np.sin(s)))[:, None]}

g = np.linspace(-1.6, 2.8, 400)
G = np.stack(np.meshgrid(g, g), -1)
fig, axes = plt.subplots(1, 2, figsize=(8, 4))
for ax, (title, edge) in zip(axes, regions.items()):
    best = edge[np.argmin(loss(edge))]
    lb = loss(best)
    ax.contour(g, g, loss(G), levels=[lb * k for k in (0.25, 1, 2.2, 4)], colors=[MUTED, COLORS[1], MUTED, MUTED],
               linewidths=[1, 1.8, 1, 1])
    ax.fill(edge[:, 0], edge[:, 1], color=HIGHLIGHT, alpha=0.45, lw=0)
    ax.plot(edge[:, 0], edge[:, 1], color=INK, lw=1.2)
    ax.plot(*c, "o", color=COLORS[1], ms=7)
    ax.plot(*best, "o", color=COLORS[2], ms=8, zorder=5)
    ax.axhline(0, color=INK, lw=0.8)
    ax.axvline(0, color=INK, lw=0.8)
    ax.set_title(title, fontsize=12)
    ax.set_xlim(-1.6, 2.8)
    ax.set_ylim(-1.6, 2.8)
    ax.set_aspect("equal")
    ax.set_xticks([])
    ax.set_yticks([])
    ax.grid(False)
    for sp in ax.spines.values():
        sp.set_visible(False)
    ax.text(2.75, -0.08, "$w_1$", ha="right", va="top", fontsize=13)
    ax.text(0.08, 2.75, "$w_2$", ha="left", va="top", fontsize=13)
    print(title, best.round(3))
fig.tight_layout()
save(fig, __file__)

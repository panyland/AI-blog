import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from plotstyle import plt, np, COLORS, save  # noqa: E402
from matplotlib.colors import ListedColormap  # noqa: E402
from _data import X, y, X_test, y_test, grow, predict, accuracy  # noqa: E402

RED, BLUE = COLORS[1], COLORS[2]
gi, gd = np.meshgrid(np.linspace(15, 95, 400), np.linspace(0, 60, 300))
fig, axes = plt.subplots(1, 2, figsize=(8.4, 3.7), sharey=True)
for ax, depth, name in [(axes[0], 3, "depth 3"), (axes[1], 50, "fully grown")]:
    tree = grow(X, y, 0, depth)
    z = np.array([predict(tree, p) for p in np.c_[gi.ravel(), gd.ravel()]]).reshape(gi.shape)
    ax.contourf(gi, gd, z, levels=[-0.5, 0.5, 1.5], cmap=ListedColormap([BLUE, RED]), alpha=0.15)
    ax.contour(gi, gd, z, levels=[0.5], colors=COLORS[0], linewidths=1.2)
    ax.scatter(X[:, 0], X[:, 1], c=[RED if v else BLUE for v in y], s=16, edgecolors="white", linewidths=0.5, zorder=3)
    ax.set_title(f"{name}: training {accuracy(tree, X, y):.1%}, test {accuracy(tree, X_test, y_test):.1%}", fontsize=11)
    ax.set_xlabel("income (k€ per year)")
    ax.grid(False)
axes[0].set_ylabel("debt payments (% of income)")
save(fig, __file__)

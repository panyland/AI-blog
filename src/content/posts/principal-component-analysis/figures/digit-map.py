import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from plotstyle import plt, np, save  # noqa: E402
from _data import D, D_labels, pca  # noqa: E402

# Ten distinguishable colours; the digit itself is drawn as the marker, so the colour is only a help.
PAL = ["#0072B2", "#E69F00", "#009E73", "#CC79A7", "#56B4E9", "#D55E00", "#2b2e33", "#8c6d1f", "#7b5ea7", "#9a9a9a"]
mu, vals, vecs = pca(D)
Z = (D - mu) @ vecs[:, :2]
r = np.random.default_rng(0)
idx = r.permutation(len(D))[:700]
fig, ax = plt.subplots(figsize=(6.4, 5.2))
for i in idx:
    ax.text(Z[i, 0], Z[i, 1], str(D_labels[i]), color=PAL[D_labels[i]], fontsize=8.5, ha="center", va="center", fontweight="bold")
ax.set_xlim(Z[:, 0].min() - 2, Z[:, 0].max() + 2)
ax.set_ylim(Z[:, 1].min() - 2, Z[:, 1].max() + 2)
ax.set_xlabel("first principal component")
ax.set_ylabel("second principal component")
save(fig, __file__)

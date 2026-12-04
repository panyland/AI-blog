import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from plotstyle import plt, np, save  # noqa: E402
from _data import D, D_labels, pca  # noqa: E402

mu, vals, vecs = pca(D)
i = int(np.flatnonzero(D_labels == 3)[5])
KS = [1, 2, 5, 10, 20, 64]
share = np.cumsum(vals) / vals.sum()
fig, axes = plt.subplots(1, len(KS), figsize=(9.2, 2.0))
for ax, k in zip(axes, KS):
    V = vecs[:, :k]
    rec = mu + (D[i] - mu) @ V @ V.T
    ax.imshow(rec.reshape(8, 8), cmap="gray_r", vmin=0, vmax=16, interpolation="nearest")
    ax.set_xticks([]); ax.set_yticks([]); ax.grid(False)
    for sp in ax.spines.values():
        sp.set_visible(False)
    ax.set_title(f"{k} component{'s' if k > 1 else ''}", fontsize=10)
    ax.set_xlabel(f"{share[k - 1]:.0%} of variance", fontsize=9, color="#5d6570")
save(fig, __file__)

"""Three rows of 16x16 images: training images, the results of removing all the predicted noise in one jump, and
the results of removing it step by step. Rows two and three start from the same eight pieces of pure noise and
use the best possible noise prediction of _diffusion.py (_export.py writes _samples.npz)."""
from pathlib import Path

from plotstyle import plt, np, save

S = np.load(Path(__file__).parent / "_samples.npz")
rows = [("training images", S["train"]), ("one jump", S["jump"]), ("step by step", S["stepwise"])]
fig, axes = plt.subplots(3, 8, figsize=(9.6, 4.1))
for r, (name, imgs) in enumerate(rows):
    for c in range(8):
        ax = axes[r, c]
        ax.imshow(np.clip((imgs[c].reshape(16, 16) + 1) / 2, 0, 1), cmap="Greys", vmin=0, vmax=1, interpolation="nearest")
        ax.set_xticks([])
        ax.set_yticks([])
        ax.grid(False)
        for s in ax.spines.values():
            s.set_visible(True)
            s.set_color("#2b2e33")
    axes[r, 0].set_ylabel(name, fontsize=11, rotation=0, ha="right", va="center", labelpad=10)
fig.tight_layout()
save(fig, __file__)

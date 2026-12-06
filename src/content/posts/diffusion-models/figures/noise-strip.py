"""A 16x16 blob image from the autoencoders note at six steps of the forward process."""
import sys
from pathlib import Path

from plotstyle import plt, np, save

sys.path.insert(0, str(Path(__file__).parent))
sys.path.insert(0, str(Path(__file__).parents[2] / "autoencoders" / "figures"))
from _blobs import render  # noqa: E402
from _diffusion import A, B  # noqa: E402

img = 2 * render(8.0, 4.2, 0.0) - 1  # pixel values from -1 (white) to 1 (black)
noise = np.random.default_rng(4).standard_normal(img.shape)
steps = [0, 50, 150, 300, 600, 1000]
fig, axes = plt.subplots(1, len(steps), figsize=(11, 2.5))
for ax, t in zip(axes, steps):
    a, b = A[t], B[t]
    x = a * img + b * noise
    ax.imshow(np.clip((x + 1) / 2, 0, 1), cmap="Greys", vmin=0, vmax=1, interpolation="nearest")
    ax.set_xticks([])
    ax.set_yticks([])
    for s in ax.spines.values():
        s.set_visible(True)
        s.set_color("#2b2e33")
    ax.set_title(f"step {t}", fontsize=12)
    ax.set_xlabel(f"signal {a:.2f}, noise {b:.2f}", fontsize=10)
fig.tight_layout()
save(fig, __file__)

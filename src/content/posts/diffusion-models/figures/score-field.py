"""The direction the best denoiser pushes a noisy point (minus the predicted noise), at a high and a low noise level."""
import sys
from pathlib import Path

from plotstyle import plt, np, save

sys.path.insert(0, str(Path(__file__).parent))
from _toy import a_b, denoise, sample_data  # noqa: E402

BLUE, GREY = "#0072b2", "#b8bec6"
cloud = sample_data(600, np.random.default_rng(1))
g = np.linspace(-2.2, 2.2, 19)
gx, gy = np.meshgrid(g, g)
pts = np.column_stack([gx.ravel(), gy.ravel()])
fig, axes = plt.subplots(1, 2, figsize=(10, 4.8))
for ax, t in zip(axes, [500, 40]):
    a, b = a_b(t)
    _, eps = denoise(pts, t)
    d = -eps
    d = d / np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-9)
    ax.scatter(a * cloud[:, 0], a * cloud[:, 1], s=4, color=GREY, zorder=1)
    ax.quiver(pts[:, 0], pts[:, 1], d[:, 0], d[:, 1], color=BLUE, angles="xy", scale_units="xy", scale=5.5, width=0.004, zorder=2)
    ax.set_xlim(-2.4, 2.4)
    ax.set_ylim(-2.4, 2.4)
    ax.set_aspect("equal")
    ax.set_title(f"step {t}, noise {b:.2f}", fontsize=12)
    ax.set_xticks([-2, 0, 2])
    ax.set_yticks([-2, 0, 2])
fig.tight_layout()
save(fig, __file__)

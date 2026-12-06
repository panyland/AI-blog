"""Noisy points and the best denoiser's guess of the clean point, at three noise levels."""
import sys
from pathlib import Path

from plotstyle import plt, np, save

sys.path.insert(0, str(Path(__file__).parent))
from _toy import CENTRES, a_b, denoise, sample_data  # noqa: E402

BLUE, ORANGE, GREY = "#0072b2", "#d55e00", "#b8bec6"
rng = np.random.default_rng(8)
cloud = sample_data(600, np.random.default_rng(1))
fig, axes = plt.subplots(1, 3, figsize=(11, 4))
for ax, t in zip(axes, [700, 250, 60]):
    a, b = a_b(t)
    x0 = sample_data(14, rng)
    xt = a * x0 + b * rng.standard_normal(x0.shape)
    guess, _ = denoise(xt, t)
    ax.scatter(cloud[:, 0], cloud[:, 1], s=4, color=GREY, zorder=1)
    for p, q in zip(xt, guess):
        ax.annotate("", xy=q, xytext=p, arrowprops=dict(arrowstyle="-|>", color=BLUE, lw=1.1, alpha=0.8, mutation_scale=10))
    ax.scatter(xt[:, 0], xt[:, 1], s=22, color=BLUE, zorder=3)
    ax.scatter(guess[:, 0], guess[:, 1], s=30, color=ORANGE, zorder=4, edgecolor="white", linewidth=0.6)
    ax.set_xlim(-2.6, 2.6)
    ax.set_ylim(-2.2, 2.2)
    ax.set_aspect("equal")
    ax.set_title(f"step {t}, noise {b:.2f}", fontsize=12)
    ax.set_xticks([-2, 0, 2])
    ax.set_yticks([-2, 0, 2])
axes[0].scatter([], [], s=22, color=BLUE, label="noisy point")
axes[0].scatter([], [], s=30, color=ORANGE, label="best guess of the clean point")
axes[0].scatter([], [], s=8, color=GREY, label="the data")
fig.legend(loc="lower center", ncol=3, frameon=False, fontsize=11)
fig.tight_layout(rect=(0, 0.08, 1, 1))
save(fig, __file__)

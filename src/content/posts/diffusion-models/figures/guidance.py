"""Samples generated with guidance towards the left arc, at three guidance strengths."""
import sys
from pathlib import Path

from plotstyle import plt, np, save

sys.path.insert(0, str(Path(__file__).parent))
from _toy import LEFT, RIGHT, denoise, dist_to_arc, sample  # noqa: E402

BLUE, ORANGE, GREY = "#0072b2", "#d55e00", "#b8bec6"


def guided(w):
    def eps_fn(x, t):
        e_u = denoise(x, t)[1]
        e_c = denoise(x, t, LEFT)[1]
        return e_u + w * (e_c - e_u)
    return eps_fn


fig, axes = plt.subplots(1, 3, figsize=(11, 3.9))
for ax, w in zip(axes, [0, 1, 4]):
    x, _ = sample(500, np.random.default_rng(30 + w), eps_fn=guided(w))
    left = dist_to_arc(x, LEFT) < dist_to_arc(x, RIGHT)
    ax.plot(LEFT[:, 0], LEFT[:, 1], color=GREY, lw=6, alpha=0.5, solid_capstyle="round", zorder=1)
    ax.plot(RIGHT[:, 0], RIGHT[:, 1], color=GREY, lw=6, alpha=0.5, solid_capstyle="round", zorder=1)
    ax.scatter(x[left, 0], x[left, 1], s=7, color=BLUE, zorder=2)
    ax.scatter(x[~left, 0], x[~left, 1], s=7, color=ORANGE, zorder=2)
    ax.set_xlim(-1.9, 1.9)
    ax.set_ylim(-1.6, 1.2)
    ax.set_aspect("equal")
    ax.set_title(f"$w = {w}$", fontsize=13)
    ax.set_xticks([-1, 0, 1])
    ax.set_yticks([-1, 0, 1])
fig.tight_layout()
save(fig, __file__)

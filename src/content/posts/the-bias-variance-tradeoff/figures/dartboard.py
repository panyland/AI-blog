import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from plotstyle import plt, np, COLORS, INK, MUTED, save

# Four dartboards: the bullseye is the true value, each dot is one model's prediction, trained on a different
# training set. Rows: low and high bias (offset of the cloud's centre); columns: low and high variance (its spread).
rng = np.random.default_rng(3)
cases = [("low bias, low variance", (0, 0), 0.12), ("low bias, high variance", (0, 0), 0.42),
         ("high bias, low variance", (0.55, 0.35), 0.12), ("high bias, high variance", (0.55, 0.35), 0.42)]
fig, axes = plt.subplots(2, 2, figsize=(6.4, 6.4))
for ax, (title, centre, sd) in zip(axes.flat, cases):
    for r, c in zip([1.0, 0.75, 0.5, 0.25], ["#f3f1ea", "#e8e4d8", "#f3f1ea", "#e8e4d8"]):
        ax.add_patch(plt.Circle((0, 0), r, facecolor=c, edgecolor=MUTED, lw=0.8))
    ax.add_patch(plt.Circle((0, 0), 0.07, color=INK))
    pts = rng.normal(centre, sd, (25, 2))
    ax.scatter(pts[:, 0], pts[:, 1], s=26, color=COLORS[1], edgecolor="white", linewidth=0.6, zorder=3)
    m = pts.mean(0)
    ax.scatter(*m, s=110, marker="x", color=COLORS[2], linewidth=2.5, zorder=4)
    ax.set_title(title, fontsize=12)
    ax.set_xlim(-1.15, 1.15)
    ax.set_ylim(-1.15, 1.15)
    ax.set_aspect("equal")
    ax.axis("off")
fig.tight_layout()
save(fig, __file__)

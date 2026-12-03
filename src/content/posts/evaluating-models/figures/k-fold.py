import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from plotstyle import plt, INK, MUTED, HIGHLIGHT, save
from matplotlib.patches import FancyBboxPatch

# 5-fold cross-validation: the data split into 5 parts; in each round one part validates and the other four train.
K = 5
fig, ax = plt.subplots(figsize=(9, 3.2))
ax.set_xlim(-14, 112)
ax.set_ylim(-0.6, K + 0.2)
ax.axis("off")
for r in range(K):
    yb = K - 1 - r
    ax.text(-2, yb + 0.4, f"round {r + 1}", ha="right", va="center", fontsize=11, color=INK)
    for k in range(K):
        val = k == r
        ax.add_patch(FancyBboxPatch((k * 20 + 0.5, yb + 0.05), 19, 0.7, boxstyle="round,pad=0,rounding_size=0.15",
                                    fc=HIGHLIGHT if val else "white", ec=INK, lw=1.2))
        if val:
            ax.text(k * 20 + 10, yb + 0.4, "validate", ha="center", va="center", fontsize=10, color=INK)
    ax.text(102, yb + 0.4, f"score {r + 1}", ha="left", va="center", fontsize=11, color=MUTED)
ax.text(50, -0.35, "white parts train the model, the yellow part scores it; the final score is the average of the five",
        ha="center", va="center", fontsize=10.5, color=MUTED)
save(fig, __file__)

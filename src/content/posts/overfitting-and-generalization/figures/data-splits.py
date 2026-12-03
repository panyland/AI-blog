import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from plotstyle import plt, COLORS, INK, MUTED, HIGHLIGHT, save
from matplotlib.patches import FancyBboxPatch

fig, ax = plt.subplots(figsize=(10, 1.6))
ax.set_xlim(0, 100)
ax.set_ylim(0.0, 2.8)
ax.axis("off")
parts = [(0, 60, "training set", "60 %", "fits the parameters", "white"),
         (60, 80, "validation set", "20 %", "chooses the\nmodel", HIGHLIGHT),
         (80, 100, "test set", "20 %", "measures it,\nonce, at the end", "#f2d4d9")]
for a, b, name, share, use, fc in parts:
    ax.add_patch(FancyBboxPatch((a + 0.4, 1.6), b - a - 0.8, 1.1, boxstyle="round,pad=0,rounding_size=0.25", fc=fc, ec=INK, lw=1.4))
    ax.text((a + b) / 2, 2.32, name, ha="center", va="center", fontsize=11.5, color=INK, weight="bold")
    ax.text((a + b) / 2, 1.9, share, ha="center", va="center", fontsize=11, color=MUTED)
    ax.text((a + b) / 2, 1.2, use, ha="center", va="top", fontsize=10.5, color=INK)
save(fig, __file__)

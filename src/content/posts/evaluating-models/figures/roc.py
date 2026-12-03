import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from plotstyle import plt, np, COLORS, HIGHLIGHT, INK, MUTED, save
from sklearn.metrics import roc_curve, roc_auc_score
from _data import p_test, y_test, counts

fpr, tpr, _ = roc_curve(y_test, p_test)
auc = roc_auc_score(y_test, p_test)
fig, ax = plt.subplots(figsize=(4.8, 4.6))
ax.fill_between(fpr, tpr, step="post", color=HIGHLIGHT, alpha=0.35, lw=0)
ax.step(fpr, tpr, where="post", color=COLORS[1], lw=2)
ax.plot([0, 1], [0, 1], "--", color=MUTED, lw=1)
ax.text(0.62, 0.52, "guessing", color=MUTED, rotation=45, ha="center", va="center", fontsize=10)
ax.text(0.55, 0.25, f"AUC = {auc:.2f}", color=INK, fontsize=12, ha="center")
for th, dx, dy in [(0.5, 0.06, -0.06), (0.1, 0.06, -0.05)]:
    tp, fp, fn, tn = counts(th)
    px, py = fp / (fp + tn), tp / (tp + fn)
    ax.plot(px, py, "o", color=INK, ms=6, zorder=5)
    ax.annotate(f"threshold {th}", (px, py), xytext=(px + dx, py + dy), fontsize=10, color=INK)
ax.set_xlim(0, 1)
ax.set_ylim(0, 1.02)
ax.set_aspect("equal")
ax.set_xlabel("false positive rate")
ax.set_ylabel("true positive rate (recall)")
print("auc", round(auc, 3))
save(fig, __file__)

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from plotstyle import plt, np, COLORS, save  # noqa: E402
from _data import Xd_train, yd_train, img_train, Xd_test, img_test, neighbours  # noqa: E402

Q = 360
idx, dist = neighbours(Xd_train, Xd_test[Q], 5)

fig, axes = plt.subplots(1, 7, figsize=(8.4, 2.1), gridspec_kw={"width_ratios": [1, 0.35, 1, 1, 1, 1, 1]})
for ax in axes:
    ax.set_xticks([]); ax.set_yticks([]); ax.grid(False)
    for s in ax.spines.values():
        s.set_visible(False)
axes[0].imshow(img_test[Q], cmap="gray_r", vmin=0, vmax=16, interpolation="nearest")
axes[0].set_title("new image", fontsize=11)
axes[0].set_xlabel("?", fontsize=14)
axes[1].axis("off")
for j, (i, d) in enumerate(zip(idx, dist)):
    ax = axes[j + 2]
    ax.imshow(img_train[i], cmap="gray_r", vmin=0, vmax=16, interpolation="nearest")
    col = COLORS[2] if yd_train[i] == 9 else COLORS[1]
    for s in ax.spines.values():
        s.set_visible(True); s.set_color(col); s.set_linewidth(2.5)
    ax.set_title(f"distance {d:.1f}", fontsize=10, color="#5d6570")
    ax.set_xlabel(f"label {yd_train[i]}", fontsize=12, color=col)
save(fig, __file__)

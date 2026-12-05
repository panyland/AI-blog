from fractions import Fraction

from matplotlib.colors import LinearSegmentedColormap, TwoSlopeNorm
from plotstyle import plt, np, save
from _image import IMG, conv

filters = [
    ("vertical edges", np.array([[-1, 0, 1]] * 3)),
    ("horizontal edges", np.array([[-1] * 3, [0] * 3, [1] * 3])),
    ("diagonal edges", np.array([[0, 1, 1], [-1, 0, 1], [-1, -1, 0]])),
    ("blur", np.full((3, 3), 1 / 9)),
]
fig, axs = plt.subplots(2, 5, figsize=(11, 4.6), gridspec_kw=dict(height_ratios=[1, 1.5]))
# blue for negative, orange for positive, matching the convolution animation
BO = LinearSegmentedColormap.from_list("bo", ["#0072b2", "#ffffff", "#d55e00"])
for ax in axs.ravel():
    ax.set_xticks([]); ax.set_yticks([]); ax.grid(False)
    for sp in ax.spines.values():
        sp.set_visible(True); sp.set_color("#9aa39a")
axs[0, 0].axis("off")
axs[1, 0].imshow(IMG, cmap="Greys", vmin=0, vmax=1.6)
axs[1, 0].set_title("input, 8 × 8", fontsize=11)
for j, (name, k) in enumerate(filters, 1):
    a = axs[0, j]
    a.imshow(k, cmap=BO, norm=TwoSlopeNorm(0, -1.2, 1.2))
    for (r, c), v in np.ndenumerate(k):
        s = "1/9" if name == "blur" else (f"{int(v)}".replace("-", "−"))
        a.text(c, r, s, ha="center", va="center", fontsize=9 if name == "blur" else 11)
    a.set_title(f"filter: {name}", fontsize=11)
    m = conv(IMG, k)
    b = axs[1, j]
    lim = max(1e-9, np.abs(m).max())
    b.imshow(m, cmap=BO if name != "blur" else "Greys", norm=TwoSlopeNorm(0, -lim, lim) if name != "blur" else None,
             vmin=None if name != "blur" else 0, vmax=None if name != "blur" else 1.3)
    b.set_title("feature map, 6 × 6", fontsize=11)
fig.tight_layout()
save(fig, __file__)

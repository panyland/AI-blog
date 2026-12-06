from matplotlib.patches import FancyArrowPatch, FancyBboxPatch, Polygon
from plotstyle import plt, np, save
from _blobs import render

INK, MUTED = "#2b2e33", "#5d6570"
BLUE, ORANGE = "#0072b2", "#d55e00"
fig, ax = plt.subplots(figsize=(8.4, 3.0))

img = render(6.0, 3.2, 0)
# a reconstruction is close but a little soft: average each pixel with its neighbours
pad = np.pad(img, 1)
soft = 0.6 * img + 0.4 * sum(pad[1 + dy:17 + dy, 1 + dx:17 + dx] for dy in (-1, 0, 1) for dx in (-1, 0, 1)) / 9


def picture(x, im, label):
    ax.imshow(im, cmap="Greys", vmin=0, vmax=1, extent=(x, x + 1.6, 0.2, 1.8), interpolation="nearest", zorder=2)
    ax.add_patch(plt.Rectangle((x, 0.2), 1.6, 1.6, fill=False, edgecolor=INK, lw=1.0, zorder=3))
    ax.text(x + 0.8, -0.1, label, ha="center", va="top", fontsize=11, color=INK)


def arrow(a, b):
    ax.add_patch(FancyArrowPatch(a, b, arrowstyle="-|>", mutation_scale=12, color=INK, lw=1.3, shrinkA=0, shrinkB=0))


picture(0.0, img, "input\n256 pixels")
arrow((1.75, 1.0), (2.25, 1.0))
ax.add_patch(Polygon([(2.3, 0.0), (2.3, 2.0), (4.3, 1.35), (4.3, 0.65)], closed=True, facecolor="#d6e6f2",
                     edgecolor=BLUE, lw=1.4))
ax.text(3.2, 1.0, "encoder", ha="center", va="center", fontsize=12, color=INK)
ax.text(3.3, 2.15, "256 → 64 → 2", ha="center", va="bottom", fontsize=10.5, color=MUTED)
arrow((4.35, 1.0), (4.7, 1.0))
ax.add_patch(FancyBboxPatch((4.75, 0.55), 0.9, 0.9, boxstyle="round,pad=0.02,rounding_size=0.1", facecolor="#f4e3b0",
                            edgecolor=INK, lw=1.4))
ax.text(5.2, 1.18, r"$z_1$", ha="center", va="center", fontsize=13)
ax.text(5.2, 0.82, r"$z_2$", ha="center", va="center", fontsize=13)
ax.text(5.2, 0.4, "bottleneck\n(latent code)", ha="center", va="top", fontsize=11, color=INK)
arrow((5.7, 1.0), (6.05, 1.0))
ax.add_patch(Polygon([(6.1, 0.65), (6.1, 1.35), (8.1, 2.0), (8.1, 0.0)], closed=True, facecolor="#f6dccd",
                     edgecolor=ORANGE, lw=1.4))
ax.text(7.2, 1.0, "decoder", ha="center", va="center", fontsize=12, color=INK)
ax.text(7.1, 2.15, "2 → 64 → 256", ha="center", va="bottom", fontsize=10.5, color=MUTED)
arrow((8.15, 1.0), (8.65, 1.0))
picture(8.7, soft, "reconstruction\n256 pixels")

ax.set_xlim(-0.1, 10.4)
ax.set_ylim(-0.75, 2.45)
ax.set_aspect("equal")
ax.axis("off")
ax.grid(False)
save(fig, __file__)

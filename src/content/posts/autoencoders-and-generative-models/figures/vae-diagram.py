from matplotlib.patches import FancyArrowPatch, FancyBboxPatch, Polygon
from plotstyle import plt, np, save
from _blobs import render

INK, MUTED = "#2b2e33", "#5d6570"
BLUE, ORANGE = "#0072b2", "#d55e00"
fig, ax = plt.subplots(figsize=(9.0, 3.4))

img = render(6.0, 3.2, 0)
pad = np.pad(img, 1)
soft = 0.6 * img + 0.4 * sum(pad[1 + dy:17 + dy, 1 + dx:17 + dx] for dy in (-1, 0, 1) for dx in (-1, 0, 1)) / 9


def picture(x, im, label):
    ax.imshow(im, cmap="Greys", vmin=0, vmax=1, extent=(x, x + 1.6, 0.2, 1.8), interpolation="nearest", zorder=2)
    ax.add_patch(plt.Rectangle((x, 0.2), 1.6, 1.6, fill=False, edgecolor=INK, lw=1.0, zorder=3))
    ax.text(x + 0.8, -0.1, label, ha="center", va="top", fontsize=11, color=INK)


def arrow(a, b):
    ax.add_patch(FancyArrowPatch(a, b, arrowstyle="-|>", mutation_scale=12, color=INK, lw=1.3, shrinkA=0, shrinkB=0))


def box(x, y, w, h, text, color):
    ax.add_patch(FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.02,rounding_size=0.1", facecolor=color,
                                edgecolor=INK, lw=1.4))
    ax.text(x + w / 2, y + h / 2, text, ha="center", va="center", fontsize=13)


picture(0.0, img, "input\n256 pixels")
arrow((1.75, 1.0), (2.25, 1.0))
ax.add_patch(Polygon([(2.3, 0.0), (2.3, 2.0), (4.1, 1.6), (4.1, 0.4)], closed=True, facecolor="#d6e6f2",
                     edgecolor=BLUE, lw=1.4))
ax.text(3.2, 1.0, "encoder", ha="center", va="center", fontsize=12, color=INK)
ax.text(3.2, 2.15, "256 → 64 → 2 and 2", ha="center", va="bottom", fontsize=10.5, color=MUTED)

# mean and standard deviation heads
box(4.5, 1.15, 0.6, 0.5, r"$\boldsymbol{\mu}$", "#f4e3b0")
box(4.5, 0.35, 0.6, 0.5, r"$\boldsymbol{\sigma}$", "#f4e3b0")
arrow((4.15, 1.4), (4.45, 1.4))
arrow((4.15, 0.6), (4.45, 0.6))
ax.text(4.8, 1.75, "mean", ha="center", va="bottom", fontsize=10.5, color=MUTED)
ax.text(4.8, 0.25, "std. dev.", ha="center", va="top", fontsize=10.5, color=MUTED)

# sampled code
box(5.9, 0.55, 0.9, 0.9, "", "#f4e3b0")
ax.text(6.35, 1.18, r"$z_1$", ha="center", va="center", fontsize=13)
ax.text(6.35, 0.82, r"$z_2$", ha="center", va="center", fontsize=13)
arrow((5.15, 1.4), (5.85, 1.1))
arrow((5.15, 0.6), (5.85, 0.9))
ax.text(6.35, 1.6, r"$\mathbf{z} = \boldsymbol{\mu} + \boldsymbol{\sigma} \odot \boldsymbol{\epsilon}$",
        ha="center", va="bottom", fontsize=12, color=INK)
ax.text(6.35, -0.45, r"random $\boldsymbol{\epsilon}$" + "\n(standard normal)", ha="center", va="top",
        fontsize=10.5, color=INK)
arrow((6.35, -0.4), (6.35, 0.5))

arrow((6.85, 1.0), (7.2, 1.0))
ax.add_patch(Polygon([(7.25, 0.65), (7.25, 1.35), (9.05, 2.0), (9.05, 0.0)], closed=True, facecolor="#f6dccd",
                     edgecolor=ORANGE, lw=1.4))
ax.text(8.2, 1.0, "decoder", ha="center", va="center", fontsize=12, color=INK)
ax.text(8.15, 2.15, "2 → 64 → 256", ha="center", va="bottom", fontsize=10.5, color=MUTED)
arrow((9.1, 1.0), (9.55, 1.0))
picture(9.6, soft, "reconstruction\n256 pixels")

ax.set_xlim(-0.1, 11.3)
ax.set_ylim(-1.15, 2.5)
ax.set_aspect("equal")
ax.axis("off")
ax.grid(False)
save(fig, __file__)

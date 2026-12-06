from matplotlib.patches import FancyArrowPatch, FancyBboxPatch, Polygon
from plotstyle import plt, np, save
from _blobs import render

INK, MUTED = "#2b2e33", "#5d6570"
BLUE, ORANGE = "#0072b2", "#d55e00"
fig, ax = plt.subplots(figsize=(9.0, 3.9))

fake = render(10.0, 2.6, 0.7)

real = render(6.0, 3.6, 0.0)


def picture(x, y, im, label):
    ax.imshow(im, cmap="Greys", vmin=0, vmax=1, extent=(x, x + 1.4, y, y + 1.4), interpolation="nearest", zorder=2)
    ax.add_patch(plt.Rectangle((x, y), 1.4, 1.4, fill=False, edgecolor=INK, lw=1.0, zorder=3))
    ax.text(x + 0.7, y - 0.12, label, ha="center", va="top", fontsize=10.5, color=INK)


def arrow(a, b):
    ax.add_patch(FancyArrowPatch(a, b, arrowstyle="-|>", mutation_scale=12, color=INK, lw=1.3, shrinkA=0, shrinkB=0))


# noise -> generator -> generated image (top row)
ax.add_patch(FancyBboxPatch((0.0, 2.15), 0.8, 0.9, boxstyle="round,pad=0.02,rounding_size=0.1", facecolor="#f4e3b0",
                            edgecolor=INK, lw=1.4))
ax.text(0.4, 2.78, r"$z_1$", ha="center", va="center", fontsize=13)
ax.text(0.4, 2.42, r"$z_2$", ha="center", va="center", fontsize=13)
ax.text(0.4, 2.0, "random noise\n(standard normal)", ha="center", va="top", fontsize=10.5, color=INK)
arrow((0.85, 2.6), (1.25, 2.6))
ax.add_patch(Polygon([(1.3, 2.25), (1.3, 2.95), (3.1, 3.6), (3.1, 1.6)], closed=True, facecolor="#f6dccd",
                     edgecolor=ORANGE, lw=1.4))
ax.text(2.25, 2.6, "generator", ha="center", va="center", fontsize=12, color=INK)
ax.text(2.2, 3.7, "2 → 64 → 256", ha="center", va="bottom", fontsize=10.5, color=MUTED)
arrow((3.15, 2.6), (3.55, 2.6))
picture(3.6, 1.9, fake, "generated image")

# real image (bottom row)
picture(3.6, -0.3, real, "real image\nfrom the training set")

# both -> discriminator -> probability
arrow((5.05, 2.6), (5.75, 1.75))
arrow((5.05, 0.4), (5.75, 1.25))
ax.add_patch(Polygon([(5.8, 0.5), (5.8, 2.5), (7.6, 1.85), (7.6, 1.15)], closed=True, facecolor="#d6e6f2",
                     edgecolor=BLUE, lw=1.4))
ax.text(6.62, 1.5, "discriminator", ha="center", va="center", fontsize=10.5, color=INK)
ax.text(6.7, 2.6, "256 → 64 → 1", ha="center", va="bottom", fontsize=10.5, color=MUTED)
arrow((7.65, 1.5), (8.05, 1.5))
ax.add_patch(FancyBboxPatch((8.1, 1.15), 1.5, 0.7, boxstyle="round,pad=0.02,rounding_size=0.1", facecolor="#f4e3b0",
                            edgecolor=INK, lw=1.4))
ax.text(8.85, 1.5, "P(real)", ha="center", va="center", fontsize=12.5)
ax.text(8.85, 1.0, "one number\nfrom 0 to 1", ha="center", va="top", fontsize=10.5, color=INK)

ax.set_xlim(-0.2, 9.8)
ax.set_ylim(-1.15, 4.1)
ax.set_aspect("equal")
ax.axis("off")
ax.grid(False)
save(fig, __file__)

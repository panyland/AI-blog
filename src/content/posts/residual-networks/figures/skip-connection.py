from matplotlib.patches import Circle, FancyArrowPatch, FancyBboxPatch
from plotstyle import plt, COLORS, save

INK, SKIP = COLORS[0], "#d55e00"
fig, ax = plt.subplots(figsize=(7.6, 2.6))


def arrow(a, b, color=INK, lw=1.3, rad=0.0):
    ax.add_patch(FancyArrowPatch(a, b, arrowstyle="-|>", mutation_scale=12, color=color, lw=lw, shrinkA=0, shrinkB=0,
                                 connectionstyle=f"arc3,rad={rad}"))


def box(x, label):
    ax.add_patch(FancyBboxPatch((x, 0.45), 1.3, 0.7, boxstyle="round,pad=0.02,rounding_size=0.12",
                                facecolor="#f4e3b0", edgecolor=INK, lw=1.3))
    ax.text(x + 0.65, 0.8, label, ha="center", va="center", fontsize=13)


# plain layer
ax.text(1.6, 2.15, "plain layer", ha="center", fontsize=12, fontweight="bold", color=INK)
ax.text(0.0, 0.8, r"$\mathbf{h}$", ha="center", va="center", fontsize=14)
arrow((0.2, 0.8), (0.95, 0.8))
box(0.95, r"$F$")
arrow((2.25, 0.8), (3.0, 0.8))
ax.text(3.45, 0.8, r"$F(\mathbf{h})$", ha="center", va="center", fontsize=12)

# residual block
x0 = 5.0
ax.text(x0 + 2.0, 2.15, "residual block", ha="center", fontsize=12, fontweight="bold", color=INK)
ax.text(x0, 0.8, r"$\mathbf{h}$", ha="center", va="center", fontsize=14)
ax.plot([x0 + 0.2, x0 + 0.5], [0.8, 0.8], color=INK, lw=1.3)
ax.add_patch(Circle((x0 + 0.5, 0.8), 0.04, color=INK))
arrow((x0 + 0.5, 0.8), (x0 + 1.0, 0.8))
box(x0 + 1.0, r"$F$")
arrow((x0 + 2.3, 0.8), (x0 + 2.82, 0.8))
ax.add_patch(Circle((x0 + 3.0, 0.8), 0.18, facecolor="white", edgecolor=INK, lw=1.3))
ax.text(x0 + 3.0, 0.8, "+", ha="center", va="center", fontsize=14)
ax.plot([x0 + 0.5, x0 + 0.5, x0 + 3.0], [0.8, 1.6, 1.6], color=SKIP, lw=2)
arrow((x0 + 3.0, 1.6), (x0 + 3.0, 0.98), color=SKIP, lw=2)
ax.text(x0 + 1.75, 1.68, "skip connection", ha="center", va="bottom", fontsize=11, color=SKIP)
arrow((x0 + 3.18, 0.8), (x0 + 3.6, 0.8))
ax.text(x0 + 4.2, 0.8, r"$\mathbf{h} + F(\mathbf{h})$", ha="center", va="center", fontsize=12)

ax.set_xlim(-0.3, x0 + 4.9)
ax.set_ylim(0.2, 2.45)
ax.set_aspect("equal")
ax.axis("off")
save(fig, __file__)

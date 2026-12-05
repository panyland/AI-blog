from matplotlib.patches import Circle, FancyArrowPatch, FancyBboxPatch
from plotstyle import plt, COLORS, MUTED, save

INK, SKIP = COLORS[0], "#d55e00"
fig, ax = plt.subplots(figsize=(8.8, 3.0))
Y = 0.8


def arrow(a, b, color=INK, lw=1.3):
    ax.add_patch(FancyArrowPatch(a, b, arrowstyle="-|>", mutation_scale=12, color=color, lw=lw, shrinkA=0, shrinkB=0))


def box(x0, x1, label, color):
    ax.add_patch(FancyBboxPatch((x0, Y - 0.38), x1 - x0, 0.76, boxstyle="round,pad=0.02,rounding_size=0.12",
                                facecolor=color, edgecolor=INK, lw=1.3))
    ax.text((x0 + x1) / 2, Y, label, ha="center", va="center", fontsize=11.5, linespacing=1.1)


def plus(x):
    ax.add_patch(Circle((x, Y), 0.18, facecolor="white", edgecolor=INK, lw=1.3))
    ax.text(x, Y, "+", ha="center", va="center", fontsize=14)


def residual(xs, x_ln0, x_ln1, x_f0, x_f1, label, color, xp):
    ax.plot([xs - 0.25, xs], [Y, Y], color=INK, lw=1.3)
    ax.add_patch(Circle((xs, Y), 0.045, color=INK))
    arrow((xs, Y), (x_ln0, Y))
    box(x_ln0, x_ln1, "layer\nnorm", "#e6e8ec")
    arrow((x_ln1, Y), (x_f0, Y))
    box(x_f0, x_f1, label, color)
    arrow((x_f1, Y), (xp - 0.18, Y))
    plus(xp)
    ax.plot([xs, xs, xp], [Y, 1.62, 1.62], color=SKIP, lw=2)
    arrow((xp, 1.62), (xp, Y + 0.18), color=SKIP, lw=2)


ax.text(0.15, Y, "embeddings\n+ positions", ha="center", va="center", fontsize=11.5, linespacing=1.1)
arrow((0.85, Y), (1.25, Y))
residual(1.5, 1.75, 2.6, 2.85, 4.75, "multi-head\nself-attention", "#cfe3f1", 5.2)
arrow((5.38, Y), (5.6, Y))
residual(5.85, 6.1, 6.95, 7.2, 8.3, "MLP", "#f4e3b0", 8.75)
arrow((8.93, Y), (9.45, Y))
ax.text(10.15, Y, "contextual\nvectors", ha="center", va="center", fontsize=11.5, linespacing=1.1)

ax.add_patch(FancyBboxPatch((1.1, 0.2), 8.0, 1.95, boxstyle="round,pad=0.02,rounding_size=0.15", facecolor="none",
                            edgecolor=MUTED, lw=1.1, linestyle="--"))
ax.text(5.1, 2.27, "transformer block, repeated N times", ha="center", va="bottom", fontsize=12, color=INK,
        fontweight="bold")
ax.text(3.35, 1.7, "skip connection", ha="center", va="bottom", fontsize=10.5, color=SKIP)
ax.text(7.3, 1.7, "skip connection", ha="center", va="bottom", fontsize=10.5, color=SKIP)

ax.set_xlim(-0.6, 10.9)
ax.set_ylim(0.1, 2.65)
ax.set_aspect("equal")
ax.axis("off")
save(fig, __file__)

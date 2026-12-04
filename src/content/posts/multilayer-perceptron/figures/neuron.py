from matplotlib.patches import Circle, FancyArrowPatch, FancyBboxPatch
from plotstyle import plt, COLORS, save

INK, BLUE = COLORS[0], COLORS[2]
fig, ax = plt.subplots(figsize=(7.2, 3.2))


def arrow(a, b, color=INK, lw=1.3):
    ax.add_patch(FancyArrowPatch(a, b, arrowstyle="-|>", mutation_scale=12, color=color, lw=lw, shrinkA=0, shrinkB=0))


ins = [(0.6, 2.2), (0.6, 1.2), (0.6, 0.2)]
for k, (x, y) in enumerate(ins, 1):
    ax.add_patch(Circle((x, y), 0.26, facecolor="white", edgecolor=INK, lw=1.3))
    ax.text(x, y, f"$x_{k}$", ha="center", va="center", fontsize=13)
    arrow((x + 0.28, y), (2.72, 1.2 + (y - 1.2) * 0.25))
    ax.text((x + 2.7) / 2, y + (1.2 - y) * 0.4 + 0.12, f"$w_{k}$", ha="center", fontsize=12, color=BLUE)
ax.text(-0.2, 1.2, "inputs", ha="center", va="center", fontsize=11, color=INK, rotation=90)

ax.add_patch(Circle((3.1, 1.2), 0.38, facecolor="#dce6f2", edgecolor=INK, lw=1.3))
ax.text(3.1, 1.2, r"$\Sigma$", ha="center", va="center", fontsize=16)
arrow((3.1, 2.25), (3.1, 1.6))
ax.text(3.1, 2.35, "bias $b$", ha="center", va="bottom", fontsize=12, color=BLUE)
ax.text(3.1, 0.55, "weighted sum", ha="center", va="top", fontsize=10.5, color=COLORS[0])

arrow((3.5, 1.2), (4.65, 1.2))
ax.text(4.07, 1.32, "$z$", ha="center", va="bottom", fontsize=13)

ax.add_patch(FancyBboxPatch((4.7, 0.8), 0.9, 0.8, boxstyle="round,pad=0.02,rounding_size=0.12",
                            facecolor="#f4e3b0", edgecolor=INK, lw=1.3))
ax.text(5.15, 1.2, r"$\varphi$", ha="center", va="center", fontsize=16)
ax.text(5.15, 0.55, "activation", ha="center", va="top", fontsize=10.5, color=INK)

arrow((5.62, 1.2), (6.7, 1.2))
ax.text(6.95, 1.2, "$a$", ha="center", va="center", fontsize=14)
ax.text(6.95, 0.8, "output", ha="center", va="top", fontsize=10.5, color=INK)

ax.set_xlim(-0.4, 7.3)
ax.set_ylim(-0.15, 2.75)
ax.set_aspect("equal")
ax.axis("off")
save(fig, __file__)

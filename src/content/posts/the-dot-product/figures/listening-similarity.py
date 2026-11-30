from plotstyle import plt, COLORS, save, origin_axes


def arrow(ax, end, color):
    ax.annotate("", xy=end, xytext=(0, 0), arrowprops=dict(arrowstyle="-|>", color=color, lw=2.5, mutation_scale=18))


users = [
    ("D", (18, 6), COLORS[3], (0.3, -1.1)),
    ("A", (6, 2), COLORS[2], (0.2, -1.1)),
    ("B", (5, 3), COLORS[4], (-0.4, 0.5)),
    ("C", (1, 6), COLORS[1], (0.3, 0.1)),
]

fig, ax = plt.subplots(figsize=(7, 3.8))
for name, end, color, offset in users:
    arrow(ax, end, color)
    ax.text(end[0] + offset[0], end[1] + offset[1], f"{name} $({end[0]}, {end[1]})$", fontsize=13, color=color)
ax.set_xlim(-0.5, 21)
ax.set_ylim(-0.5, 7.5)
ax.set_aspect("equal")
ax.set_xticks(range(0, 21, 5))
ax.set_yticks(range(0, 8, 2))
origin_axes(ax, xlabel="rock (h)", ylabel="jazz (h)")
save(fig, __file__)

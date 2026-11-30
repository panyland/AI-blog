from plotstyle import plt, np, COLORS, HIGHLIGHT, save, origin_axes


def arrow(ax, end, color, start=(0, 0), lw=2.5):
    ax.annotate("", xy=end, xytext=start, arrowprops=dict(arrowstyle="-|>", color=color, lw=lw, mutation_scale=16))


fig, axes = plt.subplots(1, 2, figsize=(10, 4.6))

# Rotation by 30 degrees.
ax = axes[0]
th = np.radians(30)
R = np.array([[np.cos(th), -np.sin(th)], [np.sin(th), np.cos(th)]])
square = np.array([[0, 0], [1, 0], [1, 1], [0, 1]]).T
ax.fill(*square, color="none", edgecolor=COLORS[0], ls="--", lw=1)
ax.fill(*(R @ square), color=HIGHLIGHT, alpha=0.45, lw=0)
arrow(ax, R @ [1, 0], COLORS[2])
arrow(ax, R @ [0, 1], COLORS[1])
ax.text(0.95, 0.3, "$(\\cos 30^\\circ, \\sin 30^\\circ)$", fontsize=12, color=COLORS[2])
ax.text(-1.75, 1.2, "$(-\\sin 30^\\circ, \\cos 30^\\circ)$", fontsize=12, color=COLORS[1])
ax.set_title("rotation by 30°", pad=22)
ax.set_xlim(-1.8, 2.2)
ax.set_ylim(-0.6, 1.9)

# Projection onto the line through (2, 1).
ax = axes[1]
u = np.array([2, 1]) / np.sqrt(5)
P = np.outer(u, u)
ax.plot([-1.6, 3.6], [-0.8, 1.8], color=HIGHLIGHT, lw=6, zorder=0)
for p in [(1, 3), (-1, 2), (3, -1)]:
    q = P @ p
    ax.plot(*p, "o", color=COLORS[1], ms=6)
    ax.plot([p[0], q[0]], [p[1], q[1]], ls="--", color=COLORS[0], lw=1)
    ax.plot(*q, "o", color=COLORS[2], ms=6, zorder=3)
ax.text(1.15, 3.0, "$(1, 3)$", fontsize=12, color=COLORS[1])
ax.text(1.75, 1.25, "$(2, 1)$", fontsize=12, color=COLORS[2])
ax.set_title("projection onto the line through $(2, 1)$", pad=22)
ax.set_xlim(-1.6, 3.6)
ax.set_ylim(-1.4, 3.4)

for ax in axes:
    ax.set_aspect("equal")
    ax.set_xticks(range(int(np.ceil(ax.get_xlim()[0])), int(ax.get_xlim()[1]) + 1))
    ax.set_yticks(range(int(np.ceil(ax.get_ylim()[0])), int(ax.get_ylim()[1]) + 1))
    origin_axes(ax, negative_x=True, negative_y=True)
save(fig, __file__)

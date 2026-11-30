from plotstyle import plt, np, COLORS, HIGHLIGHT, save, origin_axes

fig, ax = plt.subplots(figsize=(6, 5))
ax.plot([-2, 4], [-1, 2], color=HIGHLIGHT, lw=6, zorder=0)
# Every x on the line (2, 1) + t(-1, 2) lands on (2, 1).
t = np.linspace(-1.4, 1.4, 2)
ax.plot(2 - t, 1 + 2 * t, ls="--", color=COLORS[2], lw=1.2)
for s in (-1, -0.5, 0.5, 1):
    ax.plot(2 - s, 1 + 2 * s, "o", color=COLORS[2], ms=5)
ax.plot(2, 1, "o", color=COLORS[0], ms=7, zorder=3)
ax.text(2.2, 0.55, "$\\mathbf{b} = (2, 1)$", fontsize=13, color=COLORS[0])
ax.text(2.95, -1.35, "all of these land on $(2, 1)$", fontsize=11, color=COLORS[2])
ax.plot(-1, 2, "o", color=COLORS[1], ms=7)
ax.text(-1.85, 2.3, "$(-1, 2)$ is never reached", fontsize=12, color=COLORS[1])
ax.set_xlim(-2, 4.2)
ax.set_ylim(-1.8, 3.6)
ax.set_aspect("equal")
ax.set_xticks(range(-2, 5))
ax.set_yticks(range(-1, 4))
origin_axes(ax, negative_x=True, negative_y=True)
save(fig, __file__)

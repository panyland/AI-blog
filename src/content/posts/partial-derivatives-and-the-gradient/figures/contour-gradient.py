from plotstyle import plt, np, COLORS, MUTED, save

x, y = np.meshgrid(np.linspace(-2.4, 2.4, 300), np.linspace(-2.1, 2.1, 300))
z = x**2 + 3 * y**2
fig, ax = plt.subplots(figsize=(7, 4.8))
cs = ax.contour(x, y, z, levels=[0.5, 1, 2, 4, 6, 8], colors=MUTED, linewidths=0.9)
ax.clabel(cs, fontsize=9, fmt="%g")
# Small gradient arrows on a grid, scaled down so they don't overlap.
gx, gy = np.meshgrid(np.linspace(-2, 2, 9), np.linspace(-1.75, 1.75, 8))
ax.quiver(gx, gy, 2 * gx, 6 * gy, color=COLORS[2], alpha=0.45, angles="xy", scale_units="xy", scale=14, width=0.004)
# The point (1, 1): uphill along the gradient, downhill against it, and flat along the contour.
p = np.array([1.0, 1.0])
g = np.array([2, 6]) / np.sqrt(40)
c = np.array([3, -1]) / np.sqrt(10)


def arrow(d, color):
    ax.annotate("", xy=p + 0.75 * d, xytext=p, arrowprops=dict(arrowstyle="-|>", color=color, lw=2.5, mutation_scale=18))


ax.plot(*np.column_stack([p - 0.9 * c, p + 0.9 * c]), ls="--", color=COLORS[0], lw=1.3)
arrow(g, COLORS[2])
arrow(-g, COLORS[1])
ax.plot(*p, "o", color=COLORS[0], ms=6, zorder=5)
ax.text(1.3, 1.75, "uphill: $\\nabla f = (2, 6)$", color=COLORS[2], fontsize=12)
ax.text(0.9, 0.15, "downhill: $-\\nabla f$", color=COLORS[1], fontsize=12)
ax.text(1.85, 0.62, "flat", color=COLORS[0], fontsize=12)
ax.set_xlim(-2.4, 2.4)
ax.set_ylim(-2.1, 2.1)
ax.set_aspect("equal")
ax.set_xlabel("$x$")
ax.set_ylabel("$y$")
save(fig, __file__)

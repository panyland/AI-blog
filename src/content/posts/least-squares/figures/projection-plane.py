from plotstyle import plt, np, COLORS, HIGHLIGHT, save

u = np.array([1.0, 0.0, 0.0])
v = np.array([0.3, 1.0, 0.0])
b = np.array([1.3, 0.9, 1.4])
p = np.array([b[0], b[1], 0.0])  # the plane is z = 0, so the projection drops z

fig = plt.figure(figsize=(6.5, 5))
ax = fig.add_subplot(projection="3d", computed_zorder=False)
s, t = np.meshgrid(np.linspace(-0.4, 1.9, 2), np.linspace(-0.4, 1.6, 2))
ax.plot_surface(s * u[0] + t * v[0], s * u[1] + t * v[1], 0 * s, color=HIGHLIGHT, alpha=0.35, linewidth=0, zorder=0)


def arrow(end, color, start=(0, 0, 0), lw=2.5, ls="-"):
    start, end = np.array(start), np.array(end)
    ax.plot(*zip(start, end), color=color, lw=lw, ls=ls)
    d = end - start
    ax.quiver(*(end - 0.12 * d), *(0.12 * d), color=color, lw=lw, arrow_length_ratio=1)


arrow(b, COLORS[1])
arrow(p, COLORS[2])
ax.plot(*zip(b, p), color=COLORS[0], lw=1.3, ls="--")
# Right-angle mark where the dashed line meets the plane.
k = 0.12
ax.plot([p[0] - k, p[0] - k, p[0]], [p[1], p[1], p[1]], [0, k, k], color=COLORS[0], lw=1)
ax.text(*(b + [0.05, 0, 0.08]), "$\\mathbf{b}$", fontsize=15, color=COLORS[1])
ax.text(*(p + [0.08, 0.05, -0.05]), "$A\\hat{\\mathbf{x}}$", fontsize=15, color=COLORS[2])
ax.text(b[0] + 0.08, b[1], 0.75, "error", fontsize=12, color=COLORS[0])
ax.text(0.15, -0.35, 0.0, "every possible $A\\mathbf{x}$", fontsize=12, color=COLORS[0])
ax.view_init(elev=22, azim=-62)
ax.set_xlim(-0.5, 2.3)
ax.set_ylim(-0.4, 1.6)
ax.set_zlim(0, 1.45)
ax.set_axis_off()
ax.set_box_aspect((2.8, 2.0, 1.45))
save(fig, __file__)

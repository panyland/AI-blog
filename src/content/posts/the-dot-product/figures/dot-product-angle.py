from matplotlib.patches import Arc

from plotstyle import plt, np, COLORS, save, origin_axes


def arrow(ax, end, color):
    ax.annotate("", xy=end, xytext=(0, 0), arrowprops=dict(arrowstyle="-|>", color=color, lw=2.5, mutation_scale=18))


a = np.array([2, 1])
cases = [
    ((1, 3), "$\\mathbf{a} \\cdot \\mathbf{b} = 5$", "angle 45°: positive"),
    ((-1, 2), "$\\mathbf{a} \\cdot \\mathbf{b} = 0$", "angle 90°: zero"),
    ((-2, 1), "$\\mathbf{a} \\cdot \\mathbf{b} = -3$", "angle 127°: negative"),
]

fig, axes = plt.subplots(1, 3, figsize=(11, 3.9))
for ax, (b, value, title) in zip(axes, cases):
    b = np.array(b)
    arrow(ax, a, COLORS[2])
    arrow(ax, b, COLORS[1])
    t0, t1 = np.degrees(np.arctan2(a[1], a[0])), np.degrees(np.arctan2(b[1], b[0]))
    ax.add_patch(Arc((0, 0), 1.3, 1.3, theta1=t0, theta2=t1, color=COLORS[0], lw=1.2))
    ax.text(a[0] + 0.1, a[1] - 0.35, "$\\mathbf{a}$", fontsize=14, color=COLORS[2])
    ax.text(b[0] + 0.15, b[1], "$\\mathbf{b}$", fontsize=14, color=COLORS[1])
    ax.text(0.5, -0.22, value, transform=ax.transAxes, ha="center", fontsize=13)
    ax.set_title(title, pad=24)
    ax.set_xlim(-2.6, 2.8)
    ax.set_ylim(-0.6, 3.4)
    ax.set_aspect("equal")
    ax.set_xticks(range(-2, 3))
    ax.set_yticks(range(0, 4))
    origin_axes(ax, negative_x=True)
save(fig, __file__)

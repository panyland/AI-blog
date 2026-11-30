from plotstyle import plt, np, COLORS, save, origin_axes

maps = [
    ("linear", lambda x, y: (x + 0.5 * y, 0.3 * x + y)),
    ("shift: not linear", lambda x, y: (x + 1, y + 0.5)),
    ("bend: not linear", lambda x, y: (x, y + 0.25 * x**2)),
]
t = np.linspace(-6, 6, 400)

fig, axes = plt.subplots(1, 3, figsize=(12, 4))
for ax, (title, f) in zip(axes, maps):
    ax.grid(False)
    for k in range(-6, 7):
        ax.plot(*f(t, np.full_like(t, k)), color="#c9d1c3", lw=0.9, zorder=0)
        ax.plot(*f(np.full_like(t, k), t), color="#c9d1c3", lw=0.9, zorder=0)
    ax.plot(*f(t, np.zeros_like(t)), color=COLORS[2], lw=2)
    ax.plot(*f(np.zeros_like(t), t), color=COLORS[1], lw=2)
    ax.plot(*f(0, 0), "o", color=COLORS[0], ms=6, zorder=3)
    ax.set_title(title, pad=22)
    ax.set_xlim(-2.5, 2.5)
    ax.set_ylim(-2.5, 2.5)
    ax.set_aspect("equal")
    ax.set_xticks(range(-2, 3))
    ax.set_yticks(range(-2, 3))
    origin_axes(ax, negative_x=True, negative_y=True)
save(fig, __file__)

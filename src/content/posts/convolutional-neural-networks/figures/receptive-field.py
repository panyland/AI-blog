from matplotlib.patches import Rectangle
from plotstyle import plt, save

ORANGE = "#d55e00"
layers = [("input, 7 × 7", 7, 5), ("after conv 1, 5 × 5", 5, 3), ("after conv 2, 3 × 3", 3, 1)]
fig, ax = plt.subplots(figsize=(9, 3.4))
ax.axis("off"); ax.set_aspect("equal")
x0 = 0
for k, (name, n, hl) in enumerate(layers):
    lo = (n - hl) // 2
    for r in range(n):
        for c in range(n):
            inside = lo <= r < lo + hl and lo <= c < lo + hl
            ax.add_patch(Rectangle((x0 + c, n - 1 - r - (n - 7) / 2 * 0 + (7 - n) / 2), 1, 1,
                                   facecolor="#f6dccd" if inside else "white", edgecolor="#b8bfb5", lw=0.8))
    ax.add_patch(Rectangle((x0 + lo, (7 - n) / 2 + n - lo - hl), hl, hl, fill=False, edgecolor=ORANGE, lw=2.2))
    ax.text(x0 + n / 2, -0.8, name, ha="center", fontsize=10.5)
    if k < 2:
        ax.annotate("", (x0 + n + 1.6, 3.5), (x0 + n + 0.4, 3.5), arrowprops=dict(arrowstyle="-|>", color="#5d6570", lw=1.2))
    x0 += n + 2
ax.set_xlim(-0.3, x0 - 1.7); ax.set_ylim(-1.5, 7.3)
save(fig, __file__)

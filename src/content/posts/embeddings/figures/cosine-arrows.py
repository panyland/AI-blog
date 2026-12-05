from plotstyle import plt, np, COLORS, save, origin_axes

INK = COLORS[0]
BLUE, ORANGE, PURPLE = "#0072b2", "#d55e00", "#a0478f"
# hand-made 2D embeddings, the end state of the animation in the note
V = {"cat": ((1.7, 1.0), BLUE), "dog": ((3.4, 2.2), BLUE), "fish": ((-0.1, 2.5), INK),
     "meat": ((-1.6, 2.0), ORANGE), "drinks": ((2.2, -0.7), PURPLE)}
OFF = {"cat": (0.12, -0.28), "dog": (0.12, 0.05), "fish": (-0.12, -0.05), "meat": (-0.15, 0.12), "drinks": (0.12, -0.12)}
fig, ax = plt.subplots(figsize=(6.4, 4.4))
for w, ((x, y), c) in V.items():
    ax.annotate("", xy=(x, y), xytext=(0, 0), arrowprops=dict(arrowstyle="-|>", color=c, lw=2, shrinkA=0, shrinkB=0))
    dx, dy = OFF[w]
    ax.text(x + dx, y + dy, w, color=c, fontsize=12, ha="right" if dx < 0 else ("center" if dx == 0 else "left"),
            va="bottom" if dy > 0 else "top")
# distances from cat
for w in ["dog", "drinks"]:
    (x, y), _ = V[w]
    ax.plot([1.7, x], [1.0, y], ls="--", lw=1.2, color=INK)
ax.text(2.7, 1.45, "2.08", fontsize=10.5, color=INK, ha="left", va="top")
ax.text(2.05, 0.2, "1.77", fontsize=10.5, color=INK, ha="left", va="center")
ax.set_xlim(-2.2, 4.0)
ax.set_ylim(-1.2, 2.9)
ax.set_xticks(range(-2, 5))
ax.set_yticks(range(-1, 3))
ax.set_aspect("equal")
origin_axes(ax, xlabel="$e_1$", ylabel="$e_2$", negative_x=True, negative_y=True)
save(fig, __file__)

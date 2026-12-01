from plotstyle import plt, np, COLORS, MUTED, save

ROWS = 25
# name, columns, images without metadata, colour, x offset
BLOCKS = [("AI", 2, 45, COLORS[1], 0.0), ("phone", 38, 95, COLORS[2], 4.0)]

fig, ax = plt.subplots(figsize=(9.5, 5.6))
for name, cols, bare, color, x0 in BLOCKS:
    i = np.arange(cols * ROWS)
    x, y = x0 + i % cols, i // cols
    no_meta = i < bare
    ax.scatter(x[no_meta], y[no_meta], s=16, color=color, lw=0)
    ax.scatter(x[~no_meta], y[~no_meta], s=16, color=color, alpha=0.15, lw=0)
    ax.text(x0 + (cols - 1) / 2, ROWS + 0.6, f"{name} ({cols * ROWS})", ha="center", va="bottom", fontsize=12,
            color=COLORS[0])
ax.text(21.5, -2.2, "bright: no metadata (45 AI, 95 phone)      faded: has metadata", ha="center", va="top",
        fontsize=12, color=MUTED)
ax.set_xlim(-1, 43)
ax.set_ylim(-4, ROWS + 3)
ax.set_aspect("equal")
ax.axis("off")
save(fig, __file__)

from plotstyle import plt, np, COLORS, HIGHLIGHT, MUTED, save

faces = np.arange(1, 7)
mu = 3.5
dist = faces - mu

fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(10.5, 4))

# Left: distance of each face from the mean, as arrows from 3.5.
for i, (x, dx) in enumerate(zip(faces, dist)):
    y = 6 - i
    color = COLORS[1] if dx < 0 else COLORS[2]
    ax1.annotate("", xy=(x, y), xytext=(mu, y), arrowprops=dict(arrowstyle="-|>", color=color, lw=2, mutation_scale=14))
    ax1.text(x + (0.15 if dx > 0 else -0.15), y, f"{dx:+g}".replace("-", "−"), va="center",
             ha="left" if dx > 0 else "right", fontsize=11, color=color)
ax1.axvline(mu, color=MUTED, ls="--", lw=1.2)
ax1.text(mu, 6.8, "mean 3.5", ha="center", fontsize=11, color=MUTED)
ax1.set_xlim(0, 7.2)
ax1.set_ylim(0.3, 7.2)
ax1.set_xticks(faces)
ax1.set_yticks([])
ax1.set_xlabel("face")
ax1.set_title("1. distance from the mean")
ax1.spines["left"].set_visible(False)

# Right: the squared distances, all positive, and their average.
sq = dist**2
ax2.bar(faces, sq, color=COLORS[2], width=0.6, zorder=2)
for x, v in zip(faces, sq):
    ax2.text(x, v + 0.12, f"{v:g}", ha="center", va="bottom", fontsize=11)
var = sq.mean()
ax2.axhline(var, color=COLORS[1], ls="--", lw=1.8, zorder=3)
ax2.text(3.5, var + 0.15, f"average {var:.2f}", ha="center", va="bottom", fontsize=11, color=COLORS[1])
ax2.set_xticks(faces)
ax2.set_xlabel("face")
ax2.set_ylim(0, 7.2)
ax2.set_title("2. squared, then averaged")
ax2.grid(axis="x", visible=False)
ax2.set_axisbelow(True)
save(fig, __file__)

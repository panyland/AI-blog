from plotstyle import plt, np, COLORS, MUTED, save

rng = np.random.default_rng(0)
labels = np.array([1] * 128 + [0] * 72)
diffs = np.empty(20_000)
for i in range(diffs.size):
    rng.shuffle(labels)
    diffs[i] = labels[:100].mean() - labels[100:].mean()
obs = 0.16
values, counts = np.unique(np.round(diffs, 2), return_counts=True)
fig, ax = plt.subplots(figsize=(8, 3.8))
colors = [COLORS[1] if abs(v) >= obs - 1e-9 else COLORS[2] for v in values]
ax.bar(values, counts, width=0.016, color=colors, zorder=2)
for v in (obs, -obs):
    ax.axvline(v, color=COLORS[1], lw=1.4, ls="--", zorder=3)
ax.text(obs + 0.008, counts.max() * 0.9, "observed\n0.16", color=COLORS[1], fontsize=11, va="top")
ax.set_xlim(-0.3, 0.3)
ax.set_yticks([])
ax.spines["left"].set_visible(False)
ax.grid(axis="y", visible=False)
ax.set_xlabel("difference in cat share, phone minus AI, after shuffling the sources")
save(fig, __file__)

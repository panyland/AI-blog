from plotstyle import plt, np, COLORS, save

rng = np.random.default_rng(1)
x = rng.uniform(-1, 1, 300)
y = x**2 + rng.normal(0, 0.05, 300)
r = np.corrcoef(x, y)[0, 1]

fig, ax = plt.subplots(figsize=(6, 4))
ax.scatter(x, y, s=12, color=COLORS[2], alpha=0.6, lw=0)
ax.text(0, 0.95, f"correlation ≈ {abs(r):.2f}", ha="center", fontsize=12)
ax.set_xlabel("$x$")
ax.set_ylabel("$y$")
ax.set_ylim(-0.2, 1.1)
save(fig, __file__)

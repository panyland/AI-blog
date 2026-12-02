from plotstyle import plt, np, COLORS, MUTED, save

rng = np.random.default_rng(0)
mu, sigma, reps = 165, 7, 10_000
sizes = [10, 100, 1000]

fig, axes = plt.subplots(3, 1, figsize=(8, 6.5), sharex=True)
bins = np.arange(156, 174.01, 0.1)
for ax, n, color in zip(axes, sizes, COLORS):
    means = rng.normal(mu, sigma, size=(reps, n)).mean(axis=1)
    ax.hist(means, bins=bins, color=color, zorder=2)
    ax.axvline(mu, color=MUTED, ls="--", lw=1.2, zorder=3)
    ax.text(0.01, 0.85, f"n = {n}", transform=ax.transAxes, fontsize=12)
    ax.text(0.99, 0.85, f"standard error {sigma / np.sqrt(n):.2f} cm", transform=ax.transAxes,
            ha="right", fontsize=11, color=MUTED)
    ax.set_yticks([])
    ax.spines["left"].set_visible(False)
    ax.grid(axis="y", visible=False)
axes[-1].set_xticks(range(156, 175, 2))
axes[-1].set_xlim(156, 174)
axes[-1].set_xlabel("sample mean height (cm)")
save(fig, __file__)

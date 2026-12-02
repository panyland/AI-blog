from plotstyle import plt, np, COLORS, MUTED, save

die = np.ones(6) / 6
fig, axes = plt.subplots(1, 4, figsize=(11, 3.2))
for ax, n, color in zip(axes, [1, 2, 3, 6], COLORS):
    p = die.copy()
    for _ in range(n - 1):
        p = np.convolve(p, die)
    sums = np.arange(n, 6 * n + 1)
    ax.bar(sums, p, color=color, width=0.8 if n < 6 else 0.85, zorder=2)
    mu, sd = 3.5 * n, np.sqrt(35 / 12 * n)
    if n > 1:
        x = np.linspace(n - 0.5, 6 * n + 0.5, 300)
        ax.plot(x, np.exp(-((x - mu) / sd) ** 2 / 2) / (sd * np.sqrt(2 * np.pi)), color=MUTED, ls="--", lw=1.4, zorder=3)
    ax.set_title(f"{n} {'die' if n == 1 else 'dice'}")
    ax.set_xlabel("sum")
    ticks = {1: range(1, 7), 2: range(2, 13, 2), 3: range(3, 19, 3), 6: range(6, 37, 6)}[n]
    ax.set_xticks(list(ticks))
    ax.set_yticks([])
    ax.spines["left"].set_visible(False)
    ax.grid(axis="y", visible=False)
    ax.set_ylim(0, p.max() * 1.15)
save(fig, __file__)

from plotstyle import plt, np, COLORS, MUTED, save

rng = np.random.default_rng(3)
p, n = 0.58, 10_000
k = np.arange(1, n + 1)
idx = np.unique(np.geomspace(1, n, 400).astype(int)) - 1

fig, ax = plt.subplots(figsize=(8, 4.2))
se = np.sqrt(p * (1 - p) / k)
ax.fill_between(k[idx], (p - 2 * se)[idx], (p + 2 * se)[idx], color=MUTED, alpha=0.15, lw=0)
for color in COLORS[:5]:
    draws = rng.random(n) < p
    ax.plot(k[idx], (draws.cumsum() / k)[idx], color=color, lw=1.4)
ax.axhline(p, color=MUTED, ls="--", lw=1.2)
ax.text(n, p + 0.015, "0.58", ha="right", va="bottom", fontsize=11, color=MUTED)
ax.set_xscale("log")
ax.set_xlim(1, n)
ax.set_xticks([1, 10, 100, 1000, 10_000], ["1", "10", "100", "1,000", "10,000"])
ax.minorticks_off()
ax.set_ylim(0, 1)
ax.set_xlabel("number of images drawn")
ax.set_ylabel("share of cats so far")
save(fig, __file__)

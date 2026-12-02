from plotstyle import plt, np, COLORS, MUTED, save

mu, se, obs = 0.5, np.sqrt(0.25 / 200), 0.585
x = np.linspace(0.36, 0.64, 600)
f = np.exp(-((x - mu) / se) ** 2 / 2) / (se * np.sqrt(2 * np.pi))
fig, ax = plt.subplots(figsize=(8, 3.8))
ax.plot(x, f, color=COLORS[2], lw=2)
d = obs - mu
for m in (x >= mu + d, x <= mu - d):
    ax.fill_between(x[m], f[m], color=COLORS[1], alpha=0.5, lw=0)
ax.axvline(obs, color=COLORS[1], lw=1.8)
ax.text(obs + 0.004, f.max() * 0.85, "observed\n0.585", color=COLORS[1], fontsize=11, va="top")
ax.axvline(mu, color=MUTED, ls="--", lw=1.2)
ax.text(mu + 0.003, f.max() * 1.1, "claim: 0.5", ha="left", fontsize=11, color=MUTED)
ax.annotate("each tail\n0.008", xy=(0.6, 0.4), xytext=(0.615, 3.5), fontsize=10.5, color=MUTED, ha="center",
            arrowprops=dict(arrowstyle="-", color=MUTED, lw=0.8))
ax.set_xlim(0.36, 0.64)
ax.set_ylim(0, f.max() * 1.2)
ax.set_yticks([])
ax.spines["left"].set_visible(False)
ax.set_xlabel("share of cats in a sample of 200, if the claim is true")
save(fig, __file__)

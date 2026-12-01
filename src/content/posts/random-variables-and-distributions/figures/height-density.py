from plotstyle import plt, np, COLORS, HIGHLIGHT, save

mu, sigma = 165, 7
rng = np.random.default_rng(0)
heights = rng.normal(mu, sigma, 1000)
x = np.linspace(135, 195, 400)
f = np.exp(-((x - mu) ** 2) / (2 * sigma**2)) / (sigma * np.sqrt(2 * np.pi))

fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(10, 3.8), sharey=True)

ax1.hist(heights, bins=np.arange(135, 196, 2.5), density=True, color=COLORS[2], alpha=0.55, edgecolor="white")
ax1.plot(x, f, color=COLORS[0])
ax1.set_title("1,000 measured heights")

ax2.plot(x, f, color=COLORS[0])
band = (x >= mu - sigma) & (x <= mu + sigma)
ax2.fill_between(x[band], f[band], color=HIGHLIGHT, alpha=0.7)
ax2.text(mu, 0.022, "area ≈ 0.68", ha="center", fontsize=12)
ax2.set_title("density, area from 158 to 172 cm")

ax1.set_ylabel("density")
for a in (ax1, ax2):
    a.set_xlabel("height (cm)")
    a.set_xlim(135, 195)
    a.set_axisbelow(True)
save(fig, __file__)

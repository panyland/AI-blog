from plotstyle import plt, np, COLORS, HIGHLIGHT, MUTED, save

t = np.array([0, 1, 2, 3])
y = np.array([1, 2, 2, 4])
c, m, s = 0.9, 0.9, np.sqrt(0.175)

fig, ax = plt.subplots(figsize=(7, 4.6))
tt = np.linspace(-0.5, 3.6, 100)
ax.plot(tt, c + m * tt, color=COLORS[2], lw=2, zorder=2)
for ti in t:
    mu = c + m * ti
    yy = np.linspace(mu - 3 * s, mu + 3 * s, 200)
    dens = np.exp(-((yy - mu) / s) ** 2 / 2)
    ax.fill_betweenx(yy, ti, ti + 0.38 * dens, color=COLORS[2], alpha=0.18, lw=0, zorder=1)
    ax.plot(ti + 0.38 * dens, yy, color=COLORS[2], lw=1, alpha=0.7, zorder=1)
    ax.plot([ti, ti], [mu - 3 * s, mu + 3 * s], color=MUTED, lw=0.8, zorder=1)
ax.plot(t, y, "o", color=COLORS[1], ms=8, zorder=3)
ax.set_xlim(-0.5, 3.8)
ax.set_ylim(-0.3, 5.2)
ax.set_xticks(range(4))
ax.set_xlabel("$t$")
ax.set_ylabel("$y$")
save(fig, __file__)

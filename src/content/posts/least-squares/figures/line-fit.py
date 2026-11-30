from plotstyle import plt, np, COLORS, save

t = np.array([0, 1, 2, 3])
y = np.array([1, 2, 2, 4])
c, m = 0.9, 0.9

fig, ax = plt.subplots(figsize=(6, 4))
tt = np.linspace(-0.3, 3.3, 2)
ax.plot(tt, c + m * tt, color=COLORS[2], lw=2, label="best line $y = 0.9 + 0.9t$")
for ti, yi in zip(t, y):
    ax.plot([ti, ti], [yi, c + m * ti], color=COLORS[1], lw=1.5, ls="--")
ax.plot(t, y, "o", color=COLORS[0], ms=7, zorder=3, label="data points")
ax.set_xlabel("$t$")
ax.set_ylabel("$y$")
ax.set_xlim(-0.4, 3.4)
ax.set_ylim(0, 4.6)
ax.set_xticks(range(0, 4))
ax.legend(loc="upper left")
save(fig, __file__)

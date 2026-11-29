from plotstyle import plt, np, COLORS, HIGHLIGHT, save

rng = np.random.default_rng(0)
apartments = np.column_stack([rng.normal(60, 10, 15), rng.normal(45, 8, 15)])
houses = np.column_stack([rng.normal(140, 15, 15), rng.normal(12, 5, 15)]).clip(min=1)

fig, ax = plt.subplots()
ax.scatter(apartments[:, 0], apartments[:, 1], color=COLORS[2], s=40, label="older apartments")
ax.scatter(houses[:, 0], houses[:, 1], color=COLORS[1], s=40, label="newer houses")
ax.set_xlabel("size (m²)")
ax.set_ylabel("age (years)")
ax.set_xlim(0, 200)
ax.set_ylim(0, 70)
ax.legend()
save(fig, __file__)

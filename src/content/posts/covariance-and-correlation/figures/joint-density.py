from plotstyle import plt, np, COLORS, save
from _data import H, Wt, XLIM, YLIM, density

fig, ax = plt.subplots(figsize=(6.5, 5))
ax.scatter(H, Wt, s=10, color=COLORS[2], alpha=0.45, lw=0)
gx, gy = np.meshgrid(np.linspace(*XLIM, 200), np.linspace(*YLIM, 200))
ax.contour(gx, gy, density(gx, gy), levels=5, colors=COLORS[0], linewidths=1.2)
ax.set_xlim(*XLIM)
ax.set_ylim(*YLIM)
ax.set_xlabel("height (cm)")
ax.set_ylabel("weight (kg)")
save(fig, __file__)

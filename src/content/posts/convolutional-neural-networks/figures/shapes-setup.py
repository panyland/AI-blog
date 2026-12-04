from plotstyle import plt, np, save
from _shapes import img_tr, y_tr, img_te, y_te

fig, axs = plt.subplots(2, 4, figsize=(8, 4.4))
pick = lambda y: [np.flatnonzero(y == 0)[i] for i in range(2)] + [np.flatnonzero(y == 1)[i] for i in range(2)]
for row, (imgs, y, name) in enumerate([(img_tr, y_tr, "training"), (img_te, y_te, "test")]):
    for ax, k in zip(axs[row], pick(y)):
        ax.imshow(imgs[k], cmap="Greys", vmin=-0.2, vmax=1.2)
        ax.axvline(7.5, color="#d55e00", lw=1, ls=":")
        ax.set_xticks([]); ax.set_yticks([]); ax.grid(False)
    for sp in ax.spines.values():
        sp.set_visible(True); sp.set_color("#9aa39a")
        ax.set_title(f"{name}: {'+' if y[k] else 'X'}", fontsize=11)
fig.tight_layout()
save(fig, __file__)

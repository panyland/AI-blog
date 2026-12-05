from plotstyle import plt, np, MUTED, save

n_pos, d = 50, 32
t = np.arange(n_pos)[:, None]
i = np.arange(d // 2)[None, :]
angle = t / 10000 ** (2 * i / d)
p = np.zeros((n_pos, d))
p[:, 0::2] = np.sin(angle)
p[:, 1::2] = np.cos(angle)

fig, ax = plt.subplots(figsize=(7, 4.2))
im = ax.imshow(p, cmap="PuOr", vmin=-1, vmax=1, aspect="auto", interpolation="nearest")
ax.grid(False)
ax.set_xlabel("dimension of the position vector")
ax.set_ylabel("position $t$")
ax.set_xticks([0, 8, 16, 24, 31])
ax.set_yticks([0, 10, 20, 30, 40, 49])
ax.annotate("fast waves", xy=(1, -1.2), xytext=(1, -4), ha="left", color=MUTED, fontsize=11,
            annotation_clip=False)
ax.annotate("slow waves", xy=(30, -1.2), xytext=(31, -4), ha="right", color=MUTED, fontsize=11,
            annotation_clip=False)
cb = fig.colorbar(im, ax=ax, ticks=[-1, 0, 1], fraction=0.04, pad=0.03)
cb.outline.set_visible(False)
save(fig, __file__)

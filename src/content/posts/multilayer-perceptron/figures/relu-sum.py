from plotstyle import plt, np, COLORS, save

x = np.linspace(-1, 4.5, 551)
h = [np.maximum(0, x), np.maximum(0, x - 1.5), np.maximum(0, x - 3)]
cols = ["#0072b2", "#d55e00", "#a0478f"]
labs = [r"$h_1 = \mathrm{ReLU}(x)$", r"$h_2 = \mathrm{ReLU}(x - 1.5)$", r"$h_3 = \mathrm{ReLU}(x - 3)$"]
y = h[0] - 2 * h[1] + 2 * h[2]

fig, (a, b) = plt.subplots(1, 2, figsize=(9, 3.4))
for hi, c, l in zip(h, cols, labs):
    a.plot(x, hi, color=c, label=l)
a.set_title("three neurons")
a.legend(loc="upper left", fontsize=10)
a.set_ylim(-0.3, 4.6)
b.plot(x, y, color=COLORS[0])
b.set_title(r"output $\hat{y} = h_1 - 2h_2 + 2h_3$")
b.set_ylim(-0.3, 2.3)
for ax in (a, b):
    ax.set_xlim(-1, 4.5)
    ax.set_xlabel("$x$")
    for k in (0, 1.5, 3):
        ax.axvline(k, color=COLORS[0], lw=0.8, ls=":")
fig.tight_layout()
save(fig, __file__)

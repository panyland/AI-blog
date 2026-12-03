from plotstyle import plt, np, COLORS, save

fig, axes = plt.subplots(1, 3, figsize=(9, 3.2), sharey=True)
cases = [
    (lambda x: x**2, lambda x: 2 * x, "$f'' > 0$: bends up", COLORS[2]),
    (lambda x: -(x**2), lambda x: -2 * x, "$f'' < 0$: bends down", COLORS[1]),
    (lambda x: 0.6 * x, lambda x: 0.6 + 0 * x, "$f'' = 0$: no bend", COLORS[0]),
]
x = np.linspace(-1.6, 1.6, 200)
for ax, (f, df, title, c) in zip(axes, cases):
    ax.plot(x, f(x), color=c, lw=2.2)
    for x0 in (-1, 0, 1):
        t = np.linspace(x0 - 0.45, x0 + 0.45, 2)
        ax.plot(t, f(x0) + df(x0) * (t - x0), color=COLORS[3], lw=1.6)
        ax.plot(x0, f(x0), "o", color=COLORS[3], ms=5, zorder=5)
        ax.text(x0, f(x0) + (0.35 if c != COLORS[1] else -0.55), f"{df(x0):g}", ha="center", fontsize=10, color=COLORS[3])
    ax.set_title(title, fontsize=12)
    ax.set_xlim(-1.7, 1.7)
    ax.set_ylim(-2.4, 2.4)
    ax.set_xticks([-1, 0, 1])
    ax.set_xlabel("$x$")
save(fig, __file__)

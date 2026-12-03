from plotstyle import plt, np, COLORS, HIGHLIGHT, save

fig, axes = plt.subplots(1, 2, figsize=(9, 3.6))
cases = [
    (lambda p: -7 * np.log(p) - 3 * np.log(1 - p), np.linspace(0.12, 0.97, 300), (0.25, 0.92), "convex", "$p$", (5, 14)),
    (lambda x: x**4 - 4 * x**2 + x, np.linspace(-2.1, 2.0, 300), (-1.5, 1.4), "not convex", r"$\theta$", (-7, 4)),
]
for ax, (f, x, (a, b), title, xl, ylim) in zip(axes, cases):
    ax.plot(x, f(x), color=COLORS[0], lw=2.2)
    ax.plot([a, b], [f(a), f(b)], color=COLORS[1], lw=1.8)
    ax.plot([a, b], [f(a), f(b)], "o", color=COLORS[1], ms=6, zorder=5)
    ax.set_title(title, fontsize=12)
    ax.set_xlabel(xl)
    ax.set_ylim(*ylim)
axes[0].set_ylabel("$f$")
# Shade where the curve rises above the chord on the non-convex side.
f = cases[1][0]
x = np.linspace(-1.5, 1.4, 300)
chord = f(-1.5) + (f(1.4) - f(-1.5)) * (x + 1.5) / 2.9
axes[1].fill_between(x, chord, f(x), where=f(x) > chord, color=HIGHLIGHT, alpha=0.5)
save(fig, __file__)

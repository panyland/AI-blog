from plotstyle import plt, np, COLORS, save

x = np.linspace(-2.1, 2.0, 400)
f = lambda x: x**4 - 4 * x**2 + x
fig, ax = plt.subplots()
ax.plot(x, f(x), color=COLORS[0], lw=2)
# Flat points: roots of f'(x) = 4x^3 - 8x + 1.
pts = sorted(np.roots([4, 0, -8, 1]).real)
labels = ["global minimum", "local maximum", "local minimum"]
colors = [COLORS[1], COLORS[2], COLORS[3]]
offsets = [(0, -1.1), (0, 0.7), (0, -1.1)]
for p, lab, c, (dx, dy) in zip(pts, labels, colors, offsets):
    ax.plot(p, f(p), "o", color=c, ms=8, zorder=5)
    ax.plot([p - 0.35, p + 0.35], [f(p)] * 2, color=c, lw=1.5, ls="--")
    ax.text(p + dx, f(p) + dy, lab, color=c, ha="center", fontsize=12)
ax.set_xlim(-2.1, 2.0)
ax.set_ylim(-7, 4)
ax.set_xlabel(r"$\theta$")
ax.set_ylabel(r"$f(\theta)$")
save(fig, __file__)

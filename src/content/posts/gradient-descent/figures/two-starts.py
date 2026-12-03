from plotstyle import plt, np, COLORS, save

f = lambda t: t**4 - 4 * t**2 + t
df = lambda t: 4 * t**3 - 8 * t + 1
x = np.linspace(-2.1, 2.0, 400)
fig, ax = plt.subplots()
ax.plot(x, f(x), color=COLORS[0], lw=2)
for t0, col in ((0.0, COLORS[1]), (0.3, COLORS[2])):
    pts = [t0]
    for _ in range(12):
        pts.append(pts[-1] - 0.05 * df(pts[-1]))
    ax.plot(pts, [f(p) for p in pts], "-o", color=col, lw=1.4, ms=5, label=rf"start at $\theta = {t0:g}$")
    ax.plot(pts[0], f(pts[0]), "s", color=col, ms=8)
ax.set_xlim(-2.1, 2.0)
ax.set_ylim(-7, 4)
ax.set_xlabel(r"$\theta$")
ax.set_ylabel(r"$f(\theta)$")
ax.legend(frameon=False, loc="upper center")
save(fig, __file__)

from plotstyle import plt, np, COLORS, save

f = lambda x: (x - 2) ** 2 + 1
x = np.linspace(-0.4, 3.6, 300)
fig, ax = plt.subplots()
ax.plot(x, f(x), color=COLORS[0], lw=2)
pts = [0.0]
for _ in range(5):
    pts.append(pts[-1] - 0.25 * 2 * (pts[-1] - 2))
for k, (a, b) in enumerate(zip(pts, pts[1:])):
    ax.annotate("", xy=(b, f(b)), xytext=(a, f(a)), arrowprops=dict(arrowstyle="-|>", color=COLORS[1], lw=1.8, mutation_scale=14, shrinkA=4, shrinkB=4))
for k, p in enumerate(pts):
    ax.plot(p, f(p), "o", color=COLORS[1], ms=6, zorder=5)
for k, p in enumerate(pts[:3]):
    ax.text(p + 0.1, f(p) + 0.3, f"$x_{k} = {p:g}$", color=COLORS[1], fontsize=11)
ax.set_xlim(-0.4, 3.6)
ax.set_ylim(0, 6.5)
ax.set_xlabel("$x$")
ax.set_ylabel("$f(x)$")
save(fig, __file__)

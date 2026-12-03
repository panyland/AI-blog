from plotstyle import plt, np, COLORS, save

f = lambda x: x**2
fig, axes = plt.subplots(1, 4, figsize=(10, 3), sharey=True)
x = np.linspace(-2.3, 2.3, 200)
cases = [(0.05, "η = 0.05: too small"), (0.4, "η = 0.4: good"), (0.9, "η = 0.9: zig-zag"), (1.1, "η = 1.1: blows up")]
for ax, (eta, title) in zip(axes, cases):
    ax.plot(x, f(x), color=COLORS[0], lw=1.8)
    pts = [-1.6]
    for _ in range(6):
        pts.append(pts[-1] - eta * 2 * pts[-1])
    pts = [p for p in pts if abs(p) < 2.3]
    ax.plot(pts, [f(p) for p in pts], "-o", color=COLORS[1], lw=1.4, ms=5)
    ax.set_title(title, fontsize=12)
    ax.set_xlim(-2.3, 2.3)
    ax.set_ylim(-0.2, 5.3)
    ax.set_xticks([-2, 0, 2])
    ax.set_xlabel("$x$")
save(fig, __file__)

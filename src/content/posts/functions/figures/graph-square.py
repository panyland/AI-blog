from plotstyle import plt, np, COLORS, save, origin_axes

x = np.linspace(-3.2, 3.2, 300)
fig, ax = plt.subplots(figsize=(6, 4.4))
ax.plot(x, x**2, color=COLORS[2], lw=2.5)
for px, label, dx in [(3, "$(3, 9)$", -0.15), (-2, "$(-2, 4)$", -0.15), (2, "$(2, 4)$", 0.2)]:
    py = px**2
    ax.plot([px, px], [0, py], ls="--", color=COLORS[0], lw=1)
    ax.plot([0, px], [py, py], ls="--", color=COLORS[0], lw=1)
    ax.plot(px, py, "o", color=COLORS[1], ms=7, zorder=3)
    ax.text(px + dx, py + 0.5, label, fontsize=13, color=COLORS[1], ha="right" if dx < 0 else "left")
ax.text(1.9, 7.6, "$f(x) = x^2$", fontsize=14, color=COLORS[2], ha="right")
ax.set_xlim(-3.4, 3.6)
ax.set_ylim(-0.8, 10.5)
ax.set_xticks(range(-3, 4))
ax.set_yticks(range(0, 11, 2))
origin_axes(ax, negative_x=True)
save(fig, __file__)

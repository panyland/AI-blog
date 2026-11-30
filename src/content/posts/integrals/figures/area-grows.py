from plotstyle import plt, np, COLORS, HIGHLIGHT, save


def f(x):
    return 0.25 * x**2 - x + 2.5


a, x0, h = 0.5, 2.6, 0.4
fig, ax = plt.subplots(figsize=(7, 4))
t = np.linspace(a, x0, 200)
ax.fill_between(t, 0, f(t), color=HIGHLIGHT, alpha=0.45, lw=0)
ax.add_patch(plt.Rectangle((x0, 0), h, f(x0), color=COLORS[1], alpha=0.35, lw=0))
xs = np.linspace(0, 4.4, 300)
ax.plot(xs, f(xs), color=COLORS[2], lw=2.5)
ax.text(1.55, 0.55, "$A(x)$", fontsize=16, ha="center")
ax.annotate("height $f(x)$", xy=(x0 + h, f(x0) * 0.6), xytext=(x0 + h + 0.35, f(x0) * 0.6 + 0.9), fontsize=13,
            color=COLORS[1], arrowprops=dict(arrowstyle="-", color=COLORS[1], lw=1))
ax.annotate("", xy=(x0, -0.18), xytext=(x0 + h, -0.18), arrowprops=dict(arrowstyle="<->", color=COLORS[1], lw=1.2))
ax.text(x0 + h / 2, -0.55, "$h$", fontsize=14, color=COLORS[1], ha="center")
ax.set_xticks([a, x0])
ax.set_xticklabels(["$a$", "$x$"], fontsize=14)
ax.set_yticks([])
ax.set_xlim(0, 4.4)
ax.set_ylim(-0.8, 3.2)
ax.spines["left"].set_visible(False)
ax.spines["bottom"].set_position(("data", 0))
ax.grid(False)
ax.text(4.25, f(4.25) + 0.15, "$f$", fontsize=15, color=COLORS[2])
save(fig, __file__)

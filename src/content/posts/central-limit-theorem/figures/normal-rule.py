from plotstyle import plt, np, COLORS, HIGHLIGHT, MUTED, save

x = np.linspace(-4, 4, 600)
f = np.exp(-x**2 / 2) / np.sqrt(2 * np.pi)
fig, ax = plt.subplots(figsize=(8, 3.8))
for k, alpha in [(3, 0.18), (2, 0.3), (1, 0.45)]:
    m = np.abs(x) <= k
    ax.fill_between(x[m], f[m], color=COLORS[2], alpha=alpha, lw=0)
ax.plot(x, f, color=COLORS[0], lw=2)
for k, label, y in [(1, "68 %", 0.43), (2, "95 %", 0.47), (3, "99.7 %", 0.51)]:
    ax.annotate("", xy=(-k, y), xytext=(k, y), arrowprops=dict(arrowstyle="<->", color=MUTED, lw=1.2))
    ax.text(0, y + 0.006, label, ha="center", va="bottom", fontsize=11, color=MUTED)
ax.set_xticks(range(-3, 4))
ax.set_xlim(-4, 4)
ax.set_ylim(0, 0.56)
ax.set_yticks([])
ax.spines["left"].set_visible(False)
ax.set_xlabel("standard errors from the mean, $z$")
save(fig, __file__)

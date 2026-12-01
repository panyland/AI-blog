from math import erf

from plotstyle import plt, np, COLORS, MUTED, save

fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(10, 3.8), sharey=True)

# Left: staircase for the number of heads in three tosses.
steps = [0, 1 / 8, 4 / 8, 7 / 8, 1]
edges = [-1, 0, 1, 2, 3, 4]
for i, F in enumerate(steps):
    ax1.plot([edges[i], edges[i + 1]], [F, F], color=COLORS[1])
for k in range(4):
    ax1.plot(k, steps[k + 1], "o", color=COLORS[1], ms=6)
    ax1.plot(k, steps[k], "o", mfc="white", mec=COLORS[1], ms=6)
ax1.annotate(r"$F(1) = \frac{1}{2}$", xy=(1, 0.5), xytext=(1.4, 0.3), fontsize=12,
             arrowprops=dict(arrowstyle="-", color=MUTED, lw=1))
ax1.set_xlim(-1, 4)
ax1.set_xticks([0, 1, 2, 3])
ax1.set_xlabel("heads")
ax1.set_title("number of heads in three tosses")

# Right: smooth S-curve for height, normal with centre 165 cm and spread 7 cm.
x = np.linspace(135, 195, 400)
F = 0.5 * (1 + np.vectorize(erf)((x - 165) / (7 * np.sqrt(2))))
ax2.plot(x, F, color=COLORS[2])
ax2.plot([135, 165, 165], [0.5, 0.5, 0], color=MUTED, lw=1, ls="--")
ax2.plot(165, 0.5, "o", color=COLORS[2], ms=6)
ax2.text(167, 0.44, r"$F(165) = 0.5$", fontsize=12)
ax2.set_xlim(135, 195)
ax2.set_xlabel("height (cm)")
ax2.set_title("height")

ax1.set_ylabel(r"$F(x) = P(X \leq x)$")
ax1.set_ylim(0, 1.05)
for a in (ax1, ax2):
    a.set_axisbelow(True)
save(fig, __file__)

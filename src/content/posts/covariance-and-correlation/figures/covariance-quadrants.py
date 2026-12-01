from plotstyle import plt, np, COLORS, MUTED, save
from _data import H, Wt, XLIM, YLIM, MU

fig, ax = plt.subplots(figsize=(6.5, 5))
prod = (H - MU[0]) * (Wt - MU[1])
ax.scatter(H[prod >= 0], Wt[prod >= 0], s=10, color=COLORS[2], alpha=0.6, lw=0, label="product positive")
ax.scatter(H[prod < 0], Wt[prod < 0], s=10, color=COLORS[1], alpha=0.6, lw=0, label="product negative")
ax.axvline(MU[0], color=MUTED, ls="--", lw=1.2)
ax.axhline(MU[1], color=MUTED, ls="--", lw=1.2)
for x, y, t, c in [(185, 92, "+ × + = +", COLORS[2]), (145, 35, "− × − = +", COLORS[2]),
                   (145, 92, "− × + = −", COLORS[1]), (185, 35, "+ × − = −", COLORS[1])]:
    ax.text(x, y, t, ha="center", va="center", fontsize=12, color=c,
            bbox=dict(boxstyle="round,pad=0.25", fc="white", ec="none", alpha=0.85))
ax.set_xlim(*XLIM)
ax.set_ylim(*YLIM)
ax.set_xlabel("height (cm)")
ax.set_ylabel("weight (kg)")
ax.legend(loc="upper center", bbox_to_anchor=(0.5, -0.13), ncol=2)
save(fig, __file__)

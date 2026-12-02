from plotstyle import plt, np, COLORS, MUTED, save
from scipy import stats

q = np.linspace(0, 0.4, 600)
prior = stats.beta(2, 30).pdf(q)
lik = q**3 * (1 - q) ** 17
post_d = stats.beta(5, 47)
post = post_d.pdf(q)
peak = lambda f: f / f.max()

fig, axes = plt.subplots(1, 3, figsize=(11, 3.4), sharey=True)
specs = [
    (axes[0], peak(prior), COLORS[3], "prior: what was known before"),
    (axes[1], peak(lik), COLORS[0], "likelihood: 3 errors in 20 labels"),
    (axes[2], peak(post), COLORS[1], "posterior: prior × likelihood"),
]
for ax, f, color, title in specs:
    ax.plot(q, f, color=color, lw=2.2, zorder=3)
    ax.fill_between(q, f, color=color, alpha=0.15, lw=0)
    ax.set_title(title, fontsize=12)
    ax.set_xlim(0, 0.4)
    ax.set_ylim(0, 1.12)
    ax.set_yticks([])
    ax.spines["left"].set_visible(False)
    ax.set_xticks([0, 0.1, 0.2, 0.3, 0.4])
    ax.set_xlabel("error rate $q$")
axes[2].plot(q, peak(prior), color=COLORS[3], lw=1.2, ls="--", zorder=2)
axes[2].plot(q, peak(lik), color=COLORS[0], lw=1.2, ls="--", zorder=2)
lo, hi = post_d.ppf([0.025, 0.975])
m = (q >= lo) & (q <= hi)
axes[2].fill_between(q[m], peak(post)[m], color=COLORS[1], alpha=0.3, lw=0)
for ax, x in [(axes[0], 2 / 32), (axes[1], 0.15), (axes[2], 5 / 52)]:
    ax.axvline(x, color=MUTED, ls=":", lw=1.2)
fig.subplots_adjust(wspace=0.32)
for a, b, sym in [(axes[0], axes[1], "×"), (axes[1], axes[2], "→")]:
    x = (a.get_position().x1 + b.get_position().x0) / 2
    fig.text(x, 0.55, sym, fontsize=24, ha="center", va="center", color=MUTED)
save(fig, __file__)

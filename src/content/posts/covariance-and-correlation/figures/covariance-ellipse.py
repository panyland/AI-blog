from matplotlib.patches import Ellipse

from plotstyle import plt, np, COLORS, save
from _data import H, Wt, XLIM, YLIM, MU, COV

vals, vecs = np.linalg.eigh(COV)  # ascending
fig, ax = plt.subplots(figsize=(6, 6))
ax.scatter(H, Wt, s=10, color=COLORS[2], alpha=0.35, lw=0)
angle = np.degrees(np.arctan2(vecs[1, 1], vecs[0, 1]))
ax.add_patch(Ellipse(MU, 2 * 2 * np.sqrt(vals[1]), 2 * 2 * np.sqrt(vals[0]), angle=angle,
                     fill=False, ec=COLORS[0], lw=1.5))
for v, lam, c in [(vecs[:, 1], vals[1], COLORS[1]), (vecs[:, 0], vals[0], COLORS[3])]:
    end = MU + 2 * np.sqrt(lam) * v
    ax.annotate("", xy=end, xytext=MU, arrowprops=dict(arrowstyle="-|>", color=c, lw=2.4, mutation_scale=16))
ax.set_xlim(130, 200)
ax.set_ylim(*YLIM)
ax.set_aspect("equal")
ax.set_xlabel("height (cm)")
ax.set_ylabel("weight (kg)")
save(fig, __file__)

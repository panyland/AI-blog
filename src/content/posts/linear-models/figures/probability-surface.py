import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from plotstyle import plt, np, COLORS, MUTED, INK, save
from _spam import links, caps, spam, w, sigmoid

fig = plt.figure(figsize=(7.5, 5.2))
ax = fig.add_subplot(projection="3d")
L, C = np.meshgrid(np.linspace(0, 12, 40), np.linspace(0, 40, 40))
P = sigmoid(w[0] + w[1] * L + w[2] * C)
ax.plot_surface(L, C, P, cmap="coolwarm", vmin=-0.15, vmax=1.15, alpha=0.6, edgecolor="#9aa0a6", lw=0.15)
# Decision boundary: w0 + w1 l + w2 c = 0, drawn on the floor and on the sheet at height 0.5.
l = np.linspace(0, 12, 50)
c = -(w[0] + w[1] * l) / w[2]
keep = (c >= 0) & (c <= 40)
ax.plot(l[keep], c[keep], 0 * l[keep], color=INK, lw=2.2)
ax.plot(l[keep], c[keep], 0.5 + 0 * l[keep], color=INK, lw=1.5, ls="--")
ax.scatter(links[spam == 1], caps[spam == 1], 1, color=COLORS[1], s=16, depthshade=False)
ax.scatter(links[spam == 0], caps[spam == 0], 0, color=COLORS[2], s=16, depthshade=False)
ax.set_xlabel("number of links", labelpad=6)
ax.set_ylabel("capital letters (%)", labelpad=6)
ax.set_zlabel("probability of spam", labelpad=6)
ax.set_zticks([0, 0.5, 1])
ax.view_init(elev=24, azim=-122)
for axis in (ax.xaxis, ax.yaxis, ax.zaxis):
    axis.pane.set_facecolor("white")
    axis.pane.set_edgecolor("#e3e8df")
    axis._axinfo["grid"]["color"] = "#e3e8df"
save(fig, __file__)

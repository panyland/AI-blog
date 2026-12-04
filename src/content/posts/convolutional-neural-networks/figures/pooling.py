from matplotlib.patches import Rectangle
from plotstyle import plt, np, save

M = np.array([[3, 1, 0, 2], [0, 2, 1, 1], [1, 0, 4, 2], [2, 1, 0, 3]])
P = M.reshape(2, 2, 2, 2).max((1, 3))
cols = ["#cfe1ee", "#f6dccd", "#e4d3ea", "#e4e8e1"]
fig, ax = plt.subplots(figsize=(6.4, 2.6))
ax.axis("off"); ax.set_aspect("equal")
for r in range(4):
    for c in range(4):
        ax.add_patch(Rectangle((c, 3 - r), 1, 1, facecolor=cols[(r // 2) * 2 + c // 2], edgecolor="#9aa39a"))
        is_max = M[r, c] == P[r // 2, c // 2]
        ax.text(c + 0.5, 3.5 - r, str(M[r, c]), ha="center", va="center", fontsize=13, fontweight="bold" if is_max else "normal")
for r in range(2):
    for c in range(2):
        ax.add_patch(Rectangle((6.5 + c, 2 - r), 1, 1, facecolor=cols[r * 2 + c], edgecolor="#9aa39a"))
        ax.text(7 + c, 2.5 - r, str(P[r, c]), ha="center", va="center", fontsize=13, fontweight="bold")
ax.annotate("", (6.2, 2), (4.3, 2), arrowprops=dict(arrowstyle="-|>", color="#5d6570", lw=1.3))
ax.text(5.25, 2.25, "2 × 2 max", ha="center", fontsize=11, color="#2b2e33")
ax.text(2, -0.5, "feature map, 4 × 4", ha="center", fontsize=11)
ax.text(7.5, 0.5, "pooled, 2 × 2", ha="center", fontsize=11)
ax.set_xlim(-0.2, 8.7); ax.set_ylim(-0.9, 4.2)
save(fig, __file__)

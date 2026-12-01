from plotstyle import plt, save
from _grid import draw

fig, ax = plt.subplots(figsize=(9, 5.4))
draw(ax, fade=("AI",))
ax.legend(loc="upper center", bbox_to_anchor=(0.5, 0.0), ncol=2, fontsize=12, markerscale=1.6)
save(fig, __file__)

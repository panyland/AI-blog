from plotstyle import plt, save
from _gridfig import PURPLE, grid

fig, ax = plt.subplots(figsize=(3.4, 3.4))
grid(ax)
# one of the shortest routes: up the left edge, then right along the top, stopping at the goal's edge
ax.plot([0.5, 0.5, 4.08], [0.5, 4.5, 4.5], color=PURPLE, lw=3, alpha=0.6, solid_capstyle="round", solid_joinstyle="round")
save(fig, __file__)

from matplotlib.patches import Circle, Ellipse
from plotstyle import plt, np, save

INK, MUTED = "#2b2e33", "#5d6570"
BLUE, ORANGE = "#0072b2", "#d55e00"
rng = np.random.default_rng(5)

# Made-up codes of a VAE: each training image becomes a small cloud with a mean and a standard deviation per
# coordinate. The means are spread like a standard normal, circles on the left and squares on the right, as in the
# illustrated decoder in _blobs.py.
fig, ax = plt.subplots(figsize=(5.6, 5.0))
for rad in (1, 2):
    ax.add_patch(Circle((0, 0), rad, fill=False, ls="--", lw=1.2, color=MUTED))
for k in range(50):
    mu = rng.normal(0, 0.8, 2)
    square = mu[0] > 0
    sd = rng.uniform(0.18, 0.4, 2)
    color = ORANGE if square else BLUE
    ax.add_patch(Ellipse(mu, 2 * sd[0], 2 * sd[1], facecolor=color, alpha=0.18, edgecolor=color, lw=1.0))
    ax.plot(*mu, "o", color=color, ms=3)
ax.plot([], [], "o", color=BLUE, label="circles")
ax.plot([], [], "o", color=ORANGE, label="squares")
ax.set_xlim(-3, 3)
ax.set_ylim(-3, 3)
ax.set_xticks(range(-3, 4))
ax.set_yticks(range(-3, 4))
ax.set_xlabel(r"$z_1$")
ax.set_ylabel(r"$z_2$")
ax.set_aspect("equal")
ax.legend(loc="upper right", handletextpad=0.2)
save(fig, __file__)

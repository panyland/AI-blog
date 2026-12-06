from matplotlib.offsetbox import AnnotationBbox, OffsetImage
from plotstyle import plt, np, save
from _blobs import render

INK, MUTED = "#2b2e33", "#5d6570"
BLUE, ORANGE = "#0072b2", "#d55e00"
rng = np.random.default_rng(3)

# Made-up codes for what a plain autoencoder with a 2-number bottleneck might learn: each shape gets its own bent
# patch, position and size run along different directions in each, and the space between them is empty.
def code(pos, r, square):
    u, v = (pos - 8) / 3.5, (r - 3) / 1.2
    if square:
        return np.array([4.2 + 2.3 * v - 0.5 * u ** 2, -2.6 + 2.0 * u + 0.4 * v ** 2])
    return np.array([-4.0 + 2.5 * u + 0.6 * v ** 2, 2.8 + 1.5 * v + 0.8 * u ** 2])


n = 70
data = [(rng.uniform(4.5, 11.5), rng.uniform(1.8, 4.2), s) for s in (0, 1) for _ in range(n)]
fig, ax = plt.subplots(figsize=(7.4, 5.6))
for s, color, name in ((0, BLUE, "circles"), (1, ORANGE, "squares")):
    pts = np.array([code(p, r, s) for p, r, sq in data if sq == s])
    sizes = np.array([r for p, r, sq in data if sq == s])
    ax.scatter(pts[:, 0], pts[:, 1], s=6 + 9 * (sizes - 1.5) ** 2, color=color, alpha=0.75, lw=0, label=name)


def thumb(img, xy, box_xy, color):
    ab = AnnotationBbox(OffsetImage(img, cmap="Greys", norm=plt.Normalize(0, 1), zoom=2.4, interpolation="nearest"), xy,
                        xybox=box_xy, boxcoords="data", pad=0.15, bboxprops=dict(edgecolor=color, lw=1.4),
                        arrowprops=dict(arrowstyle="-", color=color, lw=1.0, shrinkA=0, shrinkB=2))
    ax.add_artist(ab)


for pos, r, box in ((5.0, 2.0, (-8.6, 0.3)), (11.0, 2.2, (-1.2, 5.8)), (8.0, 4.0, (-6.6, 6.6))):
    thumb(render(pos, r, 0), code(pos, r, 0), box, BLUE)
for pos, r, box in ((5.0, 3.6, (8.4, -6.0)), (11.0, 2.0, (2.4, 1.8)), (8.0, 2.0, (0.9, -6.6))):
    thumb(render(pos, r, 1), code(pos, r, 1), box, ORANGE)

# two points in the empty space and what the decoder makes of them
pad = lambda im: np.pad(im, 1, mode="edge")
def blur(im, k=2):
    for _ in range(k):
        p = pad(im)
        im = sum(p[1 + dy:17 + dy, 1 + dx:17 + dx] for dy in (-1, 0, 1) for dx in (-1, 0, 1)) / 9
    return im
g1 = np.clip(0.5 * render(5.5, 2.6, 0) + 0.45 * render(10.5, 3.4, 1) + 0.25 * blur(rng.normal(0, 1, (16, 16))), 0, 1)
g2 = np.clip(0.35 + 0.9 * blur(rng.normal(0, 1, (16, 16)), 1) + 0.3 * render(9, 4.5, 0.5), 0, 1)
for xy, img, box in (((0.4, 0.2), g1, (-3.2, -4.4)), ((6.8, 4.6), g2, (8.6, 6.4))):
    ax.plot(*xy, marker="x", color=INK, ms=10, mew=2.2, zorder=5)
    thumb(img, xy, box, INK)
ax.text(-3.2, -6.1, "empty space:\nnot a blob", ha="center", va="top", fontsize=10.5, color=INK)

ax.set_xlim(-10.5, 10.5)
ax.set_ylim(-8.0, 8.0)
ax.set_xticks(range(-10, 11, 5))
ax.set_yticks(range(-5, 6, 5))
ax.set_xlabel(r"$z_1$")
ax.set_ylabel(r"$z_2$")
ax.set_aspect("equal")
ax.legend(loc="lower left", markerscale=1.3, handletextpad=0.3)
save(fig, __file__)

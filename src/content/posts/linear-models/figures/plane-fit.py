import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from plotstyle import plt, np, COLORS, MUTED, INK, HIGHLIGHT, save

# House prices (thousand €) from size (m²) and age (years): price = 50 + 2.5 size − 1.2 age + noise.
rng = np.random.default_rng(3)
n = 40
size = rng.uniform(40, 160, n)
age = rng.uniform(0, 60, n)
price = 50 + 2.5 * size - 1.2 * age + rng.normal(0, 25, n)
A = np.c_[np.ones(n), size, age]
b, w_size, w_age = np.linalg.lstsq(A, price, rcond=None)[0]
print(f"b = {b:.1f}, w_size = {w_size:.2f}, w_age = {w_age:.2f}")

fig = plt.figure(figsize=(7, 5))
ax = fig.add_subplot(projection="3d")
s, a = np.meshgrid(np.linspace(40, 160, 12), np.linspace(0, 60, 12))
ax.plot_surface(s, a, b + w_size * s + w_age * a, color=HIGHLIGHT, alpha=0.45, edgecolor="#c9b56a", lw=0.4)
fitted = A @ [b, w_size, w_age]
for i in range(n):
    ax.plot([size[i]] * 2, [age[i]] * 2, [fitted[i], price[i]], color=MUTED, lw=0.8)
above = price >= fitted
ax.scatter(size[above], age[above], price[above], color=COLORS[1], s=18, depthshade=False)
ax.scatter(size[~above], age[~above], price[~above], color=COLORS[1], s=18, depthshade=False, alpha=0.55)
ax.set_xlabel("size (m²)", labelpad=6)
ax.set_ylabel("age (years)", labelpad=6)
ax.set_zlabel("price (k€)", labelpad=6)
ax.view_init(elev=18, azim=-58)
for axis in (ax.xaxis, ax.yaxis, ax.zaxis):
    axis.pane.set_facecolor("white")
    axis.pane.set_edgecolor("#e3e8df")
    axis._axinfo["grid"]["color"] = "#e3e8df"
save(fig, __file__)

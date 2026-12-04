import json
from pathlib import Path

from matplotlib.colors import ListedColormap
from plotstyle import plt, np, save

R = json.loads(Path(__file__).with_name("_results.json").read_text())
D = R["data"]
BLUE, ORANGE = "#0072b2", "#d55e00"
panels = [
    ("no regularization, epoch 1500", R["reg_plain"]["grids"]["1500"], R["reg_plain"]["va_acc"][-1]),
    (f"early stopping, epoch {R['reg_plain']['best']}", R["reg_plain"]["grids"][str(R["reg_plain"]["best"])], R["reg_plain"]["va_acc"][R["reg_plain"]["best"]]),
    ("weight decay, epoch 1500", R["reg_wd"]["grids"]["1500"], R["reg_wd"]["va_acc"][-1]),
    ("dropout, epoch 1500", R["reg_dropout"]["grids"]["1500"], R["reg_dropout"]["va_acc"][-1]),
]
fig, axs = plt.subplots(1, 4, figsize=(12, 3.3))
xs = np.linspace(-2, 2, 200)
for ax, (title, g, acc) in zip(axs, panels):
    Z = np.array([int(ch) for ch in g]).reshape(60, 80)
    ax.imshow(Z, extent=(-2, 2, -1.5, 1.5), cmap=ListedColormap(["#c7dcec", "#f3cdb6"]), aspect="auto", interpolation="nearest")
    ax.plot(xs, 0.8 * np.sin(2 * xs), color="#2b2e33", lw=1.2, ls="--")
    c = np.array(D["c"])
    ax.scatter(np.array(D["x"]), np.array(D["y"]), c=np.where(c == 1, ORANGE, BLUE), s=9, edgecolor="white", linewidth=0.4)
    ax.set_title(f"{title}\nvalidation accuracy {acc * 100:.1f} %", fontsize=11)
    ax.set_xticks([]); ax.set_yticks([]); ax.grid(False)
    for s in ax.spines.values():
        s.set_visible(True)
fig.tight_layout()
save(fig, __file__)

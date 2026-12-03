import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from plotstyle import plt, COLORS, MUTED, INK, HIGHLIGHT, save
from matplotlib.patches import FancyBboxPatch

fig, ax = plt.subplots(figsize=(10, 4.2))
ax.set_xlim(0, 11)
ax.set_ylim(0, 5)
ax.axis("off")

# (x, y, title, detail, stage) for each box; the loop runs data -> model -> loss -> optimizer -> back to model.
boxes = {
    "data": (1.4, 3.6, "Data", "pairs $(\\mathbf{x}, y)$", "Statistics: a sample\nfrom a distribution"),
    "model": (5.5, 3.6, "Model", "$\\hat{y} = f_{\\theta}(\\mathbf{x})$", "Foundations: functions,\nvectors, matrices"),
    "loss": (9.6, 3.6, "Loss", "how wrong $\\hat{y}$ is", "Statistics: likelihood,\ncross-entropy"),
    "opt": (5.5, 1.0, "Optimizer", "$\\theta \\leftarrow \\theta - \\eta \\nabla L$", "Optimization: gradient\ndescent, SGD, Adam"),
}
W, H = 2.5, 1.05
for key, (x, y0, title, detail, stage) in boxes.items():
    ax.add_patch(FancyBboxPatch((x - W / 2, y0 - H / 2), W, H, boxstyle="round,pad=0.04,rounding_size=0.12",
                                fc=HIGHLIGHT if key == "model" else "white", ec=INK, lw=1.6))
    ax.text(x, y0 + 0.2, title, ha="center", va="center", fontsize=13, color=INK, weight="bold")
    ax.text(x, y0 - 0.22, detail, ha="center", va="center", fontsize=11.5, color=INK)
    dy = 0.95 if key != "opt" else -0.95
    ax.text(x, y0 + dy, stage, ha="center", va="center", fontsize=10, color=MUTED, style="italic")


def arrow(a, b, label=None, rad=0.0, color=COLORS[1], lpos=None):
    ax.annotate("", xy=b, xytext=a, arrowprops=dict(arrowstyle="-|>", color=color, lw=2,
                                                       connectionstyle=f"arc3,rad={rad}", shrinkA=0, shrinkB=0))
    if label:
        ax.text(*lpos, label, ha="center", va="center", fontsize=10.5, color=color)


arrow((1.4 + W / 2, 3.6), (5.5 - W / 2, 3.6), "inputs $\\mathbf{x}$", lpos=(3.45, 3.85))
arrow((5.5 + W / 2, 3.6), (9.6 - W / 2, 3.6), "predictions $\\hat{y}$", lpos=(7.55, 3.85))
arrow((1.4, 3.6 - H / 2), (9.6 - W / 2 + 0.1, 3.6 - H / 2 - 0.05), None, rad=0.18)
ax.text(4.2, 2.72, "targets $y$", ha="center", va="center", fontsize=10.5, color=COLORS[1])
arrow((9.6, 3.6 - H / 2), (5.5 + W / 2, 1.0), "gradient $\\nabla L$", rad=-0.25, lpos=(9.3, 1.75))
arrow((5.5, 1.0 + H / 2), (5.5, 3.6 - H / 2), None)
ax.text(5.65, 2.3, "new $\\theta$", ha="left", va="center", fontsize=10.5, color=COLORS[1])
save(fig, __file__)

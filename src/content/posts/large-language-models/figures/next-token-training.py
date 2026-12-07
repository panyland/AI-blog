# One training sentence gives one next-token prediction per position. The made-up probabilities match the text.
from matplotlib.patches import FancyArrowPatch, FancyBboxPatch
from plotstyle import plt, save

INK, MUTED, BLUE, ORANGE = "#2b2e33", "#5d6570", "#0072b2", "#d55e00"
inputs = ["the", "cat", "eats", "fish"]
targets = ["cat", "eats", "fish", "."]
probs = [0.20, 0.25, 0.38, 0.60]
xs = [1.6 * i for i in range(4)]

fig, ax = plt.subplots(figsize=(7.6, 4.6))


def token(x, y, s, color):
    ax.add_patch(FancyBboxPatch((x - 0.5, y - 0.22), 1.0, 0.44, boxstyle="round,pad=0.02,rounding_size=0.1",
                                facecolor="white", edgecolor=color, lw=1.6))
    ax.text(x, y, s, ha="center", va="center", fontsize=13, color=INK)


def arrow(a, b, color=INK):
    ax.add_patch(FancyArrowPatch(a, b, arrowstyle="-|>", mutation_scale=11, color=color, lw=1.2, shrinkA=0, shrinkB=0))


# transformer box with the causal connections drawn inside
y0, y1 = 0.75, 2.05
ax.add_patch(FancyBboxPatch((xs[0] - 0.7, y0), xs[-1] - xs[0] + 1.4, y1 - y0,
                            boxstyle="round,pad=0.02,rounding_size=0.12", facecolor="#f4e3b0", edgecolor=INK, lw=1.3))
for i in range(4):
    for j in range(i, 4):
        ax.plot([xs[i], xs[j]], [y0 + 0.08, y1 - 0.08], color=MUTED, lw=0.9, alpha=0.7)
ax.text(xs[-1] + 0.85, (y0 + y1) / 2, "transformer\nblocks,\ncausal mask", ha="left", va="center", fontsize=11, color=INK)

# the output layer and softmax, one prediction per position
o0, o1 = 2.32, 2.78
ax.add_patch(FancyBboxPatch((xs[0] - 0.7, o0), xs[-1] - xs[0] + 1.4, o1 - o0,
                            boxstyle="round,pad=0.02,rounding_size=0.12", facecolor="white", edgecolor=INK, lw=1.3))
ax.text((xs[0] + xs[-1]) / 2, (o0 + o1) / 2, "output layer and softmax", ha="center", va="center", fontsize=11, color=INK)
ax.text(xs[-1] + 0.85, (o0 + o1) / 2, "a probability for\nevery token", ha="left", va="center", fontsize=11, color=INK)

for x, a, b, p in zip(xs, inputs, targets, probs):
    token(x, 0.3, a, BLUE)
    arrow((x, 0.52), (x, y0))
    arrow((x, y1), (x, o0))
    arrow((x, o1), (x, 3.06))
    token(x, 3.28, b, ORANGE)
    ax.text(x, 3.8, f"{p:.2f}", ha="center", va="center", fontsize=12, color=INK)

ax.text(xs[0] - 0.75, 0.3, "input", ha="right", va="center", fontsize=11, color=BLUE)
ax.text(xs[0] - 0.75, 3.28, "target", ha="right", va="center", fontsize=11, color=ORANGE)
ax.text(xs[0] - 0.75, 3.8, "probability\nof target", ha="right", va="center", fontsize=11, color=INK)

ax.set_xlim(-2.2, xs[-1] + 2.6)
ax.set_ylim(-0.05, 4.1)
ax.set_aspect("equal")
ax.axis("off")
save(fig, __file__)

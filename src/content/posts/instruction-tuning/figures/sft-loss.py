# One fine-tuning conversation as a row of next-token predictions. Only the answer positions count towards the loss.
# The made-up probabilities match the text and _experiments.py.
from matplotlib.patches import FancyArrowPatch, FancyBboxPatch
from plotstyle import plt, save

INK, MUTED, BLUE, ORANGE, OFF = "#2b2e33", "#5d6570", "#0072b2", "#d55e00", "#b8bec7"
inputs = ["eat", "?", "<assistant>", "the", "cat", "eats", "fish", "."]
targets = ["?", "<assistant>", "the", "cat", "eats", "fish", ".", "<end>"]
before = [None, None, 0.10, 0.20, 0.25, 0.38, 0.60, 0.10]
after = [None, None, 0.84, 0.90, 0.90, 0.40, 0.90, 0.95]
widths = [0.9, 1.75, 1.75, 0.9, 0.9, 0.9, 0.9, 1.1]
xs, x = [], 0.0
for w in widths:
    xs.append(x + w / 2)
    x += w + 0.12
right = x - 0.12

fig, ax = plt.subplots(figsize=(8.0, 3.6))


def token(x, y, w, s, color, text=INK):
    ax.add_patch(FancyBboxPatch((x - w / 2, y - 0.22), w, 0.44, boxstyle="round,pad=0.02,rounding_size=0.1",
                                facecolor="white", edgecolor=color, lw=1.6))
    ax.text(x, y, s, ha="center", va="center", fontsize=11 if len(s) < 5 else 9.5, color=text)


def arrow(a, b, color=INK):
    ax.add_patch(FancyArrowPatch(a, b, arrowstyle="-|>", mutation_scale=10, color=color, lw=1.1, shrinkA=0, shrinkB=0))


Y_IN, Y0, Y1, Y_T, Y_B, Y_A = 0.3, 0.8, 1.45, 2.05, 2.75, 3.25
ax.add_patch(FancyBboxPatch((-0.12, Y0), right + 0.24, Y1 - Y0, boxstyle="round,pad=0.02,rounding_size=0.12",
                            facecolor="#f4e3b0", edgecolor=INK, lw=1.3))
ax.text(right / 2, (Y0 + Y1) / 2, "language model", ha="center", va="center", fontsize=11.5, color=INK)
for i, (x, w) in enumerate(zip(xs, widths)):
    counted = before[i] is not None
    token(x, Y_IN, w, inputs[i], BLUE)
    arrow((x, Y_IN + 0.24), (x, Y0 - 0.02))
    arrow((x, Y1 + 0.02), (x, Y_T - 0.24), INK if counted else OFF)
    token(x, Y_T, w, targets[i], ORANGE if counted else OFF, INK if counted else MUTED)
    if counted:
        ax.text(x, Y_B, f"{before[i]:.2f}", ha="center", va="center", fontsize=11.5, color=INK)
        ax.text(x, Y_A, f"{after[i]:.2f}", ha="center", va="center", fontsize=11.5, color=INK)
ax.text((xs[0] + xs[1]) / 2, (Y_B + Y_A) / 2, "not counted\nin the loss", ha="center", va="center", fontsize=10, color=MUTED)
ax.text(-0.75, Y_IN, "…", ha="center", va="center", fontsize=14, color=MUTED)
ax.text(-0.3, Y_T, "target", ha="right", va="center", fontsize=10.5, color=ORANGE)
ax.text(-1.15, Y_IN, "input", ha="right", va="center", fontsize=10.5, color=BLUE)
ax.text(-0.3, Y_B, "probability before", ha="right", va="center", fontsize=10.5, color=INK)
ax.text(-0.3, Y_A, "probability after", ha="right", va="center", fontsize=10.5, color=INK)
# brackets under the inputs: prompt and answer
for a, b, s in [(0, 2, "end of the prompt"), (3, 7, "answer")]:
    x0, x1 = xs[a] - widths[a] / 2, xs[b] + widths[b] / 2
    ax.plot([x0, x0, x1, x1], [-0.08, -0.16, -0.16, -0.08], color=MUTED, lw=1)
    ax.text((x0 + x1) / 2, -0.24, s, ha="center", va="top", fontsize=10, color=MUTED)

ax.set_xlim(-2.6, right + 0.2)
ax.set_ylim(-0.6, 3.6)
ax.set_aspect("equal")
ax.axis("off")
save(fig, __file__)

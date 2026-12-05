from matplotlib.patches import FancyArrowPatch, FancyBboxPatch, Rectangle
from plotstyle import plt, COLORS, HIGHLIGHT, save

INK, BLUE = COLORS[0], "#0072b2"
WORDS = ["the", "a", "and", ".", "<end>", "cat", "dog", "mouse", "bird", "fish",
         "meat", "cheese", "seeds", "milk", "chases", "eats", "sees", "likes", "drinks"]
# made-up probabilities for the word after "cat" (an illustration, not a trained model)
P = {"chases": 0.22, "eats": 0.22, "drinks": 0.18, "sees": 0.18, ".": 0.12}
rest = (1 - sum(P.values())) / (len(WORDS) - len(P))
fig, ax = plt.subplots(figsize=(8.2, 4.4))
CH = 0.2
top = len(WORDS) * CH


def arrow(a, b):
    ax.add_patch(FancyArrowPatch(a, b, arrowstyle="-|>", mutation_scale=12, color=INK, lw=1.3, shrinkA=0, shrinkB=0))


def box(x, y, w, h, label):
    ax.add_patch(FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.02,rounding_size=0.12",
                                facecolor="#f4e3b0", edgecolor=INK, lw=1.3))
    ax.text(x + w / 2, y + h / 2, label, ha="center", va="center", fontsize=12)


# one-hot input
for k, w in enumerate(WORDS):
    y = top - (k + 1) * CH
    on = w == "cat"
    ax.add_patch(Rectangle((0.6, y), 0.3, CH, facecolor=HIGHLIGHT if on else "white", edgecolor=INK, lw=0.8))
    ax.text(0.75, y + CH / 2, "1" if on else "0", ha="center", va="center", fontsize=7.5, color=INK)
    ax.text(0.5, y + CH / 2, w, ha="right", va="center", fontsize=8.5, color=INK, fontweight="bold" if on else "normal")
ax.text(0.75, -0.3, "one-hot $\\mathbf{x}$\n19 numbers", ha="center", va="top", fontsize=10.5)

mid = top / 2
arrow((1.0, mid), (1.6, mid))
box(1.6, mid - 0.45, 1.5, 0.9, "look up\nrow of $E$")
arrow((3.1, mid), (3.7, mid))
# embedding
for k, v in enumerate([1.7, 1.0]):
    y = mid + 0.2 - k * 0.4
    ax.add_patch(Rectangle((3.7, y - 0.2), 0.5, 0.4, facecolor="#dce6f2", edgecolor=INK, lw=1.0))
    ax.text(3.95, y, f"{v}", ha="center", va="center", fontsize=10)
ax.text(3.95, mid - 0.55, "embedding $\\mathbf{e}$\n2 numbers", ha="center", va="top", fontsize=10.5)
arrow((4.3, mid), (4.9, mid))
box(4.9, mid - 0.45, 1.7, 0.9, "softmax\n$(W\\mathbf{e} + \\mathbf{b})$")
arrow((6.6, mid), (7.2, mid))

# output probabilities as bars
for k, w in enumerate(WORDS):
    y = top - (k + 1) * CH
    p = P.get(w, rest)
    ax.add_patch(Rectangle((7.3, y + 0.03), p * 9, CH - 0.06, facecolor=BLUE, edgecolor="none"))
    ax.text(7.3 + p * 9 + 0.08, y + CH / 2, w, ha="left", va="center", fontsize=8.5, color=INK)
ax.text(8.1, -0.3, "probability of\nthe next word", ha="center", va="top", fontsize=10.5)

ax.set_xlim(-0.5, 10.3)
ax.set_ylim(-1.0, top + 0.1)
ax.set_aspect("equal")
ax.axis("off")
save(fig, __file__)

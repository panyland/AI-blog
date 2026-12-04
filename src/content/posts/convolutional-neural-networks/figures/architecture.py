from matplotlib.patches import Rectangle
from plotstyle import plt, save

INK, MUTED = "#2b2e33", "#5d6570"
fig, ax = plt.subplots(figsize=(12, 4.2))
ax.axis("off")
ax.set_aspect("equal")
STEP = 0.07


def stack(x, side, channels, face, label, sub):
    """A stack of feature maps: one square per channel (up to 16), each side long, offset diagonally."""
    n = min(channels, 16)
    for k in range(n - 1, -1, -1):
        ax.add_patch(Rectangle((x + k * STEP, -side / 2 + k * STEP), side, side, facecolor=face, edgecolor=INK, lw=0.8))
    right = x + side + (n - 1) * STEP
    ax.text((x + right) / 2, -1.45, label, ha="center", va="top", fontsize=11, color=INK, fontweight="bold")
    ax.text((x + right) / 2, -1.85, sub, ha="center", va="top", fontsize=9.5, color=MUTED)
    return right


def column(x, n, face, label, sub):
    """A vector of n numbers, drawn as a column of small cells."""
    c = 0.13
    for k in range(n):
        ax.add_patch(Rectangle((x, n * c / 2 - (k + 1) * c), c, c, facecolor=face, edgecolor=INK, lw=0.8))
    ax.text(x + c / 2, -1.45, label, ha="center", va="top", fontsize=11, color=INK, fontweight="bold")
    ax.text(x + c / 2, -1.85, sub, ha="center", va="top", fontsize=9.5, color=MUTED)
    return x + c


def arrow(x0, x1, text):
    ax.annotate("", (x1, 0), (x0, 0), arrowprops=dict(arrowstyle="-|>", color=MUTED, lw=1.2))
    ax.text((x0 + x1) / 2, 0.2, text, ha="center", va="bottom", fontsize=9, color=INK, linespacing=1.3)


x = stack(0, 1.6, 1, "#ffffff", "16 × 16 × 1", "input image")
arrow(x + 0.2, x + 2.1, "conv 3 × 3\n8 filters, ReLU\n80 params")
x = stack(x + 2.3, 1.6, 8, "#dce6f2", "16 × 16 × 8", "8 feature maps")
arrow(x + 0.2, x + 1.5, "max pool\n2 × 2")
x = stack(x + 1.7, 0.8, 8, "#dce6f2", "8 × 8 × 8", "half the size")
arrow(x + 0.2, x + 2.1, "conv 3 × 3 × 8\n16 filters, ReLU\n1,168 params")
x = stack(x + 2.3, 0.8, 16, "#c9d9ec", "8 × 8 × 16", "16 feature maps")
arrow(x + 0.2, x + 1.5, "global\nmax pool")
x = column(x + 1.7, 16, "#c9d9ec", "16", "one per map")
arrow(x + 0.2, x + 1.4, "fully\nconnected\n34 params")
x = column(x + 1.55, 2, "#f4e3b0", "2", "X or +")
ax.set_xlim(-0.2, x + 0.4)
ax.set_ylim(-2.3, 1.75)
save(fig, __file__)

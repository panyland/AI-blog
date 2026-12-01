"""Shared layout for the image grids: 400 phone images on the left, 600 AI images on the right."""
from plotstyle import plt, np, COLORS, MUTED

ROWS = 25
BLOCKS = [("phone", 16, 280, 0.0), ("AI", 24, 300, 18.0)]  # name, columns, cats, x offset


def draw(ax, fade=()):
    for name, cols, cats, x0 in BLOCKS:
        i = np.arange(cols * ROWS)
        x, y = x0 + i % cols, i // cols
        cat = i < cats
        a = 0.12 if name in fade else 1.0
        ax.scatter(x[cat], y[cat], s=16, color=COLORS[1], alpha=a, lw=0, label="cat" if name == "phone" else None)
        ax.scatter(x[~cat], y[~cat], s=16, color=COLORS[2], alpha=a, lw=0, label="dog" if name == "phone" else None)
        ax.text(x0 + (cols - 1) / 2, ROWS + 0.6, f"{name} ({cols * ROWS})", ha="center", va="bottom", fontsize=12,
                color=MUTED if name in fade else COLORS[0])
    ax.set_xlim(-1, 43)
    ax.set_ylim(-1, ROWS + 3)
    ax.set_aspect("equal")
    ax.axis("off")

from plotstyle import plt, COLORS, HIGHLIGHT, MUTED, save

fig, ax = plt.subplots(figsize=(8, 4.6))
root = (0, 0)
first = {"phone": ((3, 1.5), 0.4), "AI": ((3, -1.5), 0.6)}
second = {
    "phone": [("cat", 0.7, 2.25), ("dog", 0.3, 0.75)],
    "AI": [("cat", 0.5, -0.75), ("dog", 0.5, -2.25)],
}


def edge(p, q, prob, hl):
    ax.plot([p[0], q[0]], [p[1], q[1]], color=COLORS[1] if hl else MUTED, lw=2.4 if hl else 1.4, zorder=1)
    ax.text((p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + 0.18, f"{prob:g}", ha="center", va="bottom", fontsize=12,
            color=COLORS[1] if hl else COLORS[0])


def node(p, text):
    ax.text(*p, text, ha="center", va="center", fontsize=12,
            bbox=dict(boxstyle="round,pad=0.3", fc="white", ec=MUTED, lw=1), zorder=2)


for src, (pos, p1) in first.items():
    edge(root, pos, p1, True)
    node(pos, src)
    for lab, p2, y in second[src]:
        leaf = (6, y)
        cat = lab == "cat"
        edge(pos, leaf, p2, cat)
        node(leaf, lab)
        ax.text(7.0, y, f"{p1:g} × {p2:g} = {p1 * p2:.2f}", ha="left", va="center", fontsize=12,
                color=COLORS[1] if cat else COLORS[0],
                bbox=dict(boxstyle="round,pad=0.25", fc=HIGHLIGHT, alpha=0.35, lw=0) if cat else None)
node(root, "image")
ax.set_xlim(-0.8, 10)
ax.set_ylim(-2.8, 2.8)
ax.axis("off")
save(fig, __file__)

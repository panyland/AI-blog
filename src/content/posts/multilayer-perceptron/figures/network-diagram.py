from plotstyle import plt, COLORS, save

INK, BLUE = COLORS[0], COLORS[2]
layers = [3, 5, 5, 2]
xs = [0, 2.2, 4.4, 6.6]
names = ["input layer\n$\\mathbf{x}$", "hidden layer 1\n$\\mathbf{h}^{(1)}$", "hidden layer 2\n$\\mathbf{h}^{(2)}$",
         "output layer\n$\\hat{\\mathbf{y}}$"]

fig, ax = plt.subplots(figsize=(7, 3.9))
pos = [[(x, (n - 1) / 2 - i) for i in range(n)] for x, n in zip(xs, layers)]
for a, b in zip(pos[:-1], pos[1:]):
    for p in a:
        for q in b:
            ax.plot([p[0], q[0]], [p[1], q[1]], color=INK, lw=0.6, alpha=0.35, zorder=1)
for k, (layer, name) in enumerate(zip(pos, names)):
    face = "white" if k == 0 else ("#dce6f2" if k < 3 else "#f4e3b0")
    for p in layer:
        ax.scatter(*p, s=520, color=face, edgecolor=INK, lw=1.3, zorder=3)
    ax.text(xs[k], -3.15, name, ha="center", va="top", fontsize=11, color=INK, linespacing=1.5)
for k, lab in enumerate(["$W^{(1)}, \\mathbf{b}^{(1)}$", "$W^{(2)}, \\mathbf{b}^{(2)}$", "$W^{(3)}, \\mathbf{b}^{(3)}$"]):
    ax.text((xs[k] + xs[k + 1]) / 2, 2.75, lab, ha="center", fontsize=11, color=BLUE)
ax.set_xlim(-0.8, 7.4)
ax.set_ylim(-4.5, 3.1)
ax.axis("off")
save(fig, __file__)

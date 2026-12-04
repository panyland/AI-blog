from matplotlib.patches import Circle, FancyArrowPatch, FancyBboxPatch
from plotstyle import plt, save

INK, MUTED = "#2b2e33", "#5d6570"
BLUE, ORANGE, PURPLE = "#0072b2", "#d55e00", "#a0478f"
fig, ax = plt.subplots(figsize=(8.6, 4.6))
ax.axis("off"); ax.set_aspect("equal")
ax.add_patch(FancyBboxPatch((0.6, -0.2), 7.6, 4.2, boxstyle="round,pad=0.05,rounding_size=0.3", facecolor="#f7f8f5", edgecolor="#c9cfc5", lw=1.2))


def arrow(a, b, color=INK, lw=1.4, style="-|>"):
    ax.add_patch(FancyArrowPatch(a, b, arrowstyle=style, mutation_scale=11, color=color, lw=lw, shrinkA=0, shrinkB=0))


def line(pts, color=INK, lw=1.4):
    xs, ys = zip(*pts)
    ax.plot(xs, ys, color=color, lw=lw, solid_capstyle="round")


def op(x, y, s, color=INK):
    ax.add_patch(Circle((x, y), 0.22, facecolor="white", edgecolor=color, lw=1.4, zorder=3))
    ax.text(x, y, s, ha="center", va="center", fontsize=13, zorder=4, color=color)


def gate(x, y, s, name, color):
    ax.add_patch(FancyBboxPatch((x - 0.32, y - 0.25), 0.64, 0.5, boxstyle="round,pad=0.02,rounding_size=0.08", facecolor="white", edgecolor=color, lw=1.6, zorder=3))
    ax.text(x, y, s, ha="center", va="center", fontsize=12, zorder=4, color=color)
    ax.text(x, y - 0.5, name, ha="center", va="top", fontsize=9.5, color=color)


Y_C = 3.3
# cell state conveyor belt
line([(0, Y_C), (2.08, Y_C)], color=PURPLE, lw=2.6)
line([(2.52, Y_C), (4.28, Y_C)], color=PURPLE, lw=2.6)
arrow((4.72, Y_C), (8.8, Y_C), color=PURPLE, lw=2.6)
op(2.3, Y_C, "×"); op(4.5, Y_C, "+")
ax.text(-0.05, Y_C + 0.18, "$c_{t-1}$", ha="right", va="bottom", fontsize=13, color=PURPLE)
ax.text(8.85, Y_C + 0.18, "$c_t$", ha="left", va="bottom", fontsize=13, color=PURPLE)
ax.text(5.6, Y_C + 0.3, "cell state", ha="center", fontsize=10, color=PURPLE)

# inputs h_{t-1} and x_t merge on a bus at the bottom
Y_B = 0.35
line([(0, Y_B), (6.2, Y_B)])
ax.text(-0.05, Y_B, "$h_{t-1}$", ha="right", va="center", fontsize=13)
arrow((1.3, -0.75), (1.3, Y_B - 0.02))
ax.text(1.3, -0.85, "$x_t$", ha="center", va="top", fontsize=13)

gates = [(2.3, "σ", "forget $f$", BLUE), (3.25, "σ", "input $i$", BLUE), (4.75, "tanh", "candidate $\\tilde c$", INK), (6.2, "σ", "output $o$", BLUE)]
Y_G = 1.3
for x, s, name, color in gates:
    arrow((x, Y_B), (x, Y_G - 0.27))
    gate(x, Y_G, s, name, color)
arrow((2.3, Y_G + 0.27), (2.3, Y_C - 0.24))
# input gate times candidate, into the +
op(4.0, 2.35, "×")
line([(3.25, Y_G + 0.27), (3.25, 2.35), (3.78, 2.35)])
line([(4.75, Y_G + 0.27), (4.75, 2.35), (4.22, 2.35)])
arrow((4.0, 2.57), (4.33, Y_C - 0.17))
# output: tanh(c_t) times o
ax.add_patch(FancyBboxPatch((6.88, 2.3), 0.64, 0.42, boxstyle="round,pad=0.02,rounding_size=0.08", facecolor="white", edgecolor=INK, lw=1.4, zorder=3))
ax.text(7.2, 2.51, "tanh", ha="center", va="center", fontsize=11, zorder=4)
line([(7.2, Y_C), (7.2, 2.74)])
op(7.2, 1.3, "×")
arrow((7.2, 2.28), (7.2, 1.53))
line([(6.2, Y_G + 0.27), (6.2, 1.75), (6.75, 1.75), (6.98, 1.4)])
line([(7.2, 1.08), (7.2, Y_B), (8.8, Y_B)])
arrow((8.4, Y_B), (8.8, Y_B))
ax.text(8.85, Y_B, "$h_t$", ha="left", va="center", fontsize=13)
ax.set_xlim(-0.8, 9.5); ax.set_ylim(-1.2, 4.2)
save(fig, __file__)

# LoRA as a data flow: the input goes through the frozen matrix W and, beside it, through the thin matrix A, which
# squeezes it to r numbers, and then B, which expands them back. The two results are added.
from matplotlib.patches import Polygon
from _diagram import FROZEN, INK, MUTED, ORANGE, arrow, box, elbow, finish, note
from plotstyle import plt, save

fig, ax = plt.subplots(figsize=(7.6, 4.6))
XW, XL = 3.0, 8.2  # centres of the frozen path and the LoRA path

box(ax, 5.6, 0.45, 3.4, 0.6, "input $\\mathbf{x}$, 4096 numbers", fontsize=10.5)
elbow(ax, [(3.9, 0.45), (XW, 0.45), (XW, 1.45)])
elbow(ax, [(7.3, 0.45), (XL, 0.45), (XL, 1.3)])

box(ax, XW, 2.9, 2.9, 2.9, "", face=FROZEN)
note(ax, XW, 3.25, "$W$", color=INK, fontsize=20)
note(ax, XW, 2.65, "frozen", color=INK, fontsize=11)
note(ax, XW, 2.15, "4096 × 4096\n16,777,216 weights", fontsize=9.5)

ax.add_patch(Polygon([(XL - 1.45, 1.3), (XL + 1.45, 1.3), (XL + 0.3, 2.45), (XL - 0.3, 2.45)], closed=True,
                     facecolor="#f3c9a8", edgecolor=ORANGE, lw=1.6))
note(ax, XL, 1.75, "$A$", color=INK, fontsize=16)
ax.add_patch(Polygon([(XL - 0.3, 3.35), (XL + 0.3, 3.35), (XL + 1.45, 4.5), (XL - 1.45, 4.5)], closed=True,
                     facecolor="#f3c9a8", edgecolor=ORANGE, lw=1.6))
note(ax, XL, 4.05, "$B$", color=INK, fontsize=16)
arrow(ax, (XL, 2.45), (XL, 3.35))
note(ax, XL + 0.25, 2.9, "8 numbers", ha="left", color=INK, fontsize=10)
note(ax, XL + 1.6, 1.85, "trained\n8 × 4096\n32,768 weights", ha="left", color=ORANGE)
note(ax, XL + 1.6, 3.95, "trained\n4096 × 8\n32,768 weights", ha="left", color=ORANGE)

ax.add_patch(plt.Circle((5.6, 5.25), 0.3, facecolor="white", edgecolor=INK, lw=1.4))
note(ax, 5.6, 5.24, "+", color=INK, fontsize=15)
elbow(ax, [(XW, 4.37), (XW, 5.25), (5.3, 5.25)])
elbow(ax, [(XL, 4.5), (XL, 5.25), (5.9, 5.25)])
note(ax, XW - 0.15, 4.85, "$W\\mathbf{x}$", ha="right", color=INK, fontsize=11)
note(ax, XL + 0.15, 4.9, "$B(A\\mathbf{x})$", ha="left", color=INK, fontsize=11)
arrow(ax, (5.6, 5.55), (5.6, 6.0))
note(ax, 5.6, 6.2, "output, 4096 numbers", color=INK, fontsize=10.5)

finish(ax, (0.8, 12.0), (0.0, 6.45))
save(fig, __file__)

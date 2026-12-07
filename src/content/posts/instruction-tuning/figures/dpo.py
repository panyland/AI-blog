# One DPO training step: the better and the worse answer of a comparison each get a probability from the language
# model and from its frozen copy, the two ratios give implied scores, and the sigmoid of their difference gives the
# loss. Only the language model is updated.
from _diagram import BLUE, FROZEN, INK, MUTED, ORANGE, PURPLE, TRAINED, arrow, box, elbow, finish, note
from plotstyle import plt, save

fig, ax = plt.subplots(figsize=(7.8, 4.3))
# (row centre, label, answer, probability now, probability in the copy, implied score, colour, side of the language model)
rows = [(4.3, "better answer", "the cat eats fish .", "0.60", "0.45", "$\\ln\\frac{0.60}{0.45} = 0.29$", ORANGE, 1),
        (1.6, "worse answer", "what does the dog eat ?", "0.02", "0.14", "$\\ln\\frac{0.02}{0.14} = -1.95$", MUTED, -1)]
for y, tag, ans, p_now, p_ref, score, col, side in rows:
    box(ax, 1.75, y, 3.3, 0.95, f"what does the cat eat ?\n{ans}", edge=BLUE, lw=1.6, fontsize=9.5)
    note(ax, 1.75, y + 0.68, f"prompt and {tag}", color=col)
    y_lm, y_ref = y + 0.48 * side, y - 0.48 * side
    box(ax, 5.3, y_lm, 2.3, 0.66, "language model", face=TRAINED, fontsize=10)
    box(ax, 5.3, y_ref, 2.3, 0.66, "frozen copy", face=FROZEN, fontsize=10)
    for yy, p in [(y_lm, p_now), (y_ref, p_ref)]:
        arrow(ax, (3.45, y + 0.25 * (yy - y)), (4.1, yy - 0.12 * (yy - y)))
        arrow(ax, (6.5, yy), (7.0, yy))
        note(ax, 7.4, yy, p, color=INK, fontsize=12.5)
        arrow(ax, (7.8, yy - 0.15 * (yy - y)), (8.3, y + 0.2 * (yy - y)))
    note(ax, 9.3, y + 0.05, score, color=INK, fontsize=12)
    note(ax, 9.3, y - 0.45, "implied score", fontsize=9)
note(ax, 7.4, 5.3, "probability\nof the answer", fontsize=9)

MIDY = 2.95
box(ax, 11.5, MIDY, 2.0, 1.2, "sigmoid of the\ndifference\n$\\sigma(2.24) = 0.90$", fontsize=9.5)
arrow(ax, (10.25, 4.1), (10.8, MIDY + 0.62))
arrow(ax, (10.25, 1.85), (10.8, MIDY - 0.62))
box(ax, 11.5, MIDY - 1.45, 2.0, 0.8, "loss\n$-\\ln 0.90 = 0.10$", edge=PURPLE, lw=1.6, fontsize=9.5, color=PURPLE)
arrow(ax, (11.5, MIDY - 0.62), (11.5, MIDY - 1.03))
# the gradient goes back to the language model only, once for each answer
elbow(ax, [(12.52, MIDY - 1.45), (12.85, MIDY - 1.45), (12.85, 5.9), (5.3, 5.9), (5.3, 5.13)], color=PURPLE, dashed=True)
elbow(ax, [(11.5, MIDY - 1.87), (11.5, 0.3), (5.3, 0.3), (5.3, 0.77)], color=PURPLE, dashed=True)
note(ax, 8.4, 0.08, "gradient step: only the language model changes", color=PURPLE, fontsize=9)

finish(ax, (0, 13.0), (-0.15, 6.05))
save(fig, __file__)

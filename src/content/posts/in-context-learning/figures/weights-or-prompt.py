# Two ways to give a model a new task. In fine-tuning the examples go into the weights through gradient steps. In
# in-context learning the examples go into the prompt, and the weights stay as they are.
from _diagram import BLUE, FROZEN, INK, MUTED, ORANGE, PURPLE, TRAINED, arrow, box, finish, note
from plotstyle import plt, save

fig, ax = plt.subplots(figsize=(7.8, 4.5))
for y, title, face, state in [(4.55, "fine-tuning", TRAINED, "the weights change"),
                              (1.35, "in-context learning", FROZEN, "the weights stay\nas they are")]:
    note(ax, 0.1, y + 1.2, title, color=INK, fontsize=12, ha="left", fontweight="bold")
    box(ax, 6.6, y, 2.5, 1.2, f"language model\n{state}", face=face, fontsize=9.5)
    arrow(ax, (7.85, y), (8.75, y))
    box(ax, 9.75, y, 1.9, 0.75, "answer", fontsize=10)

# fine-tuning: the examples reach the weights, the prompt holds only the question
box(ax, 1.7, 5.05, 3.0, 0.7, "thousands of examples", edge=ORANGE, lw=1.6, fontsize=10)
ax.plot([3.2, 4.3], [5.05, 5.05], color=PURPLE, lw=1.3)
arrow(ax, (4.3, 5.05), (5.33, 4.8), color=PURPLE)
note(ax, 4.3, 5.35, "gradient steps", color=PURPLE)
box(ax, 1.7, 4.05, 3.0, 0.7, "prompt: the question", edge=BLUE, lw=1.6, fontsize=10)
arrow(ax, (3.2, 4.05), (5.33, 4.35))

# in-context learning: the examples sit in the prompt
box(ax, 1.7, 1.35, 3.0, 1.5, "", edge=BLUE, lw=1.6)
note(ax, 1.7, 1.85, "prompt", color=BLUE, fontsize=10)
box(ax, 1.7, 1.38, 2.6, 0.5, "a few examples", edge=ORANGE, lw=1.4, fontsize=9.5)
note(ax, 1.7, 0.86, "the question", color=INK, fontsize=9.5)
arrow(ax, (3.2, 1.35), (5.33, 1.35))
note(ax, 6.6, 0.4, "no gradient step, no training")
finish(ax, (0, 10.9), (0.1, 6.0))
save(fig, __file__)

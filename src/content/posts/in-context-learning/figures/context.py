# What an assistant's model is given on every call: one text made of the system prompt, any examples, the
# conversation so far and the new message. The frozen model reads all of it and writes the next token.
from _diagram import BLUE, FROZEN, INK, MUTED, ORANGE, arrow, box, elbow, finish, note
from plotstyle import plt, save

fig, ax = plt.subplots(figsize=(7.8, 3.9))
parts = [(1.45, 2.5, "system prompt", "written by whoever\nbuilt the assistant", ORANGE),
         (3.75, 1.8, "examples", "if any", BLUE),
         (6.25, 2.9, "conversation so far", "every earlier message\nand answer", BLUE),
         (9.25, 2.8, "new message", "what the person\njust typed", BLUE)]
for x, w, name, sub, col in parts:
    box(ax, x, 3.6, w, 0.8, name, edge=col, lw=1.6, fontsize=10)
    note(ax, x, 2.82, sub, fontsize=9)
ax.plot([0.2, 0.2, 10.65, 10.65], [4.2, 4.35, 4.35, 4.2], color=MUTED, lw=1.1)
note(ax, 5.4, 4.65, "the context: one text, at most as long as the context window", color=INK, fontsize=10.5)
ax.plot([0.2, 0.2, 10.65, 10.65], [2.4, 2.25, 2.25, 2.4], color=MUTED, lw=1.1)
arrow(ax, (5.4, 2.25), (5.4, 1.65))
box(ax, 5.4, 1.05, 2.6, 1.1, "language model\nfrozen", face=FROZEN, fontsize=10)
arrow(ax, (6.7, 1.05), (7.7, 1.05))
box(ax, 8.7, 1.05, 1.9, 0.8, "next token", fontsize=10)
finish(ax, (0, 10.9), (0.35, 4.95))
save(fig, __file__)

from plotstyle import plt, COLORS, save

fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(10, 3.8), sharey=True)

faces = [1, 2, 3, 4, 5, 6]
ax1.bar(faces, [1 / 6] * 6, color=COLORS[2], width=0.6)
ax1.set_title("one die")
ax1.set_xlabel("face")
ax1.set_xticks(faces)
for x in faces:
    ax1.text(x, 1 / 6 + 0.01, "1/6", ha="center", va="bottom", fontsize=11)

heads = [0, 1, 2, 3]
probs = [1 / 8, 3 / 8, 3 / 8, 1 / 8]
ax2.bar(heads, probs, color=COLORS[1], width=0.6)
ax2.set_title("number of heads in three tosses")
ax2.set_xlabel("heads")
ax2.set_xticks(heads)
for x, p in zip(heads, probs):
    ax2.text(x, p + 0.01, f"{round(p * 8)}/8", ha="center", va="bottom", fontsize=11)

ax1.set_ylabel("probability")
ax1.set_ylim(0, 0.45)
for a in (ax1, ax2):
    a.grid(axis="x", visible=False)
    a.set_axisbelow(True)
save(fig, __file__)

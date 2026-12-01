from plotstyle import plt, COLORS, save

labels = ["before any clue", "after: no metadata", "after: also square"]
values = [0.05, 0.045 / 0.14, 36 / 40.75]

fig, ax = plt.subplots(figsize=(7, 4))
bars = ax.bar(labels, values, color=COLORS[1], width=0.55)
for b, v in zip(bars, values):
    ax.text(b.get_x() + b.get_width() / 2, v + 0.02, f"{v:.2f}", ha="center", va="bottom", fontsize=12)
ax.set_ylim(0, 1)
ax.set_ylabel(r"$P(\mathrm{AI})$")
ax.grid(axis="x", visible=False)
ax.set_axisbelow(True)
save(fig, __file__)

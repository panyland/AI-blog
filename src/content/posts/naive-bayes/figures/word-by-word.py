from plotstyle import plt, COLORS, save

# 1,000 training emails, 400 spam and 600 normal; share of each class containing the word.
words = [("free", 0.50, 0.05), ("meeting", 0.02, 0.20), ("tomorrow", 0.05, 0.20), ("attached", 0.03, 0.25)]
odds = 0.4 / 0.6
labels, values, notes = ["prior"], [0.4], [""]
for w, ps, pn in words:
    odds *= ps / pn
    labels.append(f"+ “{w}”")
    values.append(odds / (1 + odds))
    r = ps / pn
    notes.append(f"×{r:g}" if r >= 1 else f"×{r:g}")

fig, ax = plt.subplots(figsize=(7, 4))
cols = [COLORS[0]] + [COLORS[1] if ps > pn else COLORS[2] for _, ps, pn in words]
bars = ax.bar(labels, values, color=cols, width=0.55)
for b, v, n in zip(bars, values, notes):
    x = b.get_x() + b.get_width() / 2
    ax.text(x, v + 0.02, f"{v:.2f}", ha="center", va="bottom", fontsize=12)
    if n:
        ax.text(x, -0.13, f"odds {n}", ha="center", va="top", fontsize=10, color="#5d6570", transform=ax.get_xaxis_transform())
ax.axhline(0.5, color="#5d6570", lw=1, ls="--")
ax.set_ylim(0, 1)
ax.set_ylabel(r"$P(\mathrm{spam})$")
ax.grid(axis="x", visible=False)
ax.set_axisbelow(True)
save(fig, __file__)

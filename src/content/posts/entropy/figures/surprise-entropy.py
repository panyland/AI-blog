from plotstyle import plt, np, COLORS, MUTED, save

p = np.linspace(0.001, 0.999, 600)
fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(10.5, 3.9))

ax1.plot(p, -np.log2(p), color=COLORS[2], lw=2)
for x in (1 / 8, 1 / 2, 1):
    y = abs(-np.log2(x))
    ax1.plot(x, y, "o", color=COLORS[1], ms=6)
    right = x == 1
    ax1.annotate(f"{y:g} bit" + ("s" if y != 1 else ""), (x, y), xytext=(-6 if right else 8, 8), textcoords="offset points",
                 fontsize=11, color=COLORS[1], ha="right" if right else "left")
ax1.set_xlim(0, 1.05)
ax1.set_ylim(0, 6)
ax1.set_xlabel("probability of the outcome")
ax1.set_ylabel("surprise (bits)")
ax1.set_title(r"surprise $-\log_2 p$")

H = -(p * np.log2(p) + (1 - p) * np.log2(1 - p))
ax2.plot(p, H, color=COLORS[2], lw=2)
for x in (0.5, 0.58, 0.9):
    y = -(x * np.log2(x) + (1 - x) * np.log2(1 - x))
    ax2.plot(x, y, "o", color=COLORS[1], ms=6)
    off, ha = {0.5: ((-8, 8), "right"), 0.58: ((4, -24), "right"), 0.9: ((-10, -20), "right")}[x]
    ax2.annotate(f"p = {x:g}: {y:.2f}", (x, y), xytext=off, textcoords="offset points", fontsize=11, color=COLORS[1], ha=ha)
ax2.set_xlim(0, 1)
ax2.set_ylim(0, 1.15)
ax2.set_xlabel("probability of yes, $p$")
ax2.set_ylabel("entropy (bits)")
ax2.set_title("entropy of a yes/no outcome")
save(fig, __file__)

from plotstyle import plt, np, MUTED, save

BLUE, ORANGE = "#0072b2", "#d55e00"
# Made-up illustration: loss = a * compute^(-b), points for models from small to large.
compute = np.logspace(0, 6, 7)
a, b = 5.0, 0.05
rng = np.random.default_rng(3)
loss = a * compute ** (-b) * np.exp(rng.normal(0, 0.008, compute.size))

fig, ax = plt.subplots(figsize=(6.4, 4))
line_c = np.logspace(-0.3, 6.3, 50)
ax.plot(line_c, a * line_c ** (-b), color=ORANGE, lw=2, label="fitted straight line")
ax.scatter(compute, loss, color=BLUE, s=45, zorder=3, label="one trained model")
ax.set_xscale("log")
ax.set_yscale("log")
ax.set_xlabel("training compute (relative, log scale)")
ax.set_ylabel("test loss (log scale)")
ax.set_yticks([2.5, 3, 3.5, 4, 5])
ax.set_yticklabels(["2.5", "3", "3.5", "4", "5"])
ax.minorticks_off()
ax.set_ylim(2.3, 5.5)
ax.text(1.6, 5.15, "small models", color=MUTED, fontsize=11)
ax.text(1.5e5, 3.0, "large models", color=MUTED, fontsize=11)
ax.legend(loc="lower left")
save(fig, __file__)

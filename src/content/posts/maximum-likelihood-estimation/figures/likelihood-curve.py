from plotstyle import plt, np, COLORS, MUTED, save

p = np.linspace(0.001, 0.999, 500)
L = p**7 * (1 - p) ** 3
fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(10.5, 3.8))

ax1.plot(p, L * 1000, color=COLORS[2], lw=2)
for q in (0.3, 0.5, 0.9):
    ax1.plot(q, q**7 * (1 - q) ** 3 * 1000, "o", color=MUTED, ms=5)
ax1.plot(0.7, 0.7**7 * 0.3**3 * 1000, "o", color=COLORS[1], ms=7)
ax1.axvline(0.7, color=COLORS[1], ls="--", lw=1.2)
ax1.set_xlabel("$p$")
ax1.set_ylabel(r"$L(p)$  (× 1/1000)")
ax1.set_title("likelihood")
ax1.set_xlim(0, 1)
ax1.set_ylim(0, 2.6)

ll = 7 * np.log(p) + 3 * np.log(1 - p)
ax2.plot(p, ll, color=COLORS[2], lw=2)
ax2.plot(0.7, 7 * np.log(0.7) + 3 * np.log(0.3), "o", color=COLORS[1], ms=7)
ax2.axvline(0.7, color=COLORS[1], ls="--", lw=1.2)
ax2.set_xlabel("$p$")
ax2.set_ylabel(r"$\ln L(p)$")
ax2.set_title("log-likelihood")
ax2.set_xlim(0, 1)
ax2.set_ylim(-25, 0)
save(fig, __file__)

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from plotstyle import plt, np, COLORS, MUTED, save
from _data import P, SD, sample_train, mse, t_test, y_test

# Degree 15 fitted to n training points; the median over 300 random training sets for each n.
ns = [18, 20, 25, 30, 40, 50, 70, 100, 150, 200, 300, 400]
train, test = [], []
for n in ns:
    sets = [sample_train(n, np.random.default_rng(1000 * n + k)) for k in range(300)]
    fits = [P.fit(a, b, 15) for a, b in sets]
    train.append(np.median([mse(p, a, b) for p, (a, b) in zip(fits, sets)]))
    test.append(np.median([mse(p, t_test, y_test) for p in fits]))
    print(n, round(train[-1], 3), round(test[-1], 3))

fig, ax = plt.subplots(figsize=(7, 3.8))
ax.plot(ns, test, "o-", color=COLORS[1], label="test error")
ax.plot(ns, train, "o-", color=COLORS[0], label="training error")
ax.axhline(SD**2, color=MUTED, ls="--", lw=1)
ax.text(19, SD**2 * 1.08, "noise 0.09", ha="left", va="bottom", color=MUTED, fontsize=10)
ax.set_xscale("log")
ax.set_yscale("log")
ax.set_xticks([20, 50, 100, 200, 400], ["20", "50", "100", "200", "400"])
ax.set_yticks([0.01, 0.03, 0.1, 0.3, 1, 3], ["0.01", "0.03", "0.1", "0.3", "1", "3"])
ax.minorticks_off()
ax.set_xlabel("number of training points")
ax.set_ylabel("error (median)")
ax.legend()
save(fig, __file__)

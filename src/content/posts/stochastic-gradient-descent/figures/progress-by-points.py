import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from plotstyle import plt, np, COLORS, save
from _linedata import n, loss, fmin, sgd


def smooth(v, w):
    """Mean of log10(v) over a centred window that grows with the step number (at most w steps on each side), so the
    noisy SGD curves become readable lines on the log axis without blurring the fast early drop."""
    lv = np.log10(v)
    out = []
    for i in range(len(lv)):
        h = min(w, int(0.25 * i))
        out.append(lv[max(0, i - h) : i + h + 1].mean())
    return 10 ** np.array(out)


p0 = [-1.0, 2.0]
fig, ax = plt.subplots()
runs = ((10, COLORS[1], "SGD, batch of 10", 60), (100, COLORS[3], "SGD, batch of 100", 10), (n, COLORS[2], "gradient descent (all 1,000 points)", 1))
for b, col, label, w in runs:
    steps = 20000 // b
    x = np.arange(1, steps + 1) * b
    v = np.array([loss(p) - fmin for p in sgd(p0, 0.25, b, steps)[1:]])
    if b == n:
        ax.plot(x, v, color=col, lw=2.4, marker="o", ms=4, label=label, zorder=5)
    else:
        ax.plot(x, v, color=col, lw=0.6, alpha=0.18)
        ax.plot(x, smooth(v, w), color=col, lw=2.4, label=label, zorder=4)
ax.set_yscale("log")
ax.set_ylim(1e-6, 10)
ax.set_xscale("log")
ax.set_xlim(10, 20000)
ax.set_xlabel("points used")
ax.set_ylabel("$f - f_{\\min}$")
ax.legend(frameon=False, loc="lower left")
save(fig, __file__)

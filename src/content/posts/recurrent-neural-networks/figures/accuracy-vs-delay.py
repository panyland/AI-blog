import json
from pathlib import Path

from plotstyle import plt, np, save

R = json.loads(Path(__file__).with_name("_results.json").read_text())
d = R["delays"]
fig, ax = plt.subplots(figsize=(7, 3.8))
for kind, name, col, mk in [("rnn", "vanilla RNN", "#0072b2", "o"), ("lstm", "LSTM", "#d55e00", "s"), ("gru", "GRU", "#a0478f", "^")]:
    a = np.array(R["acc"][kind]) * 100
    ax.plot(d, a.mean(1), color=col, marker=mk, label=name)
    ax.scatter(np.repeat(d, a.shape[1]), a.ravel(), color=col, s=10, alpha=0.4)
ax.axhline(25, color="#5d6570", lw=1, ls=":")
ax.text(d[-1], 22, "guessing, 25 %", ha="right", va="top", fontsize=10, color="#5d6570")
ax.set_xlabel("delay (steps of noise between the symbol and the answer)")
ax.set_ylabel("test accuracy (%)")
ax.set_ylim(0, 105)
ax.set_xticks(d)
ax.legend(loc="center left")
save(fig, __file__)

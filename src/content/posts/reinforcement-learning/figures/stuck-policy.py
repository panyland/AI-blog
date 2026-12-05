import json
from pathlib import Path

from plotstyle import plt, save
from _gridfig import grid, path, policy

R = json.loads(Path(__file__).with_name("_results.json").read_text())
good = R["sweep"]["0.5"]
bad = R["sweep"]["10.0"]
SEED = 13  # with a learning rate of 10, this run ends up bumping into the bottom wall from the start
fig, axs = plt.subplots(1, 2, figsize=(7.0, 3.8))
grid(axs[0], "learning rate 0.5")
policy(axs[0], good["probs"][SEED])
path(axs[0], good["greedy"][SEED])
grid(axs[1], "learning rate 10")
policy(axs[1], bad["probs"][SEED])
fig.subplots_adjust(wspace=0.15)
save(fig, __file__)

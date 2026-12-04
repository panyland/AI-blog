"""Runs the experiments of this post and writes _results.json, read by the figure scripts and _export.py:
accuracy against delay for the three networks (two random starts each), the size of the gradient at every step
for a trained RNN and LSTM, the trained LSTM's gates and cell state on four example sequences, and a short run of
the trained RNN's hidden state for the unrolling animation. Prints the numbers quoted in the text. Takes about
ten minutes. Run: python3 _experiments.py"""
import json
from pathlib import Path

import numpy as np
from _rnn import train, loss_acc, forward, backward
from _task import batch

R = {}
rng = np.random.default_rng(99)
DELAYS = [5, 10, 20, 30, 50, 80]
R["delays"] = DELAYS
R["acc"] = {k: [] for k in ["rnn", "lstm", "gru"]}
models = {}
for delay in DELAYS:
    Xt, yt = batch(1000, delay, rng)
    for kind in ["rnn", "lstm", "gru"]:
        accs = []
        for seed in range(2):
            p = train(kind, lambda n, r: batch(n, delay, r), steps=1500, seed=seed)
            accs.append(loss_acc(kind, p, Xt, yt)[1])
            models[(kind, delay, seed)] = p
        R["acc"][kind].append(accs)
        print(f"delay {delay:3d} {kind:5s} accuracy {accs}", flush=True)

# gradient size at every step, delay 50, trained networks, 500 sequences
Xg, yg = batch(500, 50, rng)
for kind in ["rnn", "lstm"]:
    p = models[(kind, 50, 0)]
    pr, cache = forward(kind, p, Xg)
    _, hn, cn = backward(kind, p, cache, pr, yg)
    R[f"grad_{kind}"] = dict(h=hn, c=cn)
    print(kind, "grad |dL/dh| last", round(hn[-1], 5), "first", hn[0], "ratio", hn[0] / hn[-1], ("|dL/dc| first " + str(cn[0]) if cn else ""))

# LSTM internals, delay 20, one sequence per symbol with the same noise
p = models[("lstm", 20, 0)]
noise = rng.normal(0, 1, (20, 8))
X4 = np.stack([np.concatenate([np.eye(8)[s][None], noise]) for s in range(4)])
pr, cache = forward("lstm", p, X4)
C = np.stack([k["c"] for k in cache], 1)        # (4, T, H)
spread = C[:, -1].std(0)
cell = int(spread.argmax())
R["lstm_inside"] = dict(cell=cell, c=C[:, :, cell].round(3).tolist(),
                        f=np.stack([k["f"][:, cell] for k in cache], 1).round(3).tolist(),
                        i=np.stack([k["i"][:, cell] for k in cache], 1).round(3).tolist(),
                        o=np.stack([k["o"][:, cell] for k in cache], 1).round(3).tolist(),
                        pred=pr.argmax(1).tolist(), prob=pr.max(1).round(3).tolist())
print("LSTM cell", cell, "final c per symbol", C[:, -1, cell].round(2), "f mean after step 0", np.round(np.stack([k['f'][:, cell] for k in cache], 1)[:, 1:].mean(), 3),
      "i at step 0", np.round([cache[0]['i'][s, cell] for s in range(4)], 2), "i mean later", np.round(np.stack([k['i'][:, cell] for k in cache], 1)[:, 1:].mean(), 3))

# unrolling: trained RNN, delay 5, one sequence
p = models[("rnn", 5, 0)]
X1, y1 = batch(1, 5, rng)
pr, cache = forward("rnn", p, X1)
R["unroll"] = dict(x=X1[0].round(2).tolist(), h=[k["h"][0].round(3).tolist() for k in cache], first=int(y1[0]), prob=pr[0].round(3).tolist())
print("unroll first", y1[0], "prob", pr[0].round(3))
Path(__file__).with_name("_results.json").write_text(json.dumps(R))

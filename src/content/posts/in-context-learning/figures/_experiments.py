"""Computes every number quoted in the in-context learning post and writes _results.json. Nothing is trained: the two
attention steps are built by hand.
Run: OMP_NUM_THREADS=1 python3 _experiments.py

lookup:    a prompt of word-label pairs, "cat mip meat tov bird mip cheese tov dog". Step 1: every position looks at
           the position before it and notes whether that token was an animal or a food. Step 2: the last word compares
           its own (animal, food) entries with those notes, and averages the labels it finds. The same weights are
           then run on the prompt with the labels swapped."""
import json
from pathlib import Path

import numpy as np

out = {}
# entries of a token's vector: animal, food, is mip, is tov
EMB = {"cat": [1, 0, 0, 0], "dog": [1, 0, 0, 0], "bird": [1, 0, 0, 0], "mouse": [1, 0, 0, 0],
       "meat": [0, 1, 0, 0], "cheese": [0, 1, 0, 0], "mip": [0, 0, 1, 0], "tov": [0, 0, 0, 1]}
D = 2  # size of the queries, keys and values


def softmax(z):
    e = np.exp(z - z.max())
    return e / e.sum()


def run(tokens):
    x = np.array([EMB[t] for t in tokens], float)
    # step 1: each position takes the (animal, food) entries of the token before it into two new entries
    prev = np.zeros((len(tokens), 2))
    prev[1:] = x[:-1, :2]
    h = np.hstack([x, prev])  # animal, food, mip, tov, animal before, food before
    # step 2, for the last position: query 2 * (animal, food), keys 2 * (animal before, food before), values (mip, tov)
    q = 2 * h[-1, :2]
    keys = 2 * h[:, 4:6]
    values = h[:, 2:4]
    scores = keys @ q / np.sqrt(D)
    w = softmax(scores)
    return dict(tokens=tokens, prev=prev.tolist(), keys=keys.tolist(), scores=scores.tolist(), weights=w.tolist(),
                values=values.tolist(), output=(w @ values).tolist())


A = "cat mip meat tov bird mip cheese tov dog".split()
B = "cat tov meat mip bird tov cheese mip dog".split()
out["lookup"] = dict(a=run(A), b=run(B), exp_score=float(np.exp(4 / np.sqrt(2))))

Path(__file__).with_name("_results.json").write_text(json.dumps(out, indent=1))
for k in "ab":
    r = out["lookup"][k]
    print(" ".join(r["tokens"]), "\n scores", np.round(r["scores"], 2), "\n weights", np.round(r["weights"], 3), "\n output", np.round(r["output"], 3))
print(round(out["lookup"]["exp_score"], 2))

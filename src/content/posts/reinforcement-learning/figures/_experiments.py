"""Runs every REINFORCE experiment quoted in the reinforcement learning post and writes _results.json.
Takes about a minute on one core. Run: OMP_NUM_THREADS=1 python3 _experiments.py"""
import json
from pathlib import Path

import numpy as np

from _rl import GOAL, MAX_STEPS, N, PIT, START, episode, probs, returns, step, train

EPISODES, LR, SEEDS, ANIM_SEED = 500, 0.5, 20, 3
SNAPS = [0, 4, 9, 19, 29, 39, 49, 74, 99, 149, 199, 299, 399, 499]  # shown as episodes 1, 5, 10, ..., 500


def greedy(theta):
    s, path = START, [list(START)]
    for _ in range(MAX_STEPS):
        s, _, done = step(s, int(np.argmax(theta[s])))
        path.append(list(s))
        if done:
            break
    return path


def grad_noise(P, n=2000, seed=1):
    """Spread of the one-episode gradient estimate under a fixed policy P, without and with a per-cell baseline
    (the average return from that cell over the same episodes). Returns total variance and gradient length."""
    theta = np.log(P + 1e-12)
    rng = np.random.default_rng(seed)
    recs = []
    for _ in range(n):
        S, A, R, _ = episode(theta, rng)
        recs.append((S, A, returns(R)))
    b, c = np.zeros((N, N)), np.zeros((N, N))
    for S, _, G in recs:
        for s, g in zip(S, G):
            b[s] += g
            c[s] += 1
    b /= np.maximum(c, 1)
    g0, g1 = [], []
    for S, A, G in recs:
        x0, x1 = np.zeros((N, N, 4)), np.zeros((N, N, 4))
        for s, a, g in zip(S, A, G):
            gr = -probs(theta, s)
            gr[a] += 1
            x0[s] += g * gr
            x1[s] += (g - b[s]) * gr
        g0.append(x0.ravel())
        g1.append(x1.ravel())
    g0, g1 = np.array(g0), np.array(g1)
    return dict(var=[float(g0.var(0).sum()), float(g1.var(0).sum())],
                mean_len=[float(np.linalg.norm(g0.mean(0))), float(np.linalg.norm(g1.mean(0)))],
                start_return=float(np.mean([G[0] for _, _, G in recs])))


out = {}
rng = np.random.default_rng(0)
rand = [episode(np.zeros((N, N, 4)), rng) for _ in range(10000)]
out["random"] = dict(goal=float(np.mean([e[3] == GOAL for e in rand])), pit=float(np.mean([e[3] == PIT for e in rand])),
                     ret=float(np.mean([returns(e[2])[0] for e in rand])))
anim = train(ANIM_SEED, EPISODES, LR, False, snap=set(SNAPS) | {50, 100, 200})
out["anim"] = dict(seed=ANIM_SEED, snaps=SNAPS, probs={e: np.round(anim["snaps"][e], 3).tolist() for e in SNAPS},
                   paths={e: anim["paths"].get(e) for e in SNAPS}, ret=[round(r, 4) for r in anim["ret"]],
                   end=anim["end"], steps=anim["steps"], greedy=greedy(anim["theta"]))
out["noise"] = {e: grad_noise(anim["snaps"][e]) for e in [0, 50, 100, 200]}

for bl in [True, False]:
    runs = [train(s, EPISODES, LR, bl) for s in range(SEEDS)]
    R = np.array([r["ret"] for r in runs])
    out["baseline" if bl else "plain"] = dict(
        mean_ret=R.mean(0).round(4).tolist(),
        first50=float(R[:, :50].mean()), last50=float(R[:, -50:].mean()),
        goal_last50=float(np.mean([[e == "goal" for e in r["end"][-50:]] for r in runs])),
        pit_first50=float(np.mean([[e == "pit" for e in r["end"][:50]] for r in runs])),
        goal_first50=float(np.mean([[e == "goal" for e in r["end"][:50]] for r in runs])),
        steps_first50=float(np.mean([r["steps"][:50] for r in runs])),
        steps_last50=float(np.mean([r["steps"][-50:] for r in runs])),
        greedy_len=[len(greedy(r["theta"])) - 1 for r in runs])

sweep = {}
for lr in [0.5, 3.0, 10.0]:
    runs = [train(s, EPISODES, lr, False) for s in range(SEEDS)]
    sweep[lr] = dict(greedy=[greedy(r["theta"]) for r in runs], last50=float(np.mean([r["ret"][-50:] for r in runs])),
                     probs=[np.round(np.array([[probs(r["theta"], (i, j)) for j in range(N)] for i in range(N)]), 3).tolist() for r in runs])
out["sweep"] = sweep
Path(__file__).with_name("_results.json").write_text(json.dumps(out))

for k in ["baseline", "plain"]:
    print(k, {a: (round(b, 3) if isinstance(b, float) else b) for a, b in out[k].items() if a != "mean_ret"})
print("random", out["random"])
print("first goal in anim run", anim["end"].index("goal") + 1)
print("noise", out["noise"])
for lr, s in sweep.items():
    lens = [len(g) - 1 if g[-1] == list(GOAL) else "x" for g in s["greedy"]]
    print(lr, round(s["last50"], 3), lens)
print("anim greedy", len(out["anim"]["greedy"]) - 1, "ends", out["anim"]["end"][:12], "steps", out["anim"]["steps"][:12])

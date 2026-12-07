"""Runs every toy experiment quoted in the instruction tuning post and writes _results.json. Takes a few seconds.
Run: OMP_NUM_THREADS=1 python3 _experiments.py

1. rlhf:  REINFORCE with a running-average baseline on five answers, with the reward model's scores as the reward
          and the penalty for moving away from the supervised model, plus the best policy with and without the
          penalty, computed exactly.
2. dpo:   the DPO loss on comparisons between answers sampled from the supervised model.
3. worked numbers used in the text (losses, sigmoids, parameter counts).
4. reward model: one adjustable score for each of the four real answers, trained on simulated comparisons with the
          loss -ln sigmoid(score of the winner - score of the loser), one comparison per step."""
import json
from pathlib import Path

import numpy as np

from _toy import ANSWERS, BETA, HUMAN, P_SFT, REWARD, sigmoid, softmax

out = {}

# ---- 1. RLHF on five answers --------------------------------------------------------------------------------------
LR, STEPS, SEEDS, ANIM_SEED, SLOW = 0.1, 4000, 20, 0, 6


def rlhf(seed, beta, steps=STEPS, record=False):
    rng = np.random.default_rng(seed)
    theta = np.log(P_SFT)
    b = float(P_SFT @ REWARD)  # the usual reward at the start
    hist, log = [softmax(theta)], []
    for t in range(steps):
        p = softmax(theta)
        y = int(rng.choice(5, p=p))
        penalty = beta * float(np.log(p[y] / P_SFT[y]))
        R = float(REWARD[y]) - penalty
        g = -p
        g[y] += 1  # gradient of ln pi(y) with respect to the five scores
        theta = theta + LR * (R - b) * g
        if record and t < SLOW:
            log.append(dict(y=y, r=float(REWARD[y]), penalty=penalty, R=R, b=b, before=p.tolist(),
                            after=softmax(theta).tolist()))
        b += 0.1 * (R - b)
        hist.append(softmax(theta))
    return np.array(hist), log


finals = np.array([rlhf(s, BETA)[0][-1000:].mean(0) for s in range(SEEDS)])
out["rlhf_penalty"] = dict(mean=finals.mean(0).tolist(), per_seed=finals.round(3).tolist())
hist, log = rlhf(ANIM_SEED, BETA, record=True)
snap = list(range(0, 100, 2)) + list(range(100, 1000, 20)) + list(range(1000, STEPS + 1, 100))
out["rlhf_anim"] = dict(slow=log, snap=snap, probs=hist[snap].round(4).tolist(), end=hist[-1000:].mean(0).tolist())
# The policies that maximize each objective, computed exactly instead of by running the loop. Reward alone is
# largest with all probability on the highest-scored answer. Reward minus penalty is largest at
# pi(y) proportional to pi_SFT(y) * exp(r(y) / beta).
star = P_SFT * np.exp(REWARD / BETA)
star = star / star.sum()
out["best_plain"] = np.eye(5)[int(np.argmax(REWARD))].tolist()
out["best_penalty"] = star.tolist()
out["log_ratio"] = np.log(star / P_SFT).tolist()
out["reward_minus_log_ratio"] = (REWARD - BETA * np.log(star / P_SFT)).tolist()

# ---- 2. DPO on comparisons ----------------------------------------------------------------------------------------
N_PAIRS, DPO_LR, DPO_EPOCHS = 2000, 0.5, 400
rng = np.random.default_rng(0)
pairs = []
while len(pairs) < N_PAIRS:
    i, j = rng.choice(5, size=2, p=P_SFT)
    if i == j:
        continue
    w, l = (i, j) if rng.random() < sigmoid(HUMAN[i] - HUMAN[j]) else (j, i)
    pairs.append((int(w), int(l)))
W, L = np.array(pairs).T
theta = np.log(P_SFT)
ref = np.log(P_SFT)
dpo_loss = []
for _ in range(DPO_EPOCHS):
    lp = np.log(softmax(theta))
    d = BETA * ((lp[W] - ref[W]) - (lp[L] - ref[L]))
    dpo_loss.append(float(-np.log(sigmoid(d)).mean()))
    coef = -(1 - sigmoid(d)) * BETA / N_PAIRS  # derivative of the loss with respect to d
    grad = np.zeros(5)
    p = softmax(theta)
    for k in range(5):  # d ln pi(w) / d theta_k - d ln pi(l) / d theta_k = [k == w] - [k == l]
        grad[k] = (coef * ((W == k).astype(float) - (L == k).astype(float))).sum()
    theta = theta - DPO_LR * grad
counts = np.zeros(5, int)
for w, l in pairs:
    counts[w] += 1
    counts[l] += 1
out["dpo"] = dict(pairs=N_PAIRS, probs=softmax(theta).tolist(), loss=[dpo_loss[0], dpo_loss[-1]],
                  appearances=counts.tolist(), nonsense_lost=int((L == 4).sum()))

# ---- 3. worked numbers in the text --------------------------------------------------------------------------------
before = [0.10, 0.20, 0.25, 0.38, 0.60, 0.10]
after = [0.84, 0.90, 0.90, 0.40, 0.90, 0.95]
out["worked"] = dict(
    sft_before=dict(losses=[float(-np.log(p)) for p in before], mean=float(-np.log(before).mean())),
    sft_after=dict(losses=[float(-np.log(p)) for p in after], mean=float(-np.log(after).mean())),
    rm_late=dict(p=float(sigmoid(1.0 + 3.0)), loss=float(-np.log(sigmoid(1.0 + 3.0)))),
    usual_reward=float(P_SFT @ REWARD),
    penalty_nonsense=float(np.log(0.30 / 0.01)),
    penalty_best=float(np.log(0.50 / 0.15)),
    dpo_start=float(-np.log(sigmoid(0.0))),
    dpo_later=dict(rw=float(np.log(0.60 / 0.45)), rl=float(np.log(0.02 / 0.14)),
                   p=float(sigmoid(np.log(0.60 / 0.45) - np.log(0.02 / 0.14))),
                   loss=float(-np.log(sigmoid(np.log(0.60 / 0.45) - np.log(0.02 / 0.14))))),
    lora=dict(full=4096 * 4096, r8=2 * 4096 * 8, share=2 * 4096 * 8 / 4096**2),
)
out["answers"] = ANSWERS

# ---- 4. the reward model on four answers --------------------------------------------------------------------------
# 1,000 comparisons for each of the six pairs. The simulated annotators prefer answer i to answer j in a share
# sigmoid(HUMAN[i] - HUMAN[j]) of them. The order is shuffled, and each step uses one comparison. The learning rate
# starts at 0.5 and falls as 0.5 / (1 + t / 100), so the scores settle.
RM_PER_PAIR, RM_LR, RM_SLOW = 1000, 0.5, 3
rng = np.random.default_rng(26)  # a shuffle whose first three comparisons are three different pairs
data = []
for i in range(4):
    for j in range(i + 1, 4):
        wins = int(round(RM_PER_PAIR * sigmoid(HUMAN[i] - HUMAN[j])))
        data += [(i, j)] * wins + [(j, i)] * (RM_PER_PAIR - wins)
data = [data[k] for k in rng.permutation(len(data))]
r = np.zeros(4)
rm_hist, rm_log = [r.copy()], []
for t, (w, l) in enumerate(data):
    p = float(sigmoid(r[w] - r[l]))
    lr = RM_LR / (1 + t / 100)
    before = r.copy()
    r[w] += lr * (1 - p)
    r[l] -= lr * (1 - p)
    if t < RM_SLOW:
        rm_log.append(dict(w=w, l=l, p=p, loss=float(-np.log(p)), before=before.tolist(), after=r.tolist()))
    rm_hist.append(r.copy())
rm_hist = np.array(rm_hist)
rm_snap = list(range(0, 100, 2)) + list(range(100, 1000, 20)) + list(range(1000, len(data) + 1, 100))
out["rm"] = dict(n=len(data), slow=rm_log, snap=rm_snap, scores=rm_hist[rm_snap].round(3).tolist(), end=r.tolist())

Path(__file__).with_name("_results.json").write_text(json.dumps(out, indent=1))
print("rlhf", np.round(out["rlhf_penalty"]["mean"], 3), "anim end", np.round(out["rlhf_anim"]["end"], 3))
print("best", np.round(star, 3), np.round(out["log_ratio"], 2), np.round(out["reward_minus_log_ratio"], 3))
print("dpo", np.round(out["dpo"]["probs"], 3), np.round(out["dpo"]["loss"], 3), out["dpo"]["appearances"], out["dpo"]["nonsense_lost"])
print(json.dumps(out["worked"], indent=1))
print("rm", np.round(r, 3), [(ANSWERS[s["w"]], ANSWERS[s["l"]], round(s["p"], 3), round(s["loss"], 3), np.round(s["after"], 3)) for s in rm_log])
for s in log:
    print(ANSWERS[s["y"]], round(s["r"], 2), round(s["penalty"], 3), round(s["b"], 3), np.round(s["before"], 3), np.round(s["after"], 3))

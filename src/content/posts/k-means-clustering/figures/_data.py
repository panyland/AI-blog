"""Shared data for this post.

Customers: 200 synthetic customers of an online shop, described by yearly spending (euros) and orders per year, drawn
from four groups. k-means on the standardized features, recorded step by step."""
import numpy as np

GROUPS = [  # (n, mean spend, sd spend, mean orders, sd orders)
    (60, 180, 80, 4, 1.8),     # occasional small buyers
    (45, 1900, 260, 6, 2.0),   # occasional big spenders
    (55, 850, 180, 38, 5.0),   # frequent small buyers
    (40, 1600, 230, 26, 4.0),  # loyal regulars
]
_r = np.random.default_rng(7)
X = np.vstack([np.c_[_r.normal(ms, ss, n), _r.normal(mo, so, n)] for n, ms, ss, mo, so in GROUPS])
X[:, 0] = X[:, 0].clip(20, None)
X[:, 1] = X[:, 1].clip(1, None).round()
MU, SD = X.mean(0), X.std(0)
S = (X - MU) / SD


def total(S, C, a):
    return float(((S - C[a]) ** 2).sum())


def kmeans(S, C0, max_iter=50):
    """Lloyd's algorithm. Returns a list of (centres, assignment, total) after each assign step, with the centres the
    assignment was made with."""
    C = np.array(C0, float)
    steps = []
    prev = None
    for _ in range(max_iter):
        a = ((S[:, None, :] - C[None]) ** 2).sum(-1).argmin(1)
        steps.append((C.copy(), a.copy(), total(S, C, a)))
        if prev is not None and np.array_equal(a, prev):
            break
        prev = a
        C = np.array([S[a == k].mean(0) if np.any(a == k) else C[k] for k in range(len(C))])
    return steps


def spread_start(S, k, r):
    """k-means++: each new centre is picked with probability proportional to its squared distance to the nearest
    centre so far."""
    C = [S[r.integers(len(S))]]
    for _ in range(k - 1):
        d = ((S[:, None, :] - np.array(C)[None]) ** 2).sum(-1).min(1)
        C.append(S[r.choice(len(S), p=d / d.sum())])
    return np.array(C)

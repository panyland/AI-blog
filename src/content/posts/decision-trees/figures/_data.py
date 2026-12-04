"""Shared data for this post.

Loans: synthetic applicants with yearly income (thousand euros) and the share of income already going to debt
payments (%). Label 1 = defaulted, 0 = repaid. A small entropy-based tree learner that records, for every split, the
weighted entropy of every candidate threshold on both features (for the animation)."""
import numpy as np


def applicants(n, r):
    inc = r.uniform(15, 95, n)
    debt = r.uniform(0, 60, n)
    risky = (debt > 40) | ((inc < 35) & (debt > 20))
    p = np.where(risky, 0.85, 0.08)
    return np.c_[inc, debt], (r.uniform(size=n) < p).astype(int)


X, y = applicants(120, np.random.default_rng(3))
X_test, y_test = applicants(2000, np.random.default_rng(6))


def H(labels):
    if len(labels) == 0:
        return 0.0
    p = labels.mean()
    return 0.0 if p in (0, 1) else float(-(p * np.log2(p) + (1 - p) * np.log2(1 - p)))


def candidates(Xr, yr, j):
    """Midpoint thresholds on feature j and the weighted entropy after splitting there."""
    v = np.unique(Xr[:, j])
    ts = (v[:-1] + v[1:]) / 2
    out = []
    for t in ts:
        left = yr[Xr[:, j] < t]; right = yr[Xr[:, j] >= t]
        out.append((len(left) * H(left) + len(right) * H(right)) / len(yr))
    return ts, np.array(out)


def grow(Xr, yr, depth, max_depth, min_leaf=1, bounds=((15, 95), (0, 60)), record=None, path=""):
    node = {"n": int(len(yr)), "bad": int(yr.sum()), "bounds": bounds, "path": path}
    if depth == max_depth or H(yr) == 0 or len(yr) < 2 * min_leaf:
        return node
    best = None
    for j in (0, 1):
        ts, hs = candidates(Xr, yr, j)
        ok = [(i) for i, t in enumerate(ts) if min_leaf <= (Xr[:, j] < t).sum() <= len(yr) - min_leaf]
        if ok:
            i = min(ok, key=lambda i: hs[i])
            if best is None or hs[i] < best[2] - 1e-12:
                best = (j, ts[i], hs[i])
    if best is None or best[2] >= H(yr) - 1e-12:
        return node
    j, t, h = best
    node.update(feature=j, t=float(t), h_after=float(h), h_before=H(yr))
    if record is not None:
        record.append((depth, node, Xr, yr))
    m = Xr[:, j] < t
    bl = list(bounds); br = list(bounds)
    bl[j] = (bounds[j][0], t); br[j] = (t, bounds[j][1])
    node["left"] = grow(Xr[m], yr[m], depth + 1, max_depth, min_leaf, tuple(bl), record, path + "L")
    node["right"] = grow(Xr[~m], yr[~m], depth + 1, max_depth, min_leaf, tuple(br), record, path + "R")
    return node


def predict(node, x):
    while "feature" in node:
        node = node["left"] if x[node["feature"]] < node["t"] else node["right"]
    return int(node["bad"] * 2 > node["n"])


def accuracy(tree, Xa, ya):
    return float(np.mean([predict(tree, x) == t for x, t in zip(Xa, ya)]))

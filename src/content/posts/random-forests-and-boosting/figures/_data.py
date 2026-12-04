"""Shared data for this post.

Electricity: synthetic daily electricity demand (GWh) against the day's mean outdoor temperature (°C), U-shaped with
heating on cold days and cooling on hot ones. 120 training days and 2,000 test days. Gradient boosting with depth-2
regression trees, recorded step by step. Loans: the applicants from the decision trees post (same rule and seeds)."""
import numpy as np
from sklearn.tree import DecisionTreeRegressor


def demand_rule(t):
    return 60 + 0.11 * (t - 18) ** 2


def days(n, r):
    t = r.uniform(-15, 35, n)
    return t, demand_rule(t) + r.normal(0, 7, n)


t_tr, d_tr = days(120, np.random.default_rng(1))
t_te, d_te = days(2000, np.random.default_rng(2))


def boost(n_trees, lr=0.1, depth=2):
    """Returns the starting constant and the list of fitted trees."""
    f0 = d_tr.mean()
    pred = np.full_like(d_tr, f0)
    trees = []
    for _ in range(n_trees):
        tree = DecisionTreeRegressor(max_depth=depth, random_state=0).fit(t_tr[:, None], d_tr - pred)
        pred += lr * tree.predict(t_tr[:, None])
        trees.append(tree)
    return f0, trees


def staged(f0, trees, t, lr=0.1):
    """Prediction after 0, 1, ..., len(trees) trees, as an array of shape (len(trees) + 1, len(t))."""
    out = [np.full(len(t), f0)]
    for tree in trees:
        out.append(out[-1] + lr * tree.predict(t[:, None]))
    return np.array(out)


rmse = lambda a, b: float(np.sqrt(np.mean((a - b) ** 2)))


# Loans from the decision trees post.
def applicants(n, r):
    inc = r.uniform(15, 95, n)
    debt = r.uniform(0, 60, n)
    risky = (debt > 40) | ((inc < 35) & (debt > 20))
    p = np.where(risky, 0.85, 0.08)
    return np.c_[inc, debt], (r.uniform(size=n) < p).astype(int)


X_loan, y_loan = applicants(120, np.random.default_rng(3))
X_loan_test, y_loan_test = applicants(2000, np.random.default_rng(6))


# Gradient boosting for classification on the loans: predictions are log-odds, each depth-2 tree is fitted to the
# residuals (label minus predicted probability) by squared error, and each leaf's value is the Newton step
# sum(r) / sum(p(1 - p)), as in common implementations.
def sse(r):
    return float(((r - r.mean()) ** 2).sum()) if len(r) else 0.0


def reg_candidates(Xr, rr, j):
    v = np.unique(Xr[:, j])
    ts = (v[:-1] + v[1:]) / 2
    return ts, np.array([sse(rr[Xr[:, j] < t]) + sse(rr[Xr[:, j] >= t]) for t in ts])


def grow_resid(Xr, rr, pr, depth=0, max_depth=2, min_leaf=3, bounds=((15, 95), (0, 60)), path="", record=None):
    node = {"path": path, "bounds": bounds, "n": int(len(rr))}
    best = None
    if depth < max_depth and len(rr) >= 2 * min_leaf:
        for j in (0, 1):
            ts, ss = reg_candidates(Xr, rr, j)
            for i in np.argsort(ss, kind="stable"):
                nl = int((Xr[:, j] < ts[i]).sum())
                if min_leaf <= nl <= len(rr) - min_leaf:
                    if best is None or ss[i] < best[2] - 1e-12:
                        best = (j, float(ts[i]), float(ss[i]))
                    break
    if best is None or best[2] >= sse(rr) - 1e-12:
        node["value"] = float(rr.sum() / max(1e-9, (pr * (1 - pr)).sum()))
        return node
    j, t, s = best
    node.update(feature=j, t=t, sseBefore=sse(rr), sseAfter=s)
    if record is not None:
        record.append((depth, node, Xr, rr))
    m = Xr[:, j] < t
    bl = list(bounds); br = list(bounds)
    bl[j] = (bounds[j][0], t); br[j] = (t, bounds[j][1])
    node["left"] = grow_resid(Xr[m], rr[m], pr[m], depth + 1, max_depth, min_leaf, tuple(bl), path + "L", record)
    node["right"] = grow_resid(Xr[~m], rr[~m], pr[~m], depth + 1, max_depth, min_leaf, tuple(br), path + "R", record)
    return node


def tree_value(node, x):
    while "feature" in node:
        node = node["left"] if x[node["feature"]] < node["t"] else node["right"]
    return node["value"]


sigmoid = lambda z: 1 / (1 + np.exp(-z))


def boost_loans(n_trees, lr):
    """Returns the starting log-odds, the trees and their split records."""
    f0 = float(np.log(y_loan.mean() / (1 - y_loan.mean())))
    F = np.full(len(y_loan), f0)
    trees, records = [], []
    for _ in range(n_trees):
        p = sigmoid(F)
        rec = []
        tree = grow_resid(X_loan, y_loan - p, p, record=rec)
        F = F + lr * np.array([tree_value(tree, x) for x in X_loan])
        trees.append(tree); records.append(rec)
    return f0, trees, records


def boost_logodds(f0, trees, lr, Xa):
    F = np.full(len(Xa), f0)
    out = [F.copy()]
    for tree in trees:
        F = F + lr * np.array([tree_value(tree, x) for x in Xa])
        out.append(F.copy())
    return np.array(out)

"""Numbers quoted in the post for the polynomials from the overfitting post: R² on the training points and on the
2,000 test points for degrees 3 and 15, and the 5-fold cross-validation error for degrees 1 to 15.

The folds are fixed: the 20 indices shuffled once with np.random.RandomState(0), then split into 5 consecutive folds
(the same split as scikit-learn's KFold(5, shuffle=True, random_state=0)). Writes _results.json.
Run: python3 _experiments.py"""
import json
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
from _data import t, y, t_poly_test, y_poly_test

P = np.polynomial.Polynomial
DEGREES = range(1, 16)
K = 5


def r_squared(p, a, b):
    return 1 - np.sum((p(a) - b) ** 2) / np.sum((b - b.mean()) ** 2)


def folds(n, k=K, seed=0):
    idx = np.arange(n)
    np.random.RandomState(seed).shuffle(idx)
    sizes = np.full(k, n // k)
    sizes[: n % k] += 1
    return np.split(idx, np.cumsum(sizes)[:-1])


def cv_error(d):
    errs = []
    for val in folds(len(t)):
        train = np.setdiff1d(np.arange(len(t)), val)
        p = P.fit(t[train], y[train], d)
        errs.append(np.mean((p(t[val]) - y[val]) ** 2))
    return float(np.mean(errs))


r2 = {}
for d in (3, 15):
    p = P.fit(t, y, d)
    r2[d] = {"train": round(float(r_squared(p, t, y)), 3), "test": round(float(r_squared(p, t_poly_test, y_poly_test)), 3)}
cv = {d: round(cv_error(d), 3) for d in DEGREES}

results = {"r_squared": r2, "cv_error": cv, "cv_best_degree": min(cv, key=cv.get)}
(Path(__file__).parent / "_results.json").write_text(json.dumps(results, indent=2) + "\n")
print(json.dumps(results, indent=2))

"""Numbers quoted in the post that the animation doesn't show: λ chosen on the 20 validation points, for ridge and for
lasso, with the test error and weights of each chosen fit, and the largest weight of the unpenalized fit.

Ridge uses ridge() from _data.py. Lasso minimizes the same squared error summed over the points + λ · sum of |w_j|
(the constant w_0 not penalized), by coordinate descent. Both search λ on a log grid and keep the one with the lowest
validation error. Writes _results.json. Run: python3 _experiments.py"""
import json
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
from _data import X, y, X_test, y_test, X_val, y_val, ridge, mse

LAMS_RIDGE = np.round(np.logspace(-8, 2, 201), 10)  # 20 steps per factor of 10
LAMS_LASSO = np.logspace(-4, 1, 41)


def lasso(lam, sweeps=5000, tol=1e-10):
    """Coordinate descent for sum (y - Xw)^2 + lam * sum_{j>=1} |w_j|."""
    w = np.zeros(X.shape[1])
    w[0] = y.mean()
    r = y - X @ w
    sq = (X**2).sum(0)
    for _ in range(sweeps):
        old = w.copy()
        for j in range(len(w)):
            r += X[:, j] * w[j]
            rho = X[:, j] @ r
            w[j] = rho / sq[j] if j == 0 else np.sign(rho) * max(abs(rho) - lam / 2, 0) / sq[j]
            r -= X[:, j] * w[j]
        if np.abs(w - old).max() < tol:
            break
    return w


def ridge_search():
    val = [mse(ridge(l), X_val, y_val) for l in LAMS_RIDGE]
    lam = float(LAMS_RIDGE[int(np.argmin(val))])
    w, w0 = ridge(lam), ridge(0)
    return {
        "best_lambda": lam,
        "val_error": round(min(val), 4),
        "test_error": round(mse(w, X_test, y_test), 4),
        "largest_weight": round(float(np.abs(w).max()), 2),
        "unpenalized_test_error": round(mse(w0, X_test, y_test), 4),
        "unpenalized_largest_weight": round(float(np.abs(w0).max()), 1),
    }


def lasso_search():
    fits = [lasso(l) for l in LAMS_LASSO]
    val = [mse(w, X_val, y_val) for w in fits]
    k = int(np.argmin(val))
    w = fits[k]
    return {
        "best_lambda": round(float(LAMS_LASSO[k]), 5),
        "val_error": round(val[k], 4),
        "test_error": round(mse(w, X_test, y_test), 4),
        "powers_kept": int(np.sum(np.abs(w[1:]) > 1e-8)),
        "powers_total": len(w) - 1,
    }


if __name__ == "__main__":
    results = {"ridge": ridge_search(), "lasso": lasso_search()}
    (Path(__file__).parent / "_results.json").write_text(json.dumps(results, indent=2) + "\n")
    print(json.dumps(results, indent=2))

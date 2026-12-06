"""Test accuracy on the 169 test tumours of logistic regression and linear discriminant analysis (LDA), on the same
two standardized features and training split as the SVM. Logistic regression: L2 penalty with C = 1 (minimize
0.5 |w|^2 + C * sum of cross-entropies, intercept not penalized), solved by Newton's method. LDA: class means and a
shared covariance matrix, priors from the class shares. numpy only. Writes _results.json. Run: python3 _experiments.py"""
import json
from pathlib import Path

import numpy as np
from _data import S_tr, S_te, y_tr, y_te


def logistic_regression(X, y, C=1.0, iters=50):
    A = np.c_[X, np.ones(len(X))]
    theta = np.zeros(A.shape[1])
    P = np.eye(A.shape[1]) / C
    P[-1, -1] = 0.0  # intercept not penalized
    for _ in range(iters):
        p = 1 / (1 + np.exp(-A @ theta))
        grad = A.T @ (p - y) + P @ theta
        H = A.T @ (A * (p * (1 - p))[:, None]) + P
        step = np.linalg.solve(H, grad)
        theta -= step
        if np.abs(step).max() < 1e-12:
            break
    return theta[:-1], theta[-1]


def lda(X, y):
    m0, m1 = X[y == 0].mean(0), X[y == 1].mean(0)
    n0, n1 = (y == 0).sum(), (y == 1).sum()
    Sw = ((X[y == 0] - m0).T @ (X[y == 0] - m0) + (X[y == 1] - m1).T @ (X[y == 1] - m1)) / (len(y) - 2)
    w = np.linalg.solve(Sw, m1 - m0)
    b = -0.5 * (m0 + m1) @ w + np.log(n1 / n0)
    return w, b


results = {}
for name, (w, b) in [("logistic regression", logistic_regression(S_tr, y_tr)), ("LDA", lda(S_tr, y_tr))]:
    right = int(((S_te @ w + b > 0).astype(int) == y_te).sum())
    results[name] = {"right": right, "of": len(y_te), "accuracy": round(right / len(y_te), 4)}
    print(f"{name}: {right} of {len(y_te)} right, {100 * right / len(y_te):.1f} %")
(Path(__file__).parent / "_results.json").write_text(json.dumps(results, indent=1) + "\n")

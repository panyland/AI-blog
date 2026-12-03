"""The 1,000-point line fit shared by this post's figures: y = 1 + 0.5t plus normal noise (sd 0.5), t in [-1, 2]."""
import numpy as np

rng = np.random.default_rng(1)
n = 1000
t = rng.uniform(-1, 2, n)
y = 1 + 0.5 * t + rng.normal(0, 0.5, n)
A = np.c_[np.ones(n), t]
best = np.linalg.lstsq(A, y, rcond=None)[0]


def loss(p):
    return np.mean((A @ p - y) ** 2)


fmin = loss(best)


def grad(p, idx=None):
    a, b = (A, y) if idx is None else (A[idx], y[idx])
    return 2 * a.T @ (a @ p - b) / len(b)


def loss_grid(c, m):
    return np.vectorize(lambda c, m: loss(np.array([c, m])))(c, m)


def sgd(p0, eta, batch, steps, seed=2):
    r = np.random.default_rng(seed)
    p, order, path = np.array(p0, float), np.array([], int), [np.array(p0, float)]
    for _ in range(steps):
        if len(order) < batch:
            order = r.permutation(n)
        idx, order = order[:batch], order[batch:]
        p = p - eta * grad(p, idx)
        path.append(p)
    return np.array(path)

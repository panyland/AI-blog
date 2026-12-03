"""Shared data for this post: the same source as the overfitting post, f(t) = sin(3t) + 0.5t on [−1, 1] with normal
noise of sd 0.3, but 500 independent training sets of 20 points. Each degree 1 to 15 is fitted to every set, and bias²
and variance are averaged over t in [−1, 1]."""
import numpy as np

P = np.polynomial.Polynomial
SD = 0.3
N_SETS = 500
DEGREES = range(1, 16)


def f(t):
    return np.sin(3 * t) + 0.5 * t


def sample_train(n, r):
    t = (np.linspace(-1, 1, n) + r.uniform(-0.8, 0.8, n) / n).clip(-1, 1)
    return t, f(t) + r.normal(0, SD, n)


grid = np.linspace(-1, 1, 161)
sets = [sample_train(20, np.random.default_rng(5000 + k)) for k in range(N_SETS)]
preds = {d: np.array([P.fit(a, b, d)(grid) for a, b in sets]) for d in DEGREES}  # sets × grid
mean_pred = {d: preds[d].mean(0) for d in DEGREES}
bias2 = [float(np.mean((mean_pred[d] - f(grid)) ** 2)) for d in DEGREES]
var = [float(np.mean(preds[d].var(0))) for d in DEGREES]

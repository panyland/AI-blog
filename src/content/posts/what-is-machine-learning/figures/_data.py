"""The 1,000-point line data from the SGD note (y = 1 + 0.5t plus normal noise, sd 0.5), and 8 training points from it."""
import numpy as np

rng = np.random.default_rng(1)
n = 1000
t = rng.uniform(-1, 2, n)
y = 1 + 0.5 * t + rng.normal(0, 0.5, n)

# One point from each of 8 equal slices of t, so the training points cover the whole range.
_r = np.random.default_rng(178)
_bins = np.linspace(-1, 2, 9)
train = np.array([_r.choice(np.where((t >= _bins[k] + 0.03) & (t < _bins[k + 1] - 0.03))[0]) for k in range(8)])
test = np.setdiff1d(np.arange(n), train)

P = np.polynomial.Polynomial
line = P.fit(t[train], y[train], 1)
wiggly = P.fit(t[train], y[train], 7)


def mse(p, idx):
    return np.mean((p(t[idx]) - y[idx]) ** 2)

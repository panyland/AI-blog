"""Shared data for this post: the same 20 training points and 2,000 test points as the overfitting post (same seed),
around f(t) = sin(3t) + 0.5t on [−1, 1] with normal noise of sd 0.3, plus 20 validation points from the same source.
A degree-15 polynomial is fitted with a ridge penalty (squared error summed over the points + λ · sum of w_j², the
constant w_0 not penalized) for a range of λ."""
import numpy as np

SD = 0.3
DEG = 15


def f(t):
    return np.sin(3 * t) + 0.5 * t


def sample_train(n, r):
    t = (np.linspace(-1, 1, n) + r.uniform(-0.8, 0.8, n) / n).clip(-1, 1)
    return t, f(t) + r.normal(0, SD, n)


rng = np.random.default_rng(62)
t, y = sample_train(20, rng)
t_test = rng.uniform(-1, 1, 2000)
y_test = f(t_test) + rng.normal(0, SD, 2000)
t_val, y_val = sample_train(20, np.random.default_rng(7))


def features(a):
    return np.vander(a, DEG + 1, increasing=True)


X, X_test, X_val = features(t), features(t_test), features(t_val)
_I = np.eye(DEG + 1)
_I[0, 0] = 0


def ridge(lam):
    return np.linalg.lstsq(X, y, rcond=None)[0] if lam == 0 else np.linalg.solve(X.T @ X + lam * _I, X.T @ y)


def mse(w, A, b):
    return float(np.mean((A @ w - b) ** 2))

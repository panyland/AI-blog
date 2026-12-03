"""Shared data for this post: 20 training points around f(t) = sin(3t) + 0.5t on [−1, 1], normal noise with sd 0.3,
and 2,000 test points from the same source. Polynomials of degree 1 to 15 are fitted by least squares."""
import numpy as np

P = np.polynomial.Polynomial
SD = 0.3


def f(t):
    return np.sin(3 * t) + 0.5 * t


def sample_train(n, r):
    """n points spread evenly over [−1, 1] with a little jitter, so the polynomials don't blow up at gaps."""
    t = (np.linspace(-1, 1, n) + r.uniform(-0.8, 0.8, n) / n).clip(-1, 1)
    return t, f(t) + r.normal(0, SD, n)


rng = np.random.default_rng(62)
t, y = sample_train(20, rng)
t_test = rng.uniform(-1, 1, 2000)
y_test = f(t_test) + rng.normal(0, SD, 2000)
DEGREES = range(1, 16)
fits = {d: P.fit(t, y, d) for d in DEGREES}


def mse(p, a, b):
    return float(np.mean((p(a) - b) ** 2))


train_err = [mse(fits[d], t, y) for d in DEGREES]
test_err = [mse(fits[d], t_test, y_test) for d in DEGREES]

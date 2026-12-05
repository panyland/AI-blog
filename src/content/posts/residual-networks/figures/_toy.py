"""The toy problem for this post: points in the square [-2, 2] x [-1.5, 1.5], class 1 above the curve
x2 = 0.8 sin(2 x1) and class 0 below it, with 8 % of the labels flipped as noise. 150 training points and 1,000
validation points. Same data as in the training neural networks post. The network code is in _net.py."""
import numpy as np


def make(n, rng, flip=0.08):
    X = np.c_[rng.uniform(-2, 2, n), rng.uniform(-1.5, 1.5, n)]
    y = (X[:, 1] > 0.8 * np.sin(2 * X[:, 0])).astype(int)
    f = rng.random(n) < flip
    return X, np.where(f, 1 - y, y)


rng = np.random.default_rng(4)
X_tr, y_tr = make(150, rng)
X_va, y_va = make(1000, rng)

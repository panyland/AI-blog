"""Shared data for this post.

Exams: 100 synthetic students with a maths and a physics score (0-100), strongly correlated. Digits: the 1,797
handwritten 8x8 digits from the k-nearest neighbors post, as 64 grey levels each."""
import numpy as np
from sklearn.datasets import load_digits

_r = np.random.default_rng(4)
_ability = _r.normal(0, 1, 100)
maths = (62 + 13 * _ability + _r.normal(0, 6, 100)).clip(5, 100)
physics = (58 + 12 * _ability + _r.normal(0, 6, 100)).clip(5, 100)
E = np.c_[maths, physics]

_d = load_digits()
D, D_labels, D_images = _d.data, _d.target, _d.images


def pca(X):
    """Mean, eigenvalues (descending) and eigenvectors (columns) of the covariance matrix."""
    mu = X.mean(0)
    vals, vecs = np.linalg.eigh(np.cov(X - mu, rowvar=False, bias=True))
    order = np.argsort(vals)[::-1]
    return mu, vals[order], vecs[:, order]

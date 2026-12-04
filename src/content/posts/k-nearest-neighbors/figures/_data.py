"""Shared data for this post.

Digits: scikit-learn's 1,797 handwritten digits (8x8 pixels, grey levels 0-16), split into 1,397 training images
and 400 test images. Houses: 60 synthetic house sales with size (m²), distance to the city centre (km) and price
(thousand euros), plus 1,000 test houses from the same rule."""
import numpy as np
from sklearn.datasets import load_digits
from sklearn.model_selection import train_test_split

d = load_digits()
Xd_train, Xd_test, yd_train, yd_test, img_train, img_test = train_test_split(
    d.data, d.target, d.images, test_size=400, random_state=0, stratify=d.target)


def neighbours(X, x, k):
    dist = np.sqrt(((X - x) ** 2).sum(axis=1))
    idx = np.argsort(dist, kind="stable")[:k]
    return idx, dist[idx]


def price_rule(size, dist):
    return 50 + 2.5 * size - 10 * dist


def houses(n, r):
    size = r.uniform(40, 180, n)
    dist = r.uniform(0.5, 12, n)
    return size, dist, price_rule(size, dist) + r.normal(0, 20, n)


size_tr, dist_tr, price_tr = houses(60, np.random.default_rng(3))
size_te, dist_te, price_te = houses(1000, np.random.default_rng(4))

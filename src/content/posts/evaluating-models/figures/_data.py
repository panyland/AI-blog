"""Shared data for this post.

Spam: emails described by the number of links and the share of capital letters (%), as in the linear models post, but
with spam rare. A logistic regression is trained on 2,000 emails (10 % spam) and evaluated on a test set of 200 emails,
20 of them spam. Polynomials: the same 20 points around sin(3t) + 0.5t as in the overfitting post (same seed)."""
import numpy as np
from sklearn.linear_model import LogisticRegression


def emails(n_spam, n_normal, r):
    links = np.r_[r.poisson(4.5, n_spam), r.poisson(1.5, n_normal)]
    caps = np.r_[r.normal(16, 6, n_spam), r.normal(8, 4, n_normal)].clip(0, 60)
    return np.c_[links, caps], np.r_[np.ones(n_spam, int), np.zeros(n_normal, int)]


X_train, y_train = emails(200, 1800, np.random.default_rng(11))
X_test, y_test = emails(20, 180, np.random.default_rng(12))
clf = LogisticRegression().fit(X_train, y_train)
p_test = clf.predict_proba(X_test)[:, 1]


def counts(th):
    pred = p_test > th
    tp = int(np.sum(pred & (y_test == 1))); fp = int(np.sum(pred & (y_test == 0)))
    fn = int(np.sum(~pred & (y_test == 1))); tn = int(np.sum(~pred & (y_test == 0)))
    return tp, fp, fn, tn


# Polynomials from the overfitting post.
SD = 0.3
f = lambda t: np.sin(3 * t) + 0.5 * t


def sample_train(n, r):
    t = (np.linspace(-1, 1, n) + r.uniform(-0.8, 0.8, n) / n).clip(-1, 1)
    return t, f(t) + r.normal(0, SD, n)


_r = np.random.default_rng(62)
t, y = sample_train(20, _r)
t_poly_test = _r.uniform(-1, 1, 2000)
y_poly_test = f(t_poly_test) + _r.normal(0, SD, 2000)

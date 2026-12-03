"""The 60 emails shared by this post's figures and the <logistic-plot> animation: number of links and share of
capital letters (%), with label 1 for spam. The fitted logistic regression is computed by Newton steps."""
import numpy as np

rng = np.random.default_rng(1)
n_ham, n_spam = 32, 28
links = np.r_[rng.poisson(2, n_ham), rng.poisson(4, n_spam)].astype(float)
caps = np.r_[rng.normal(11, 5, n_ham), rng.normal(18, 6, n_spam)].clip(1, 38).round()
spam = np.r_[np.zeros(n_ham), np.ones(n_spam)]
X = np.c_[np.ones(len(spam)), links, caps]


def sigmoid(z):
    return 1 / (1 + np.exp(-z))


def fit(X, y, steps=50):
    w = np.zeros(X.shape[1])
    for _ in range(steps):
        p = sigmoid(X @ w)
        w -= np.linalg.solve(X.T @ (X * (p * (1 - p))[:, None]), X.T @ (p - y))
    return w


w = fit(X, spam)  # (b, w_links, w_caps)


def cross_entropy(w, X=X, y=spam):
    p = sigmoid(X @ w)
    return -np.mean(y * np.log(p) + (1 - y) * np.log(1 - p))

"""The narrow valley f(x, y) = x² + 25y² and the three methods, as in the post's animation (start (−3, 0.7))."""
import numpy as np

K = 25
START = np.array([-3.0, 0.7])


def f(p):
    return p[0] ** 2 + K * p[1] ** 2


def grad(p):
    return np.array([2 * p[0], 2 * K * p[1]])


def gd(eta=0.038, n=60):
    p, path = START.copy(), [START.copy()]
    for _ in range(n):
        p = p - eta * grad(p)
        path.append(p)
    return np.array(path)


def momentum(eta=0.03, beta=0.8, n=60):
    p, v, path = START.copy(), np.zeros(2), [START.copy()]
    for _ in range(n):
        v = beta * v + grad(p)
        p = p - eta * v
        path.append(p)
    return np.array(path)


def adam(eta=0.3, b1=0.9, b2=0.999, n=60):
    p, m, s, path = START.copy(), np.zeros(2), np.zeros(2), [START.copy()]
    for k in range(1, n + 1):
        g = grad(p)
        m = b1 * m + (1 - b1) * g
        s = b2 * s + (1 - b2) * g**2
        p = p - eta * (m / (1 - b1**k)) / (np.sqrt(s / (1 - b2**k)) + 1e-8)
        path.append(p)
    return np.array(path)

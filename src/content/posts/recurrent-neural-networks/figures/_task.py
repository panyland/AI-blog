"""The toy task for this post: remember the first symbol. A sequence starts with one of 4 symbols (A, B, C, D) as a
one-hot vector of length 8, followed by `delay` steps of random noise (8 numbers from a standard normal distribution
at each step). After the last step the network has to say which symbol came first."""
import numpy as np

SYMBOLS = ["A", "B", "C", "D"]


def batch(n, delay, rng):
    first = rng.integers(0, 4, n)
    X = np.concatenate([np.eye(8)[first][:, None, :], rng.normal(0, 1, (n, delay, 8))], axis=1)   # (n, delay + 1, 8)
    return X, first

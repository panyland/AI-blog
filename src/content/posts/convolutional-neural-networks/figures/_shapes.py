"""The toy task for this post: 16x16 grey images, each with one 5x5 shape, an X (class 0) or a + (class 1), at a
random position, plus a little pixel noise. Both shapes have 9 pixels, so counting pixels doesn't help.
Training images have the shape in the left half (left edge at column 1-3), test images in the right half
(left edge at column 8-10), with the same margin to the edge of the image."""
import numpy as np

X_SHAPE = np.eye(5) + np.fliplr(np.eye(5)); X_SHAPE[2, 2] = 1
PLUS = np.zeros((5, 5)); PLUS[2, :] = 1; PLUS[:, 2] = 1


def make(n, cols, rng, noise=0.1):
    imgs = rng.normal(0, noise, (n, 16, 16))
    y = rng.integers(0, 2, n)
    for k in range(n):
        r, c = rng.integers(0, 12), rng.choice(cols)
        imgs[k, r:r + 5, c:c + 5] += (PLUS if y[k] else X_SHAPE)
    return imgs, y


rng = np.random.default_rng(0)
img_tr, y_tr = make(600, [1, 2, 3], rng)
img_te, y_te = make(400, [8, 9, 10], rng)

"""A small numpy CNN for the toy task: conv 3x3 with 8 filters and zero padding, ReLU, 2x2 max pooling, conv 3x3
with 16 filters and zero padding, ReLU, global max pooling, and a fully connected layer to 2 softmax outputs.
Trained with Adam on the cross-entropy. Shapes for a 16x16 input: 16x16x1 -> 16x16x8 -> 8x8x8 -> 8x8x16 -> 16 -> 2."""
import numpy as np
from numpy.lib.stride_tricks import sliding_window_view


def conv(X, W, b):
    """X: (n, h, w, c), W: (3, 3, c, f) -> (n, h, w, f) with a border of zeros, plus the patches for the backward pass."""
    X = np.pad(X, ((0, 0), (1, 1), (1, 1), (0, 0)))
    P = sliding_window_view(X, (3, 3), axis=(1, 2))          # (n, h-2, w-2, c, 3, 3)
    P = P.transpose(0, 1, 2, 4, 5, 3)                          # (n, h-2, w-2, 3, 3, c)
    return np.tensordot(P, W, axes=([3, 4, 5], [0, 1, 2])) + b, P


def conv_back(d, P, W, shape):
    gW = np.tensordot(P, d, axes=([0, 1, 2], [0, 1, 2]))      # (3, 3, c, f)
    gb = d.sum((0, 1, 2))
    gX = np.zeros((shape[0], shape[1] + 2, shape[2] + 2, shape[3]))
    for i in range(3):
        for j in range(3):
            gX[:, i:i + d.shape[1], j:j + d.shape[2], :] += d @ W[i, j].T
    return gW, gb, gX[:, 1:-1, 1:-1, :]


def init(rng):
    he = lambda fan, shape: rng.normal(0, np.sqrt(2 / fan), shape)
    return dict(W1=he(9, (3, 3, 1, 8)), b1=np.zeros(8), W2=he(72, (3, 3, 8, 16)), b2=np.zeros(16),
                W3=he(16, (16, 2)), b3=np.zeros(2))


def forward(p, img):
    X = img[..., None]
    z1, P1 = conv(X, p["W1"], p["b1"]); a1 = np.maximum(0, z1)                # 16x16x8
    n = len(img)
    blocks = a1.reshape(n, 8, 2, 8, 2, 8)
    m1 = blocks.max((2, 4))                                                     # 8x8x8
    z2, P2 = conv(m1, p["W2"], p["b2"]); a2 = np.maximum(0, z2)                # 8x8x16
    g = a2.reshape(n, 64, 16)
    arg = g.argmax(1); m2 = g.max(1)                                            # 16
    s = m2 @ p["W3"] + p["b3"]
    s -= s.max(1, keepdims=True); pr = np.exp(s); pr /= pr.sum(1, keepdims=True)
    return pr, dict(X=X, z1=z1, P1=P1, a1=a1, blocks=blocks, m1=m1, z2=z2, P2=P2, a2=a2, arg=arg, m2=m2)


def backward(p, c, pr, y):
    n = len(y)
    d = pr.copy(); d[np.arange(n), y] -= 1; d /= n
    G = dict(W3=c["m2"].T @ d, b3=d.sum(0))
    dm2 = d @ p["W3"].T
    dg = np.zeros((n, 64, 16)); np.put_along_axis(dg, c["arg"][:, None, :], dm2[:, None, :], 1)
    dz2 = dg.reshape(c["a2"].shape) * (c["z2"] > 0)
    G["W2"], G["b2"], dm1 = conv_back(dz2, c["P2"], p["W2"], c["m1"].shape)
    mask = c["blocks"] == c["m1"][:, :, None, :, None, :]
    da1 = (mask * dm1[:, :, None, :, None, :]).reshape(c["a1"].shape)
    dz1 = da1 * (c["z1"] > 0)
    G["W1"], G["b1"], _ = conv_back(dz1, c["P1"], p["W1"], c["X"].shape)
    return G


def accuracy(p, img, y):
    return float(np.mean(forward(p, img)[0].argmax(1) == y))


def train(img, y, epochs=30, lr=3e-3, batch=32, seed=0, log=None):
    rng = np.random.default_rng(seed)
    p = init(rng)
    m = {k: np.zeros_like(v) for k, v in p.items()}; v = {k: np.zeros_like(x) for k, x in p.items()}
    t = 0
    for ep in range(epochs):
        order = rng.permutation(len(y))
        for s in range(0, len(y), batch):
            idx = order[s:s + batch]
            pr, c = forward(p, img[idx])
            G = backward(p, c, pr, y[idx])
            t += 1
            for k in p:
                m[k] = 0.9 * m[k] + 0.1 * G[k]; v[k] = 0.999 * v[k] + 0.001 * G[k] ** 2
                p[k] -= lr * (m[k] / (1 - 0.9 ** t)) / (np.sqrt(v[k] / (1 - 0.999 ** t)) + 1e-8)
        if log:
            log(ep, p)
    return p

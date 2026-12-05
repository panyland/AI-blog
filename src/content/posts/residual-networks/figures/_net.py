"""A numpy MLP for this post with optional skip connections and normalization.

The network has `depth` hidden layers of `width` ReLU neurons and a softmax output with two classes. Every hidden
layer computes z = h W + b, optionally normalizes z (norm="batch" or "layer", with a learnable scale g and shift
beta), and applies ReLU. With res=True, every hidden layer after the first adds its output to its input,
h <- h + relu(norm(h W + b)), instead of replacing it. Loss is cross-entropy, training is Adam on mini-batches.
Batch norm keeps running averages of the mean and variance for evaluation. `train` can record the gradient size
of each layer's weights at the first step and snapshots of the weights at chosen epochs."""
import copy

import numpy as np

EPS = 1e-5


def init(depth, width, norm, rng):
    L = []
    for i in range(depth):
        n = 2 if i == 0 else width
        L.append(dict(W=rng.normal(0, np.sqrt(2 / n), (n, width)), b=np.zeros(width), g=np.ones(width), beta=np.zeros(width),
                      rm=np.zeros(width), rv=np.ones(width)))
    out = dict(W=rng.normal(0, np.sqrt(1 / width), (width, 2)), b=np.zeros(2))
    return L, out


def norm_fwd(z, l, norm, training):
    if norm is None:
        return z, None
    if norm == "batch":
        if training:
            mu, var = z.mean(0), z.var(0)
            l["rm"] = 0.9 * l["rm"] + 0.1 * mu
            l["rv"] = 0.9 * l["rv"] + 0.1 * var
        else:
            mu, var = l["rm"], l["rv"]
    else:
        mu, var = z.mean(1, keepdims=True), z.var(1, keepdims=True)
    inv = 1 / np.sqrt(var + EPS)
    zh = (z - mu) * inv
    return l["g"] * zh + l["beta"], (zh, inv)


def norm_bwd(dy, l, norm, cache):
    zh, inv = cache
    dg, dbeta = (dy * zh).sum(0), dy.sum(0)
    dzh = dy * l["g"]
    ax = 0 if norm == "batch" else 1
    n = zh.shape[ax]
    dz = inv / n * (n * dzh - dzh.sum(ax, keepdims=True) - zh * (dzh * zh).sum(ax, keepdims=True))
    return dz, dg, dbeta


def forward(net, X, norm=None, res=False, training=False):
    L, out = net
    h, caches = X, []
    for i, l in enumerate(L):
        z = h @ l["W"] + l["b"]
        y, nc = norm_fwd(z, l, norm, training)
        a = np.maximum(0, y)
        caches.append((h, y, nc))
        h = h + a if (res and i) else a
    s = h @ out["W"] + out["b"]
    s = s - s.max(1, keepdims=True)
    e = np.exp(s)
    return e / e.sum(1, keepdims=True), h, caches


def backward(net, p, Y, h, caches, norm, res):
    L, out = net
    d = (p - Y) / len(Y)
    G_out = dict(W=h.T @ d, b=d.sum(0))
    dh = d @ out["W"].T
    G = [None] * len(L)
    for i in range(len(L) - 1, -1, -1):
        hin, y, nc = caches[i]
        dy = dh * (y > 0)
        g = {}
        if norm:
            dz, g["g"], g["beta"] = norm_bwd(dy, L[i], norm, nc)
        else:
            dz = dy
        g["W"], g["b"] = hin.T @ dz, dz.sum(0)
        G[i] = g
        dprev = dz @ L[i]["W"].T
        dh = dh + dprev if (res and i) else dprev
    return G, G_out


def evaluate(net, X, y, norm=None, res=False):
    with np.errstate(all="ignore"):
        p = forward(net, X, norm, res)[0]
        loss = float(-np.mean(np.log(np.clip(p[np.arange(len(y)), y], 1e-300, None))))
    return loss, float(np.mean(p.argmax(1) == y))


def predict(net, X, norm=None, res=False):
    with np.errstate(all="ignore"):
        return forward(net, X, norm, res)[0][:, 1]


def train(X, y, depth, width=32, norm=None, res=False, epochs=200, lr=1e-3, batch=32, seed=0, Xv=None, yv=None, snaps=()):
    rng = np.random.default_rng(seed)
    net = init(depth, width, norm, rng)
    keys = ["W", "b", "g", "beta"] if norm else ["W", "b"]
    params = [(l, k) for l in net[0] for k in keys] + [(net[1], "W"), (net[1], "b")]
    M = [np.zeros_like(o[k]) for o, k in params]
    V = [np.zeros_like(o[k]) for o, k in params]
    hist = dict(tr_loss=[], tr_acc=[], va_loss=[], va_acc=[], snaps={})

    def log():
        l, a = evaluate(net, X, y, norm, res)
        hist["tr_loss"].append(l); hist["tr_acc"].append(a)
        if Xv is not None:
            l, a = evaluate(net, Xv, yv, norm, res)
            hist["va_loss"].append(l); hist["va_acc"].append(a)

    log()
    if 0 in snaps:
        hist["snaps"][0] = copy.deepcopy(net)
    t, n = 0, len(y)
    for ep in range(epochs):
        order = rng.permutation(n)
        for s in range(0, n, batch):
            idx = order[s:s + batch]
            with np.errstate(all="ignore"):
                p, h, caches = forward(net, X[idx], norm, res, training=True)
                Y = np.zeros_like(p); Y[np.arange(len(idx)), y[idx]] = 1
                G, Go = backward(net, p, Y, h, caches, norm, res)
            gn = [float(np.linalg.norm(g["W"])) for g in G]
            if t == 0:
                hist["grad0"] = gn
            hist.setdefault("grads", []).append(gn)
            t += 1
            grads = [g[k] for g in G for k in keys] + [Go["W"], Go["b"]]
            for j, ((o, k), g) in enumerate(zip(params, grads)):
                M[j] = 0.9 * M[j] + 0.1 * g
                V[j] = 0.999 * V[j] + 0.001 * g * g
                o[k] -= lr * (M[j] / (1 - 0.9 ** t)) / (np.sqrt(V[j] / (1 - 0.999 ** t)) + 1e-8)
        log()
        if ep + 1 in snaps:
            hist["snaps"][ep + 1] = copy.deepcopy(net)
    return net, hist

"""A small numpy MLP for this post: ReLU hidden layers, softmax output, cross-entropy loss, mini-batch SGD or Adam,
optional weight decay and dropout, and loss/accuracy recorded after every epoch on the training and validation sets.
Optionally keeps snapshots of the weights at chosen epochs."""
import numpy as np


def init(sizes, rng, how="scaled"):
    P = []
    for a, b in zip(sizes[:-1], sizes[1:]):
        if how == "zeros":
            W = np.zeros((a, b))
        elif how == "scaled":
            W = rng.normal(0, np.sqrt(2 / a), (a, b))
        else:
            W = rng.normal(0, float(how), (a, b))
        P.append([W, np.zeros(b)])
    return P


def forward(P, X, drop=0.0, rng=None):
    acts, masks = [X], []
    for i, (W, b) in enumerate(P):
        z = acts[-1] @ W + b
        if i < len(P) - 1:
            h = np.maximum(0, z)
            if drop:
                m = (rng.random(h.shape) > drop) / (1 - drop)
                h = h * m
                masks.append(m)
            else:
                masks.append(None)
            acts.append(h)
        else:
            z = z - z.max(1, keepdims=True)
            e = np.exp(z)
            acts.append(e / e.sum(1, keepdims=True))
    return acts, masks


def evaluate(P, X, y):
    p = forward(P, X)[0][-1]
    with np.errstate(divide="ignore"):
        loss = float(-np.mean(np.log(np.clip(p[np.arange(len(y)), y], 1e-300, None))))
    return loss, float(np.mean(p.argmax(1) == y))


def train(X, y, sizes=(64, 64, 10), epochs=50, lr=1e-3, opt="adam", batch=32, wd=0.0, drop=0.0, init_how="scaled",
          seed=0, Xv=None, yv=None, steps_log=False, snaps=()):
    rng = np.random.default_rng(seed)
    P = init(list(sizes), rng, init_how)
    M = [[np.zeros_like(a) for a in l] for l in P]
    V = [[np.zeros_like(a) for a in l] for l in P]
    t = 0
    hist = {"tr_loss": [], "tr_acc": [], "va_loss": [], "va_acc": [], "step_loss": []}

    def log():
        l, a = evaluate(P, X, y)
        hist["tr_loss"].append(l); hist["tr_acc"].append(a)
        if Xv is not None:
            l, a = evaluate(P, Xv, yv)
            hist["va_loss"].append(l); hist["va_acc"].append(a)

    log()
    hist["snaps"] = {}
    if 0 in snaps:
        hist["snaps"][0] = [[W.copy(), b.copy()] for W, b in P]
    n = len(y)
    for ep in range(epochs):
        order = rng.permutation(n)
        for s in range(0, n, batch):
            idx = order[s:s + batch]
            acts, masks = forward(P, X[idx], drop, rng)
            Y = np.zeros_like(acts[-1]); Y[np.arange(len(idx)), y[idx]] = 1
            d = (acts[-1] - Y) / len(idx)
            if steps_log:
                with np.errstate(divide="ignore", over="ignore"):
                    hist["step_loss"].append(float(-np.mean(np.log(np.clip(acts[-1][np.arange(len(idx)), y[idx]], 1e-300, None)))))
            G = [None] * len(P)
            for i in range(len(P) - 1, -1, -1):
                G[i] = [acts[i].T @ d + wd * P[i][0], d.sum(0)]
                if i:
                    d = d @ P[i][0].T
                    if masks[i - 1] is not None:
                        d = d * masks[i - 1]
                    d = d * (acts[i] > 0)
            t += 1
            for i in range(len(P)):
                for j in range(2):
                    g = G[i][j]
                    if opt == "sgd":
                        P[i][j] -= lr * g
                    else:
                        M[i][j] = 0.9 * M[i][j] + 0.1 * g
                        V[i][j] = 0.999 * V[i][j] + 0.001 * g * g
                        P[i][j] -= lr * (M[i][j] / (1 - 0.9 ** t)) / (np.sqrt(V[i][j] / (1 - 0.999 ** t)) + 1e-8)
        with np.errstate(all="ignore"):
            log()
        if ep + 1 in snaps:
            hist["snaps"][ep + 1] = [[W.copy(), b.copy()] for W, b in P]
    return P, hist

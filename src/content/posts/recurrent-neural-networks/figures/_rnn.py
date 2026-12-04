"""Small numpy recurrent networks for this post: a vanilla RNN, an LSTM and a GRU, each reading a sequence of one-hot
vectors and predicting a class from its last hidden state through a softmax layer. The backward pass is
backpropagation through time, and training uses Adam with gradient clipping."""
import numpy as np

sig = lambda z: 1 / (1 + np.exp(-z))
FORGET_BIAS = 3.0


def init(kind, n_in, H, n_out, rng):
    g = {"rnn": 1, "lstm": 4, "gru": 3}[kind]
    p = dict(Wx=rng.normal(0, 1 / np.sqrt(n_in), (n_in, g * H)), Wh=rng.normal(0, 1 / np.sqrt(H), (H, g * H)),
             b=np.zeros(g * H), Wy=rng.normal(0, 1 / np.sqrt(H), (H, n_out)), by=np.zeros(n_out))
    if kind == "lstm":
        p["b"][H:2 * H] = FORGET_BIAS                # forget gate starts nearly open
    if kind == "gru":
        p["b"][:H] = -FORGET_BIAS                    # update gate starts nearly closed, so h is kept
    return p


def forward(kind, p, X):
    n, T, _ = X.shape
    H = p["Wh"].shape[0]
    h = np.zeros((n, H)); c = np.zeros((n, H))
    cache = []
    for t in range(T):
        x = X[:, t]
        if kind == "rnn":
            h_new = np.tanh(x @ p["Wx"] + h @ p["Wh"] + p["b"])
            cache.append(dict(x=x, h_prev=h, h=h_new))
        elif kind == "lstm":
            z = x @ p["Wx"] + h @ p["Wh"] + p["b"]
            i, f, o, g = sig(z[:, :H]), sig(z[:, H:2 * H]), sig(z[:, 2 * H:3 * H]), np.tanh(z[:, 3 * H:])
            c_new = f * c + i * g
            h_new = o * np.tanh(c_new)
            cache.append(dict(x=x, h_prev=h, c_prev=c, i=i, f=f, o=o, g=g, c=c_new, h=h_new))
            c = c_new
        else:
            a = x @ p["Wx"]
            zr = sig(a[:, :2 * H] + h @ p["Wh"][:, :2 * H] + p["b"][:2 * H])
            z, r = zr[:, :H], zr[:, H:]
            hh = np.tanh(a[:, 2 * H:] + (r * h) @ p["Wh"][:, 2 * H:] + p["b"][2 * H:])
            h_new = (1 - z) * h + z * hh
            cache.append(dict(x=x, h_prev=h, z=z, r=r, hh=hh, h=h_new))
        h = h_new
    s = h @ p["Wy"] + p["by"]
    s -= s.max(1, keepdims=True)
    pr = np.exp(s); pr /= pr.sum(1, keepdims=True)
    return pr, cache


def backward(kind, p, cache, pr, y):
    """Returns the gradients and, for the plots, the size of dL/dh_t (and dL/dc_t for the LSTM) at every step."""
    n = len(y)
    H = p["Wh"].shape[0]
    G = {k: np.zeros_like(v) for k, v in p.items()}
    d = pr.copy(); d[np.arange(n), y] -= 1; d /= n
    hT = cache[-1]["h"]
    G["Wy"] = hT.T @ d; G["by"] = d.sum(0)
    dh = d @ p["Wy"].T
    dc = np.zeros((n, H))
    hnorm, cnorm = [], []
    for t in range(len(cache) - 1, -1, -1):
        k = cache[t]
        hnorm.append(float(np.linalg.norm(dh) / np.sqrt(n)))
        if kind == "rnn":
            dz = dh * (1 - k["h"] ** 2)
            G["Wx"] += k["x"].T @ dz; G["Wh"] += k["h_prev"].T @ dz; G["b"] += dz.sum(0)
            dh = dz @ p["Wh"].T
        elif kind == "lstm":
            tc = np.tanh(k["c"])
            do = dh * tc
            dc = dc + dh * k["o"] * (1 - tc ** 2)
            cnorm.append(float(np.linalg.norm(dc) / np.sqrt(n)))
            di, df, dg = dc * k["g"], dc * k["c_prev"], dc * k["i"]
            dz = np.concatenate([di * k["i"] * (1 - k["i"]), df * k["f"] * (1 - k["f"]), do * k["o"] * (1 - k["o"]),
                                 dg * (1 - k["g"] ** 2)], axis=1)
            G["Wx"] += k["x"].T @ dz; G["Wh"] += k["h_prev"].T @ dz; G["b"] += dz.sum(0)
            dh = dz @ p["Wh"].T
            dc = dc * k["f"]
        else:
            z, r, hh, hp = k["z"], k["r"], k["hh"], k["h_prev"]
            dhh = dh * z
            dz = dh * (hh - hp)
            dah = dhh * (1 - hh ** 2)                                  # pre-activation of the candidate
            Uh = p["Wh"][:, 2 * H:]
            drh = dah @ Uh.T
            dr = drh * hp
            dhp = dh * (1 - z) + drh * r
            dzr = np.concatenate([dz * z * (1 - z), dr * r * (1 - r)], axis=1)
            G["Wx"][:, :2 * H] += k["x"].T @ dzr; G["Wx"][:, 2 * H:] += k["x"].T @ dah
            G["Wh"][:, :2 * H] += hp.T @ dzr; G["Wh"][:, 2 * H:] += (r * hp).T @ dah
            G["b"][:2 * H] += dzr.sum(0); G["b"][2 * H:] += dah.sum(0)
            dh = dhp + dzr @ p["Wh"][:, :2 * H].T
    return G, hnorm[::-1], cnorm[::-1]


def loss_acc(kind, p, X, y):
    pr, _ = forward(kind, p, X)
    return float(-np.mean(np.log(pr[np.arange(len(y)), y] + 1e-12))), float(np.mean(pr.argmax(1) == y))


def train(kind, make_batch, H=16, steps=3000, lr=1e-2, batch=64, clip=5.0, seed=0, log_every=0, log=None):
    rng = np.random.default_rng(seed)
    X0, _ = make_batch(1, rng)[:2]
    p = init(kind, X0.shape[2], H, 4, rng)
    m = {k: np.zeros_like(v) for k, v in p.items()}; v = {k: np.zeros_like(x) for k, x in p.items()}
    for t in range(1, steps + 1):
        X, y = make_batch(batch, rng)[:2]
        pr, cache = forward(kind, p, X)
        G = backward(kind, p, cache, pr, y)[0]
        norm = np.sqrt(sum((g ** 2).sum() for g in G.values()))
        if norm > clip:
            G = {k: g * clip / norm for k, g in G.items()}
        for k in p:
            m[k] = 0.9 * m[k] + 0.1 * G[k]; v[k] = 0.999 * v[k] + 0.001 * G[k] ** 2
            p[k] -= lr * (m[k] / (1 - 0.9 ** t)) / (np.sqrt(v[k] / (1 - 0.999 ** t)) + 1e-8)
        if log and log_every and t % log_every == 0:
            log(t, p)
    return p

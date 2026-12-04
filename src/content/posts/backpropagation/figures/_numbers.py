"""The two worked examples of this post, computed exactly: one sigmoid neuron with squared error, and a 2-2-2 network
(sigmoid hidden layer, linear outputs, no biases) with squared error summed over both outputs, before and after one
gradient descent step. Imported by _export.py; run directly to print every number used in the text."""
import numpy as np

sig = lambda z: 1 / (1 + np.exp(-z))

# One neuron: z = w x + b, a = sigmoid(z), L = (a - y)^2
x, w, b, y = 1.5, 0.8, -0.2, 1.0
z = w * x + b
a = sig(z)
L = (a - y) ** 2
dL_da = 2 * (a - y)
da_dz = a * (1 - a)
dL_dz = dL_da * da_dz
dL_dw = dL_dz * x
dL_db = dL_dz
chain = dict(x=x, w=w, b=b, y=y, z=z, a=a, L=L, dL_da=dL_da, da_dz=da_dz, dL_dz=dL_dz, dL_dw=dL_dw, dL_db=dL_db)

# 2-2-2 network. W1[j, i]: input i -> hidden j (w1 w2 / w3 w4); W2[k, j]: hidden j -> output k (w5 w6 / w7 w8)
X = np.array([1.0, 2.0])
Y = np.array([1.0, 0.0])
W1 = np.array([[0.6, -0.4], [0.3, 0.5]])
W2 = np.array([[0.9, 0.7], [-0.6, 0.8]])
ETA = 0.5


def net(W1, W2):
    z1 = W1 @ X
    h = sig(z1)
    yhat = W2 @ h
    return z1, h, yhat, float(((yhat - Y) ** 2).sum())


def backward(W1, W2):
    z1, h, yhat, L = net(W1, W2)
    d2 = 2 * (yhat - Y)              # dL/dyhat_k
    g2 = np.outer(d2, h)             # dL/dW2
    dh = W2.T @ d2                   # dL/dh_j, summed over both outputs
    d1 = dh * h * (1 - h)            # dL/dz_j
    g1 = np.outer(d1, X)             # dL/dW1
    return dict(z1=z1, h=h, yhat=yhat, L=L, d2=d2, g2=g2, dh=dh, parts=W2 * d2[:, None], d1=d1, g1=g1)


B = backward(W1, W2)
W1n, W2n = W1 - ETA * B["g1"], W2 - ETA * B["g2"]
L_new = net(W1n, W2n)[3]

if __name__ == "__main__":
    for k, v in chain.items():
        print(f"{k:6s} {v: .4f}")
    print()
    for k, v in B.items():
        print(k, np.round(v, 4).tolist())
    print("W1 new", np.round(W1n, 3).tolist(), "W2 new", np.round(W2n, 3).tolist())
    print("L", round(B["L"], 4), "->", round(L_new, 4))
    # check against nudging each weight
    eps = 1e-6
    for M, G, name in [(W1, B["g1"], "W1"), (W2, B["g2"], "W2")]:
        num = np.zeros_like(M)
        for idx in np.ndindex(M.shape):
            Mp = M.copy(); Mp[idx] += eps
            num[idx] = ((net(Mp, W2)[3] if name == "W1" else net(W1, Mp)[3]) - B["L"]) / eps
        print(name, "max diff", np.abs(num - G).max())

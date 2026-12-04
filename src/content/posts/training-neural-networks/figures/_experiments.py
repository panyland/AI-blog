"""Runs every training experiment in this post on the toy problem (_toy.py) and writes _results.json, which the
figure scripts and _export.py read. Prints the numbers quoted in the text. Run: python3 _experiments.py"""
import json
import warnings
from pathlib import Path

import numpy as np
from _net import train, forward, evaluate
from _toy import X_tr, y_tr, X_va, y_va

warnings.filterwarnings("ignore")
R = {}
r4 = lambda a: [None if not np.isfinite(v) else round(float(v), 4) for v in a]
SMALL = (2, 32, 32, 2)
BIG = (2, 128, 128, 2)


def report(name, h, keep=False):
    print(f"{name:12s} train loss {h['tr_loss'][0]:.3f} -> {h['tr_loss'][-1]:.4g}  train acc {h['tr_acc'][-1]:.3f}  "
          f"val loss {h['va_loss'][-1]:.3f}  val acc {h['va_acc'][-1]:.3f}")
    if keep:
        R[name] = dict(tr_loss=r4(h["tr_loss"]), va_loss=r4(h["va_loss"]), va_acc=r4(h["va_acc"]))


print("class 1 share in training set", y_tr.mean())
# first run
report("first", train(X_tr, y_tr, Xv=X_va, yv=y_va, sizes=SMALL, epochs=200, lr=1e-2)[1])
# inputs: the first feature in units 100 times smaller
scale = np.array([100.0, 1.0])
report("raw_x100", train(X_tr * scale, y_tr, Xv=X_va * scale, yv=y_va, sizes=SMALL, epochs=200, lr=1e-2)[1])
mu, sd = (X_tr * scale).mean(0), (X_tr * scale).std(0)
report("std_x100", train((X_tr * scale - mu) / sd, y_tr, Xv=(X_va * scale - mu) / sd, yv=y_va, sizes=SMALL, epochs=200, lr=1e-2)[1])
# initialization
report("init_zeros", train(X_tr, y_tr, Xv=X_va, yv=y_va, sizes=SMALL, epochs=200, lr=1e-2, init_how="zeros")[1])
DEEP = (2, 64, 64, 64, 64, 64, 2)
report("init_big", train(X_tr, y_tr, Xv=X_va, yv=y_va, sizes=DEEP, epochs=200, lr=1e-2, init_how="1.0")[1])
report("init_scaled", train(X_tr, y_tr, Xv=X_va, yv=y_va, sizes=DEEP, epochs=200, lr=1e-2)[1])
# learning rate, plain SGD
for lr in [0.001, 0.003, 0.03, 0.3, 1.0, 3.0, 10.0, 100.0]:
    report(f"lr_{lr:g}", train(X_tr, y_tr, Xv=X_va, yv=y_va, sizes=SMALL, epochs=200, opt="sgd", lr=lr)[1], keep=True)
# batch size, plain SGD
for b in [8, 32, 150]:
    report(f"batch_{b}", train(X_tr, y_tr, Xv=X_va, yv=y_va, sizes=SMALL, epochs=200, opt="sgd", lr=0.1, batch=b)[1])
# overfitting and regularization
snaps = (0, 5, 10, 20, 40, 76, 120, 200, 300, 450, 650, 900, 1200, 1500)
gx, gy = np.meshgrid(np.linspace(-2, 2, 80), np.linspace(1.5, -1.5, 60))
G = np.c_[gx.ravel(), gy.ravel()]
for name, kw in [("plain", {}), ("wd", dict(wd=1e-2)), ("dropout", dict(drop=0.5))]:
    P, h = train(X_tr, y_tr, Xv=X_va, yv=y_va, sizes=BIG, epochs=1500, lr=1e-3, snaps=snaps, **kw)
    va = np.array(h["va_loss"])
    b = int(va.argmin())
    report(f"reg_{name}", h, keep=True)
    print(f"   lowest val loss {va[b]:.3f} at epoch {b}, val acc there {h['va_acc'][b]:.3f}")
    R[f"reg_{name}"]["best"] = b
    R[f"reg_{name}"]["grids"] = {str(e): "".join(str(int(v)) for v in (forward(W, G)[0][-1][:, 1] > 0.5)) for e, W in h["snaps"].items()}
    if name == "plain":
        R["reg_plain"]["snap_epochs"] = list(snaps)
        R["reg_plain"]["snap_tr_acc"] = [evaluate(h["snaps"][e], X_tr, y_tr)[1] for e in snaps]
        R["reg_plain"]["snap_va_acc"] = [evaluate(h["snaps"][e], X_va, y_va)[1] for e in snaps]
print("params big", sum(a * b + b for a, b in zip(BIG[:-1], BIG[1:])), "small", sum(a * b + b for a, b in zip(SMALL[:-1], SMALL[1:])))
# one-batch check
P, h = train(X_tr[:32], y_tr[:32], sizes=SMALL, epochs=300, batch=32, lr=1e-2)
print("one batch: loss", round(h["tr_loss"][0], 3), "->", round(h["tr_loss"][-1], 4), "acc", h["tr_acc"][-1])
R["data"] = dict(x=r4(X_tr[:, 0]), y=r4(X_tr[:, 1]), c=y_tr.tolist())
Path(__file__).with_name("_results.json").write_text(json.dumps(R))

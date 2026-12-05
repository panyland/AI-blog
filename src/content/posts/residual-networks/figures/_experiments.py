"""Runs every training experiment in this post on the toy problem (_toy.py) and writes _results.json, which the
figure scripts and _export.py read. Prints the numbers quoted in the text.
Run with one BLAS thread per process: OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 python3 _experiments.py"""
import json
import warnings
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
from _net import train, forward, predict, init
from _toy import X_tr, y_tr, X_va, y_va

warnings.filterwarnings("ignore")
DEPTHS = [2, 10, 30, 50]
VARIANTS = {"plain": (None, False), "batch": ("batch", False), "layer": ("layer", False),
            "res": (None, True), "res_batch": ("batch", True), "res_layer": ("layer", True)}
SEEDS = [0, 1, 2]
SNAPS = (0, 1, 2, 3, 5, 8, 12, 20, 30, 50, 80, 120, 160, 200)
gx, gy = np.meshgrid(np.linspace(-2, 2, 80), np.linspace(1.5, -1.5, 60))
GRID = np.c_[gx.ravel(), gy.ravel()]


def run(job):
    name, depth, seed = job
    norm, res = VARIANTS[name]
    keep = depth == 50 and seed == 0 and name in ("plain", "res_layer")
    net, h = train(X_tr, y_tr, depth, norm=norm, res=res, lr=1e-2, seed=seed, Xv=X_va, yv=y_va, snaps=SNAPS if keep else ())
    out = dict(tr_loss0=h["tr_loss"][0], tr_acc=h["tr_acc"][-1], va_acc=h["va_acc"][-1], grads=h["grads"][:200])
    _, _, caches = forward(net, X_tr, norm, res)
    out["dead"] = float(np.mean([(y <= 0).all(0).mean() for _, y, _ in caches[1:]]))
    if keep:
        out["grids"] = ["".join(str(int(v)) for v in predict(W, GRID, norm, res) > 0.5) for W in h["snaps"].values()]
        out["snap_tr_acc"] = [h["tr_acc"][e] for e in SNAPS]
    return job, out


if __name__ == "__main__":
    jobs = [(n, d, s) for n in VARIANTS for d in DEPTHS for s in SEEDS]
    with ProcessPoolExecutor(10) as ex:
        res = dict(ex.map(run, jobs))
    R = {"depths": DEPTHS, "acc": {}}
    print("mean training accuracy (validation) over seeds")
    for n in VARIANTS:
        R["acc"][n] = []
        for d in DEPTHS:
            tr = [res[(n, d, s)]["tr_acc"] for s in SEEDS]
            va = [res[(n, d, s)]["va_acc"] for s in SEEDS]
            l0 = [res[(n, d, s)]["tr_loss0"] for s in SEEDS]
            R["acc"][n].append(dict(tr=float(np.mean(tr)), va=float(np.mean(va))))
            print(f"{n:10s} d{d:2d}  tr {np.mean(tr):.3f} {np.round(tr, 3)}  va {np.mean(va):.3f} {np.round(va, 3)}  start loss {np.round(l0, 1)}")
    # gradient size per layer for the 50-layer networks, seed 0: first step and averaged over steps 91-110 (epoch ~20)
    R["grads"] = {}
    for n in ["plain", "batch", "res_batch", "res_layer"]:
        G = np.array(res[(n, 50, 0)]["grads"])
        R["grads"][n] = dict(start=G[0].tolist(), later=np.exp(np.log(G[90:110]).mean(0)).tolist())
        s, l = G[0], R["grads"][n]["later"]
        print(f"grad {n:10s} start first/last {s[0]:.2e}/{s[-1]:.2e} (x{s[-1] / s[0]:.2g})  step~100 {l[0]:.2e}/{l[-1]:.2e} (x{l[-1] / l[0]:.2g})")
    for n in VARIANTS:
        print(f"dead share of hidden neurons, 50 layers, seed 0: {n:10s} {res[(n, 50, 0)]['dead']:.2f}")
    # how big the values get in a residual network without normalization, at the start
    for d in [10, 30, 50]:
        net = init(d, 32, None, np.random.default_rng(0))
        _, h, _ = forward(net, X_tr, None, True)
        _, hp, _ = forward(net, X_tr, None, False)
        print(f"start, {d} layers: typical size of last hidden values, residual {np.sqrt((h ** 2).mean()):.3g}, plain {np.sqrt((hp ** 2).mean()):.3g}")
    R["anim"] = {n: dict(grids=res[(n, 50, 0)]["grids"], tr_acc=res[(n, 50, 0)]["snap_tr_acc"]) for n in ["plain", "res_layer"]}
    R["snap_epochs"] = list(SNAPS)
    R["data"] = dict(x=[round(float(v), 4) for v in X_tr[:, 0]], y=[round(float(v), 4) for v in X_tr[:, 1]], c=y_tr.tolist())
    Path(__file__).with_name("_results.json").write_text(json.dumps(R))

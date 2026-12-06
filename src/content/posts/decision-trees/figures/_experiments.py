"""Numbers quoted in the post that the animation export doesn't print: the best root split on income, and the
regression-tree example on the 60 house sales from the k-nearest neighbors post (best first split on size and on
distance by squared error, the group sizes and mean prices, and the squared error left as a share of the error of
predicting the overall mean). numpy only. Writes _results.json. Run: python3 _experiments.py"""
import importlib.util
import json
from pathlib import Path

import numpy as np
from _data import X, y, candidates

HERE = Path(__file__).resolve().parent
_spec = importlib.util.spec_from_file_location("knn_data", HERE.parents[1] / "k-nearest-neighbors" / "figures" / "_data.py")
knn = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(knn)

results = {}
ts, hs = candidates(X, y, 0)
results["root_best_income_entropy"] = round(float(hs.min()), 3)


def sse(v):
    return float(((v - v.mean()) ** 2).sum()) if len(v) else 0.0


price = knn.price_tr
total = sse(price)
for name, f in [("size", knn.size_tr), ("distance", knn.dist_tr)]:
    v = np.unique(f)
    best = min(((sse(price[f < t]) + sse(price[f >= t]), t) for t in (v[:-1] + v[1:]) / 2))
    s, t = best
    left, right = price[f < t], price[f >= t]
    results[f"house_split_{name}"] = {"threshold": round(float(t), 2), "n_left": int(len(left)),
                                      "mean_left": round(float(left.mean()), 1), "n_right": int(len(right)),
                                      "mean_right": round(float(right.mean()), 1),
                                      "error_left_share": round(s / total, 3)}
print(json.dumps(results, indent=1))
(HERE / "_results.json").write_text(json.dumps(results, indent=1) + "\n")

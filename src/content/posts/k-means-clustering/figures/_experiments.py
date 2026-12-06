"""How often k-means with k = 4 finds the best solution from 300 random starts (four distinct customers as centres)
and from 300 k-means++ starts, and the best total squared distance J for k = 1 to 8 (lowest of 500 random starts).
Writes _results.json. Run: python3 _experiments.py"""
import json
from pathlib import Path

import numpy as np
from _data import S, kmeans, spread_start

N_RUNS = 300
BEST = 22.05  # the best solution has J = 22.0; the next best local solutions are 53 and up

r = np.random.default_rng(0)
random_J = [kmeans(S, S[r.choice(len(S), 4, replace=False)])[-1][2] for _ in range(N_RUNS)]
r = np.random.default_rng(0)
pp_J = [kmeans(S, spread_start(S, 4, r))[-1][2] for _ in range(N_RUNS)]
random_best = float(np.mean(np.array(random_J) < BEST))
random_stuck_55 = float(np.mean((np.array(random_J) > 55) & (np.array(random_J) < 56.5)))
pp_best = float(np.mean(np.array(pp_J) < BEST))

r = np.random.default_rng(0)
elbow = {k: min(kmeans(S, S[r.choice(len(S), k, replace=False)])[-1][2] for _ in range(500)) for k in range(1, 9)}

results = {
    "random_starts": N_RUNS,
    "random_best_share": round(random_best, 3),
    "random_stuck_near_55.7_share": round(random_stuck_55, 3),
    "kmeanspp_best_share": round(pp_best, 3),
    "best_J_by_k": {str(k): round(v, 2) for k, v in elbow.items()},
}
print(json.dumps(results, indent=1))
(Path(__file__).parent / "_results.json").write_text(json.dumps(results, indent=1) + "\n")

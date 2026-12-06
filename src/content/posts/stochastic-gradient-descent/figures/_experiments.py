"""Numbers quoted in the post that no figure prints: the best line, f_min, the full gradient at the starting guess
(-1, 2), and the standard deviation of a batch gradient for batches of 1, 10 and 100 points drawn without replacement
(exact, from the per-point gradients). Writes _results.json. Run: python3 _experiments.py"""
import json
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
from _linedata import A, y, n, best, fmin, grad

p0 = np.array([-1.0, 2.0])
per_point = 2 * (A @ p0 - y)[:, None] * A  # one gradient per row
sd1 = per_point.std(0)
spread = {b: (sd1 / np.sqrt(b) * np.sqrt((n - b) / (n - 1))).round(4).tolist() for b in (1, 10, 100)}

results = {
    "best": best.round(4).tolist(),
    "fmin": round(float(fmin), 4),
    "full_gradient": grad(p0).round(4).tolist(),
    "batch_gradient_sd": spread,
}
(Path(__file__).parent / "_results.json").write_text(json.dumps(results, indent=2) + "\n")
print(json.dumps(results, indent=2))

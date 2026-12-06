"""The Monte Carlo estimate quoted in the post (and in the central limit theorem post): the integral of exp(-x^2) from
0 to 1, estimated by averaging over 10,000 uniform random points, with its standard deviation and standard error.
The true value comes from a fine midpoint rule. Writes _results.json. Run: python3 _experiments.py"""
import json
from pathlib import Path

import numpy as np

n = 10_000
x = np.random.default_rng(0).random(n)
fx = np.exp(-x**2)
mid = (np.arange(1_000_000) + 0.5) / 1_000_000

results = {
    "n": n,
    "estimate": round(float(fx.mean()), 4),
    "sd": round(float(fx.std(ddof=1)), 3),
    "standard_error": round(float(fx.std(ddof=1) / np.sqrt(n)), 4),
    "true_value": round(float(np.exp(-mid**2).mean()), 4),
}
(Path(__file__).parent / "_results.json").write_text(json.dumps(results, indent=2) + "\n")
print(json.dumps(results, indent=2))

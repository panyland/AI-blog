"""Test accuracy of k-nearest neighbours on the 400 test digits for k = 1, 3 and 5 (majority vote, ties go to the
label seen first, i.e. the nearer neighbours). Run: python3 _experiments.py"""
from collections import Counter

from _data import Xd_train, yd_train, Xd_test, yd_test, neighbours

for k in (1, 3, 5):
    right = sum(Counter(yd_train[neighbours(Xd_train, x, k)[0]]).most_common(1)[0][0] == t
                for x, t in zip(Xd_test, yd_test))
    print(f"k = {k}: {right} of {len(yd_test)} right, {100 * right / len(yd_test):.2f} %")


# ---------------------------------------------------------------------------------------------------------------------
# Further numbers quoted in the post, recorded in _results.json: the digit in the figure (test image 360) and its
# average distance to the training images, and the 5 nearest houses to a new house of 90 m² at 1 km, by raw and by
# standardized features (mean and standard deviation from the training houses).
def more_numbers():
    import json
    from pathlib import Path

    import numpy as np
    from _data import size_tr, dist_tr, price_tr, price_rule

    out = {}
    q = Xd_test[360]
    out["digit_query_label"] = int(yd_test[360])
    out["digit_mean_distance_to_training"] = round(float(np.sqrt(((Xd_train - q) ** 2).sum(axis=1)).mean()), 2)
    H = np.c_[size_tr, dist_tr]
    new = np.array([90.0, 1.0])
    out["new_house_rule_price"] = round(float(price_rule(*new)), 1)
    mu, sd = H.mean(axis=0), H.std(axis=0)
    out["house_feature_sd"] = [round(float(v), 2) for v in sd]
    for name, A, x in [("raw", H, new), ("standardized", (H - mu) / sd, (new - mu) / sd)]:
        idx = neighbours(A, x, 5)[0]
        out[f"neighbours_{name}"] = {"size": [round(float(v), 1) for v in size_tr[idx]],
                                     "distance": [round(float(v), 1) for v in dist_tr[idx]],
                                     "mean_price": round(float(price_tr[idx].mean()), 1)}
    (Path(__file__).parent / "_results.json").write_text(json.dumps(out, indent=1) + "\n")
    return out


if __name__ == "__main__":
    import json
    print(json.dumps(more_numbers(), indent=1))

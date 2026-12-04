"""Shared data for this post.

Tumours: scikit-learn's breast cancer dataset (569 real tumours, measurements of cell nuclei in biopsy images), with
two features, the worst radius and the worst concave points (the mean of the three largest values in each image).
Label 1 = malignant, 0 = benign. 400 training and 169 test tumours. Features are standardized before fitting."""
import numpy as np
from sklearn.datasets import load_breast_cancer
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler

_d = load_breast_cancer()
_names = list(_d.feature_names)
FEATURES = ["worst radius", "worst concave points"]
X = _d.data[:, [_names.index(f) for f in FEATURES]]
y = 1 - _d.target
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=169, random_state=0, stratify=y)
scaler = StandardScaler().fit(X_tr)
S_tr, S_te = scaler.transform(X_tr), scaler.transform(X_te)
BOX = (7, 37, 0, 0.3)  # plot range in original units: radius, concave points


def line_in_original(w, b, level=0.0):
    """The line w·s + b = level in standardized s, as (a, c, d) with a·x1 + c·x2 + d = 0 in original units."""
    mu, sd = scaler.mean_, scaler.scale_
    a, c = w / sd
    return a, c, b - level - float(np.sum(w * mu / sd))


def clip(a, c, d, box=BOX):
    """End points of the line a·x1 + c·x2 + d = 0 inside the box, or None."""
    x0, x1, y0, y1 = box
    pts = []
    if abs(c) > 1e-12:
        for x in (x0, x1):
            yy = -(a * x + d) / c
            if y0 - 1e-9 <= yy <= y1 + 1e-9:
                pts.append((x, yy))
    if abs(a) > 1e-12:
        for yy in (y0, y1):
            x = -(c * yy + d) / a
            if x0 - 1e-9 <= x <= x1 + 1e-9:
                pts.append((x, yy))
    pts = sorted(set((round(p[0], 4), round(p[1], 5)) for p in pts))
    return [pts[0], pts[-1]] if len(pts) >= 2 else None

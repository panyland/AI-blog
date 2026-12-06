"""How well the true curve itself does on the toy problem (_toy.py): it classifies a point as class 1 above
x2 = 0.8 sin(2 x1), so its only mistakes are the flipped labels. Prints the share of flipped labels and the true
curve's accuracy on the training and validation points. Run: python3 _ceiling.py"""
import numpy as np
from _toy import X_tr, y_tr, X_va, y_va

for name, X, y in [("training", X_tr, y_tr), ("validation", X_va, y_va)]:
    truth = (X[:, 1] > 0.8 * np.sin(2 * X[:, 0])).astype(int)
    acc = float(np.mean(truth == y))
    print(f"{name:10s} {len(y)} points, {int((truth != y).sum())} flipped ({1 - acc:.1%}), true curve accuracy {acc:.1%}")

"""The shifted-shapes experiment: a CNN (_cnn.py) and an MLP with one hidden layer of 64 ReLU neurons, both trained on
the 600 training images (shapes in the left half) and tested on the 400 test images (shapes in the right half),
over three random starts. Prints the numbers quoted in the text. Run: python3 _experiment.py"""
import warnings

import numpy as np
from sklearn.neural_network import MLPClassifier

from _cnn import train, accuracy
from _shapes import img_tr, y_tr, img_te, y_te

warnings.filterwarnings("ignore")
for seed in range(3):
    p = train(img_tr, y_tr, epochs=15, seed=seed)
    mlp = MLPClassifier((64,), max_iter=1000, random_state=seed).fit(img_tr.reshape(len(y_tr), -1), y_tr)
    print(f"seed {seed}  CNN train {accuracy(p, img_tr, y_tr):.3f} test {accuracy(p, img_te, y_te):.3f}   "
          f"MLP train {mlp.score(img_tr.reshape(len(y_tr), -1), y_tr):.3f} test {mlp.score(img_te.reshape(len(y_te), -1), y_te):.3f}")
print("CNN parameters", 3 * 3 * 1 * 8 + 8 + 3 * 3 * 8 * 16 + 16 + 16 * 2 + 2, " MLP parameters", 256 * 64 + 64 + 64 * 2 + 2)

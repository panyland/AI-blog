"""Numbers for the parameter-count section: the 8x8 digits with the same split as the k-nearest neighbors post,
softmax regression against a 64-32-10 network with ReLU. Run: python3 _digits.py"""
import warnings

from sklearn.datasets import load_digits
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.neural_network import MLPClassifier

warnings.filterwarnings("ignore")
d = load_digits()
Xtr, Xte, ytr, yte = train_test_split(d.data / 16, d.target, test_size=400, random_state=0, stratify=d.target)
lin = LogisticRegression(max_iter=5000).fit(Xtr, ytr)
print("softmax", lin.score(Xte, yte), 64 * 10 + 10)
for seed in range(5):
    mlp = MLPClassifier((32,), max_iter=2000, random_state=seed).fit(Xtr, ytr)
    print("mlp", seed, mlp.score(Xte, yte), 64 * 32 + 32 + 32 * 10 + 10)

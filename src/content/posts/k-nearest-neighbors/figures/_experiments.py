"""Test accuracy of k-nearest neighbours on the 400 test digits for k = 1, 3 and 5 (majority vote, ties go to the
label seen first, i.e. the nearer neighbours). Run: python3 _experiments.py"""
from collections import Counter

from _data import Xd_train, yd_train, Xd_test, yd_test, neighbours

for k in (1, 3, 5):
    right = sum(Counter(yd_train[neighbours(Xd_train, x, k)[0]]).most_common(1)[0][0] == t
                for x, t in zip(Xd_test, yd_test))
    print(f"k = {k}: {right} of {len(yd_test)} right, {100 * right / len(yd_test):.2f} %")

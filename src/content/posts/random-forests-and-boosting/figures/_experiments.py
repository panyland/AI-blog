"""Random forest on the loan applicants from the decision trees post: test accuracy of a forest of 300 fully grown
trees (bootstrap samples, one random feature of the two at each split) and the average test accuracy of its trees on
their own. Run: python3 _experiments.py"""
import numpy as np
from sklearn.ensemble import RandomForestClassifier

from _data import X_loan, y_loan, X_loan_test, y_loan_test

forest = RandomForestClassifier(n_estimators=300, criterion="entropy", random_state=0).fit(X_loan, y_loan)
print(f"forest of 300 trees: {forest.score(X_loan_test, y_loan_test):.1%}")
print(f"its trees on their own, average: {np.mean([t.score(X_loan_test, y_loan_test) for t in forest.estimators_]):.1%}")

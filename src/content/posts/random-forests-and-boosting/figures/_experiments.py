"""Random forest on the loan applicants from the decision trees post: test accuracy of a forest of 300 fully grown
trees (bootstrap samples, one random feature of the two at each split) and the average test accuracy of its trees on
their own. Run: python3 _experiments.py"""
import numpy as np
from sklearn.ensemble import RandomForestClassifier

from _data import X_loan, y_loan, X_loan_test, y_loan_test

forest = RandomForestClassifier(n_estimators=300, criterion="entropy", random_state=0).fit(X_loan, y_loan)
print(f"forest of 300 trees: {forest.score(X_loan_test, y_loan_test):.1%}")
print(f"its trees on their own, average: {np.mean([t.score(X_loan_test, y_loan_test) for t in forest.estimators_]):.1%}")


# ---------------------------------------------------------------------------------------------------------------------
# Further numbers quoted in the post (boosting), recorded in _results.json together with the forest numbers above.
def boosting_numbers():
    import json
    from pathlib import Path

    from _data import (t_tr, d_tr, t_te, d_te, demand_rule, boost, staged, rmse, X_loan, y_loan, boost_loans,
                       boost_logodds, sigmoid)

    out = {}
    # Best straight line on the electricity data, and the noise no model can predict.
    a, b = np.polyfit(t_tr, d_tr, 1)
    out["line_test_rmse"] = round(rmse(a * t_te + b, d_te), 2)
    out["noise_test_rmse"] = round(rmse(demand_rule(t_te), d_te), 3)
    # Starting constant and the first depth-2 tree (learning rate 0.1): its thresholds and leaf values.
    f0, trees = boost(1, 0.1)
    tr = trees[0].tree_
    leaves = [i for i in range(tr.node_count) if tr.children_left[i] == -1]
    out["start"] = round(float(f0), 2)
    out["tree1_thresholds"] = sorted(round(float(t), 2) for t in tr.threshold if t != -2)
    out["tree1_leaf_values"] = [round(float(tr.value[i].ravel()[0]), 2) for i in leaves]
    # Learning rate 1: the best test RMSE and after how many trees.
    f0, trees = boost(200, 1.0)
    err = [rmse(p, d_te) for p in staged(f0, trees, t_te, 1.0)]
    out["lr1_best_test_rmse"] = round(min(err), 3)
    out["lr1_best_trees"] = int(np.argmin(err))
    # Loans, learning rate 0.5: the applicants in tree 2's smallest leaf, their probability after trees 1 and 2.
    f0, trees, _ = boost_loans(2, 0.5)
    F = boost_logodds(f0, trees, 0.5, X_loan)

    def leaf(node, x):
        while "feature" in node:
            node = node["left"] if x[node["feature"]] < node["t"] else node["right"]
        return node["path"]

    paths = np.array([leaf(trees[1], x) for x in X_loan])
    small = min(set(paths), key=lambda p: (paths == p).sum())
    m = paths == small
    out["tree2_small_leaf"] = {"n": int(m.sum()), "defaults": int(y_loan[m].sum()),
                               "income": [round(float(v), 1) for v in X_loan[m, 0]],
                               "debt": [round(float(v), 1) for v in X_loan[m, 1]],
                               "p_after_1": [round(float(v), 3) for v in sigmoid(F[1][m])],
                               "p_after_2": [round(float(v), 3) for v in sigmoid(F[2][m])]}
    out["forest_test_acc"] = round(float(forest.score(X_loan_test, y_loan_test)), 4)
    out["forest_trees_avg_test_acc"] = round(float(np.mean([t.score(X_loan_test, y_loan_test)
                                                            for t in forest.estimators_])), 4)
    (Path(__file__).parent / "_results.json").write_text(json.dumps(out, indent=1) + "\n")
    return out


if __name__ == "__main__":
    import json
    print(json.dumps(boosting_numbers(), indent=1))

"""The made-up numbers shared by the instruction tuning post's experiments and figures.

One prompt, "what does the cat eat ?", and five answers the model can give. The policy is a softmax over five scores,
one per answer, so every probability can be computed exactly."""
import numpy as np

ANSWERS = [
    "the cat eats fish and meat .",
    "the cat eats fish .",
    "fish .",
    "what does the dog eat ?",
    "fish fish fish fish .",
]
# Probability of each answer after supervised fine-tuning (chosen by hand).
P_SFT = np.array([0.15, 0.45, 0.25, 0.14, 0.01])
# Reward model scores (chosen by hand). The first four are what the toy reward model in _experiments.py learns from
# the simulated comparisons. The last answer is nonsense that the reward model overrates.
REWARD = np.array([3.0, 1.0, -1.0, -3.0, 4.0])
# What the annotators really think of each answer, used to produce the comparisons.
HUMAN = np.array([3.0, 1.0, -1.0, -3.0, -5.0])
BETA = 1.0


def softmax(z):
    e = np.exp(z - z.max())
    return e / e.sum()


def sigmoid(z):
    return 1 / (1 + np.exp(-z))

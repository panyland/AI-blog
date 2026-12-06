"""Shared code for the diffusion note: the noise schedule, the blob images, and the best possible noise prediction
for them, computed by formula. Nothing is trained.

Images are the 16x16 blobs of the autoencoders note with pixel values from -1 (white) to 1 (black). The "training
set" is every blob on a fine grid of positions, sizes and the two shapes (IMAGES).

Forward process: 1,000 steps, beta growing evenly from 0.0001 to 0.02. After t steps the image is
x_t = A[t] * x_0 + B[t] * eps, with A[t] the product of sqrt(1 - beta) up to step t and B[t] = sqrt(1 - A[t]^2).

The best prediction under squared error is an average. For a noisy image x_t, each clean image in the set gets a
weight for how likely it is to have produced x_t (a normal density around A[t] * image with standard deviation
B[t]); the weighted average of the clean images is the best guess of the clean image, and the best noise prediction
is what must then have been added, (x_t - A[t] * guess) / B[t]. This is what a perfectly trained network would
output, and the figures and animations use it in place of a trained network.
"""

import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).parents[2] / "autoencoders" / "figures"))
from _blobs import render  # noqa: E402

T = 1000
BETAS = np.linspace(1e-4, 0.02, T)
_AB = np.cumprod(1 - BETAS)
A = np.concatenate([[1.0], np.sqrt(_AB)])  # signal factor after t steps, t = 0..T
B = np.concatenate([[0.0], np.sqrt(1 - _AB)])  # noise factor after t steps

IMAGES = np.stack([
    (2 * render(cx, r, sq) - 1).ravel()
    for sq in (0, 1) for cx in np.linspace(4, 11.5, 31) for r in np.linspace(1.8, 4.3, 21)
])
_SQ = (IMAGES ** 2).sum(1)


def best_clean(x, t):
    """The best guess of the clean image for noisy images x (rows of 256 values) at step t >= 1."""
    d2 = (x ** 2).sum(1)[:, None] - 2 * A[t] * x @ IMAGES.T + A[t] ** 2 * _SQ[None]
    logw = -d2 / (2 * B[t] ** 2)
    w = np.exp(logw - logw.max(1, keepdims=True))
    return (w / w.sum(1, keepdims=True)) @ IMAGES


def best_noise(x, t):
    """The best prediction of the noise in noisy images x at step t."""
    return (x - A[t] * best_clean(x, t)) / B[t]


def one_jump(x):
    """Remove all the predicted noise from pure noise x in one go."""
    return (x - B[T] * best_noise(x, T)) / A[T]


def generate(x, record=()):
    """Step-by-step generation from pure noise x. Each step predicts the noise and moves to the image one step
    less noisy that this prediction implies, which removes a small part of the predicted noise. Returns the final
    images and, for the steps in record, (the image, the image with all the predicted noise removed)."""
    saved = {}
    for t in range(T, 0, -1):
        x0 = best_clean(x, t)
        eps = (x - A[t] * x0) / B[t]
        if t in record:
            saved[t] = (x.copy(), x0.copy())
        x = A[t - 1] * x0 + B[t - 1] * eps
    if 0 in record:
        saved[0] = (x.copy(), x.copy())
    return x, saved

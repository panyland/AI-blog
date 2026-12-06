"""Shared maths for the diffusion figures: a made-up 2D dataset and the exact best denoiser for it.

The data is a mixture of small round normal clouds (standard deviation S) whose centres lie along two arcs, so the
points form two crescents. Because the data distribution is known exactly, the best possible denoiser, the average
clean point given a noisy one, can be computed in closed form. Every figure and animation uses it in place of a
trained network: it is what a perfectly trained network would output.

Forward process (DDPM, linear schedule): x_t = a_t x_0 + b_t eps, with a_t = sqrt(alpha_bar_t), b_t = sqrt(1 - alpha_bar_t).
"""

import numpy as np

T = 1000
BETAS = np.linspace(1e-4, 0.02, T)
ALPHAS = 1 - BETAS
ALPHA_BAR = np.cumprod(ALPHAS)
S = 0.06  # spread of each small cloud around its centre


def a_b(t):
    """Signal factor a_t and noise factor b_t after step t (t = 0 is the clean data)."""
    if t == 0:
        return 1.0, 0.0
    ab = ALPHA_BAR[t - 1]
    return float(np.sqrt(ab)), float(np.sqrt(1 - ab))


def arc_centres(k=20):
    """Centres of the small clouds: an upper-left arc and a lower-right arc, like two interlocking crescents."""
    u = np.linspace(0, np.pi, k)
    left = np.column_stack([np.cos(u) - 0.5, np.sin(u) - 0.25])
    right = np.column_stack([0.5 - np.cos(u), 0.25 - np.sin(u)])
    return left, right


LEFT, RIGHT = arc_centres()
CENTRES = np.vstack([LEFT, RIGHT])


def sample_data(n, rng, centres=CENTRES):
    idx = rng.integers(len(centres), size=n)
    return centres[idx] + S * rng.standard_normal((n, 2))


def denoise(x, t, centres=CENTRES):
    """The best guess of the clean point for noisy points x (shape (n, 2)) at step t: the average of the clean
    points that could have produced x. Returns (x0_hat, eps_hat)."""
    a, b = a_b(t)
    if b == 0:
        return x.copy(), np.zeros_like(x)
    v = a * a * S * S + b * b  # variance of x_t around a * centre
    d2 = ((x[:, None, :] - a * centres[None, :, :]) ** 2).sum(-1)
    logw = -d2 / (2 * v)
    logw -= logw.max(1, keepdims=True)
    w = np.exp(logw)
    w /= w.sum(1, keepdims=True)
    # Within one cloud the clean point is normal, so its average given x_t is a straight-line formula.
    per = centres[None, :, :] + (a * S * S / v) * (x[:, None, :] - a * centres[None, :, :])
    x0 = (w[:, :, None] * per).sum(1)
    eps = (x - a * x0) / b
    return x0, eps


def sample(n, rng, eps_fn=None, record=None):
    """DDPM generation: start from pure noise and remove it one step at a time, adding a little fresh noise.
    eps_fn(x, t) gives the predicted noise (default: the exact denoiser). record: steps at which to save x."""
    eps_fn = eps_fn or (lambda x, t: denoise(x, t)[1])
    x = rng.standard_normal((n, 2))
    saved = {}
    for t in range(T, 0, -1):
        if record is not None and t in record:
            saved[t] = x.copy()
        eps = eps_fn(x, t)
        beta, alpha, ab = BETAS[t - 1], ALPHAS[t - 1], ALPHA_BAR[t - 1]
        mean = (x - beta / np.sqrt(1 - ab) * eps) / np.sqrt(alpha)
        if t > 1:
            ab_prev = ALPHA_BAR[t - 2]
            var = beta * (1 - ab_prev) / (1 - ab)
            x = mean + np.sqrt(var) * rng.standard_normal(x.shape)
        else:
            x = mean
    if record is not None and 0 in record:
        saved[0] = x.copy()
    return x, saved


def dist_to_arc(x, centres):
    """Distance from each point to the nearest cloud centre of an arc (for counting which arc a sample landed on)."""
    return np.sqrt(((x[:, None, :] - centres[None, :, :]) ** 2).sum(-1)).min(1)

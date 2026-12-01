"""Heights (cm) and weights (kg) of 500 adult women: normal, with correlation 0.5."""
from plotstyle import np

MU = np.array([165.0, 65.0])
COV = np.array([[49.0, 35.0], [35.0, 100.0]])  # sd 7 cm and 10 kg, covariance 35 cm·kg

rng = np.random.default_rng(3)
H, Wt = rng.multivariate_normal(MU, COV, 500).T
XLIM, YLIM = (140, 190), (30, 100)


def density(x, y):
    inv = np.linalg.inv(COV)
    dx, dy = x - MU[0], y - MU[1]
    q = inv[0, 0] * dx**2 + 2 * inv[0, 1] * dx * dy + inv[1, 1] * dy**2
    return np.exp(-q / 2) / (2 * np.pi * np.sqrt(np.linalg.det(COV)))

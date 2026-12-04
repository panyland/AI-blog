"""The 8x8 example image shared by the figures (the same one as in the <conv-plot> animation), and a plain valid
convolution (no padding) as the post defines it."""
import numpy as np

IMG = np.array([[0] * 8, [0, 0, 1, 1, 1, 1, 0, 0], [0, 0, 1, 1, 1, 1, 0, 0], [0, 0, 1, 1, 0, 0, 0, 0],
                [0, 0, 1, 1, 0, 0, 0, 0], [0, 0, 1, 1, 1, 1, 0, 0], [0, 0, 1, 1, 1, 1, 0, 0], [0] * 8], float)


def conv(img, k):
    h, w = img.shape[0] - 2, img.shape[1] - 2
    return np.array([[(img[r:r + 3, c:c + 3] * k).sum() for c in range(w)] for r in range(h)])

"""A seamless tile of paper tooth: short upright fibres, lit from the upper right, like the wall in the owner's photo.
Grey means flat: the site blends the tile over its colours, so it lightens and darkens them.

python art/grain.py public/art/grain.webp
"""
import sys
import numpy as np
from PIL import Image

N = 512
rng = np.random.default_rng(137)
fy, fx = np.meshgrid(np.fft.fftfreq(N) * N, np.fft.fftfreq(N) * N, indexing="ij")


def band(x, y, width):
    """Noise whose bumps repeat about x times across the tile and y times down it."""
    r = np.hypot(fx / x, fy / y)
    n = np.real(np.fft.ifft2(np.fft.fft2(rng.normal(size=(N, N))) * np.exp(-((r - 1) ** 2) / (2 * width**2))))
    return n / n.std()


height = 1.0 * band(92, 46, 0.45) + 0.55 * band(170, 95, 0.4) + 0.3 * band(30, 16, 0.5)
relief = (np.roll(height, 1, 1) - np.roll(height, -1, 1)) * 0.8 + (np.roll(height, -1, 0) - np.roll(height, 1, 0)) * 0.6
relief = np.clip(relief / relief.std() / 2.6, -1, 1)
Image.fromarray((127.5 + 46 * relief).astype(np.uint8), "L").save(sys.argv[1], quality=70, method=6)

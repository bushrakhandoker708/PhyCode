"""Makes public/art/grain.webp: a seamless tile of fine woven canvas, mid grey, for soft-light blending.

python art/grain.py <out.webp>
"""
import sys
import numpy as np
from PIL import Image

N = 512
rng = np.random.default_rng(137)
fx, fy = np.meshgrid(np.fft.fftfreq(N) * N, np.fft.fftfreq(N) * N)


def noise(rx, ry):
    """Seamless noise: `rx` and `ry` are the highest frequencies kept along x and y."""
    shape = np.exp(-((fx / rx) ** 2) - (fy / ry) ** 2)
    shape[0, 0] = 0
    field = np.fft.ifft2(np.fft.fft2(rng.standard_normal((N, N))) * shape).real
    return field / field.std()


y, x = np.mgrid[0:N, 0:N].astype(float)
THREADS = 128  # one thread every four pixels
warp = np.sin(2 * np.pi * (x * THREADS / N + 0.16 * noise(6, 20)))
weft = np.sin(2 * np.pi * (y * THREADS / N + 0.16 * noise(20, 6)))
over = np.sign(np.sin(np.pi * x * THREADS / N) * np.sin(np.pi * y * THREADS / N))
weave = np.where(over > 0, warp * (1 + 0.5 * noise(90, 8)), weft * (1 + 0.5 * noise(8, 90)))
slubs = 0.5 * noise(30, 220) + 0.5 * noise(220, 30)  # threads are not equally thick
height = 0.62 * weave + 0.5 * slubs + 0.45 * noise(170, 170)
# Light from the upper right.
relief = (np.roll(height, 1, 1) - height) + (height - np.roll(height, 1, 0))
tile = 0.6 * relief / relief.std() + 0.4 * height / height.std()
tile = np.clip(tile / tile.std() / 2.8, -1, 1)
Image.fromarray((127.5 + 40 * tile).astype(np.uint8), "L").save(sys.argv[1], quality=62, method=6)

"""Burbuja de gas bajo el agua. Uso: python burbuja.py <carpeta_assets>"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as nd
n = 480; y, x = np.mgrid[0:n, 0:n]; X = (x + .5) / n * 2 - 1; Y = (y + .5) / n * 2 - 1; r = np.hypot(X, Y) / .96
z = np.sqrt(np.clip(1 - r ** 2, 0, 1)); m = np.clip((1 - r) * n * .48, 0, 1)
luz = lambda a, b, c, e: np.clip((X * a + Y * b + z * c) / np.sqrt(a * a + b * b + c * c), 0, 1) ** e
filo = np.clip(1 - z, 0, 1) ** 3.2
claro = filo * (.35 + .65 * luz(-.5, -.8, .1, 1.5) + .5 * luz(.6, .75, .1, 3)) + .95 * luz(-.42, -.5, .72, 160) + .3 * luz(-.35, -.55, .7, 14) * filo ** .3 + .35 * luz(.5, .6, .55, 40) + .05
oscuro = .35 * np.exp(-((r - .86) / .07) ** 2) * luz(.4, .8, .3, 1)
A = np.clip(claro + oscuro, 0, 1) * m; C = np.clip(claro / np.maximum(claro + oscuro, 1e-3), 0, 1)[..., None]; rgb = C * np.array([240, 253, 255]) + (1 - C) * np.array([10, 74, 98])
im = Image.fromarray(np.dstack([rgb, A * 255]).astype("uint8")); im.resize((240, 240), Image.LANCZOS).save(Path(sys.argv[1]) / "burbuja.webp", quality=88, method=6)

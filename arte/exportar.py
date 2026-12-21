"""PNG de Blender -> WebP del sitio. Uso: python exportar.py <carpeta_png> <carpeta_assets>"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
de, a = Path(sys.argv[1]), Path(sys.argv[2])
def guarda(im, n, ancho, q=84):
    im.resize((ancho, round(im.height * ancho / im.width)), Image.LANCZOS).save(a / f"{n}.webp", quality=q, method=6, alpha_quality=90)
for f in sorted(de.glob("cazuela-*.png")):  # la sombra va incluida: cálida, ligera y sin llegar a la orilla
    im = np.asarray(Image.open(f), float) / 255; h, w = im.shape[:2]; A = im[..., 3]
    O = np.asarray(Image.open(de / f"_silueta-{f.stem[8:]}.png"), float)[..., 3] / 255
    S = np.clip((A - O) / np.maximum(1 - O, 1e-3), 0, 1) * (O < .995)
    y, x = np.mgrid[0:h, 0:w]; d = np.minimum.reduce([x, w - 1 - x, y, h - 1 - y]) / (w * .11); d = np.clip(d, 0, 1); S = np.clip(S * 1.04 - .04, 0, 1) * .62 * d * d * (3 - 2 * d)
    T = O + (1 - O) * S; C = (im[..., :3] * A[..., None] + np.array([74, 36, 10]) / 255 * ((1 - O) * S)[..., None]) / np.maximum(T, 1e-3)[..., None]
    guarda(Image.fromarray((np.clip(np.dstack([C, T]), 0, 1) * 255).astype("uint8")), f.stem, 760)
if (de / "repisa.png").exists(): im = Image.open(de / "repisa.png"); y = im.getchannel("A").point(lambda v: 255 * (v > 20)).getbbox(); im = im.crop((0, y[1], im.width, y[3])); guarda(im, "repisa", im.width, 80)
if (de / "mesa.png").exists(): im = Image.open(de / "mesa.png"); guarda(im, "mesa", im.width, 80); guarda(im, "mesa-sm", 1200, 80)
if (de / "piedras.png").exists(): im = Image.open(de / "piedras.png"); guarda(im.crop((0, 0, im.width, int(im.height * .92))), "piedras", 2048, 78)

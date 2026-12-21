"""PNG de Blender -> WebP del sitio. Uso: python exportar.py <carpeta_png> <carpeta_assets>"""
import sys
from pathlib import Path
from PIL import Image
de, a = Path(sys.argv[1]), Path(sys.argv[2])
def guarda(im, n, ancho, q=84):
    im.resize((ancho, round(im.height * ancho / im.width)), Image.LANCZOS).save(a / f"{n}.webp", quality=q, method=6, alpha_quality=90)
for f in sorted(de.glob("cazuela-*.png")):  # mismo recorte para todas
    im = Image.open(f); w, h = im.size; guarda(im.crop((0, int(h * .035), w, int(h * .035) + round(w * 520 / 760))), f.stem, 560)
if (de / "repisa.png").exists(): im = Image.open(de / "repisa.png"); y = im.getchannel("A").point(lambda v: 255 * (v > 20)).getbbox(); im = im.crop((0, y[1], im.width, y[3])); guarda(im, "repisa", im.width, 80)
if (de / "mesa.png").exists(): im = Image.open(de / "mesa.png"); guarda(im, "mesa", im.width, 80); guarda(im, "mesa-sm", 1200, 80)
if (de / "piedras.png").exists(): im = Image.open(de / "piedras.png"); guarda(im.crop((0, 0, im.width, int(im.height * .92))), "piedras", 2048, 78)

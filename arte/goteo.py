"""Botón de jarabe que escurre. Uso: python goteo.py <carpeta_assets>
Dibuja la silueta, la infla (Poisson) y la ilumina. El tramo entre la tapa izquierda y las gotas es
uniforme, así el CSS lo estira con border-image sin deformar nada. Medidas en alturas de botón (H)."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.sparse import coo_matrix, diags
from scipy.sparse.linalg import spsolve
H = 200; M = int(.16 * H); W = int(3.1 * H); ALTO = int(1.62 * H); w, h = W + 2 * M, ALTO + 2 * M
y, x = np.mgrid[0:h, 0:w] + .5; X = (x - M) / H; Y = (y - M) / H; L = W / H
pild = np.hypot(np.maximum(np.abs(X - L / 2) - (L / 2 - .5), 0), Y - .5) - .5
sd = pild
for der, largo, cuello, bulbo in ((.74, .46, .05, .082), (1.12, .6, .058, .096), (1.45, .12, .075, .1), (1.8, .5, .05, .084)):
    cx = L - der; fin = 1 + largo - bulbo; t = np.clip((Y - .75) / (fin - .75), 0, 1)
    gota = np.hypot(X - cx, Y - (.75 + t * (fin - .75))) - (cuello + (bulbo - cuello) * np.clip((t - .45) / .55, 0, 1) ** 2)
    q = np.clip(.5 + .5 * (gota - sd) / .13, 0, 1); sd = gota + (sd - gota) * q - .13 * q * (1 - q)   # unión suave, como líquido
sd = np.where((X < L - 2.0) | (X > L - .5), pild, sd); masa = sd < 0
borde = np.clip(.5 - sd * H, 0, 1)
# inflado con meseta: lap(a) - k a = -k
i = -np.ones(masa.shape, int); n = masa.sum(); i[masa] = np.arange(n); k = (1 / (.125 * H)) ** 2
f, c = np.nonzero(masa); filas = []; cols = []
for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)): j = i[f + dy, c + dx]; ok = j >= 0; filas.append(np.arange(n)[ok]); cols.append(j[ok])
filas = np.concatenate(filas); A = diags([np.full(n, 4 + k)], [0]) - coo_matrix((np.ones(len(filas)), (filas, np.concatenate(cols))), (n, n))
z = np.zeros(masa.shape); z[masa] = np.sqrt(np.maximum(spsolve(A.tocsc(), np.full(n, k)), 0)); z = nd.gaussian_filter(z, 2.2) * .3 * H
gy, gx = np.gradient(z); N = np.dstack([-gx, -gy, np.ones_like(z)]); N /= np.linalg.norm(N, axis=2, keepdims=True)
luz = lambda *v: np.clip(N @ (np.array(v) / np.linalg.norm(v)), 0, 1)
def pinta(nombre, honda, media, clara, filo):
    honda, media, clara, filo = (np.array([int(q[a:a + 2], 16) for a in (1, 3, 5)]) / 255 for q in (honda, media, clara, filo))
    d = N @ (np.array([-.3, -.62, .72])); col = np.broadcast_to(media, (*z.shape, 3)).copy()
    mez = lambda c, t: col + (c - col) * np.clip(t, 0, 1)[..., None]
    col = mez(clara, .5 * np.clip((d - .72) / .28, 0, 1) ** 1.5)                 # luz ancha y suave arriba
    col = mez(honda, .85 * np.clip((.66 - d) / .75, 0, 1) ** 1.15)               # sombra propia hacia abajo
    canto = np.clip(1 - N[..., 2], 0, 1)
    col = mez(filo, .5 * nd.gaussian_filter(luz(-.3, -.95, .28) ** 5, 1.2) + .32 * canto ** 1.5 * luz(.85, .35, .1) ** 2)  # reflejo ancho y difuso arriba, contraluz a la derecha
    s = nd.gaussian_filter(np.roll(borde, int(.03 * H), 0), .035 * H) * .2; T = borde + (1 - borde) * s
    rgb = (col * borde[..., None] + np.array([70, 25, 5]) / 255 * ((1 - borde) * s)[..., None]) / np.maximum(T, 1e-3)[..., None]
    im = Image.fromarray((np.clip(np.dstack([rgb, T]), 0, 1) * 255).astype("uint8")); im.save(Path(sys.argv[1]) / f"goteo-{nombre}.webp", quality=92, method=6, alpha_quality=95); return im
pinta("rojo", "#7d1012", "#bb2220", "#cf3a2c", "#ffb08a"); pinta("amarillo", "#c98a06", "#f7c617", "#ffd945", "#fff3b8")
print("lienzo", w, h, "H", H, "margen", M)

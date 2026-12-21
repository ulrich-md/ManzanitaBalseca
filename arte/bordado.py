"""Punto de cruz de la servilleta Balseca. Genera la textura del mantel (Blender) y la cinta del sitio."""
import random, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import numpy as np

SALIDA = Path(sys.argv[1]); SALIDA.mkdir(parents=True, exist_ok=True)
HILO = {"r": (190, 34, 34), "g": (72, 116, 44), "b": (104, 62, 28), "y": (255, 214, 90), "o": (240, 132, 22)}
MANZANA = """
......gg...
.....bgg...
.....b.....
..rrrbrrr..
.rrrrrrrrr.
.ryrrrrrrr.
.ryrrrrrrr.
.rrrrrrrrr.
..rrrrrrr..
..rrrrrrr..
...rr.rr...""".split()
FLOR = """
....o....
..o.o.o..
...ooo...
.ooyyyoo.
...ooo...
..o.o.o..
....g....
.g..g..g.
..g.g.g..
...ggg...
....g....""".split()

def cenefa():
    m = [["."] * 24 for _ in range(21)]
    for x in range(24):
        z = [0, 1, 2, 1][x % 4]
        m[z][x] = "r"; m[20 - z][x] = "r"
    for dib, x0 in ((MANZANA, 1), (FLOR, 14)):
        for y, f in enumerate(dib):
            for x, c in enumerate(f):
                if c != ".": m[y + 5][x + x0] = c
    return m

def tela(w, h, base=(253, 246, 226), hilo=4):
    """Tejido liso: trama y urdimbre alternadas, con irregularidad de hilo. Se repite sin costura."""
    r = np.random.default_rng(3)
    y, x = np.mgrid[0:h, 0:w]
    a = np.abs(np.sin(np.pi * x / hilo)); b = np.abs(np.sin(np.pi * y / hilo))
    over = ((x // hilo + y // hilo) % 2).astype(float)
    t = over * a + (1 - over) * b
    t = t * .11 + .89 + (r.normal(0, .012, (1, w // hilo + 1)).repeat(hilo, 1)[:, :w]) + (r.normal(0, .012, (h // hilo + 1, 1)).repeat(hilo, 0)[:h])
    return Image.fromarray((np.clip(t[..., None] * np.array(base), 0, 255)).astype("uint8"))

def bordar(im, mapa, ox, oy, c, repetir=1):
    S = 3; random.seed(7)
    for ry, fila in enumerate(mapa):
        for rx, k in enumerate(fila * repetir):
            if k == ".": continue
            n = c * S; t = Image.new("RGBA", (n + 2 * S, n + 2 * S)); d = ImageDraw.Draw(t)
            v = random.uniform(.92, 1.06); col = [min(255, int(q * v)) for q in HILO[k]]
            p, q, g = int(n * .16) + S, int(n * .84) + S, int(n * .34)
            for a, b, luz in (((p, p), (q, q), .8), ((p, q), (q, p), 1)):
                cc = tuple(int(z * luz) for z in col)
                som = tuple(int(z * luz * .62) for z in col)
                for off, tono, an in ((S, som, g), (0, cc, g), (-S // 2, tuple(min(255, int(z * 1.18 + 10)) for z in cc), g // 4)):
                    A = (a[0], a[1] + off); B = (b[0], b[1] + off)
                    d.line([A, B], fill=tono + (255,), width=an)
                    for P in (A, B): d.ellipse([P[0] - an / 2, P[1] - an / 2, P[0] + an / 2, P[1] + an / 2], fill=tono + (255,))
            t = t.resize((c + 2, c + 2), Image.LANCZOS)
            im.paste(t, (ox + rx * c - 1, oy + ry * c - 1), t)

# Cinta del sitio (se repite en horizontal)
c = 12; w, h = 24 * c, 27 * c
cinta = tela(w, h); bordar(cinta, cenefa(), 0, 3 * c, c)
cinta.save(SALIDA / "cinta.webp", quality=86, method=6)

# Mantel: 8 módulos de ancho; la cenefa al borde y la mesa lisa, para no saturar
c = 14; W, H = 24 * 8 * c, 140 * c
m = tela(W, H); bordar(m, cenefa(), 0, H - 25 * c, c, 8)
m.save(SALIDA / "mantel.png")

# Papel: fibra suave en gris con transparencia, va encima de cualquier color plano
r = np.random.default_rng(1929); N = 320; t = np.zeros((N, N))
fx = np.fft.fftfreq(N)[None, :]; fy = np.fft.fftfreq(N)[:, None]
for corte, peso in ((.015, 1), (.06, .7), (.3, .9)):
    k = np.fft.ifft2(np.fft.fft2(r.normal(size=(N, N))) * np.exp(-(fx ** 2 + fy ** 2) / (2 * corte ** 2))).real; t += peso * k / k.std()
t /= t.std(); a = np.clip(np.abs(t) * 5.5, 0, 22)
px = np.zeros((N, N, 4)); px[..., :3] = np.where(t[..., None] > 0, 255, (110, 70, 20)); px[..., 3] = np.where(t > 0, a * 1.6, a)
Image.fromarray(px.astype("uint8"), "RGBA").save(SALIDA / "papel.webp", quality=60, method=6)

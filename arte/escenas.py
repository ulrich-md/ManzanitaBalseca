"""Escenas 3D del sitio (Blender como módulo: pip install bpy).
Uso: python escenas.py <mesa|repisa|cazuelas|piedras> <carpeta_texturas> <salida> [escala] [muestras]
Unidad: 1 = 10 cm. Todo sale con fondo transparente."""
import bpy, math, random, sys
from mathutils import Vector, noise
from pathlib import Path

CUAL, TEX, OUT = sys.argv[1], Path(sys.argv[2]).resolve(), Path(sys.argv[3]).resolve()
ESC = float(sys.argv[4]) if len(sys.argv) > 4 else 1
SPP = int(sys.argv[5]) if len(sys.argv) > 5 else 128
ASSETS = Path(__file__).resolve().parent.parent / "src" / "assets"
random.seed(1929)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

def rgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1,)

def mat(nombre, color, rough=.5, ruido=None, relieve=0, escala=6, **extra):
    m = bpy.data.materials.new(nombre); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = rgb(color); b.inputs["Roughness"].default_value = rough
    for k, v in extra.items(): b.inputs[k.replace("_", " ")].default_value = v
    if ruido or relieve:
        n = nt.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = escala; n.inputs["Detail"].default_value = 6
        co = nt.nodes.new("ShaderNodeTexCoord"); nt.links.new(co.outputs["Object"], n.inputs["Vector"])
        if ruido:
            r = nt.nodes.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].position = .35; r.color_ramp.elements[1].position = .7
            r.color_ramp.elements[0].color = rgb(color); r.color_ramp.elements[1].color = rgb(ruido)
            nt.links.new(n.outputs["Fac"], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs["Base Color"])
        if relieve:
            u = nt.nodes.new("ShaderNodeBump"); u.inputs["Strength"].default_value = relieve; u.inputs["Distance"].default_value = .03
            nt.links.new(n.outputs["Fac"], u.inputs["Height"]); nt.links.new(u.outputs[0], b.inputs["Normal"])
    return m

def malla(nombre, v, f, m, suave=True, sub=0):
    me = bpy.data.meshes.new(nombre); me.from_pydata(v, [], f); me.update()
    o = bpy.data.objects.new(nombre, me); sc.collection.objects.link(o)
    for x in (m if isinstance(m, list) else [m]): me.materials.append(x)
    if suave: me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    if sub:
        s = o.modifiers.new("s", "SUBSURF"); s.levels = s.render_levels = sub
    return o

def torno(nombre, perfil, m, seg=72, sub=1, forma=None, franja=None):
    """Superficie de revolución. perfil: [(r, z)]; franja: función (i del perfil) -> índice de material."""
    v = []; f = []; n = len(perfil)
    for i, (r, z) in enumerate(perfil):
        for k in range(seg):
            a = 2 * math.pi * k / seg; rr, zz = forma(r, z, a) if forma else (r, z)
            v.append((rr * math.cos(a), rr * math.sin(a), zz))
    for i in range(n - 1):
        for k in range(seg):
            q = (k + 1) % seg; f.append((i * seg + k, i * seg + q, (i + 1) * seg + q, (i + 1) * seg + k))
    o = malla(nombre, v, f, m, sub=sub)
    if franja:
        for p in o.data.polygons: p.material_index = franja(p.index // seg)
    return o

def tubo(pts, r, m, cierre=False):
    c = bpy.data.curves.new("tubo", "CURVE"); c.dimensions = "3D"; c.bevel_depth = r; c.bevel_resolution = 4; c.use_fill_caps = True
    s = c.splines.new("NURBS"); s.points.add(len(pts) - 1); s.use_endpoint_u = True; s.use_cyclic_u = cierre
    for p, q in zip(s.points, pts): p.co = (*q, 1)
    c.materials.append(m); o = bpy.data.objects.new("tubo", c); sc.collection.objects.link(o); return o

def pon(o, x=0, y=0, z=0, s=1, rot=(0, 0, 0)):
    o.location = (x, y, z); o.scale = (s,) * 3; o.rotation_euler = rot; return o

def junta(obs, *a, **k):
    e = bpy.data.objects.new("grupo", None); sc.collection.objects.link(e)
    for o in obs: o.parent = e
    return pon(e, *a, **k)

# ---- materiales
BARRO = mat("barro", "#a9502a", .55, "#c46a3a", .35, 5)
VIDRIADO = mat("vidriado", "#7a2f16", .18, "#93401f", 0, 4, Coat_Weight=.6)
CREMA = mat("crema", "#f7ecd0", .3, Coat_Weight=.5)
AZUL = mat("azul", "#2456a0", .25, Coat_Weight=.5)
AMAR = mat("amarillo", "#f6b91a", .3, Coat_Weight=.5)
MANZ = mat("manzana", "#b3121a", .24, "#d6402a", 0, 1.5, Coat_Weight=.4)
RABO = mat("rabo", "#5b3a1c", .8)
HOJA = mat("hoja", "#3f7226", .5, "#5d9437", .3, 5)
def cristal(nombre, tinte, fuerza):
    """Vidrio limpio: transparente con brillo solo en los bordes (sin grano sobre fondo transparente)."""
    m = bpy.data.materials.new(nombre); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    t = nt.nodes.new("ShaderNodeBsdfTransparent"); t.inputs[0].default_value = rgb(tinte)
    g = nt.nodes.new("ShaderNodeBsdfGlossy"); g.inputs["Roughness"].default_value = .04; g.inputs[0].default_value = rgb("#ffffff")
    f = nt.nodes.new("ShaderNodeLayerWeight"); f.inputs[0].default_value = fuerza
    x = nt.nodes.new("ShaderNodeMixShader"); s = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(f.outputs["Facing"], x.inputs[0]); nt.links.new(t.outputs[0], x.inputs[1]); nt.links.new(g.outputs[0], x.inputs[2]); nt.links.new(x.outputs[0], s.inputs[0]); return m
VIDRIO = cristal("vidrio", "#ffffff", .22)
SODA = mat("soda", "#f98a10", .05, Alpha=.8, Coat_Weight=.6, Emission_Color=rgb("#ff8a10"), Emission_Strength=.38)
HIELO = mat("hielo", "#fff0d8", .1, Alpha=.75, Emission_Color=rgb("#ffc070"), Emission_Strength=.15, Coat_Weight=1)

# ---- piezas
def manzana(**k):
    P = [(.0, .12), (.12, .06), (.26, .0), (.36, .06), (.44, .24), (.47, .46), (.42, .68), (.28, .8), (.16, .79), (.06, .7), (.0, .64)]
    forma = lambda r, z, a: (r * (1 + .035 * math.cos(5 * a) * (1 - z)), z)
    o = [torno("manzana", P, MANZ, 40, 1, forma), tubo([(0, 0, .62), (.02, 0, .8), (.09, .02, .98)], .022, RABO)]
    if random.random() < .7: o.append(hoja(.42)); pon(o[-1], .03, 0, .85, 1, (.3, -.4, random.random() * 6))
    return junta(o, **k)

def hoja(l=.5):
    v = []; f = []; N = 10
    for i in range(N + 1):
        t = i / N; w = l * .27 * math.sin(math.pi * t ** .8) + .002
        for s in (-1, 0, 1): v.append((l * t, s * w, .12 * l * math.sin(t * 3) + abs(s) * w * .35))
    for i in range(N):
        for j in range(2): f.append((i * 3 + j, i * 3 + j + 1, i * 3 + j + 4, i * 3 + j + 3))
    return malla("hoja", v, f, HOJA, sub=1)

def cazuela(r=1, contenido=None, pinta=True, **k):
    P = [(0, .0), (.5, .0), (.72, .1), (.92, .3), (1, .5), (1.02, .56), (1.0, .6), (.94, .58), (.88, .42), (.7, .2), (.45, .11), (0, .1)]
    o = [torno("cazuela", P, [BARRO, VIDRIADO], 80, 1, franja=lambda i: 1 if i >= 5 else 0)]
    if pinta:
        for j in range(18):
            a = 2 * math.pi * j / 18; b = bola(.045, CREMA); pon(b, .955 * math.cos(a), .955 * math.sin(a), .36, 1, (0, 0, a)); b.scale = (.5, 1.1, 1.1); o.append(b)
    for a in (0, math.pi):
        x = 1.0 * math.cos(a); d = .24 * math.cos(a)
        o.append(tubo([(x, -.24, .46), (x + d, -.2, .5), (x + d * 1.2, 0, .52), (x + d, .2, .5), (x, .24, .46)], .062, BARRO))
    return junta(o + (contenido or []), s=r, **k)

def bola(r, m, sub=3):
    bpy.ops.mesh.primitive_ico_sphere_add(radius=r, subdivisions=sub); o = bpy.context.object
    o.data.materials.append(m); o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons)); return o

def concha(color, **k):
    """Pan de dulce: domo de pan con costra de azúcar en gajos curvos."""
    pan = mat("pan", "#c5813a", .7, "#dda05a", .3, 7); costra = mat("costra" + color, color, .85, None, .5, 30)
    N, S = 26, 120; cap = lambda i: math.pi / 2 * (i / N)
    base = torno("pan", [(0, 0), (.7, 0), (.95, .1), (1, .25), (.92, .42), (.7, .56), (.4, .64), (0, .66)], pan, 64, 1)
    v = []; f = []; idx = []
    for i in range(N + 1):
        t = i / N * 1.18
        for j in range(S):
            a = 2 * math.pi * j / S
            c1 = abs(math.sin((a + t * .9) * 4)); surco = min(1, c1 * 3.2 * (t + .12))
            borde = 1 if i < N else 0
            r = math.sin(t) * 1.0; z = .02 + math.cos(t) * .62 + .1
            h = (-.03 + .085 * surco) * borde
            v.append((r * (1 + h * .8) * math.cos(a), r * (1 + h * .8) * math.sin(a), z + h))
    for i in range(N):
        for j in range(S):
            q = (j + 1) % S; f.append((i * S + j, i * S + q, (i + 1) * S + q, (i + 1) * S + j)); 
    top = malla("costra", v, f, [costra, pan], sub=1)
    for p in top.data.polygons:
        i, j = divmod(p.index, S); t = (i + .5) / N * 1.18; a = 2 * math.pi * (j + .5) / S
        p.material_index = 1 if abs(math.sin((a + t * .9) * 4)) * (t + .12) < .1 else 0
    return junta([base, top], **k)

def plato(r=1.5, **k):
    P = [(0, .03), (.55, .03), (.62, .06), (.9, .17), (1, .2), (1, .225), (.9, .2), (.62, .1), (.55, .07), (0, .07)]
    o = [torno("plato", P, [CREMA, AZUL], 90, 2, franja=lambda i: 1 if i in (3, 4, 5) else 0)]
    for j in range(24):
        a = 2 * math.pi * j / 24; b = bola(.035, AMAR if j % 2 else AZUL, 2); b.scale = (1.4, 1, .25)
        pon(b, .77 * math.cos(a), .77 * math.sin(a), .158); b.scale = (1.4, 1, .3); o.append(b)
    return junta(o, s=r, **k)

def vaso(lleno=1.15, popote=None, **k):
    o = [torno("vaso", [(0, 0), (.3, 0), (.33, .03), (.42, 1.55), (.425, 1.57), (.4, 1.57), (.31, .14), (.28, .11), (0, .11)], VIDRIO, 64, 1),
         torno("soda", [(0, .115), (.27, .115), (.305, .15), (.372, lleno), (.36, lleno + .012), (0, lleno + .012)], SODA, 64, 0)]
    for i in range(4):
        bpy.ops.mesh.primitive_cube_add(size=.26); c = bpy.context.object; c.data.materials.append(HIELO)
        b = c.modifiers.new("b", "BEVEL"); b.width = .04; b.segments = 3
        pon(c, random.uniform(-.13, .13), random.uniform(-.13, .13), lleno - .16 + i * .07, 1, (random.random() * 3,) * 3); o.append(c)
    if popote:
        rojo = mat("popote", popote, .5); bl = mat("popote2", "#fff6e0", .5); A, B = Vector((-.18, -.05, .2)), Vector((.4, .08, 2.2)); n = 16
        for i in range(n): o.append(tubo([A.lerp(B, i / n), A.lerp(B, (i + .5) / n), A.lerp(B, (i + 1) / n)], .05, rojo if i % 2 else bl))
    return junta(o, **k)

def margarita(z=0):
    P = mat("petalo", "#fffaf0", .6); o = []
    for j in range(13):
        a = 2 * math.pi * j / 13; b = bola(.1, P, 2); pon(b, .17 * math.cos(a), .17 * math.sin(a), .0, 1, (0, -.25, a)); b.scale = (1.35, .5, .16); o.append(b)
    c = bola(.09, mat("centro", "#f5a90f", .8, "#ffd04a", .8, 40)); c.scale = (1, 1, .55); c.location.z = .02; o.append(c); return o

def jarrito(**k):
    P = [(0, 0), (.42, 0), (.5, .06), (.62, .35), (.64, .55), (.55, .8), (.44, .95), (.46, 1.1), (.5, 1.18), (.47, 1.19), (.42, 1.08), (.4, .95), (.5, .8), (.58, .5), (0, .2)]
    o = [torno("jarrito", P, [BARRO, CREMA], 72, 1, franja=lambda i: 1 if i in (5, 8) else 0),
         tubo([(.58, 0, .8), (.86, 0, .86), (.92, 0, .6), (.78, 0, .36), (.6, 0, .32)], .065, BARRO)]
    for j in range(11):
        a = -math.pi * .5 + (j / 10 - .5) * math.pi * 1.25; b = bola(.06, AMAR if j % 2 else CREMA, 2); b.scale = (1, 1, 1.5); pon(b, .635 * math.cos(a), .635 * math.sin(a), .52); b.scale = (.7, .7, 1.4); o.append(b)
    for j in range(15):
        a = j * 2.4; R = .16 + .62 * math.sqrt(j / 15); x, y = R * math.cos(a), R * math.sin(a) * .8; z = 2.25 - R * .75 + random.uniform(-.1, .1)
        o.append(tubo([(x * .3, y * .3, .7), (x * .45, y * .45, 1.3), (x, y, z)], .018, HOJA))
        o.append(junta(margarita(), x, y - .03, z, random.uniform(.95, 1.25), (random.uniform(.7, 1.15), x * .8, 0)))
        if j % 2: h = hoja(.6); pon(h, x * .5, y * .5 - .1, 1.25 + random.random() * .3, 1, (0, -.7, a)); o.append(h)
    return junta(o, **k)

def botella(archivo, alto, ancho_px, alto_px, **k):
    """La foto real de la botella, de pie y de cara a la cámara."""
    w = alto * ancho_px / alto_px
    o = malla("botella", [(-w / 2, 0, 0), (w / 2, 0, 0), (w / 2, 0, alto), (-w / 2, 0, alto)], [(0, 1, 2, 3)], [], False)
    uv = o.data.uv_layers.new(); [setattr(uv.data[i], "uv", p) for i, p in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)])]
    m = bpy.data.materials.new("foto"); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    im = nt.nodes.new("ShaderNodeTexImage"); im.image = bpy.data.images.load(str(ASSETS / archivo)); im.extension = "CLIP"
    e = nt.nodes.new("ShaderNodeEmission"); t = nt.nodes.new("ShaderNodeBsdfTransparent"); x = nt.nodes.new("ShaderNodeMixShader"); s = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(im.outputs["Color"], e.inputs["Color"]); nt.links.new(im.outputs["Alpha"], x.inputs[0]); nt.links.new(t.outputs[0], x.inputs[1]); nt.links.new(e.outputs[0], x.inputs[2]); nt.links.new(x.outputs[0], s.inputs[0])
    o.data.materials.append(m); return pon(o, **k)

def mantel(ancho=30, fondo=5.5, caida=1.75):
    """Mesa con mantel: cae al frente con pliegues suaves y orilla en ondas."""
    CEL = .06; mod = 192 * CEL; alto_tex = 140 * CEL
    nx, R = 900, .16; filas = []
    for i in range(24): filas.append((fondo * (1 - i / 23) + R, 0, -(fondo * (1 - i / 23))))
    for i in range(1, 9): a = math.pi / 2 * i / 8; filas.append((R - R * math.sin(a), -R + R * math.cos(a), R * a))
    for i in range(1, 50): filas.append((0, -R - caida * i / 49, R * math.pi / 2 + caida * i / 49))
    total = filas[-1][2]; v = []; uvv = []; f = []
    for y, z, s in filas:
        g = max(0, -z / caida)
        for i in range(nx + 1):
            x = ancho * (i / nx - .5); ruido = noise.noise(Vector((x * .35, 3, 0)))
            pl = math.sin(x * 2.1 + ruido * 3.2) + .4 * math.sin(x * 4.7 + ruido * 5)
            yy = y - g ** 1.3 * (.2 + .13 * pl); zz = z + .012 * noise.noise(Vector((x * .9, y * .9, 1))) * (g == 0)
            onda = .1 * abs(math.sin(math.pi * x / (24 * CEL) * 2)) * g ** 6
            v.append((x, yy, zz - onda)); uvv.append((x / mod + .5, (total - s) / alto_tex))
    W = nx + 1
    for r in range(len(filas) - 1):
        for i in range(nx): f.append((r * W + i, (r + 1) * W + i, (r + 1) * W + i + 1, r * W + i + 1))
    o = malla("mantel", v, f, []); uv = o.data.uv_layers.new()
    for l in o.data.loops: uv.data[l.index].uv = uvv[l.vertex_index]
    m = mat("tela", "#ffffff", .9); nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    im = nt.nodes.new("ShaderNodeTexImage"); im.image = bpy.data.images.load(str(TEX / "mantel.png")); nt.links.new(im.outputs[0], b.inputs["Base Color"])
    bu = nt.nodes.new("ShaderNodeBump"); bu.inputs["Strength"].default_value = .25; bu.inputs["Distance"].default_value = .01
    nt.links.new(im.outputs[0], bu.inputs["Height"]); nt.links.new(bu.outputs[0], b.inputs["Normal"]); b.inputs["Sheen Weight"].default_value = .3
    o.data.materials.append(m); return o

# ---- luz, cámara, salida
def luz(x, y, z, watts, tam, color="#ffffff", a=(0, 0, .6)):
    l = bpy.data.lights.new("l", "AREA"); l.energy = watts; l.size = tam; l.color = rgb(color)[:3]
    o = bpy.data.objects.new("l", l); sc.collection.objects.link(o); o.location = (x, y, z); o.rotation_euler = (Vector(a) - o.location).to_track_quat("-Z", "Y").to_euler()

def camara(pos, a, lente, w, h):
    c = bpy.data.cameras.new("c"); c.lens = lente; o = bpy.data.objects.new("c", c); sc.collection.objects.link(o); o.location = pos
    o.rotation_euler = (Vector(a) - Vector(pos)).to_track_quat("-Z", "Y").to_euler(); sc.camera = o
    sc.render.resolution_x, sc.render.resolution_y = int(w * ESC), int(h * ESC)

def render(nombre):
    r = sc.render; r.engine = "CYCLES"; r.film_transparent = True; r.image_settings.file_format = "PNG"; r.image_settings.color_mode = "RGBA"
    cy = sc.cycles; cy.samples = SPP; cy.use_denoising = True; cy.film_transparent_glass = True; cy.transmission_bounces = 12; cy.transparent_max_bounces = 16; cy.max_bounces = 14
    sc.view_settings.view_transform = "Standard"; sc.view_settings.look = "None"
    r.filepath = str(OUT / nombre); bpy.ops.render.render(write_still=True)

w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
w.node_tree.nodes["Background"].inputs[0].default_value = rgb("#fff8ec"); w.node_tree.nodes["Background"].inputs[1].default_value = .72
OUT.mkdir(parents=True, exist_ok=True)

if CUAL in ("mesa", "repisa"):
    mantel()
    luz(-9, -7, 11, 1750, 5, "#fff1da"); luz(9, -11, 6, 560, 8, "#ffffff")
    if CUAL == "mesa":
        botella("bottle-600.webp", 3.1, 452, 1374, x=-.62, y=2.1, z=-.03); botella("bottle-312.webp", 2.35, 565, 1380, x=.5, y=1.7, z=-.03)
        fr = [manzana(x=.5 * math.cos(a), y=.45 * math.sin(a), z=.18, s=.95, rot=(.2, .1, a)) for a in (0.4, 1.9, 3.3, 4.7, 5.6)] + [manzana(x=.02, y=0, z=.72, s=.95)]
        cazuela(1.12, fr, x=-2.75, y=1.9)
        plato(1.4, x=3.1, y=1.35, rot=(.0, 0, 0))
        concha("#f6b7b0", x=2.62, y=1.5, z=.12, s=.66, rot=(0, 0, .4)); concha("#fbe3a2", x=3.7, y=1.6, z=.12, s=.64, rot=(0, 0, 2)); concha("#8a5230", x=3.2, y=.95, z=.24, s=.6, rot=(.3, 0, 1))
        jarrito(x=-4.6, y=2.2, s=1.15); vaso(1.2, "#c32222", x=-1.55, y=.95); vaso(1.05, x=1.42, y=.8); vaso(1.18, "#3f7226", x=5.0, y=1.9)
        manzana(x=-3.55, y=.75, z=0, s=.9, rot=(0, .1, 1)); manzana(x=4.65, y=.65, z=0, s=.85, rot=(.15, 0, 3))
        camara((0, -19, 4.4), (0, 0, .75), 50, 2880, 1220)
    else: camara((0, -19, 4.4), (0, 0, -.7), 50, 2880, 720)
    render(CUAL + ".png")

if CUAL == "cazuelas":
    luz(-4, 4, 7, 560, 3, "#fff3e0"); luz(5, -4, 6, 300, 5, "#ffffff"); camara((0, -3.4, 5.4), (0, -.02, .22), 78, 760, 660)
    liquido = lambda c, z=.4: torno("liq", [(0, z), (.6, z), (.83, z), (.875, z + .012)], mat("liq" + c, c, .06, Coat_Weight=.6), 80, 1)
    def burbujas(c):
        return [pon(bola(random.uniform(.025, .06), mat("b", c, .05, Coat_Weight=1)), .8 * math.cos(a) * random.uniform(.8, 1), .8 * math.sin(a) * random.uniform(.8, 1), .41) for a in [j * .7 for j in range(9)]]
    def azucar():
        g = mat("azucar", "#ffffff", .4, "#fff4dc", 1, 45, Subsurface_Weight=.2)
        P = [(0, .74), (.2, .69), (.45, .55), (.7, .42), (.88, .37)]
        o = [torno("azucar", P, g, 90, 2, lambda r, z, a: (r, z + .035 * noise.noise(Vector((r * 5 * math.cos(a), r * 5 * math.sin(a), 0)))))]
        for i in range(260):
            a, r = random.random() * 6.28, .85 * math.sqrt(random.random()); z = .74 - .43 * min(1, r / .85) ** 1.05
            bpy.ops.mesh.primitive_cube_add(size=random.uniform(.025, .05)); c = bpy.context.object; c.data.materials.append(g); pon(c, r * math.cos(a), r * math.sin(a), z + .015, 1, (random.random() * 3, random.random() * 3, 0)); o.append(c)
        return o
    def limon():
        ver = mat("cascara", "#5d9a24", .35, "#7db83a", .5, 14, Coat_Weight=.3); alb = mat("albedo", "#eef2c8", .6); pul = mat("pulpa", "#c3dc58", .2, "#d9ea86", .4, 16, Subsurface_Weight=.3, Coat_Weight=.6)
        def medio(**k):
            o = [torno("casc", [(0, 0), (.2, .02), (.38, .13), (.48, .3), (.5, .44), (.48, .465)], ver, 60, 1), torno("alb", [(0, .455), (.3, .458), (.485, .462)], alb, 60, 0)]
            for j in range(9):
                a0 = 2 * math.pi * j / 9; v = [(.05 * math.cos(a0 + .35), .05 * math.sin(a0 + .35), .48)]
                for q in range(9): a = a0 + .06 + (.698 - .12) * q / 8; v.append((.43 * math.cos(a), .43 * math.sin(a), .475))
                for r2 in (0.24,):
                    pass
                o.append(malla("gajo", v, [(0, q, q + 1) for q in range(1, 9)], pul, False))
            return junta(o, **k)
        return azucar() + [medio(x=-.3, y=.1, z=.55, s=1, rot=(.75, -.15, .2)), medio(x=.36, y=-.12, z=.5, s=.95, rot=(.55, .5, 1.4))]
    def vainilla():
        v = mat("vaina", "#2b150b", .38, "#4a2814", .7, 12); cre = mat("petalo", "#fff2c4", .55, "#ffe08a", .15, 2, Subsurface_Weight=.25); o = [liquido("#f6e3b4", .3)]
        for i, (a, d) in enumerate(((.35, -.3), (.55, -.12), (.2, .06))):
            c, s = math.cos(a), math.sin(a); o.append(tubo([(t * 1.12 * c - (d + .1 * t * t) * s, t * 1.12 * s + (d + .1 * t * t) * c, .58 + .12 * t * t + i * .03) for t in (-1, -.6, -.2, .2, .6, 1)], .052, v))
        fl = []
        for j in range(6):
            h = hoja(.72); h.data.materials[0] = cre; h.scale = (1, 1.5, 1.3); h.rotation_euler = (0, -.32, 2 * math.pi * j / 6 + .2); fl.append(h)
        lab = torno("labelo", [(.05, .0), (.1, .1), (.13, .2), (.22, .3), (.25, .29)], mat("lab", "#f7b733", .5), 40, 1, lambda r, z, a: (r * (1 + .12 * math.sin(6 * a) * z * 3), z)); fl.append(lab)
        o.append(junta(fl, x=.12, y=-.02, z=.72, s=.95, rot=(.25, .1, 0))); return o
    def caramelo():
        ca = mat("caramelo", "#8a3a08", .08, Coat_Weight=1); o = [liquido("#6a2805")]
        for i, (x, y) in enumerate(((-.3, .22), (.22, .32), (.02, -.2), (.42, -.12), (-.42, -.18))):
            bpy.ops.mesh.primitive_cube_add(size=.36); c = bpy.context.object; c.data.materials.append(mat("cubo", "#c4691a", .22, "#a95010", 0, 3, Subsurface_Weight=.3, Coat_Weight=.6)); c.scale.z = .7
            b = c.modifiers.new("b", "BEVEL"); b.width = .06; b.segments = 4; pon(c, x, y, .47, 1, (.1 * i - .2, .15 - .07 * i, i * 1.1)); o.append(c)
        return o
    conc = [liquido("#d9650c"), *burbujas("#f08a26"), manzana(x=-.05, y=.05, z=.2, s=.85, rot=(.35, .15, 1))]
    todos = {"concentrado": lambda: conc, "azucar": azucar, "caramelo": caramelo, "citrico": limon, "vainilla": vainilla}
    raiz = {}
    for n, fn in todos.items():
        antes = set(sc.objects) - (set(conc) if n == "concentrado" else set()); cazuela(1, fn(), pinta=False); raiz[n] = [o for o in sc.objects if o not in antes and o.type not in ("LIGHT", "CAMERA")]
    for o in conc:
        for lista in raiz.values(): pass
    extra = [o for o in sc.objects if o.type not in ("LIGHT", "CAMERA") and not any(o in l for l in raiz.values())]
    raiz["concentrado"] += extra
    for n in todos:
        for q, l in raiz.items():
            for o in l: o.hide_render = q != n
        render(f"cazuela-{n}.png")

if CUAL == "piedras":
    # Lecho del manantial: alto en las orillas y bajo al centro, donde va el texto
    TONOS = [("#8f8573", "#c9bda2"), ("#6f7168", "#a3a698"), ("#a88a63", "#d8c096"), ("#57534a", "#8a8374"), ("#b9ad97", "#e6dcc6")]
    PIE = [mat(f"piedra{i}", a, .3, b, .6, 1.6, Coat_Weight=.5) for i, (a, b) in enumerate(TONOS)]
    for capa in range(3):
        x = -12.5
        while x < 12.5:
            orilla = min(1, abs(x) / 11) ** 1.6; r = random.uniform(.34, .62) * (.75 + .75 * orilla) * (1 - capa * .08)
            o = bola(1, random.choice(PIE), 5); off = random.uniform(0, 99)
            for v in o.data.vertices:
                n = noise.noise(v.co * .9 + Vector((off, 0, 0))) * .28 + noise.noise(v.co * 2.6 + Vector((off, 5, 0))) * .06
                v.co *= 1 + n
            pon(o, x, 1.4 - capa * 1.1 + random.uniform(-.2, .2), .1 + orilla * (1.1 - capa * .5) * random.uniform(.6, 1.15) - capa * .1, 1, (random.uniform(-.3, .3), random.uniform(-.3, .3), random.random() * 6))
            o.scale = (r * 1.35, r, r * .78); x += r * random.uniform(1.5, 2.1)
    luz(-7, -6, 12, 1500, 4, "#ffffff"); luz(8, -9, 5, 350, 8, "#e6f6ff"); camara((0, -24, 3.6), (0, 0, .82), 42, 2400, 340); render("piedras.png")

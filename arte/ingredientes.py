"""Los cinco ingredientes en cazuelas de barro, con luz de ventana y sombra incluida.
Se usa desde escenas.py: python escenas.py cazuelas texturas salida [escala] [muestras] [azucar,citrico...]"""
import bpy, math, random
import numpy as np
from mathutils import Vector, noise
from PIL import Image


def cazuelas(e, solo=None):
    rgb, torno, tubo, malla, bola, junta, pon, luz, sc = (e[k] for k in "rgb torno tubo malla bola junta pon luz sc".split())

    # ---- materiales por nodos
    class M:
        def __init__(s, nombre, **k):
            s.m = bpy.data.materials.new(nombre); s.m.use_nodes = True; s.nt = s.m.node_tree
            s.b = s.nt.nodes["Principled BSDF"]; s.pon(**k); s.co = s.n("TexCoord").outputs["Object"]
        def pon(s, **k):
            for a, v in k.items(): s.b.inputs[a.replace("_", " ")].default_value = rgb(v) if isinstance(v, str) else v
        def n(s, tipo, ent=None, **k):
            x = s.nt.nodes.new("ShaderNode" + tipo)
            for a, v in k.items(): setattr(x, a, v)
            for a, v in (ent or {}).items():
                if isinstance(v, bpy.types.NodeSocket): s.nt.links.new(v, x.inputs[a])
                else: x.inputs[a].default_value = v
            return x
        def une(s, sal, a): s.nt.links.new(sal, s.b.inputs[a])
        def ruido(s, escala, detalle=6, vec=None, dist=0): return s.n("TexNoise", {"Vector": vec or s.co, "Scale": escala, "Detail": detalle, "Distortion": dist}).outputs["Fac"]
        def rampa(s, fac, *paradas):
            r = s.n("ValToRGB", {"Fac": fac}); c = r.color_ramp
            while len(c.elements) < len(paradas): c.elements.new(.5)
            for x, (pos, col) in zip(c.elements, paradas): x.position = pos; x.color = rgb(col)
            return r.outputs[0]
        def mezcla(s, fac, a, b, modo="MIX"):
            x = s.n("Mix", data_type="RGBA", blend_type=modo); ent = [i for i in x.inputs if i.enabled]
            for i, v in zip(ent, (fac, a, b)):
                if isinstance(v, bpy.types.NodeSocket): s.nt.links.new(v, i)
                else: i.default_value = rgb(v) if isinstance(v, str) else v
            return [o for o in x.outputs if o.enabled][0]
        def relieve(s, h, fuerza, dist=.01, normal=None):
            x = s.n("Bump", {"Height": h, "Strength": fuerza, "Distance": dist})
            if normal: s.nt.links.new(normal, x.inputs["Normal"])
            return x.outputs[0]
        def mapa(s, escala=(1, 1, 1), mover=(0, 0, 0)): return s.n("Mapping", {"Vector": s.co, "Scale": escala, "Location": mover}).outputs[0]

    b = BARRO = M("barro2", Roughness=.62)
    c = b.rampa(b.ruido(3.2, 9), (.28, "#7d3318"), (.5, "#a64e2a"), (.76, "#c98556"))
    b.une(b.mezcla(b.rampa(b.ruido(60, 3), (.6, "#000000"), (.72, "#ffffff")), c, "#7a3316"), "Base Color")
    b.une(b.relieve(b.ruido(38, 5), .32, .014, b.relieve(b.ruido(2, 2, b.mapa((.4, .4, 16))), .4, .02)), "Normal")

    v = VIDR = M("vidriado2", Roughness=.24, Coat_Weight=.9, Coat_Roughness=.05, Coat_IOR=1.5)
    z = v.n("SeparateXYZ", {"Vector": v.co}).outputs["Z"]; mz = v.n("MapRange", {"Value": z, "From Min": .1, "From Max": .6}).outputs[0]
    base = v.rampa(mz, (0, "#3c1409"), (.6, "#642410"), (.88, "#8c3a18"), (1, "#b8662f"))
    v.une(v.mezcla(v.rampa(v.ruido(5, 8, None, .6), (.42, "#000000"), (.75, "#9a9a9a")), base, "#b05a24"), "Base Color")
    v.une(v.relieve(v.ruido(7, 3), .25, .02), "Normal")

    def cazuela2():
        P = [(0, 0), (.5, 0), (.7, .07), (.9, .27), (1.0, .47), (1.035, .555), (1.03, .6), (.985, .615), (.945, .58), (.88, .4), (.7, .2), (.45, .11), (0, .1)]
        d = random.random() * 50
        forma = lambda r, z, a: (r * (1 + .014 * noise.noise(Vector((math.cos(a) * 1.3, math.sin(a) * 1.3, z * 2 + d)))), z + .012 * noise.noise(Vector((math.cos(a) * 1.7, math.sin(a) * 1.7, d))) * (z > .3))
        o = [torno("cazuela", P, [BARRO.m, VIDR.m], 96, 2, forma, lambda i: 1 if i >= 6 else 0)]
        for a in (0, math.pi):
            k = math.cos(a); pts = [(.93, -.3, .40), (1.03, -.27, .47), (1.17, -.21, .525), (1.255, 0, .54), (1.17, .21, .525), (1.03, .27, .47), (.93, .3, .40)]
            o.append(tubo([(x * k, y, z) for x, y, z in pts], .075, BARRO.m)); o[-1].data.bevel_resolution = 10; o[-1].data.resolution_u = 24
        return o

    # ---- piel y pulpa de manzana
    def piel():
        m = M("piel", Roughness=.3, Coat_Weight=.35, Coat_Roughness=.12, Subsurface_Weight=.06, Subsurface_Scale=.05)
        xyz = m.n("SeparateXYZ", {"Vector": m.co}); plano = m.n("CombineXYZ", {"X": xyz.outputs["X"], "Y": xyz.outputs["Y"]}).outputs[0]
        dir_ = m.n("VectorMath", {0: plano}, operation="NORMALIZE").outputs[0]
        zz = m.n("CombineXYZ", {"Z": m.n("Math", {0: xyz.outputs["Z"], 1: .22}, operation="MULTIPLY").outputs[0]}).outputs[0]
        vec = m.n("VectorMath", {0: dir_, 1: zz}, operation="ADD").outputs[0]
        c = m.rampa(m.ruido(13, 7, vec), (.3, "#6d070c"), (.5, "#a50f16"), (.66, "#c42a1d"), (.8, "#dd7a35"))
        c = m.mezcla(m.rampa(m.ruido(1.6, 2), (.55, "#000000"), (.85, "#b0b0b0")), c, "#d98a2f")
        radio = m.n("VectorMath", {0: plano}, operation="LENGTH").outputs["Value"]
        c = m.mezcla(m.n("MapRange", {"Value": radio, "From Min": .19, "From Max": .05, "To Max": .75}).outputs[0], c, "#a39a3a")
        p = m.n("TexVoronoi", {"Vector": m.co, "Scale": 13}).outputs["Distance"]
        m.une(m.mezcla(m.n("MapRange", {"Value": p, "From Min": .1, "From Max": .06, "To Max": .75}).outputs[0], c, "#e9b777"), "Base Color")
        m.une(m.relieve(m.ruido(22, 4), .07, .01), "Normal"); return m.m
    PIEL = piel()
    PULPA = M("pulpa", Roughness=.42, Subsurface_Weight=.5, Subsurface_Scale=.08, Coat_Weight=.35, Coat_Roughness=.15)
    PULPA.une(PULPA.rampa(PULPA.ruido(6, 6), (.3, "#ecd9a0"), (.7, "#fbf1cf")), "Base Color"); PULPA.une(PULPA.relieve(PULPA.ruido(45, 4), .2, .01), "Normal")
    RABO = M("rabo2", Roughness=.8); RABO.une(RABO.rampa(RABO.ruido(14, 5), (.35, "#3a2412"), (.7, "#7a5630")), "Base Color")
    PERF = [(0, .15), (.05, .1), (.13, .035), (.23, .0), (.34, .06), (.425, .2), (.475, .4), (.47, .57), (.41, .72), (.3, .8), (.2, .805), (.11, .755), (.05, .68), (0, .65)]
    lob = lambda r, z, a: (r * (1 + .03 * math.cos(5 * a) * max(0, 1 - z * 1.3) + .025 * math.cos(a + 1)), z + .02 * math.cos(2 * a) * (z > .6))

    def hoja2(l=.5, w=.26, col=("#254f16", "#4d8428")):
        m = M("hoja2", Roughness=.4, Coat_Weight=.15, Subsurface_Weight=.1, Subsurface_Scale=.03)
        m.une(m.rampa(m.ruido(6, 5), (.35, col[0]), (.7, col[1])), "Base Color")
        onda = m.n("TexWave", {"Vector": m.co, "Scale": 9 / l * .5, "Distortion": 1.5, "Detail": 2}, bands_direction="X").outputs["Fac"]; m.une(m.relieve(onda, .25, .01), "Normal")
        v = []; f = []; N, K = 26, 10
        for i in range(N + 1):
            t = i / N; an = l * w * math.sin(math.pi * t ** .75) ** .9 * (1 - .1 * t) + .001
            for k in range(K + 1):
                q = k / K * 2 - 1; v.append((l * t, q * an, .22 * l * math.sin(t * 2.6) + abs(q) * an * .55 + .012 * math.sin(t * 22 + q) * abs(q)))
        for i in range(N):
            for k in range(K): a = i * (K + 1) + k; f.append((a, a + 1, a + K + 2, a + K + 1))
        return malla("hoja2", v, f, m.m, sub=1)

    def manzana2(hoja=True, **k):
        o = [torno("manzana", PERF, PIEL, 64, 2, lob), tubo([(0, 0, .62), (.015, 0, .76), (.05, .01, .9), (.12, .03, 1.0)], .02, RABO.m)]
        if hoja: h = hoja2(.52); pon(h, .06, .01, .86, 1, (.25, -.35, -.5)); o.append(h)
        return junta(o, **k)

    def gajo(ang=1.0, **k):
        n = 18; v = []; f = []; L = len(PERF); ini = -math.pi / 2 - ang / 2
        for q in range(n + 1):
            a = ini + ang * q / n
            for r, z in PERF: v.append((r * math.cos(a), r * math.sin(a), z))
        for q in range(n):
            for i in range(L - 1): f.append((q * L + i, q * L + i + 1, (q + 1) * L + i + 1, (q + 1) * L + i))
        pl = malla("piel", v, f, PIEL, sub=0); caras = []
        for a in (ini, ini + ang):
            cv = [(r * math.cos(a), r * math.sin(a), z) for r, z in PERF]; c = malla("corte", cv, [tuple(range(L))], PULPA.m, False); caras.append(c)
            s = bola(.032, SEM.m, 3); s.scale = (.6, .35, 1.25); pon(s, .11 * math.cos(a), .11 * math.sin(a), .42); s.scale = (.7, .4, 1.4); caras.append(s)
        return junta([pl, *caras], **k)
    SEM = M("semilla", Base_Color="#2c1408", Roughness=.25, Coat_Weight=.5)

    # ---- líquidos y granos
    def liquido(m, z=.42, borde=.9):
        r = borde; return torno("liq", [(0, z), (r * .4, z), (r * .8, z), (r * .955, z + .004), (r * .985, z + .018), (r, z + .035)], m, 96, 2, lambda r, z, a: (r, z + .003 * noise.noise(Vector((r * 3 * math.cos(a), r * 3 * math.sin(a), 0)))))

    def granos(n, alto, radio, tam, m, prof=.05):
        """Cristales sueltos, cada uno con su giro, sobre un montón de altura alto(r, a)."""
        rs = np.random.default_rng(1929); r = radio * np.sqrt(rs.random(n)); a = rs.random(n) * 2 * np.pi
        z = np.array([alto(x, y) for x, y in zip(r, a)]) - prof * rs.random(n) ** 2 + .008
        q = rs.normal(size=(n, 4)); q /= np.linalg.norm(q, axis=1)[:, None]; w, x, y, k = q.T
        R = np.stack([1 - 2 * (y * y + k * k), 2 * (x * y - k * w), 2 * (x * k + y * w), 2 * (x * y + k * w), 1 - 2 * (x * x + k * k), 2 * (y * k - x * w), 2 * (x * k - y * w), 2 * (y * k + x * w), 1 - 2 * (x * x + y * y)], 1).reshape(n, 3, 3)
        cubo = np.array([[i, j, l] for i in (-.5, .5) for j in (-.5, .5) for l in (-.5, .5)]); esc = rs.uniform(*tam, (n, 1, 1)) * rs.uniform(.65, 1.25, (n, 1, 3))
        V = np.einsum("nij,nkj->nki", R, cubo[None] * esc) + np.stack([r * np.cos(a), r * np.sin(a), z], 1)[:, None]
        C = np.array([[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]); F = (C[None] + 8 * np.arange(n)[:, None, None]).reshape(-1)
        me = bpy.data.meshes.new("granos"); me.vertices.add(8 * n); me.vertices.foreach_set("co", V.reshape(-1)); me.loops.add(len(F)); me.loops.foreach_set("vertex_index", F)
        me.polygons.add(6 * n); me.polygons.foreach_set("loop_start", np.arange(6 * n) * 4); me.update(calc_edges=True)
        o = bpy.data.objects.new("granos", me); sc.collection.objects.link(o); me.materials.append(m); return o

    CRISTAL = M("cristal", Base_Color="#ffffff", Roughness=.16, Subsurface_Weight=.5, Subsurface_Scale=.08, Emission_Color="#fff4df", Emission_Strength=.26).m
    MONTON = M("monton", Base_Color="#ffffff", Roughness=.9, Subsurface_Weight=.4, Subsurface_Scale=.08, Emission_Color="#fff4df", Emission_Strength=.26).m
    def monte(cima, d=0):
        def h(r, a):
            t = min(1, r / .9); x, y = r * math.cos(a), r * math.sin(a)
            return .4 + (cima - .4) * (1 - t ** 1.5) ** 1.15 + .055 * noise.noise(Vector((x * 2.4, y * 2.4, d))) + .02 * noise.noise(Vector((x * 7, y * 7, d)))
        return h
    def monton(cima, n, tam, d=0):
        h = monte(cima, d); o = torno("monton", [(r / 30 * .905, 0) for r in range(31)], MONTON, 96, 0, lambda r, z, a: (r, h(r, a) - .012)); return [o, granos(n, h, .9, tam, CRISTAL)]

    if solo == "piezas": return dict(M=M, manzana=manzana2, cazuela=cazuela2, hoja=hoja2, gajo=gajo)
    LOOK = "neutro"

    # ---- los cinco
    def concentrado():
        m = M("jarabe", Base_Color="#c24d05", Roughness=.03, Coat_Weight=1, Coat_Roughness=.01, Subsurface_Weight=.55, Subsurface_Scale=.16, Subsurface_Radius=(1, .35, .06), IOR=1.42)
        lim = M("burbuja", Base_Color="#ffb45a", Roughness=.02, Transmission_Weight=.9, IOR=1.25).m; o = [liquido(m.m, .43)]
        for i in range(46):
            a = random.uniform(0, 6.28); r = random.choice((.86, .84, .82, random.uniform(.55, .85))); x = bola(random.uniform(.009, .03), lim, 3); pon(x, r * math.cos(a), r * math.sin(a), .434); o.append(x)
        return o + [manzana2(x=-.16, y=.17, z=.24, s=.93, rot=(.32, .1, .5)), gajo(1.15, x=-.06, y=-.47, z=.63, s=.74, rot=(1.62, .25, 1.25)), gajo(1.05, x=.36, y=-.2, z=.62, s=.7, rot=(1.5, -.3, 2.1))]

    def cana(l, **k):
        m = M("cana", Roughness=.38, Coat_Weight=.3, Coat_Roughness=.2); f = m.ruido(5, 6, m.mapa((3, 3, .35)))
        m.une(m.rampa(f, (.3, "#7d8a2c"), (.52, "#b7ab45"), (.75, "#d2b866")), "Base Color"); m.une(m.relieve(m.ruido(30, 3, m.mapa((3, 3, .1))), .2, .01), "Normal")
        fi = M("fibra", Roughness=.55, Subsurface_Weight=.3, Subsurface_Scale=.03); vo = fi.n("TexVoronoi", {"Vector": fi.mapa((1, 1, .02)), "Scale": 62}).outputs["Distance"]
        fi.une(fi.rampa(vo, (.1, "#c9a961"), (.45, "#f6e9bd")), "Base Color"); fi.une(fi.relieve(vo, .6, .01), "Normal"); R = .105
        P = [(0, 0), (R * .93, 0), (R, .012)]; nudo = M("nudo", Base_Color="#6b5a26", Roughness=.6).m; mats = [m.m, fi.m, nudo]; idx = [1, 0]
        for z0 in (l * .33, l * .8): P += [(R * .97, z0 - .05), (R * 1.09, z0 - .012), (R * 1.09, z0 + .012), (R * .98, z0 + .05)]; idx += [0, 0, 2, 0]
        P += [(R, l - .012), (R * .93, l), (0, l)]; idx += [0, 0, 1]
        return pon(torno("cana", P, mats, 56, 1, franja=lambda i: idx[min(i, len(idx) - 1)]), **k)

    def azucar():
        return monton(.72, 90000, (.013, .026)) + [cana(1.05, x=-.12, y=-.02, z=.74, rot=(.3, 1.22, .62)), cana(.92, x=-.02, y=.3, z=.7, rot=(.1, 1.25, .28))]

    def caramelo():
        j = M("caramelo", Base_Color="#451404", Roughness=.03, Coat_Weight=1, Coat_Roughness=.01, Subsurface_Weight=.35, Subsurface_Scale=.12, Subsurface_Radius=(1, .25, .04))
        d = M("dulce", Roughness=.3, Coat_Weight=.45, Coat_Roughness=.12, Subsurface_Weight=.65, Subsurface_Scale=.14, Subsurface_Radius=(1, .45, .12))
        d.une(d.rampa(d.ruido(2.2, 5), (.3, "#8f3f0b"), (.7, "#c46a1c")), "Base Color"); d.une(d.relieve(d.ruido(9, 5), .25, .02), "Normal"); o = [liquido(j.m, .42)]
        for i, (x, y, z, s) in enumerate(((-.36, .3, .47, 1), (.16, .4, .48, .94), (-.12, -.16, .5, 1.04), (.42, .02, .47, .97), (-.56, -.12, .44, .9), (.28, -.42, .45, .92), (.02, .13, .74, .96))):
            bpy.ops.mesh.primitive_cube_add(size=.33); c = bpy.context.object; c.data.materials.append(d.m); b = c.modifiers.new("b", "BEVEL"); b.width = .055; b.segments = 5
            u = c.modifiers.new("s", "SUBSURF"); u.levels = u.render_levels = 2; t = bpy.data.textures.new("t", "CLOUDS"); t.noise_scale = .28; w = c.modifiers.new("d", "DISPLACE"); w.texture = t; w.strength = .035; w.texture_coords = "GLOBAL"
            c.data.polygons.foreach_set("use_smooth", [True] * 6); pon(c, x, y, z, s, (random.uniform(-.22, .22), random.uniform(-.22, .22), i * 1.25 + .3)); c.scale = (s * 1.05, s * .95, s * .78); o.append(c)
        return o

    def cara_limon():
        """Corte de limón: gajos con vesículas de jugo, membranas y albedo."""
        N = 1400; rs = np.random.default_rng(7); y, x = np.mgrid[0:N, 0:N]; X = (x + .5) / N * 2 - 1; Y = (y + .5) / N * 2 - 1; r = np.hypot(X, Y); a = np.arctan2(Y, X)
        campo = lambda nr, na: np.asarray(Image.fromarray((rs.random((nr, na)) * 255).astype("uint8")).resize((4096, 1024), Image.BICUBIC), float) / 255
        def muestra(c): return c[np.clip((r * 1023).astype(int), 0, 1023), ((a / (2 * np.pi) + .5) * 4095).astype(int)]
        ves = .6 * muestra(campo(9, 150)) + .4 * muestra(campo(20, 330)); suave = muestra(campo(4, 14))
        cortes = np.sort((np.arange(10) + rs.uniform(-.13, .13, 10)) / 10 * 2 * np.pi - np.pi); d = np.min([np.abs(np.angle(np.exp(1j * (a - c)))) for c in cortes], 0) * r
        orilla = .885 + .012 * np.cos(a * 10); dentro = np.clip(np.minimum((d - .012) / .012, (orilla - r) / .02), 0, 1) * np.clip((r - .075) / .03, 0, 1)
        h = lambda c: np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], float); mz = lambda A, B, t: A + (B - A) * t[..., None]
        t = np.clip((ves - .3) / .45, 0, 1); pulpa = mz(h("#93b52f")[None, None], h("#e2eb98")[None, None], t) * (.88 + .22 * suave[..., None]) * (1 - .12 * np.clip((r - .5) / .4, 0, 1)[..., None])
        alb = mz(h("#eef0cf")[None, None], h("#c9d98a")[None, None], np.clip((r - .9) / .07, 0, 1)); im = alb + (pulpa - alb) * dentro[..., None]; im = mz(im, h("#4d7f1c")[None, None], np.clip((r - .965) / .015, 0, 1))
        alt = dentro * (.35 + .65 * t); f = e["OUT"] / "_limon.png"; g = e["OUT"] / "_limon_h.png"
        Image.fromarray(np.clip(im, 0, 255).astype("uint8")).save(f); Image.fromarray((alt * 255).astype("uint8")).save(g); return f, g

    def citrico():
        f, g = cara_limon(); R = .5; pf = M("corte_limon", Roughness=.14, Coat_Weight=.7, Coat_Roughness=.06, Subsurface_Weight=.4, Subsurface_Scale=.07, Subsurface_Radius=(.7, 1, .25)); uv = pf.mapa((1 / (2 * R),) * 3, (.5, .5, 0))
        tex = lambda q, nc: pf.n("TexImage", {"Vector": uv}, image=bpy.data.images.load(str(q)), extension="EXTEND")
        a = tex(f, 0); h = tex(g, 1); h.image.colorspace_settings.name = "Non-Color"; pf.une(a.outputs[0], "Base Color"); pf.une(pf.relieve(h.outputs[0], .55, .02), "Normal")
        c = M("cascara2", Roughness=.33, Coat_Weight=.35, Coat_Roughness=.15); c.une(c.rampa(c.ruido(3, 5), (.3, "#2f6412"), (.55, "#4f8a1c"), (.8, "#8aac34")), "Base Color")
        por = c.n("TexVoronoi", {"Vector": c.co, "Scale": 26}, feature="SMOOTH_F1").outputs["Distance"]; c.une(c.relieve(por, .35, .012, c.relieve(c.ruido(5, 3), .2, .03)), "Normal")
        casc = [(0, -.06), (.05, -.05), (.1, -.0), (.22, .05), (.36, .15), (.455, .3), (.495, .44), (.5, .5), (.494, .508)]
        med = lambda **k: junta([torno("casc", casc, c.m, 72, 1), torno("cara", [(0, .503), (.1, .507), (.3, .509), (.45, .508), (.494, .508)], pf.m, 72, 1)], **k)
        ent = lambda **k: pon(torno("entero", casc[:-1] + [(.485, .6), (.43, .76), (.32, .89), (.2, .96), (.11, 1.0), (.07, 1.05), (.03, 1.06), (0, 1.055)], c.m, 72, 1), **k)
        return monton(.56, 60000, (.018, .036), 5) + [ent(x=.02, y=.62, z=.76, s=.76, rot=(.15, 1.45, .25)), med(x=-.36, y=-.02, z=.5, s=.84, rot=(.62, -.12, .2)), med(x=.44, y=-.28, z=.42, s=.8, rot=(.5, .42, 1.3))]

    def vaina(pts, R=.05):
        """Vaina curada: aplanada, con arrugas a lo largo y punta en gancho."""
        N, K = 90, 48; P = [Vector(p) for p in pts]; v = []; f = []; d = random.random() * 40
        def en(t):
            t *= len(P) - 1; i = min(int(t), len(P) - 2); u = t - i; q = [P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]]
            return .5 * (2 * q[1] + (q[2] - q[0]) * u + (2 * q[0] - 5 * q[1] + 4 * q[2] - q[3]) * u * u + (3 * q[1] - q[0] - 3 * q[2] + q[3]) * u ** 3)
        for i in range(N + 1):
            t = i / N; T = (en(min(1, t + .01)) - en(max(0, t - .01))).normalized(); A = T.cross(Vector((0, 0, 1))).normalized(); B = A.cross(T); r = R * min(1, (t / .1 + .22), ((1 - t) / .06 + .3)) * (1 + .12 * noise.noise(Vector((t * 7, d, 0))))
            for k in range(K):
                a = 2 * math.pi * k / K; s = r * (1 + .1 * math.sin(9 * a + 3 * noise.noise(Vector((t * 5, d, 1)))) + .12 * noise.noise(Vector((math.cos(a) * 2.5, math.sin(a) * 2.5, t * 5 + d)))); v.append(en(t) + A * s * 1.15 * math.cos(a) + B * s * .78 * math.sin(a))
        for i in range(N):
            for k in range(K): q = (k + 1) % K; f.append((i * K + k, i * K + q, (i + 1) * K + q, (i + 1) * K + k))
        f += [tuple(range(K)), tuple(range(N * K, N * K + K))]; return malla("vaina", v, f, VAINA)
    m = M("vaina", Roughness=.36, Coat_Weight=.35, Coat_Roughness=.22); m.une(m.rampa(m.ruido(7, 6), (.3, "#120704"), (.6, "#28120a"), (.85, "#4a2512")), "Base Color"); m.une(m.relieve(m.ruido(40, 4), .25, .008), "Normal"); VAINA = m.m

    def orquidea(**k):
        def petalo_mat(a, b):
            m = M("petalo2", Roughness=.5, Subsurface_Weight=.35, Subsurface_Scale=.05, Sheen_Weight=.15); x = m.n("SeparateXYZ", {"Vector": m.co}).outputs["X"]
            m.une(m.rampa(m.n("MapRange", {"Value": x, "From Max": .75}).outputs[0], (0, a), (.35, b), (1, a)), "Base Color")
            m.une(m.relieve(m.n("TexWave", {"Vector": m.co, "Scale": 9, "Distortion": 2, "Detail": 2}, bands_direction="Y").outputs["Fac"], .12, .01), "Normal"); return m.m
        T = petalo_mat("#d5da8c", "#f3f1c8"); o = []
        for j, (ang, l, w, sube) in enumerate(((1.57, .74, .15, .3), (.32, .7, .15, .22), (2.82, .7, .15, .22), (-.85, .68, .16, .12), (-2.29, .68, .16, .12))):
            v = []; f = []; N, K = 34, 12
            for i in range(N + 1):
                t = i / N; an = l * w * (math.sin(math.pi * min(1, t * .94 + .06) ** .85) ** .75) + .002
                for q in range(K + 1):
                    s = q / K * 2 - 1; v.append((l * t, s * an, sube * l * t * (1.6 - 1.7 * t) + .45 * an * s * s + .012 * math.sin(t * 14 + j * 2 + s * 2) * abs(s)))
            for i in range(N):
                for q in range(K): a = i * (K + 1) + q; f.append((a, a + 1, a + K + 2, a + K + 1))
            h = malla("tepalo", v, f, T, sub=1); g = h.modifiers.new("g", "SOLIDIFY"); g.thickness = .006; pon(h, .03 * math.cos(ang), .03 * math.sin(ang), 0, 1, (0, 0, ang)); o.append(h)
        lb = M("labelo", Roughness=.5, Subsurface_Weight=.4, Subsurface_Scale=.05); zz = lb.n("SeparateXYZ", {"Vector": lb.co}).outputs["Z"]
        lb.une(lb.rampa(lb.n("MapRange", {"Value": zz, "From Max": .46}).outputs[0], (0, "#b98a12"), (.5, "#eec23a"), (.8, "#f6e28a"), (1, "#f8f0bd")), "Base Color")
        def forma(r, z, a): b = max(0, z / .44) ** 3; return r * (1 + b * (.13 * math.sin(11 * a) + .07 * math.sin(23 * a + 1) + .28 * math.cos(a + 1.57))), z + b * (.035 * math.sin(11 * a + 1.2) - .09 * math.cos(a + 1.57))
        l = torno("labelo", [(.035, 0), (.075, .06), (.095, .15), (.105, .26), (.135, .36), (.2, .43), (.27, .455)], lb.m, 180, 1, forma); g = l.modifiers.new("g", "SOLIDIFY"); g.thickness = .008; o.append(l)
        col = tubo([(0, 0, 0), (0, .02, .16), (0, .0, .3)], .03, M("columna", Base_Color="#f4eebb", Roughness=.4, Subsurface_Weight=.3).m); o.append(col); return junta(o, **k)

    def vainilla():
        cr = M("crema2", Roughness=.22, Coat_Weight=.4, Coat_Roughness=.1, Subsurface_Weight=.6, Subsurface_Scale=.1, Subsurface_Radius=(1, .7, .4)); vo = cr.n("TexVoronoi", {"Vector": cr.co, "Scale": 26}).outputs["Distance"]
        cr.une(cr.mezcla(cr.n("MapRange", {"Value": vo, "From Min": .13, "From Max": .09}).outputs[0], "#f3dfae", "#2a140a"), "Base Color"); o = [liquido(cr.m, .4)]
        for i, (a, d, cu, z) in enumerate(((.42, -.36, .22, .5), (.55, -.2, .1, .52), (.3, -.27, -.14, .6), (.68, -.06, .2, .56), (.48, .06, -.1, .64))):
            c, s = math.cos(a), math.sin(a); ps = []
            for t in (-1.12, -.8, -.4, 0, .4, .8, 1.06, 1.16): y = d + cu * t * t * .55 + (.05 if t > 1.1 else 0); ps.append((t * c - y * s, t * s + y * c, z + .15 * t * t))
            o.append(vaina(ps, random.uniform(.046, .058)))
        return o + [orquidea(x=-.12, y=.14, z=.93, s=.98, rot=(.4, -.04, .12))]

    # ---- luz de ventana: grande, atrás y a la izquierda; rebote cálido al frente
    w = sc.world.node_tree.nodes["Background"]; w.inputs[0].default_value = rgb("#fff3e2"); w.inputs[1].default_value = .5; sc.view_settings.exposure = -.12
    luz(-3.0, 2.6, 6.2, 560, 2.2, "#fff0d8", (0, 0, .4)); luz(3.6, -4.4, 4.2, 130, 4, "#ffe3c0", (0, 0, .4)); luz(3.2, 3.8, 2.6, 80, 1.2, "#ffffff", (0, 0, .5))
    bpy.ops.mesh.primitive_plane_add(size=30); bpy.context.object.is_shadow_catcher = True; piso = bpy.context.object; fijo = set(sc.objects)
    e["camara"]((0, -5.6, 8.4), (.05, -.02, .24), 97, 960, 760)
    pinta = e["render"]; todos = dict(concentrado=concentrado, azucar=azucar, caramelo=caramelo, citrico=citrico, vainilla=vainilla)
    for n, fn in todos.items():
        if solo and n not in solo: continue
        random.seed(1929); cazuela2(); fn(); pinta(f"cazuela-{n}.png", LOOK)
        # silueta sin sombra: exportar.py la usa para aclarar y entibiar solo la sombra
        piso.hide_render = True; m = sc.cycles.samples; sc.cycles.samples = 24; pinta(f"_silueta-{n}.png", LOOK); sc.cycles.samples = m; piso.hide_render = False
        for o in [o for o in sc.objects if o not in fijo and o.type != "CAMERA"]: bpy.data.objects.remove(o)

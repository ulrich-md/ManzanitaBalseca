/*
 * El líquido del hero: agua mineral que se vuelve refresco.
 * La superficie es una cuerda de resortes (reacciona a botellas, scroll y burbujas) y el
 * sombreado, en WebGL2, dibuja volumen, refracción, cáusticas, espuma y sombras.
 * Todo está en px de CSS con el eje Y hacia arriba.
 */
export interface Fuentes {
  stage: HTMLElement;
  bottles: [HTMLImageElement, HTMLImageElement];
  stones: string;
  /** El agua brota: 0 (seco) a 1 (manantial). */
  spring: () => number;
  /** Sube de 0 (manantial) a 1 (lleno). */
  rise: () => number;
  /** Baja de 0 (lleno) a 1 (vacío). */
  drain: () => number;
  /** De agua mineral (0) a refresco (1). */
  tint: () => number;
  /** Inclinación de cada botella, en grados. */
  tilt: [() => number, () => number];
  /** Altura del manantial en reposo, en px. */
  rest: () => number;
}

const N = 192;
const MAX = 260;

const VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;

const FS = `#version 300 es
precision highp float;
uniform vec2 S; uniform float D, T, lv, th, tint, deep;
uniform sampler2D surf, tA, tB, tS;
uniform vec4 rA, rB; uniform vec2 rot; uniform float stoneH;
out vec4 o;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * noise(p); p = mat2(1.6,1.2,-1.2,1.6) * p; a *= .5; } return s; }
float caustic(vec2 p){ p = mod(p, 6.2832) - 250.; vec2 i = p; float c = 1.;
  for (int n = 0; n < 3; n++) { float t = T * .6 * (1. - 3.5 / float(n+1));
    i = p + vec2(cos(t-i.x) + sin(t+i.y), sin(t-i.y) + cos(t+i.x));
    c += 1. / length(vec2(p.x / (sin(i.x+t)/.005), p.y / (cos(i.y+t)/.005))); }
  c /= 3.; c = 1.17 - pow(c, 1.4); return pow(abs(c), 8.); }

vec4 bottle(sampler2D t, vec4 r, float a, vec2 P, float lod){
  vec2 q = P - r.xy; float c = cos(a), s = sin(a); q = mat2(c, s, -s, c) * q;
  vec2 uv = q / r.zw + .5; vec2 m = step(vec2(0.), uv) * step(uv, vec2(1.));
  if (lod > 0.) return textureLod(t, vec2(uv.x, 1.-uv.y), lod) * smoothstep(-.25, .1, uv.x) * smoothstep(1.25, .9, uv.x) * smoothstep(-.08, .04, uv.y) * smoothstep(1.08, .96, uv.y);
  return texture(t, vec2(uv.x, 1.-uv.y)) * m.x * m.y; }
vec4 over(vec4 b, vec4 f){ return f + b * (1. - f.a); }

void main(){
  vec2 P = gl_FragCoord.xy / D; float x = P.x / S.x;
  float e = 3. / S.x;
  float h = lv + texture(surf, vec2(x, .5)).r;
  float hx = (texture(surf, vec2(x + e, .5)).r - texture(surf, vec2(x - e, .5)).r) / 6.;
  float hb = lv + th + .5 * texture(surf, vec2(fract(x * .9 + .07), .5)).r;
  float wb = mix(h, hb, .5), top = max(h, hb);

  // Sombras suaves de las botellas sobre la etiqueta
  float sh = 0.;
  if (P.y > h - 4.) {
    vec2 q = P + vec2(-20., 18.);
    sh = max(bottle(tA, rA, rot.x, q, 5.).a, bottle(tB, rB, rot.y, q, 5.).a) * .34;
    vec2 k = P + vec2(-6., 6.);
    sh = max(sh, max(bottle(tA, rA, rot.x, k, 3.5).a, bottle(tB, rB, rot.y, k, 3.5).a) * .3);
  }
  o = vec4(vec3(.32, .13, 0.) * sh, sh);
  if (P.y > top + 2.) { o = over(o, over(bottle(tA, rA, rot.x, P, 0.), bottle(tB, rB, rot.y, P, 0.))); return; }

  float inBody = smoothstep(.8, -.8, P.y - h);
  float inTop = th > 0. ? smoothstep(.8, -.8, P.y - hb) * (1. - inBody) : 0.;
  float d = max(0., h - P.y), dn = d / max(deep, 1.);

  // El concentrado se difunde desde el brindis
  vec2 np = P / S.y * 3.2; vec2 w = vec2(fbm(np + T * .11), fbm(np + 7. - T * .09));
  float n = fbm(np * 1.3 + w * 2.2 + vec2(0., T * .1));
  float dc = length((P - vec2(S.x * .5, lv * .8)) / S.y * vec2(.75, 1.));
  float f = smoothstep(0., .38, tint * 2.1 - dc - n * .85) * step(.001, tint);
  float frente = f * (1. - f) * 4.;

  vec3 agua = mix(vec3(.80,.95,.96), vec3(.36,.75,.82), smoothstep(0., .5, dn));
  agua = mix(agua, vec3(.07,.42,.52), smoothstep(.35, 1.15, dn));
  vec3 soda = mix(vec3(1.,.82,.36), vec3(1.,.70,.20), smoothstep(0., .22, dn));
  soda = mix(soda, vec3(.97,.58,.10), smoothstep(.2, .75, dn));
  soda = mix(soda, vec3(.89,.42,.04), smoothstep(.7, 1.25, dn));
  vec3 body = mix(agua, soda, f);
  body = mix(body, vec3(1.,.93,.68), frente * .5);
  // volumen: nubes de luz y rayos que bajan de la superficie
  body *= .93 + .16 * fbm(np * .8 + w);
  float ra = (P.x + d * .35) / S.y; float rays = pow(noise(vec2(ra * 7. + T * .12, T * .1)) * .6 + noise(vec2(ra * 17. - T * .16, 3.)) * .4, 2.2);
  body += rays * exp(-dn * 2.2) * mix(vec3(.30,.34,.32), vec3(.22,.18,.10), f);
  body *= 1. - .85 * (P.y > h ? 0. : max(bottle(tA, rA, rot.x, P + vec2(-22., 20.), 5.).a, bottle(tB, rB, rot.y, P + vec2(-22., 20.), 5.).a) * .34);

  vec2 bend = vec2(hx * 16. + sin(P.y * .045 + T * 1.7) * 1.3 + sin(P.y * .11 - T * 2.3) * .35, sin(P.x * .05 + T) * .8);
  float ca = caustic(vec2(P.x, P.y * 1.7) * .021 + w * .6) ;

  // Lecho de piedras
  vec4 liq = vec4(body, 1.);
  if (stoneH > 0. && P.y < stoneH * 1.05) {
    vec2 q = P + bend * vec2(.7, 1.);
    vec4 s = texture(tS, vec2((q.x - S.x * .5) / max(S.x, 900.) + .5, 1. - q.y / stoneH)) * step(q.y, stoneH);
    vec3 sc = s.rgb * mix(vec3(.96,1.06,1.05), vec3(1.,.6,.2), f) + ca * s.a * mix(.34, .12, f);
    float velo = clamp(.1 + dn * .26 + f * .6, 0., 1.);
    liq.rgb = mix(liq.rgb, mix(sc / max(s.a, .01), body, velo), s.a);
  }
  liq.rgb += ca * .10 * exp(-dn * 1.5) * (1. - f * .4);

  // Espuma y gas pegado a la superficie
  vec2 fp = P / mix(7., 5.5, f); vec2 fi = floor(fp); float fo = 0.;
  if (d < 50.) for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = fi + vec2(i, j); float r1 = hash(g); vec2 c = g + .5 + .32 * vec2(sin(T + r1 * 40.), cos(T * .8 + r1 * 60.));
    float r = .22 + .3 * hash(g + 9.); float q = length(fp - c) / r;
    fo = max(fo, (smoothstep(1., .82, q) * (.35 + .65 * smoothstep(.45, 1., q))) * step(hash(g + 3.), .9)); }
  float banda = exp(-d / mix(5., 11., f)) * mix(.35, .85, f) * (.55 + .6 * noise(vec2(P.x * .02, T * .3)));
  liq.rgb = mix(liq.rgb, mix(vec3(1.), vec3(1.,.93,.76), f), fo * banda * inBody);

  // Cara de arriba, vista en perspectiva
  vec4 cara = vec4(0.);
  if (inTop > 0.) {
    float v = (P.y - h) / max(hb - h, .5);
    float rz = fbm(vec2(P.x * .012 + T * .15, v * 2.4 - T * .22)) ; float br = fbm(vec2(P.x * .03 - T * .2, v * 5. + T * .3));
    vec3 cc = mix(mix(vec3(.50,.82,.87), vec3(.86,.97,.97), v), mix(vec3(.93,.50,.06), vec3(1.,.76,.30), v), f);
    cc += (rz - .45) * .35 + smoothstep(.56, .74, br) * .45; cc = mix(cc, vec3(1.,.86,.35), .16 * v);
    cc -= .30 * max(bottle(tA, rA, rot.x, P + vec2(-14., 22.), 5.).a, bottle(tB, rB, rot.y, P + vec2(-14., 22.), 5.).a);
    cara = vec4(cc, 1.) * inTop;
  }
  // Por encima del ojo se ve la superficie desde abajo: un espejo claro
  if (th < 0. && P.y > hb) body = liq.rgb = mix(liq.rgb, mix(vec3(.9,.98,.98), vec3(1.,.74,.3), f), .5 * smoothstep(hb, h, P.y));

  o = over(o, cara); o = over(o, liq * inBody);

  // Botellas: afuera nítidas, adentro refractadas y teñidas
  float dentro = smoothstep(1., -1., P.y - wb);
  vec2 Q = P + bend * dentro;
  vec4 b = over(bottle(tA, rA, rot.x, Q, 0.), bottle(tB, rB, rot.y, Q, 0.));
  vec3 mojada = b.rgb * mix(vec3(.82,.95,.97), vec3(1.,.92,.80), f) + ca * b.a * .16 * exp(-dn);
  mojada = mix(mojada, body * b.a, clamp(.06 + dn * .14, 0., .24));
  b.rgb = mix(b.rgb, mojada, dentro);
  o = over(o, b);
  float aro = exp(-pow((P.y - wb) / 1.6, 2.)) * b.a; o.rgb += aro * .55; o.rgb -= exp(-pow((P.y - wb - 5.) / 4., 2.)) * b.a * .12;

  // Menisco: filo de luz y su sombra
  float mf = P.y - h;
  o = over(o, vec4(mix(vec3(1.), vec3(1.,.95,.8), f), 1.) * exp(-pow(mf / 1.5, 2.)) * (.55 + .35 * clamp(-hx * 6. + .3, 0., 1.)));
  o.rgb *= 1. - .16 * exp(-pow((mf + 6.) / 4., 2.)) * inBody;
  o = clamp(o, 0., 1.);
}`;

const VP = `#version 300 es
in vec4 a; uniform vec2 S; uniform float D; out float k; out float r;
void main(){ gl_Position = vec4(a.xy / S * 2. - 1., 0., 1.); gl_PointSize = a.z * 2.4 * D; k = a.w; r = a.z; }`;

const FP = `#version 300 es
precision highp float; in float k; in float r; uniform float tint; out vec4 o;
void main(){
  vec2 p = (gl_PointCoord * 2. - 1.) * 1.2; p.y = -p.y; float d = length(p); if (d > 1.12) discard;
  float aa = smoothstep(1.02, 1. - .9 / max(r, 1.), d); float z = sqrt(max(0., 1. - d * d));
  float spec = smoothstep(.26, .1, length(p - vec2(-.42, .46))); float arco = smoothstep(.62, .84, d) * smoothstep(1., .88, d) * smoothstep(.1, .9, dot(normalize(p + .001), vec2(.6, -.8)));
  vec3 luz = mix(vec3(.96, 1., 1.), vec3(1., .95, .80), tint), osc = mix(vec3(.10, .45, .55), vec3(.55, .20, .0), tint);
  if (k < .5) { // burbuja: hueca, brilla el contorno
    float borde = smoothstep(.55, 1., d); float a = aa * (.07 + .5 * borde * (.55 + .45 * p.y) + .7 * arco + spec * .95);
    o = vec4(mix(luz, osc, borde * .25 * (1. - spec)), 1.) * min(a, 1.);
  } else { // gota: lente, oscura arriba y clara abajo
    vec3 c = mix(mix(vec3(.45, .82, .90), vec3(.98, .58, .10), tint), osc, smoothstep(-.2, 1., p.y * .8 + d * .4) * .75);
    c = mix(c, luz, smoothstep(.2, 1., -p.y) * .6 * z + spec); o = vec4(c, 1.) * aa * .93;
  }
}`;

type Punto = { x: number; y: number; vx: number; vy: number; r: number; gota: boolean; f: number };

export async function iniciarLiquido(canvas: HTMLCanvasElement, s: Fuentes): Promise<(() => void) | null> {
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "high-performance" });
  if (!gl) return null;

  const programa = (vs: string, fs: string) => {
    const p = gl.createProgram()!;
    for (const [tipo, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
      const sh = gl.createShader(tipo)!;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      gl.attachShader(p, sh);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "WebGL");
    const u: Record<string, WebGLUniformLocation | null> = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const n = gl.getActiveUniform(p, i)!.name;
      u[n] = gl.getUniformLocation(p, n);
    }
    return { p, u };
  };

  const piedras = new Image();
  piedras.src = s.stones;
  await Promise.all([piedras, ...s.bottles].map((i) => i.decode()));
  const agua = programa(VS, FS);
  const puntos = programa(VP, FP);

  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  [...s.bottles, piedras].forEach((img, i) => {
    gl.activeTexture(gl.TEXTURE1 + i);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  });
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  const texSurf = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texSurf);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R16F, N, 1);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
    gl.texParameteri(gl.TEXTURE_2D, k, v);

  const quad = gl.createVertexArray();
  gl.bindVertexArray(quad);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const ap = gl.getAttribLocation(agua.p, "p");
  gl.enableVertexAttribArray(ap);
  gl.vertexAttribPointer(ap, 2, gl.FLOAT, false, 0, 0);
  const vaoP = gl.createVertexArray();
  const bufP = gl.createBuffer();
  const datos = new Float32Array(MAX * 4);
  gl.bindVertexArray(vaoP);
  gl.bindBuffer(gl.ARRAY_BUFFER, bufP);
  gl.bufferData(gl.ARRAY_BUFFER, datos.byteLength, gl.DYNAMIC_DRAW);
  const aa = gl.getAttribLocation(puntos.p, "a");
  gl.enableVertexAttribArray(aa);
  gl.vertexAttribPointer(aa, 4, gl.FLOAT, false, 0, 0);

  // ---- física
  const alto = new Float32Array(N);
  const vel = new Float32Array(N);
  const surf = new Float32Array(N);
  let W = 1, H = 1, D = 1, escala = 1;
  let nivel = -80, vNivel = 0, raf = 0, antes = 0, lentos = 0, junto = false;
  const xs = [0, 0];
  let pts: Punto[] = [];

  const medir = () => {
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    D = Math.min(devicePixelRatio, W < 900 ? 2 : 1.5) * escala;
    canvas.width = Math.round(W * D);
    canvas.height = Math.round(H * D);
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  const col = (x: number) => Math.max(1, Math.min(N - 2, Math.round((x / W) * N)));
  const empuja = (x: number, fuerza: number, ancho = 3) => {
    const c = col(x);
    for (let i = -ancho * 2; i <= ancho * 2; i++) if (vel[c + i] !== undefined) vel[c + i] += fuerza * Math.exp(-((i / ancho) ** 2));
  };
  const salpica = (x: number, y: number, n: number, f: number) => {
    for (let i = 0; i < n && pts.length < MAX; i++) {
      const a = Math.PI / 2 + (Math.random() - 0.5) * 1.7;
      const v = f * (0.35 + Math.random() * 0.75);
      pts.push({ x: x + (Math.random() - 0.5) * 50, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 1.6 + Math.random() ** 3 * 9, gota: true, f: 0 });
    }
  };
  const superficie = (x: number) => nivel + surf[col(x)];

  const cuadro = (ahora: number) => {
    raf = requestAnimationFrame(cuadro);
    const cruda = antes ? (ahora - antes) / 1000 : 0.016;
    antes = ahora;
    // Equipo lento: menos resolución antes que menos fluidez.
    if (cruda < 0.2) lentos = cruda > 0.026 ? lentos + 1 : Math.max(0, lentos - 1);
    if (lentos > 40 && escala > 0.8) {
      escala *= 0.85;
      lentos = 0;
      medir();
    }
    const dt = Math.min(cruda, 0.034);
    const t = ahora / 1000;
    const drain = s.drain();
    const reposo = s.rest();
    const seco = -H * 0.07 - 30;
    const lleno = seco + s.spring() * (reposo - seco) + s.rise() * (H * 1.14 - reposo);
    const meta = lleno + drain * (-H * 0.1 - lleno);
    vNivel += ((meta - nivel) * 90 - vNivel * 13) * dt;
    nivel += vNivel * dt;

    // Botellas: el rect sigue al CSS; aquí solo se agrega que floten.
    const caja = canvas.getBoundingClientRect();
    const rects = s.bottles.map((b, i) => {
      const r = b.getBoundingClientRect();
      const x = r.left + r.width / 2 - caja.left;
      const vx = xs[i] ? (x - xs[i]) / Math.max(dt, 0.008) : 0;
      xs[i] = x;
      if (Math.abs(vx) > 4) empuja(x + Math.sign(vx) * b.offsetWidth * 0.35, Math.min(260, Math.abs(vx) * 0.32) * dt * 14);
      const sumergida = Math.min(1, Math.max(0, (nivel - reposo) / (H * 0.4)));
      const c = col(x);
      return {
        x,
        y: H - (r.top + r.height / 2 - caja.top) + sumergida * (surf[c] * 0.3 + Math.sin(t * 1.1 + i * 2) * 5),
        w: b.offsetWidth,
        h: b.offsetHeight,
        a: (-s.tilt[i]() * Math.PI) / 180 + sumergida * (Math.sin(t * 0.9 + i * 2.6) * 0.022 + ((surf[c + 1] - surf[c - 1]) / (W / N)) * 0.1),
      };
    });

    // Brindis: el golpe levanta agua
    const cerca = Math.abs(rects[1].x - rects[0].x) < (rects[0].w + rects[1].w) * 0.56;
    if (cerca && !junto && W > 900) {
      const m = (rects[0].x + rects[1].x) / 2;
      empuja(m, 520, 5);
      salpica(m, superficie(m) + 4, 70, 900);
    }
    junto = cerca;

    // Cuerda de resortes, en subpasos para que sea estable
    const sub = 4;
    const h = dt / sub;
    for (let k = 0; k < sub; k++) {
      for (let i = 0; i < N; i++) {
        const izq = alto[Math.max(0, i - 1)], der = alto[Math.min(N - 1, i + 1)];
        vel[i] += ((izq + der - 2 * alto[i]) * 5200 - alto[i] * 14 - vel[i] * 1.5) * h;
      }
      for (let i = 0; i < N; i++) alto[i] += vel[i] * h;
    }
    const agita = Math.min(1, Math.abs(vNivel) / 900);
    if (agita > 0.05) empuja(Math.random() * W, (Math.random() - 0.5) * 260 * agita, 4 + Math.random() * 8);
    const amp = Math.min(1, W / 1100) * (1 + agita * 2.2);
    for (let i = 0; i < N; i++) {
      const x = (i / N) * W;
      alto[i] = Math.max(-90, Math.min(90, alto[i]));
      surf[i] = alto[i] + amp * (Math.sin(x * 0.0052 + t * 1.15) * 4.5 + Math.sin(x * 0.0113 - t * 1.6) * 2.4 + Math.sin(x * 0.027 + t * 2.3) * 0.9);
    }

    // Gas: sube, se mece y revienta en la superficie
    const cuantas = Math.min(150, (W * Math.max(0, Math.min(nivel, H))) / (nivel < H * 0.4 ? 3200 : 9500));
    let vivas = 0;
    for (const p of pts) if (!p.gota) vivas++;
    for (let i = 0; i < 3 && vivas < cuantas && pts.length < MAX; i++, vivas++) {
      const enBotella = Math.random() < 0.35 ? rects[(Math.random() * 2) | 0] : null;
      pts.push({
        x: enBotella ? enBotella.x + (Math.random() - 0.5) * enBotella.w : Math.random() * W,
        y: Math.random() * Math.max(10, nivel * 0.7),
        vx: 0, vy: 0, r: 1.4 + Math.random() ** 4 * (6 + 12 * Math.min(1, nivel / H)), gota: false, f: Math.random() * 6.3,
      });
    }
    pts = pts.filter((p) => {
      if (p.gota) {
        p.vy -= 1500 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.y < superficie(p.x) && p.vy < 0) {
          empuja(p.x, -p.r * 9, 2);
          return false;
        }
        return p.x > -20 && p.x < W + 20;
      }
      p.vy += (26 + p.r * 9 - p.vy) * 3 * dt;
      p.y += p.vy * dt + Math.min(0, vNivel) * dt * 0.9;
      p.x += Math.sin(t * 3 + p.f) * p.r * 3 * dt;
      if (p.y > superficie(p.x) - p.r * 0.4) {
        empuja(p.x, p.r * 2.4, 1);
        return false;
      }
      return p.y > -20;
    });

    // ---- dibujo
    const tint = s.tint();
    gl.disable(gl.BLEND);
    gl.useProgram(agua.p);
    gl.activeTexture(gl.TEXTURE0);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, 1, gl.RED, gl.FLOAT, surf);
    const u = agua.u;
    gl.uniform2f(u.S, W, H);
    gl.uniform1f(u.D, D);
    gl.uniform1f(u.T, t % 1000);
    gl.uniform1f(u.lv, nivel);
    gl.uniform1f(u.th, (H * 0.62 - nivel) * 0.085);
    gl.uniform1f(u.tint, tint);
    gl.uniform1f(u.deep, Math.max(reposo * 1.15, Math.min(nivel, H) * 0.95));
    gl.uniform1i(u.surf, 0);
    gl.uniform1i(u.tA, 1);
    gl.uniform1i(u.tB, 2);
    gl.uniform1i(u.tS, 3);
    gl.uniform4f(u.rA, rects[0].x, rects[0].y, rects[0].w, rects[0].h);
    gl.uniform4f(u.rB, rects[1].x, rects[1].y, rects[1].w, rects[1].h);
    gl.uniform2f(u.rot, rects[0].a, rects[1].a);
    gl.uniform1f(u.stoneH, drain > 0 ? 0 : Math.max(W, 900) * (piedras.naturalHeight / piedras.naturalWidth) * 0.66);
    gl.bindVertexArray(quad);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    pts.forEach((p, i) => datos.set([p.x, p.y, p.r, p.gota ? 1 : 0], i * 4));
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(puntos.p);
    gl.uniform2f(puntos.u.S, W, H);
    gl.uniform1f(puntos.u.D, D);
    gl.uniform1f(puntos.u.tint, tint);
    gl.bindVertexArray(vaoP);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufP);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, datos);
    gl.drawArrays(gl.POINTS, 0, pts.length);
  };

  medir();
  const ro = new ResizeObserver(medir);
  ro.observe(canvas);
  const io = new IntersectionObserver(([e]) => {
    cancelAnimationFrame(raf);
    antes = 0;
    if (e.isIntersecting) raf = requestAnimationFrame(cuadro);
  });
  io.observe(s.stage);
  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
    io.disconnect();
  };
}

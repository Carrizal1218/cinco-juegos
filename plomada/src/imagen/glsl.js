// Pieces of shader shared by everything that receives light. All surfaces, from the ground to the hands, use the same
// sun, the same shadows and the same volume of indirect light, so nothing looks pasted on.
export const CABEZA = /* glsl */`
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler3D; precision highp sampler2DArray; precision highp sampler2DShadow;
`;
export const RUIDO = /* glsl */`
float h11(float p) { p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float h12(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float h13(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
vec3 h33(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
float vnoise(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h13(i), h13(i + vec3(1, 0, 0)), f.x), mix(h13(i + vec3(0, 1, 0)), h13(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h13(i + vec3(0, 0, 1)), h13(i + vec3(1, 0, 1)), f.x), mix(h13(i + vec3(0, 1, 1)), h13(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
`;
// Wind: slow gusts that travel over the valley plus a quick flutter
export const VIENTO = /* glsl */`
uniform float uTiempo; uniform vec3 uViento; uniform sampler2D uRuido;
vec3 brisa(vec3 p, float fase, float t) {
  vec2 d = normalize(uViento.xz + 1e-4); float r = textureLod(uRuido, p.xz * .012 - d * t * .035, 0.).r, r2 = textureLod(uRuido, p.xz * .05 - d * t * .12, 0.).g;
  float g = (r * r * 1.5 + .25 * r2) * uViento.y; vec3 o = vec3(d.x, 0., d.y) * g; float q = t * 5. + fase * 6.28 + dot(p, vec3(1.3, .7, 1.7)); o += vec3(sin(q), sin(q * 1.3 + 1.) * .5, cos(q * 1.1)) * .10 * (.35 + g); return o;
}
`;
export const LUZ = /* glsl */`
uniform vec3 uCam, uSolDir, uSolCol, uFuegoCol; uniform vec3 uPiso; uniform float uEscGI, uCuadro, uNoche; uniform sampler3D uLuzA, uLuzD; uniform vec3 uLuzDim;
uniform sampler2DShadow uSom0, uSom1, uSom2; uniform mat4 uSomM[3]; uniform vec3 uSomT; uniform vec4 uFuegos[6]; uniform vec4 uDestello, uFarol; uniform float uMojado;
#define PI 3.14159265
float pcf(sampler2DShadow s, vec3 c, float r, float a) {
  float v = 0.; for (int i = 0; i < SOMBRA_N; i++) { float q = sqrt((float(i) + .5) / float(SOMBRA_N)) * r, w = a + float(i) * 2.399963; v += textureLod(s, vec3(c.xy + vec2(cos(w), sin(w)) * q, c.z), 0.); } return v / float(SOMBRA_N);
}
float sombraSol(vec3 p, vec3 n, float ruido) {
  if (uSolDir.y < -.05) { return 0.; }
  float a = ruido * 6.2831, nl = clamp(1. - dot(n, uSolDir), .15, 1.);
  for (int i = 0; i < 3; i++) {
    float t = uSomT[i]; vec3 q = p + n * t * (1.1 + 1.6 * nl); vec4 c = uSomM[i] * vec4(q, 1.); vec3 u = c.xyz * .5 + .5; vec2 b = abs(c.xy); float m = max(b.x, b.y);
    if (m < .97 - .06 * ruido && u.z < 1.) {
      u.z -= .00035; float r = (i == 0 ? 2.6 : i == 1 ? 1.7 : 1.15) / float(textureSize(uSom0, 0).x);
      return i == 0 ? pcf(uSom0, u, r, a) : i == 1 ? pcf(uSom1, u, r, a) : pcf(uSom2, u, r, a);
    }
  }
  return 1.;
}
struct GI { vec3 color; vec3 dir; float fuego; };
GI leeGI(vec3 p) {
  vec3 u = (p / uLuzDim).xzy;
  #ifdef LEJOS
  u.z = .985;
  #endif
  vec4 a = textureLod(uLuzA, u, 0.), d = textureLod(uLuzD, u, 0.); float w = max(a.a, .04); GI g; vec3 c = a.rgb / w; g.color = c * c * 2. * uEscGI; g.dir = clamp(d.xyz / w * 2. - 1., -1., 1.); float f = d.a / w; g.fuego = f * f * 2.5; return g;
}
vec3 fresnel(vec3 f0, float c) { float k = 1. - c; k = k * k * k * k * k; return f0 + (1. - f0) * k; }
struct Sup { vec3 p, n, ng, alb; float rug, metal, oclu, trans; vec3 emite; };
// Returns radiance; amb is how much of it is ambient, which is what the screen-space occlusion darkens later
vec3 ilumina(Sup s, float sombra, out float amb) {
  vec3 v = normalize(uCam - s.p); float nv = clamp(dot(s.n, v), .001, 1.), a = max(.045, s.rug * s.rug); vec3 f0 = mix(vec3(.04), s.alb, s.metal), dif = s.alb * (1. - s.metal);
  GI g = leeGI(s.p + s.ng * .52 + s.n * .1); float ha = dot(g.dir, s.n), haz = ha > 0. ? 1. + 2. * ha : 1. / (1. - 2.3 * ha); // the side that looks away dims softly: a straight line down to zero drew a black groove on every corner in shade
  float oc = s.oclu; vec3 cielo = g.color * max(.16, mix(haz, 1., .12)) + uPiso * (.25 + 1.1 * nv * nv); // the floor of light faces the eye, so that shapes can still be told in the dark
  vec3 r = reflect(-v, s.n); float hr = clamp(1. + 2.4 * dot(g.dir, r), .1, 4.); vec3 F = fresnel(f0, nv); vec2 ab = vec2(-1.04, 1.04) * (min(pow(1. - s.rug, 2.), exp2(-9.28 * nv)) * (1. - s.rug) + (s.rug * -.0275 + .0425)) + vec2(s.rug * -.572 + 1.04, 0.);
  vec3 indirecta = dif * cielo * oc + g.color * hr * (f0 * max(ab.x * .6, .02) + F * (1. - s.rug) * .5) * oc * mix(1., .55, s.rug);
  // torches: the volume knows how much arrives, the nearest flames tell from where
  float tf = g.fuego / (1. + .45 * g.fuego); vec3 fu = vec3(0.);
  if (tf > .0005) { vec3 df = vec3(0.); float wf = 0.; for (int i = 0; i < 6; i++) { if (uFuegos[i].w <= 0.) { break; } vec3 d = uFuegos[i].xyz - s.p; float l2 = dot(d, d), w = uFuegos[i].w / (.4 + l2 * l2 * .08 + l2); df += d / sqrt(l2 + .01) * w; wf += w; } df /= max(wf, 1e-4);
    float nl = clamp(dot(s.n, df) * .8 + .28, 0., 1.); vec3 h = normalize(v + df + 1e-4); float nh = clamp(dot(s.n, h), 0., 1.), d2 = nh * nh * (a * a - 1.) + 1., D = a * a / (PI * d2 * d2 + 1e-5); fu = uFuegoCol * tf * (dif * nl + fresnel(f0, .5) * min(D, 8.) * nl * .35) * mix(oc, 1., .4); }
  vec3 dir = vec3(0.); float nls = dot(s.n, uSolDir);
  if (sombra > 0.) {
    float nl = clamp(nls, 0., 1.); vec3 h = normalize(v + uSolDir); float nh = clamp(dot(s.n, h), 0., 1.), vh = clamp(dot(v, h), 0., 1.), a2 = a * a, d = nh * nh * (a2 - 1.) + 1., D = a2 / (PI * d * d), k = a * .5, G = 1. / ((nl * (1. - k) + k) * (nv * (1. - k) + k) * 4. + 1e-4);
    dir = uSolCol * sombra * (dif / PI * nl * mix(1., oc, .25) + min(D * G, 30.) * (1. - .88 * smoothstep(.55, .92, s.rug)) * fresnel(f0, vh) * nl); // soil and grass hide their own glint: without this every step shone white against the moon
    if (s.trans > 0.) { float w = clamp((.45 - nls) / 1.45, 0., 1.), haz2 = pow(clamp(dot(-v, uSolDir), 0., 1.), 5.); dir += uSolCol * sombra * dif * vec3(1.05, 1.08, .52) * s.trans * (w * .36 + haz2 * .8) / PI; }
  }
  // a blast or a beacon close by
  vec3 dd = uDestello.xyz - s.p; float ld = dot(dd, dd); dir += vec3(1., .55, .22) * uDestello.w * dif * clamp(dot(s.n, dd / sqrt(ld + .01)) * .6 + .4, 0., 1.) / (1. + ld * .5);
  if (uFarol.w > 0.) { vec3 df = uFarol.xyz - s.p; float l2 = dot(df, df); dir += uFuegoCol * uFarol.w * dif * clamp(dot(s.n, df / sqrt(l2 + .01)) * .75 + .25, 0., 1.) / (.5 + l2 * .55 + l2 * l2 * .035) * mix(oc, 1., .3); }
  vec3 total = indirecta + fu + dir + s.emite; float la = dot(indirecta + fu * .5, vec3(.33)), lt = dot(total, vec3(.33)); amb = clamp(la / max(lt, 1e-5), 0., 1.); return total;
}
`;
// Unpacks the 16 bytes per vertex written by cpp/malla.h
export const VERTICE = /* glsl */`
in highp uvec4 aV;
struct Vt { vec3 p, n; int mat, cara, giro; float ao, tens, var, borde; };
Vt abre() { Vt v; v.p = vec3(float(int(aV.x << 16u) >> 16), float(int(aV.x) >> 16), float(int(aV.y << 16u) >> 16)); v.mat = int(aV.y >> 16u); v.n = vec3(float(int(aV.z << 24u) >> 24), float(int(aV.z << 16u) >> 24), float(int(aV.z << 8u) >> 24)) / 127.; int c = int(aV.z >> 24u); v.cara = c & 7; v.giro = c >> 3; v.ao = float(aV.w & 255u) / 255.; v.tens = float((aV.w >> 8u) & 255u) / 255.; v.var = float((aV.w >> 16u) & 255u) / 255.; v.borde = float(aV.w >> 24u) / 255.; return v; }
`;
export const GIRAR = /* glsl */`
vec3 qrot(vec4 q, vec3 v) { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
`;
export const PIEZA_V = /* glsl */`
#ifdef PIEZA
in highp uint aC; uniform highp sampler2D uPoses, uPosesA;
#endif
`;

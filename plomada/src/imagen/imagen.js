// The picture, step by step: shadows, scene, occlusion, water, volumetric haze, temporal antialiasing, glow and colour.
import * as THREE from 'three';
import { CABEZA, RUIDO } from './glsl.js';
import { triangulo } from './cielo.js';

const VS = /* glsl */`${CABEZA} out vec2 vU; void main() { vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); vU = p; gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
const PROF = /* glsl */`uniform sampler2D tProf; uniform mat4 uInvP, uInvVP; uniform vec2 uCerca; float lineal(float d) { float z = d * 2. - 1.; return 2. * uCerca.x * uCerca.y / (uCerca.y + uCerca.x - z * (uCerca.y - uCerca.x)); } vec3 vistaDe(vec2 u, float d) { vec4 h = uInvP * vec4(u * 2. - 1., d * 2. - 1., 1.); return h.xyz / h.w; }`;

const AO = /* glsl */`${CABEZA}${RUIDO}${PROF}
uniform float uCuadro; uniform mat4 uProy; out vec4 oC;
void main() {
  vec2 px = 1. / vec2(textureSize(tProf, 0)), vU = (floor(gl_FragCoord.xy) * 2. + .5) * px; float d = textureLod(tProf, vU, 0.).r; if (d >= .99999 || d < .02) { oC = vec4(1.); return; } vec3 p = vistaDe(vU, d);
  vec3 a = vistaDe(vU + vec2(px.x, 0.), textureLod(tProf, vU + vec2(px.x, 0.), 0.).r) - p, b = p - vistaDe(vU - vec2(px.x, 0.), textureLod(tProf, vU - vec2(px.x, 0.), 0.).r), e = vistaDe(vU + vec2(0., px.y), textureLod(tProf, vU + vec2(0., px.y), 0.).r) - p, f = p - vistaDe(vU - vec2(0., px.y), textureLod(tProf, vU - vec2(0., px.y), 0.).r);
  vec3 n = normalize(cross(abs(a.z) < abs(b.z) ? a : b, abs(e.z) < abs(f.z) ? e : f)), v = normalize(-p); float r = 1.1, rp = min(r * uProy[1][1] * .5 / -p.z, .22), ru = ign(gl_FragCoord.xy + uCuadro * 5.588), rj = fract(ru * 7.13 + uCuadro * .618), oc = 0.; float asp = px.y / px.x;
  for (int s = 0; s < 2; s++) {
    float an = (float(s) + ru) * 1.5707963; vec2 dir = vec2(cos(an) / asp, sin(an)); vec3 dv = vec3(cos(an), sin(an), 0.), eje = normalize(cross(dv, v)), pn = n - eje * dot(n, eje); float ln = length(pn) + 1e-4; vec3 tg = cross(v, eje); float cn = clamp(dot(pn, v) / ln, -1., 1.), g = sign(dot(pn, tg)) * acos(cn); vec2 h = vec2(-1.);
    for (int k = 0; k < 2; k++) { float si = k == 0 ? -1. : 1.; float hc = -1.; for (int i = 0; i < 5; i++) { float t = (float(i) + rj) / 5.; t = t * t * rp + px.y * 1.5; vec2 u = vU + dir * si * t; if (u.x < 0. || u.y < 0. || u.x > 1. || u.y > 1.) { break; } vec3 q = vistaDe(u, textureLod(tProf, u, 0.).r) - p; float l = length(q); float c = dot(q / l, v) - smoothstep(r * .5, r * 1.6, l) * 2.; hc = max(hc, c); } h[k] = hc; }
    float h0 = -acos(clamp(h.x, -1., 1.)), h1 = acos(clamp(h.y, -1., 1.)); h0 = g + max(h0 - g, -1.5707963); h1 = g + min(h1 - g, 1.5707963); oc += ln * .25 * (-cos(2. * h0 - g) + cn + 2. * h0 * sin(g) - cos(2. * h1 - g) + cn + 2. * h1 * sin(g));
  }
  oc = clamp(oc * .5, 0., 1.); oC = vec4(pow(oc, 1.35), 0., 0., 1.);
}`;
const COPIA = /* glsl */`${CABEZA}${PROF} uniform sampler2D tColor, tAO; uniform float uAO; in vec2 vU; out vec4 oC;
void main() { vec4 c = textureLod(tColor, vU, 0.); float ao = 1.; if (uAO > 0.) { float z = lineal(textureLod(tProf, vU, 0.).r); vec2 t = vec2(textureSize(tAO, 0)), u = vU * t - .5, f = fract(u); u = (floor(u) + .5) / t; float s = 0., w = 0.; for (int i = 0; i < 4; i++) { vec2 o = vec2(i & 1, i >> 1), q = u + o / t; float k = (o.x > .5 ? f.x : 1. - f.x) * (o.y > .5 ? f.y : 1. - f.y) + .01, dz = abs(lineal(textureLod(tProf, q, 0.).r) - z); k *= exp(-dz * 6. / (1. + z * .1)); s += k * textureLod(tAO, q, 0.).r; w += k; } ao = s / max(w, 1e-4); } oC = vec4(c.rgb * mix(1., ao, c.a), 1.); }`;

const BRUMA = /* glsl */`${CABEZA}
#define SOMBRA_N 1
${RUIDO}__LUZ__${PROF}
uniform sampler2D uRuido, uLut; uniform float uTiempo, uNiebla, uRioNiebla, uHondo, uLluvia; in vec2 vU; out vec4 oC;
float rio(float z) { return 132. + 12. * sin(z * .028 + .8) + 4. * sin(z * .071); }
float densidad(vec3 p) {
  float b = .0004 + .0028 * exp(-max(p.y - 30., 0.) * .085); float n = texture(uRuido, p.xz * .011 + uTiempo * vec2(.0016, .0009) + p.y * .012).r; float d = b * (.55 + .9 * n) * uNiebla;
  float r = abs(p.x - rio(p.z)), m = smoothstep(17., 3., r) * smoothstep(35.5, 26.2, p.y) * step(25.95, p.y) * (1. - uHondo); if (m > 0.) { float q = texture(uRuido, p.xz * .035 + vec2(-.004, .007) * uTiempo - p.y * .03).g; d += m * smoothstep(.28, .8, q) * .075 * uRioNiebla; } return d;
}
void main() {
  vec2 tp = vec2(textureSize(tProf, 0)), vC = (floor(vU * tp) + .5) / tp; float z = textureLod(tProf, vC, 0.).r; vec4 h = uInvVP * vec4(vC * 2. - 1., z * 2. - 1., 1.); vec3 p = h.xyz / h.w, d = p - uCam; float L = z < .02 ? 0. : length(d); d /= max(length(d), 1e-4); float T = 1.; vec3 S = vec3(0.); float ru = ign(gl_FragCoord.xy + uCuadro * 5.588), M = min(L, 95.), c = dot(d, uSolDir), g = .62, fa = (1. - g * g) / (12.566 * pow(1. + g * g - 2. * g * c, 1.5)) + .035, t0 = 0.;
  for (int i = 0; i < PASOS; i++) {
    float f = float(i + 1) / float(PASOS), t1 = M * f * f, t = mix(t0, t1, ru), dt = t1 - t0; t0 = t1; vec3 q = uCam + d * t; float de = densidad(q), so = 0.;
    for (int k = 0; k < 3; k++) { vec4 s = uSomM[k] * vec4(q, 1.); if (max(abs(s.x), abs(s.y)) < .98) { vec3 u = s.xyz * .5 + .5; u.z -= .0006; so = k == 0 ? textureLod(uSom0, u, 0.) : k == 1 ? textureLod(uSom1, u, 0.) : textureLod(uSom2, u, 0.); break; } so = 1.; }
    GI gi = leeGI(q); vec3 l = uSolCol * so * fa + gi.color * .95 + uPiso + uFuegoCol * gi.fuego * .10; if (uHondo > 0. && q.y < 26.) { // under water: light fades with depth and the sun comes down in shafts that the waves open and close
      float ba = 26. - q.y; vec2 w = q.xz + uSolDir.xz / max(uSolDir.y, .25) * ba; float ra = textureLod(uRuido, w * .060 + uTiempo * .011, 0.).g + textureLod(uRuido, w * .052 - uTiempo * .013 + .4, 0.).g; ra = smoothstep(1.0, 1.24, ra);
      de = mix(de, .050, uHondo); l = l * vec3(.028, .175, .180) * exp(-ba * .16) + uSolCol * so * vec3(.010, .050, .046) * (.06 + 2.2 * ra) * exp(-ba * .10); } float a = exp(-de * dt); S += T * (1. - a) * l; T *= a;
  }
  if (L > 95.) { // far away there is no shadow to read: haze by height, tinted by the sky behind it
    float r = min(L, 1400.) - 95., y0 = uCam.y + d.y * 95. - 30., k = .012, tau = .0021 * uNiebla * exp(-max(y0, -20.) * k) * (abs(d.y) > 1e-3 ? (1. - exp(-d.y * r * k)) / (d.y * k) : r); if (z >= 1.) { tau = min(tau, .5) * smoothstep(.22, .0, d.y); } float el = asin(clamp(d.y * .5 + .04, 0., 1.)), az = atan(d.z, d.x); vec3 ci = textureLod(uLut, vec2(az / 6.2831853, sqrt(el / 1.5707963)), 0.).rgb; ci = mix(ci, vec3(.93, .99, 1.06) * dot(ci, vec3(.3, .55, .15)) * .72, uLluvia * .92); float a = exp(-tau); S += T * (1. - a) * (ci * .92 + uSolCol * .012 * pow(max(c, 0.), 8.)); T *= a;
  }
  oC = vec4(S, T);
}`;
// Sixteen neighbours of the half-size fog, weighed by depth: the noise of the march is even in any block of that size and disappears
const FILTRA = /* glsl */`${CABEZA}${PROF}
uniform sampler2D tBruma; uniform float uCuadro; in vec2 vU; out vec4 oC;
void main() { vec2 t = vec2(textureSize(tBruma, 0)); float z = lineal(textureLod(tProf, vU, 0.).r), w = 0., m = mod(uCuadro, 2.); vec4 s = vec4(0.); for (int j = 0; j < 4; j++) { for (int i = 0; i < 4; i++) { vec2 p = vU + (vec2(i, j) - 1. - m) / t; float dz = abs(lineal(textureLod(tProf, p, 0.).r) - z), k = 1. / (.03 + dz / (1. + z * .06)); s += k * textureLod(tBruma, p, 0.); w += k; } } oC = s / w; }`;
const TAA = /* glsl */`${CABEZA}${PROF}
uniform sampler2D tColor, tVel, tAntes, tBruma; uniform mat4 uVPant; uniform float uMezcla; uniform vec2 uTam; in vec2 vU; out vec4 oC;
vec3 ycc(vec3 c) { return vec3(dot(c, vec3(.25, .5, .25)), dot(c, vec3(.5, 0., -.5)), dot(c, vec3(-.25, .5, -.25))); } vec3 rgb(vec3 c) { float t = c.x - c.z; return vec3(t + c.y, c.x + c.z, t - c.y); }
vec3 baja(vec3 c) { return c / (1. + max(c.r, max(c.g, c.b))); } vec3 sube(vec3 c) { return c / max(1. - max(c.r, max(c.g, c.b)), 1e-3); }
vec4 bruma(vec2 u, float z) { vec2 t = vec2(textureSize(tBruma, 0)), q = u * t - .5, f = fract(q); q = (floor(q) + .5) / t; vec4 s = vec4(0.); float w = 0.; for (int i = 0; i < 4; i++) { vec2 o = vec2(i & 1, i >> 1), p = q + o / t; float k = (o.x > .5 ? f.x : 1. - f.x) * (o.y > .5 ? f.y : 1. - f.y) + .002, dz = abs(lineal(textureLod(tProf, p, 0.).r) - z); k *= 1. / (.02 + dz / (1. + z * .06)); s += k * textureLod(tBruma, p, 0.); w += k; } return s / w; }
vec3 lee(vec2 u) { float z = lineal(textureLod(tProf, u, 0.).r); vec4 b = bruma(u, z); return textureLod(tColor, u, 0.).rgb * b.a + b.rgb; }
void main() {
  vec2 px = 1. / uTam; float d = 1.; vec2 cu = vU; for (int i = 0; i < 5; i++) { vec2 o = i == 0 ? vec2(0.) : i == 1 ? vec2(1, 1) : i == 2 ? vec2(-1, 1) : i == 3 ? vec2(1, -1) : vec2(-1, -1); float e = textureLod(tProf, vU + o * px, 0.).r; if (e < d) { d = e; cu = vU + o * px; } }
  vec4 b = bruma(vU, lineal(textureLod(tProf, vU, 0.).r)); vec3 m1 = vec3(0.), m2 = vec3(0.), ce = vec3(0.);
  for (int j = -1; j <= 1; j++) { for (int i = -1; i <= 1; i++) { vec3 c = textureLod(tColor, vU + vec2(i, j) * px, 0.).rgb * b.a + b.rgb; c = ycc(baja(max(c, 0.))); m1 += c; m2 += c * c; if (i == 0 && j == 0) { ce = c; } } } m1 /= 9.; vec3 sg = sqrt(max(m2 / 9. - m1 * m1, 0.));
  vec4 ve = textureLod(tVel, cu, 0.); vec2 v; if (ve.z > .5) { v = ve.xy; } else { vec4 w = uInvVP * vec4(cu * 2. - 1., d * 2. - 1., 1.); w = uVPant * vec4(w.xyz / w.w, 1.); v = cu - (w.xy / w.w * .5 + .5); }
  vec2 u = vU - v; if (uMezcla >= 1. || u.x < 0. || u.y < 0. || u.x > 1. || u.y > 1.) { oC = vec4(sube(rgb(ce)), 1.); return; }
  vec2 sp = u * uTam, t1 = floor(sp - .5) + .5, f = sp - t1, w0 = f * (-.5 + f * (1. - .5 * f)), w1 = 1. + f * f * (-2.5 + 1.5 * f), w2 = f * (.5 + f * (2. - 1.5 * f)), w3 = f * f * (-.5 + .5 * f), w12 = w1 + w2; vec2 p0 = (t1 - 1.) * px, p3 = (t1 + 2.) * px, p12 = (t1 + w2 / w12) * px;
  vec3 hi = textureLod(tAntes, vec2(p12.x, p0.y), 0.).rgb * w12.x * w0.y + textureLod(tAntes, vec2(p0.x, p12.y), 0.).rgb * w0.x * w12.y + textureLod(tAntes, p12, 0.).rgb * w12.x * w12.y + textureLod(tAntes, vec2(p3.x, p12.y), 0.).rgb * w3.x * w12.y + textureLod(tAntes, vec2(p12.x, p3.y), 0.).rgb * w12.x * w3.y; hi /= w12.x * w0.y + w0.x * w12.y + w12.x * w12.y + w3.x * w12.y + w12.x * w3.y;
  vec3 y = ycc(baja(max(hi, 0.))), am = sg * 1.15 + .0015, q = (y - m1) / am; float mx = max(abs(q.x), max(abs(q.y), abs(q.z))); if (mx > 1.) { y = m1 + (y - m1) / mx; } float mv = length(v * uTam), a = clamp(uMezcla + mv * .004 + (ve.z > .5 ? .08 : 0.), 0., .5);
  oC = vec4(sube(rgb(mix(y, ce, a))), 1.);
}`;
const BAJA = /* glsl */`${CABEZA} uniform sampler2D tColor; uniform float uCorte; in vec2 vU; out vec4 oC; void main() { vec2 p = 1. / vec2(textureSize(tColor, 0)); vec3 s = vec3(0.); float w = 0.; for (int i = 0; i < 9; i++) { vec2 o = (vec2(i % 3, i / 3) - 1.) * 1.35; vec3 c = min(textureLod(tColor, vU + o * p, 0.).rgb, vec3(40.)); float k = (i == 4 ? 2. : 1.) / (1. + uCorte * dot(c, vec3(.33))); s += c * k; w += k; } oC = vec4(s / w, 1.); }`;
const SUBE = /* glsl */`${CABEZA} uniform sampler2D tColor, tOtra; uniform float uPeso; in vec2 vU; out vec4 oC; void main() { vec2 p = 1. / vec2(textureSize(tOtra, 0)); vec3 s = vec3(0.); float w = 0.; for (int i = 0; i < 9; i++) { vec2 o = vec2(i % 3, i / 3) - 1.; float k = (2. - abs(o.x)) * (2. - abs(o.y)); s += k * textureLod(tOtra, vU + o * p, 0.).rgb; w += k; } oC = vec4(mix(textureLod(tColor, vU, 0.).rgb, s / w, uPeso), 1.); }`;
const FINAL = /* glsl */`${CABEZA}${RUIDO}
uniform sampler2D tColor, tBrillo; uniform float uExpo, uTiempo, uDano, uAgua, uFrio, uSat, uNegro, uNitidez; uniform vec2 uTam; in vec2 vU; out vec4 oC;
vec3 agx(vec3 c) { // AgX: bright colours lose saturation instead of clipping
  c = mat3(.842479062253094, .0423282422610123, .0423756549057051, .0784335999999992, .878468636469772, .0784336, .0792237451477643, .0791661274605434, .879142973793104) * c; c = clamp((log2(max(c, 1e-10)) + 12.47393) / 16.5, 0., 1.); vec3 x2 = c * c, x4 = x2 * x2; c = 15.5 * x4 * x2 - 40.14 * x4 * c + 31.96 * x4 - 6.868 * x2 * c + .4298 * x2 + .1191 * c - .00232;
  float l = dot(c, vec3(.2126, .7152, .0722)); c = pow(max(c, 0.), vec3(1.48)); c = mix(vec3(dot(c, vec3(.2126, .7152, .0722))), c, uSat); return mat3(1.19687900512017, -.0528968517574562, -.0529716355144438, -.0980208811401368, 1.15190312990417, -.0980434501171241, -.0990297440797205, -.0989611768448433, 1.15107367264116) * c;
}
void main() {
  vec2 u = vU, px = 1. / uTam; if (uAgua > 0.) { u += vec2(sin(vU.y * 22. + uTiempo * 2.), cos(vU.x * 18. + uTiempo * 1.7)) * .0022 * uAgua; }
  vec3 c = texture(tColor, u).rgb; if (uNitidez > 0.) { vec3 a = texture(tColor, u + vec2(px.x, 0.)).rgb, b = texture(tColor, u - vec2(px.x, 0.)).rgb, d = texture(tColor, u + vec2(0., px.y)).rgb, e = texture(tColor, u - vec2(0., px.y)).rgb; vec3 mn = min(c, min(min(a, b), min(d, e))), mx = max(c, max(max(a, b), max(d, e))); vec3 k = sqrt(clamp(min(mn, 1. / (mx + 1e-3)) / (mx + 1e-3), 0., 1.)) * -uNitidez; c = max((c + (a + b + d + e) * k) / (1. + 4. * k), 0.); }
  c = mix(c, texture(tBrillo, u).rgb, .055); c *= uExpo; if (uAgua > 0.) { c = mix(c, vec3(.02, .10, .11) * (dot(c, vec3(.4)) + .15), .26 * uAgua) * vec3(.60, .95, .97); }
  float os = dot(c, vec3(.25, .6, .15)); c = mix(c, vec3(os) * vec3(.86, .98, 1.16), uFrio * .62 * (1. - smoothstep(.10, .55, os))); c *= mix(vec3(1.), vec3(.80, .94, 1.22), uFrio); c = agx(c); // in the dark the eye loses colour, not in the light of a torch
  vec2 q = vU - .5; float vi = 1. - dot(q, q) * .42; c *= vi; c = max(c - uNegro, 0.) / (1. - uNegro); c = mix(c, c * vec3(.62, .10, .08) + vec3(.035, 0., 0.) * dot(q, q) * 4., uDano * smoothstep(.05, .5, dot(q, q) * 2.)); c += (h12(gl_FragCoord.xy + fract(uTiempo) * 61.) - .5) / 255.; oC = vec4(clamp(c, 0., 1.), 1.);
}`;

export class Imagen {
  constructor(lienzo, comun, LUZ) {
    this.r = new THREE.WebGLRenderer({ canvas: lienzo, antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false }); const r = this.r; r.autoClear = false; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.shadowMap.enabled = false; r.info.autoReset = false; r.sortObjects = true;
    if (!r.extensions.get('EXT_color_buffer_float') && !r.extensions.get('EXT_color_buffer_half_float')) { throw new Error('Este navegador no puede dibujar con luz de alto rango.'); }
    // The shaders take their flat values from one corner of each triangle. WebGL says the last and Metal the first, so Chrome on a Mac rewrote every index
    // buffer on every draw to make up for it, and kept 2.4 GB of copies for 47 MB of meshes. All corners carry the same value, so the native order will do.
    const orden = r.extensions.get('WEBGL_provoking_vertex'); if (orden) { orden.provokingVertexWEBGL(orden.FIRST_VERTEX_CONVENTION_WEBGL); }
    r.extensions.get('OES_texture_float_linear'); this.comun = comun; this.luzGLSL = LUZ; this.cam = new THREE.Camera(); this.tri = triangulo(); this.plano = new THREE.Mesh(this.tri); this.plano.frustumCulled = false; this.esc = new THREE.Scene(); this.esc.add(this.plano); this.cuadro = 0; this.corte = true; this.VPant = new THREE.Matrix4(); this.VP = new THREE.Matrix4(); this.partes = 1;
    this.sombras = [0, 1, 2].map(() => ({ rt: null, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), m: new THREE.Matrix4(), hecho: -99 }));
    this.post = { tProf: { value: null }, tColor: { value: null }, tAO: { value: null }, tVel: { value: null }, tAntes: { value: null }, tBruma: { value: null }, tOtra: { value: null }, tBrillo: { value: null }, uInvP: { value: new THREE.Matrix4() }, uProy: { value: new THREE.Matrix4() }, uCerca: { value: new THREE.Vector2() }, uAO: { value: 1 }, uMezcla: { value: 0.1 }, uHondo: { value: 0 }, uTam: { value: new THREE.Vector2() }, uCorte: { value: 1 }, uPeso: { value: 0.6 }, uExpo: { value: 1 }, uDano: { value: 0 }, uAgua: { value: 0 }, uFrio: { value: 0 }, uSat: { value: 1.30 }, uNegro: { value: 0.012 }, uNitidez: { value: 0.09 }, uNiebla: { value: 1 }, uRioNiebla: { value: 1 } };
    const m = (fs, defines = {}) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: fs, uniforms: { ...comun, ...this.post }, defines, depthTest: false, depthWrite: false });
    this.m = { ao: m(AO), copia: m(COPIA), taa: m(TAA), filtra: m(FILTRA), baja: m(BAJA), sube: m(SUBE), final: m(FINAL), ver: m(`${CABEZA} uniform sampler2D tColor; uniform float uExpo; in vec2 vU; out vec4 oC; void main() { oC = vec4(sqrt(max(texture(tColor, vU).rgb * uExpo, 0.)), 1.); }`) }; this.haceBruma = (n) => m(BRUMA.replace('__LUZ__', LUZ), { PASOS: n });
  }
  calidad(c) { // sizes are set by the quality level; called again whenever it changes
    this.c = c; this.m.bruma?.dispose(); this.m.bruma = this.haceBruma(c.bruma);
    for (const s of this.sombras) { if (s.rt?.width !== c.sombras) { s.rt?.dispose(); const t = new THREE.DepthTexture(c.sombras, c.sombras, THREE.UnsignedIntType); t.compareFunction = THREE.LessEqualCompare; t.minFilter = t.magFilter = THREE.LinearFilter; s.rt = new THREE.WebGLRenderTarget(c.sombras, c.sombras, { depthTexture: t, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, format: THREE.RedFormat, type: THREE.UnsignedByteType }); s.hecho = -99; } }
    this.sombras.forEach((s, i) => { this.comun[`uSom${i}`].value = s.rt.depthTexture; }); this.tamano(this.w ?? 16, this.h ?? 9, true);
  }
  tamano(w, h, fuerza) {
    w = Math.max(16, Math.round(w)); h = Math.max(16, Math.round(h)); if (!fuerza && w === this.w && h === this.h) { return; } this.w = w; this.h = h; this.r.setPixelRatio(1); this.r.setSize(w, h, false);
    for (const t of [this.escena, this.lista, this.ao, this.bruma, this.bruma2, ...(this.hist ?? []), ...(this.brillo ?? []), ...(this.brillo2 ?? [])]) { t?.depthTexture?.dispose(); t?.dispose(); }
    const H = THREE.HalfFloatType, d = new THREE.DepthTexture(w, h, THREE.FloatType); d.minFilter = d.magFilter = THREE.NearestFilter; const o = { type: H, depthBuffer: false, generateMipmaps: false }; this.escena = new THREE.WebGLRenderTarget(w, h, { type: H, count: 2, depthTexture: d, generateMipmaps: false }); this.escena.textures[1].minFilter = this.escena.textures[1].magFilter = THREE.NearestFilter; this.lista = new THREE.WebGLRenderTarget(w, h, { ...o, depthBuffer: true });
    const w2 = Math.ceil(w / 2), h2 = Math.ceil(h / 2); this.ao = new THREE.WebGLRenderTarget(w2, h2, { depthBuffer: false, type: THREE.UnsignedByteType, format: THREE.RedFormat }); const db = this.c.brumaMitad ? 3 : 2; this.bruma = new THREE.WebGLRenderTarget(Math.ceil(w / db), Math.ceil(h / db), o); this.bruma2 = new THREE.WebGLRenderTarget(this.bruma.width, this.bruma.height, o); this.hist = [0, 1].map(() => new THREE.WebGLRenderTarget(w, h, o)); this.brillo = []; this.brillo2 = []; let a = w2, b = h2; for (let i = 0; i < 6 && a > 8 && b > 8; i++) { this.brillo.push(new THREE.WebGLRenderTarget(a, b, o)); this.brillo2.push(new THREE.WebGLRenderTarget(a, b, o)); a = a >> 1; b = b >> 1; } this.corte = true;
  }
  pase(mat, destino) { this.plano.material = mat; this.r.setRenderTarget(destino); this.r.render(this.esc, this.cam); }

  // Three boxes of growing size around the camera. The far ones are refreshed less often
  sombrear(escena, cam, sol, forzar) {
    const r = this.r, R = [11, 34, 112], cada = this.c.cadaSombra, f = new THREE.Vector3(); cam.getWorldDirection(f); f.y *= 0.4; f.normalize();
    this.sombras.forEach((s, i) => {
      if (!forzar && this.cuadro - s.hecho < cada[i]) { return; } s.hecho = this.cuadro; const t = R[i], c = s.cam, px = 2 * t / this.c.sombras, p = cam.position.clone().addScaledVector(f, t * 0.72); if (i === 2) { p.lerp(new THREE.Vector3(104, 34, 104), 0.25); } const arriba = Math.abs(sol.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), base = new THREE.Matrix4().lookAt(new THREE.Vector3(), sol.clone().negate(), arriba), inv = base.clone().invert();
      p.applyMatrix4(inv); p.x = Math.round(p.x / px) * px; p.y = Math.round(p.y / px) * px; p.applyMatrix4(base); // whole texels: the edge of a shadow does not swim when walking
      const lejos = 90 + t; c.left = -t; c.right = t; c.top = t; c.bottom = -t; c.near = 0; c.far = lejos * 2; c.position.copy(p).addScaledVector(sol, lejos); c.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(sol, new THREE.Vector3(), arriba)); c.updateMatrixWorld(true); c.updateProjectionMatrix(); s.m.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); this.comun.uSomM.value[i].copy(s.m); this.comun.uSomT.value.setComponent(i, px); escena.userData.cascada = i; escena.userData.antes?.(i, p, t); r.setRenderTarget(s.rt); r.clear(true, true, false); r.render(escena, c);
    });
  }
  pintar({ escena, agua, manos, sombra, cam, sol, dt, forzar }) {
    const r = this.r, q = this.post, k = this.comun, c = this.c; r.info.reset(); this.cuadro++; cam.updateMatrixWorld(true); this.VP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); if (this.corte) { this.VPant.copy(this.VP); }
    const hal = (i, b) => { let f = 1, s = 0; while (i > 0) { f /= b; s += f * (i % b); i = Math.floor(i / b); } return s; }, n = this.cuadro % 8 + 1; k.uJit.value.set((hal(n, 2) - 0.5) * 2 / this.w, (hal(n, 3) - 0.5) * 2 / this.h); if (this.sinJitter) { k.uJit.value.set(0, 0); } k.uCuadro.value = this.cuadro % 64; k.uCam.value.copy(cam.position); k.uVPant.value.copy(this.VPant); k.uVP.value.copy(this.VP); k.uInvVP.value.copy(this.VP).invert(); q.uInvP.value.copy(cam.projectionMatrixInverse); q.uProy.value.copy(cam.projectionMatrix); q.uCerca.value.set(cam.near, cam.far); q.uTam.value.set(this.w, this.h);
    this.sombrear(sombra, cam, sol, forzar || this.corte);
    r.setRenderTarget(this.escena); r.clear(true, true, false); r.render(escena, cam); if (manos) { r.render(manos, cam); }
    q.tProf.value = this.escena.depthTexture; q.uAO.value = c.ao ? 1 : 0; if (c.ao) { this.pase(this.m.ao, this.ao); q.tAO.value = this.ao.texture; }
    q.tColor.value = this.escena.textures[0]; this.pase(this.m.copia, this.lista); r.setRenderTarget(this.lista); r.clearDepth();
    if (agua) { k.tFondo.value = this.escena.textures[0]; k.tFondoProf.value = this.escena.depthTexture; r.render(agua, cam); }
    this.pase(this.m.bruma, this.bruma); q.tBruma.value = this.bruma.texture; this.pase(this.m.filtra, this.bruma2); q.tBruma.value = this.bruma2.texture; q.tColor.value = this.lista.texture; q.tVel.value = this.escena.textures[1]; const h0 = this.hist[this.cuadro & 1], h1 = this.hist[(this.cuadro + 1) & 1]; q.tAntes.value = h1.texture; q.uMezcla.value = this.corte ? 1 : 0.085; this.pase(this.m.taa, h0);
    let e = h0.texture; this.brillo.forEach((b, i) => { q.tColor.value = e; q.uCorte.value = i ? 0 : 1; this.pase(this.m.baja, b); e = b.texture; }); for (let i = this.brillo.length - 2; i >= 0; i--) { q.tColor.value = this.brillo[i].texture; q.tOtra.value = e; q.uPeso.value = 0.62; this.pase(this.m.sube, this.brillo2[i]); e = this.brillo2[i].texture; }
    q.tColor.value = h0.texture; q.tBrillo.value = e; if (this.ver) { q.tColor.value = this.ver(this); this.pase(this.m.ver, null); } else { this.pase(this.m.final, null); } this.VPant.copy(this.VP); this.corte = false;
  }
}

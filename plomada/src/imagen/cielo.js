// Sun, moon, atmosphere and clouds. The same scattering sum gives the sky on screen and the colours that feed the indirect light.
import * as THREE from 'three';
import { CABEZA, RUIDO } from './glsl.js';

const RT = 6371, RA = 6431, BR = [0.0058, 0.0135, 0.0331], BM = 0.0045, BO = [0.00065, 0.00188, 0.000085], HR = 8, HM = 1.2, LUZ_SOL = 21;
const corta = (y0, mu, R) => { const b = y0 * mu, c = y0 * y0 - R * R, d = b * b - c; return d < 0 ? -1 : -b + Math.sqrt(d); };
const ozono = (h) => Math.max(0, 1 - Math.abs(h - 25) / 15); // it takes the green out of the long light of dusk; without it the evening sky turns olive
function hondura(h, mu) { const r0 = RT + h, L = corta(r0, mu, RA); let a = 0, b = 0, o = 0; if (mu < 0 && corta(r0, mu, RT) > 0 && r0 * r0 * (1 - mu * mu) < RT * RT) { return [1e6, 1e6, 0]; } const n = 10, d = L / n; for (let i = 0; i < n; i++) { const t = (i + 0.5) * d, r = Math.sqrt(r0 * r0 + t * t + 2 * r0 * t * mu) - RT; a += Math.exp(-r / HR) * d; b += Math.exp(-r / HM) * d; o += ozono(r) * d; } return [a, b, o]; }
const paso = (h, mu) => { const [a, b, o] = hondura(h, mu); return BR.map((k, i) => Math.exp(-(k * a + BM * 1.1 * b + BO[i] * o))); };
export function cieloHacia(dir, sol) { // radiance of the clear sky in one direction
  const mu = Math.max(dir.y, 0.015), r0 = RT + 0.5, L = corta(r0, mu, RA), n = 14, c = dir.x * sol.x + dir.y * sol.y + dir.z * sol.z, fr = 0.0597 * (1 + c * c), g = 0.76, fm = 0.119 * ((1 - g * g) * (1 + c * c)) / ((2 + g * g) * Math.pow(1 + g * g - 2 * g * c, 1.5)), out = [0, 0, 0]; let oa = 0, ob = 0, oo = 0;
  for (let i = 0; i < n; i++) { const t0 = L * (i / n) ** 2, t1 = L * ((i + 1) / n) ** 2, d = t1 - t0, t = (t0 + t1) / 2, r = Math.sqrt(r0 * r0 + t * t + 2 * r0 * t * mu), h = r - RT, a = Math.exp(-h / HR) * d, b = Math.exp(-h / HM) * d, oz = ozono(h) * d; oa += a / 2; ob += b / 2; oo += oz / 2; const ms = (r0 * sol.y + t * c) / r, [sa, sb, so] = hondura(h, ms); for (let k = 0; k < 3; k++) { out[k] += Math.exp(-(BR[k] * (oa + sa) + BM * 1.1 * (ob + sb) + BO[k] * (oo + so))) * (BR[k] * a * fr + BM * b * fm); } oa += a / 2; ob += b / 2; oo += oz / 2; }
  return out.map((v, k) => v * LUZ_SOL + [0.0010, 0.0016, 0.0034][k] * LUZ_SOL * 0.22);
}
// d: 0 sunrise, 1 sunset. Below the horizon the moon takes over as the main light
export function astros(hora) {
  const DIA = 0.62, dia = hora < DIA, a = dia ? hora / DIA * Math.PI : Math.PI + (hora - DIA) / (1 - DIA) * Math.PI, sol = new THREE.Vector3(Math.cos(a), Math.sin(a) * 0.72, 0.30 + 0.34 * Math.abs(Math.sin(a))).normalize(); const n = dia ? 0 : (hora - DIA) / (1 - DIA), b = Math.PI * (0.12 + 0.76 * n), luna = new THREE.Vector3(Math.cos(b) * 0.8, Math.sin(b) * 0.85 + 0.1, 0.42).normalize();
  const t = paso(0.5, Math.max(sol.y, -0.02)), baja = THREE.MathUtils.smoothstep(sol.y, -0.03, 0.06), solCol = t.map((v) => v * LUZ_SOL * 0.62 * baja), lun = THREE.MathUtils.smoothstep(-sol.y, 0.02, 0.16) * THREE.MathUtils.smoothstep(luna.y, 0.05, 0.2), lunaCol = [0.30, 0.45, 0.82].map((v) => v * 2.9 * lun);
  const esDia = baja > 0.001, dir = esDia ? sol : luna; return { sol, luna, dir, color: esDia ? solCol : lunaCol, noche: THREE.MathUtils.smoothstep(-sol.y, -0.03, 0.15), lunaCol };
}

const FS = /* glsl */`${CABEZA}
${RUIDO}
#define PI 3.14159265
uniform vec3 uSol, uLuna; uniform float uNubes, uTiempo, uNoche; uniform mat4 uInvVP; uniform vec3 uCam, uNubeSol, uNubeAmb; uniform float uLluvia, uCuadro; uniform sampler2D uRuido, uLut; in vec2 vU; layout(location = 0) out vec4 oC;
#ifndef LUT
layout(location = 1) out vec4 oVel;
#endif
const vec3 BR = vec3(.0058, .0135, .0331); const vec3 BO = vec3(.00065, .00188, .000085); const float BM = .0045, RT = 6371., RA = 6431.;
#ifdef LUT
float corta(float y0, float mu, float R) { float b = y0 * mu, d = b * b - y0 * y0 + R * R; return d < 0. ? -1. : -b + sqrt(d); }
vec3 capas(float r) { return vec3(exp(-r / vec2(8., 1.2)), max(0., 1. - abs(r - 25.) / 15.)); }
vec3 hondura(float h, float mu) { float r0 = RT + h; if (mu < 0. && r0 * r0 * (1. - mu * mu) < RT * RT) { return vec3(1e6, 1e6, 0.); } float L = corta(r0, mu, RA), d = L / 8.; vec3 s = vec3(0.); for (int i = 0; i < 8; i++) { float t = (float(i) + .5) * d, r = sqrt(r0 * r0 + t * t + 2. * r0 * t * mu) - RT; s += capas(r) * d; } return s; }
void main() {
  float el = vU.y * vU.y * PI * .5, az = vU.x * 2. * PI; vec3 d = vec3(cos(az) * cos(el), max(sin(el), .004), sin(az) * cos(el)); float mu = d.y, r0 = RT + .5, L = corta(r0, mu, RA), c = dot(d, uSol), fr = .0597 * (1. + c * c), g = .76, fm = .119 * ((1. - g * g) * (1. + c * c)) / ((2. + g * g) * pow(1. + g * g - 2. * g * c, 1.5)); vec3 o = vec3(0.); vec3 op = vec3(0.);
  for (int i = 0; i < 20; i++) { float t0 = L * pow(float(i) / 20., 2.), t1 = L * pow(float(i + 1) / 20., 2.), e = t1 - t0, t = (t0 + t1) * .5, r = sqrt(r0 * r0 + t * t + 2. * r0 * t * mu), h = r - RT; vec3 a = capas(h) * e; op += a * .5; vec3 s = hondura(h, (r0 * uSol.y + t * c) / r); o += exp(-(BR * (op.x + s.x) + BM * 1.1 * (op.y + s.y) + BO * (op.z + s.z))) * (BR * a.x * fr + BM * a.y * fm); op += a * .5; }
  oC = vec4(o * 21. + vec3(.0010, .0016, .0034) * 21. * .22, 1.);
}
#else
vec3 lut(vec3 d) { float el = asin(clamp(d.y, 0., 1.)), az = atan(d.z, d.x); return texture(uLut, vec2(az / 6.2831853, sqrt(el / (PI * .5)))).rgb; }
float nube(vec2 p) { float a = texture(uRuido, p * .55).b, b = texture(uRuido, p * 2.1 + .3).g, c = texture(uRuido, p * 7.3).r; return a * .62 + b * .27 + c * .11; }
float cumulo(vec2 p, float t, float k) { // round heaps: the folds of a noise bent over itself point inwards, the way cauliflower does
  float g = texture(uRuido, p * .55).b * .64 + texture(uRuido, p * 2.1 + .3).g * .36, f = g - k - .34 * t * t * t - .12 * smoothstep(.12, .0, t); if (f < -.13) { return 0.; }
  f += (abs(texture(uRuido, p * 5.1 + vec2(t * .43, -t * .37)).r * 2. - 1.) - .30) * .20 * NUBE_D + (abs(texture(uRuido, p * 13. - vec2(t * .9, t * .6)).g * 2. - 1.) - .30) * .11 * NUBE_D + (texture(uRuido, p * 37. + t * 1.3).b - .5) * .05 * NUBE_D; return clamp(f * NUBE_F, 0., 1.);
}
void main() {
  vec4 h = uInvVP * vec4(vU * 2. - 1., 1., 1.); vec3 d = normalize(h.xyz / h.w - uCam), c = lut(d); float s = dot(d, uSol);
  c += vec3(1., .86, .62) * smoothstep(.99955, .9998, s) * 60. * smoothstep(-.02, .03, d.y) * smoothstep(-.05, .02, uSol.y);
  if (uNoche > .01 && d.y > 0.) { // stars and moon
    vec3 q = d * 92., ip = floor(q); vec3 r = h33(ip); float st = smoothstep(.17, .03, length(fract(q) - .3 - .4 * r)) * step(.955, r.x) * (.4 + r.y * 1.6) * (.75 + .25 * sin(uTiempo * 3. + r.z * 40.)); c += mix(vec3(1., .86, .70), vec3(.76, .88, 1.), r.z) * st * st * .95 * uNoche * smoothstep(.0, .25, d.y); float via = texture(uRuido, vec2(d.x + d.z * .4, d.y) * .5).r * exp(-pow(dot(d, normalize(vec3(.6, .35, -.7))) * 3.2, 2.)); c += vec3(.020, .024, .038) * via * uNoche;
    float m = dot(d, uLuna); vec3 ej = normalize(cross(uLuna, vec3(0, 1, 0))), ar = cross(ej, uLuna); vec2 e = vec2(dot(d, ej), dot(d, ar)) / .032; float l = length(e); if (m > 0. && l < 1.) { float z = sqrt(1. - l * l), cr = texture(uRuido, e * .16 + .4).r * .6 + texture(uRuido, e * .5).g * .4; c += vec3(.95, .97, 1.) * (.25 + .75 * smoothstep(-.1, .7, dot(vec3(e, z), normalize(vec3(-.35, .25, .8))))) * (.45 + .75 * cr) * 1.1 * uNoche * smoothstep(1., .94, l); } c += vec3(.10, .14, .22) * pow(max(m, 0.), 220.) * .5 * uNoche;
  }
  if (d.y > .012) { // cumulus: a slab of air walked from below, denser where the coverage is high and narrower towards the top
    float hz = d.y + .075, k = mix(.57, .34, uNubes), T = 1., gr = .20, ru = ign(gl_FragCoord.xy + uCuadro * 5.588); vec3 L = vec3(0.), ls = normalize(vec3(uSol.x, max(uSol.y, .12), uSol.z)); vec2 dir = d.xz / hz * .085, vi = vec2(uTiempo * .00045, uTiempo * .00012);
    float hg = .55 * pow(max(s, 0.), 5.) + .28;
    for (int i = 0; i < NUBE_N; i++) {
      float t = (float(i) + ru) / float(NUBE_N), n = cumulo(dir * (1. + gr * t) + vi, t, k); if (n <= 0.) { continue; }
      vec2 e = ls.xz * .010; float so = 0.; for (int j = 1; j <= 3; j++) { float tj = t + ls.y * .30 * float(j); if (tj < 1.) { so += cumulo(dir * (1. + gr * t) + vi + e * float(j), tj, k); } }
      float a = 1. - exp(-n * 26. / float(NUBE_N)), luz = exp(-so * 1.15) * .76 + exp(-so * .32) * .24, polvo = 1. - .45 * exp(-n * 5.); vec3 cn = uNubeAmb * mix(.36, .62, sqrt(t)) + uNubeSol * luz * polvo * (.50 + 1.5 * hg * (1. - .6 * a)); L += T * a * cn; T *= 1. - a; if (T < .02) { break; }
    }
    float le = smoothstep(.012, .11, d.y); c = mix(c, c * T + L, le);
  }
  c = mix(c, lut(vec3(d.x, .01, d.z)) * vec3(.80, .86, .92), smoothstep(.0, -.05, d.y)); if (uLluvia > 0.) { float y = dot(c, vec3(.2126, .7152, .0722)); c = mix(c, vec3(.86, .95, 1.08) * mix(min(y, 1.4), dot(lut(vec3(d.x, max(d.y, .15), d.z)), vec3(.30, .60, .15)) * 1.7, .62) * mix(.34, .55, smoothstep(.5, 0., d.y)), uLluvia * .92); } oC = vec4(c, 0.); oVel = vec4(0., 0., 0., 1.);
}
#endif`;
const VS = /* glsl */`${CABEZA} out vec2 vU; void main() { vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); vU = p; gl_Position = vec4(p * 2. - 1., PROF, 1.); }`;
export const triangulo = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); g.setDrawRange(0, 3); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9); return g; };

export function crearCielo(comun, pasos = 14) {
  const u = { uSol: { value: new THREE.Vector3() }, uLuna: { value: new THREE.Vector3() }, uNubes: { value: 0.4 }, uNubeSol: { value: new THREE.Vector3() }, uNubeAmb: { value: new THREE.Vector3() }, uLut: { value: null }, uTiempo: comun.uTiempo, uCam: comun.uCam, uRuido: comun.uRuido, uNoche: comun.uNoche, uLluvia: comun.uLluvia, uCuadro: comun.uCuadro, uInvVP: comun.uInvVP };
  const lut = new THREE.WebGLRenderTarget(192, 96, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping }), tri = triangulo();
  const mat = (d, extra) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: FS, uniforms: u, defines: d, ...extra });
  const mLut = new THREE.Mesh(tri, mat({ LUT: 1, PROF: '0.' }, { depthTest: false, depthWrite: false })), malla = new THREE.Mesh(tri, mat({ PROF: '1.', NUBE_N: pasos, NUBE_F: '13.', NUBE_D: '1.' }, { depthWrite: false, depthFunc: THREE.LessEqualDepth })), esc = new THREE.Scene(), cam = new THREE.Camera(); esc.add(mLut); malla.frustumCulled = mLut.frustumCulled = false; malla.renderOrder = 50; const previo = new THREE.Vector3(9, 9, 9);
  return {
    malla, uniformes: u, lut: lut.texture, estado: null,
    calidad(n) { const m = malla.material; if (m.defines.NUBE_N !== n) { m.defines.NUBE_N = n; m.needsUpdate = true; } },
    // returns the colours the light worker needs
    poner(renderer, hora, nubes) {
      const a = astros(hora); u.uSol.value.copy(a.sol); u.uLuna.value.copy(a.luna); u.uNubes.value = nubes; this.estado = a;
      if (previo.distanceTo(a.sol) > 0.004) { previo.copy(a.sol); u.uLut.value = null; const r = renderer.getRenderTarget(); renderer.setRenderTarget(lut); renderer.render(esc, cam); renderer.setRenderTarget(r); const c = cieloHacia({ x: 0, y: 1, z: 0 }, a.sol), h = [0, 1, 2, 3].map((i) => cieloHacia({ x: Math.cos(i * 1.57 + 0.5) * 0.98, y: 0.17, z: Math.sin(i * 1.57 + 0.5) * 0.98 }, a.sol)); this.cenit = c; this.horizonte = [0, 1, 2].map((k) => h.reduce((s, v) => s + v[k] / 4, 0)); }
      u.uLut.value = lut.texture; const tapa = 1 - 0.35 * nubes; this.solar = a.color.map((v) => v * tapa); u.uNubeSol.value.fromArray(a.color).multiplyScalar(0.42); u.uNubeAmb.value.set(...this.horizonte.map((v, k) => v * 0.55 + this.cenit[k] * 0.45)); if (a.noche > 0.5) { u.uNubeSol.value.multiplyScalar(0.25); } return a;
    },
  };
}

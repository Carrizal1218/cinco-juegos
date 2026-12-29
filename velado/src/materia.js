// The one surface of the game. Everything solid uses this shader, in three flavours: PLANO (walls and floors, light in a
// picture), SOLIDO (furniture, light in its corners) and MOVIL (people, doors and things that move, light from probes).
// On top of the stored light it adds what is alive: moonlight with shadows, the flash, up to three small lamps and the
// soft shadow that bodies leave on what they touch.
import * as THREE from 'three';

export const ESFERAS = 14, PUNTOS = 3;
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), un = (value) => ({value});
// shared by every material: changing one of these changes the whole house
export const U = {
  tColor: un(null),
  tRel: un(null),
  tL0: un(null),
  tL1: un(null),
  tL2: un(null),
  tD0: un(null),
  tD1: un(null),
  tD2: un(null),
  tAO: un(null),
  uLunaDir: un(v3(0, -1, 0)),
  uLunaCol: un(v3()),
  uLunaM: un(new THREE.Matrix4()),
  tLunaE: un(null),
  tLunaD: un(null),
  uLunaPx: un(1 / 2048),
  uFlashPos: un(v3()),
  uFlashDir: un(v3(0, 0, -1)),
  uFlashCol: un(v3()),
  uFlashM: un(new THREE.Matrix4()),
  tFlash: un(null),
  uFlashPx: un(1 / 2048),
  uRebP: un(v3()),
  uRebC: un(v3()),
  uAyuda: un(v3(0.030, 0.038, 0.052)),
  uNoche: un(v3(0.0335, 0.0405, 0.0510)),
  uReflejo: un(1),  // the pictures of the rooms were taken with every light at its best: in the dark their reflections go down too
  uPunto: un(Array.from({length: PUNTOS}, () => new THREE.Vector4())),
  uPuntoC: un(Array.from({length: PUNTOS}, () => v3())),
  uEsf: un(Array.from({length: ESFERAS}, () => new THREE.Vector4())),
  uNEsf: un(0),
  uFoto: un(0),
  uPlata: un(1.1),
  uT: un(0),
  uRayo: un(0),
};
const COMUN = /* glsl */ `
precision highp float; precision highp sampler2DArray; precision highp sampler2D; precision highp samplerCube;`;

// the moving sheet of telas.js: how far each place of a skirt is from its resting shape, and how much it has turned
const TELA = /* glsl */ `
#ifdef FALDA
uniform highp sampler2D tTela; uniform vec4 uTela; in float aTela;
void tela(vec3 p, out vec3 lejos, out vec4 giro) {
  float n = uTela.z, m = uTela.w; vec2 g = vec2(atan(p.x, p.z + 0.01) / 6.2831853 * n + n, clamp((uTela.x - p.y) / (uTela.x - uTela.y), 0.0, 1.0) * (m - 1.0));
  vec2 c = floor(g + 0.5), f = g - c; vec3 wx = vec3(0.5 * (0.5 - f.x) * (0.5 - f.x), 0.75 - f.x * f.x, 0.5 * (0.5 + f.x) * (0.5 + f.x)), wy = vec3(0.5 * (0.5 - f.y) * (0.5 - f.y), 0.75 - f.y * f.y, 0.5 * (0.5 + f.y) * (0.5 + f.y));
  lejos = vec3(0.0); giro = vec4(0.0);
  for (int j = 0; j < 3; j++) { for (int i = 0; i < 3; i++) {
    ivec2 q = ivec2(int(mod(c.x + float(i) - 1.0, n)), int(clamp(c.y + float(j) - 1.0, 0.0, m - 1.0))); float w = wx[i] * wy[j];
    lejos += w * texelFetch(tTela, q, 0).xyz; giro += w * texelFetch(tTela, q + ivec2(0, int(m)), 0);
  } }
  float k = min(1.0, aTela / max(0.02, smoothstep(uTela.x + 0.015, uTela.x - 0.12, p.y))); lejos *= k; giro = normalize(mix(vec4(0.0, 0.0, 0.0, 1.0), giro, k));
}
vec3 girado(vec3 v, vec4 q) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
#endif`;

const VERTICE = /* glsl */ `${COMUN}
#include <common>
#include <skinning_pars_vertex>
${TELA}
uniform vec3 uCajaO, uCajaT;
in vec2 aNor; in vec4 aMat, aTin; in vec2 aUv;
out vec3 vP, vN, vR, vRN; out vec2 vUv; flat out vec4 vMat; out vec4 vTin;
#ifdef PLANO
  in vec2 aLuz; out vec2 vLuz;
#endif
#ifdef SOLIDO
  in vec4 aL0, aL1, aL2, aL3; out vec3 vL0, vL1, vL2; out vec3 vD0, vD1, vD2;
  vec3 deLog(vec3 e) { return max(exp2(e * 14.0 - 9.0) - ${2 ** -9}, 0.0); }
#endif
vec3 octa(vec2 e) { vec3 n = vec3(e.x, 1.0 - abs(e.x) - abs(e.y), e.y); if (n.y < 0.0) { n.xz = (1.0 - abs(n.zx)) * vec2(n.x >= 0.0 ? 1.0 : -1.0, n.z >= 0.0 ? 1.0 : -1.0); } return normalize(n); }
void main() {
  vec3 p = position * uCajaT + uCajaO; vec3 n = octa(aNor);
  vR = p; vRN = n;
  vec3 objectNormal = n, transformed = p;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  vec4 w = modelMatrix * vec4(transformed, 1.0); vN = normalize(mat3(modelMatrix) * objectNormal);
  #ifdef FALDA
    if (uTela.w > 0.0 && aTela > 0.0) { vec3 lejos; vec4 giro; tela(p, lejos, giro); w.xyz += lejos; vN = girado(vN, giro); }
  #endif
  vP = w.xyz;
  #ifdef ROSTRO
  vUv = aUv;  // one picture for the whole person: 16 bits of place, not 11
  #else
  vUv = aUv / 2048.0;
  #endif
  vMat = aMat; vTin = aTin;
  #ifdef PLANO
    vLuz = aLuz;
  #endif
  #ifdef SOLIDO
    vL0 = deLog(aL0.xyz); vL1 = deLog(vec3(aL0.w, aL1.xy)); vL2 = deLog(vec3(aL1.zw, aL2.x));
    vD0 = octa(aL2.yz * 2.0079 - 1.0079); vD1 = octa(vec2(aL2.w, aL3.x) * 2.0079 - 1.0079); vD2 = octa(aL3.yz * 2.0079 - 1.0079);
  #endif
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

export const SOMBRAS = /* glsl */ `
uniform mat4 uLunaM, uFlashM; uniform sampler2D tLunaE, tLunaD, tFlash; uniform float uLunaPx, uFlashPx; uniform vec3 uLunaDir, uLunaCol, uFlashPos, uFlashDir, uFlashCol;
float hash12(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float compara(sampler2D t, vec2 uv, float z) { return step(z, texture(t, uv).r); }
// four neighbours weighted by distance: a soft edge from a hard map
float suave(sampler2D t, vec2 uv, float z, float px) { vec2 q = uv / px - 0.5, f = fract(q); vec2 b = (floor(q) + 0.5) * px; return mix(mix(compara(t, b, z), compara(t, b + vec2(px, 0.0), z), f.x), mix(compara(t, b + vec2(0.0, px), z), compara(t, b + vec2(px), z), f.x), f.y); }
float sombraLuna(vec3 P, vec3 N, float giro) {
  vec4 q = uLunaM * vec4(P + N * 0.03 - uLunaDir * 0.02, 1.0); vec3 c = q.xyz * 0.5 + 0.5; if (c.x < 0.0 || c.x > 1.0 || c.y < 0.0 || c.y > 1.0) { return 1.0; }
  float s = 0.0, r = 1.6 * uLunaPx; float a = giro * 6.283; mat2 m = mat2(cos(a), sin(a), -sin(a), cos(a));
  #ifdef MOVIL
  // on a coat two steps from the lens a rotated pattern was a handful of glitter: here the same ten points for every pixel. From the outside
  // in: when the outer four agree the pixel is not on an edge, and almost the whole coat costs less than with the five rotated ones
  for (int i = 9; i >= 0; i--) { if (i == 5 && (s < 0.001 || s > 3.999)) { return s * 0.25; } float a = float(i) * 2.4; vec2 o = vec2(cos(a), sin(a)) * sqrt((float(i) + 0.5) / 10.0) * r * 1.35; s += min(suave(tLunaE, c.xy + o, c.z - 0.0006, uLunaPx), suave(tLunaD, c.xy + o, c.z - 0.0016, uLunaPx * 2.0)); }
  return s * 0.1;
  #else
  for (int i = 0; i < 5; i++) { vec2 o = i == 0 ? vec2(0.0) : m * vec2(cos(float(i) * 1.5708), sin(float(i) * 1.5708)) * r; s += min(suave(tLunaE, c.xy + o, c.z - 0.0006, uLunaPx), suave(tLunaD, c.xy + o, c.z - 0.0012, uLunaPx * 2.0)); }
  return s * 0.2;
  #endif
}
float sombraFlash(vec3 P, vec3 N, float giro) {
  vec3 d = P - uFlashPos; float l = length(d); vec4 q = uFlashM * vec4(P + N * (0.012 + 0.006 * l), 1.0); if (q.w <= 0.0) { return 0.0; } vec3 c = q.xyz / q.w * 0.5 + 0.5; if (c.x < 0.0 || c.x > 1.0 || c.y < 0.0 || c.y > 1.0) { return 0.0; }
  float s = 0.0, a = giro * 6.283; mat2 m = mat2(cos(a), sin(a), -sin(a), cos(a)); float r = 1.7 * uFlashPx;
  for (int i = 0; i < 6; i++) { float t = (float(i) + 0.5) / 6.0; vec2 o = m * vec2(cos(float(i) * 2.4), sin(float(i) * 2.4)) * sqrt(t) * r; s += suave(tFlash, c.xy + o, c.z - 0.00012, uFlashPx); }
  return s / 6.0;
}
float conoFlash(vec3 L) { float c = dot(-L, uFlashDir); return smoothstep(0.62, 0.91, c) * (0.62 + 0.38 * smoothstep(0.86, 0.99, c)); }`;

const FRAGMENTO = /* glsl */ `${COMUN}
in vec3 vP, vN, vR, vRN; in vec2 vUv; flat in vec4 vMat; in vec4 vTin; out vec4 sale;
#ifdef FOTO
uniform sampler2D tFoto;
#endif

uniform sampler2DArray tColor, tRel; uniform sampler2D tAO; uniform samplerCube tCubo; uniform vec3 uCuboP, uCuboA, uCuboB, uCapas, uCuboK; uniform float uFoto, uT, uRayo, uReflejo;
uniform vec3 uRebP, uRebC; uniform vec4 uPunto[${PUNTOS}]; uniform vec3 uPuntoC[${PUNTOS}]; uniform vec4 uEsf[${
    ESFERAS}]; uniform int uNEsf;
${SOMBRAS}
#ifdef PLANO
  in vec2 vLuz; uniform sampler2D tL0, tL1, tL2, tD0, tD1, tD2;
#endif
#ifdef SOLIDO
  in vec3 vL0, vL1, vL2, vD0, vD1, vD2;
#endif
#ifdef MOVIL
  uniform vec3 uSH[12]; uniform float uTri; uniform vec4 uExtra; uniform vec3 uBrillo, uAyuda; uniform float uPlata, uQuema, uAguanta, uMoja;
#endif
#ifdef SE_VA
  uniform float uVelo;
#endif
#ifdef ROSTRO
  uniform sampler2D tPielC, tPielR; uniform vec4 uOjo;
#endif
uniform vec3 uNoche;
const float PI = 3.14159265;
#ifdef QUEMA
float ruido3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); float r = 0.0; for (int k = 0; k < 8; k++) { vec3 o = vec3(k & 1, (k >> 1) & 1, k >> 2), w = mix(1.0 - f, f, o); vec3 h = fract((i + o) * vec3(0.1031, 0.1030, 0.0973)); h += dot(h, h.yxz + 33.33); r += w.x * w.y * w.z * fract((h.x + h.y) * h.z); } return r; }
#endif
float ggx(vec3 N, vec3 V, vec3 L, float r) { vec3 H = normalize(V + L); float a = r * r, a2 = a * a, nh = max(dot(N, H), 0.0), nl = max(dot(N, L), 0.0), nv = max(dot(N, V), 0.05), d = nh * nh * (a2 - 1.0) + 1.0, k = (r + 1.0) * (r + 1.0) * 0.125; return min(a2 / (PI * d * d) * 0.25 / ((nl * (1.0 - k) + k) * (nv * (1.0 - k) + k)), 60.0) * nl; }
#ifdef ROSTRO
// Skin: light goes in white and comes out red a few millimetres away. Red sees the broad shape, blue every pore; and past the edge of
// the shadow red still arrives. What is thin (ears, nostrils, fingers) also lets through what hits it from behind
vec3 carne(vec3 N, vec3 Ng, vec3 L, float fina) { vec3 d = vec3(dot(mix(N, Ng, 0.72), L), dot(mix(N, Ng, 0.45), L), dot(mix(N, Ng, 0.25), L)), w = vec3(0.26, 0.10, 0.06); return clamp((d + w) / (1.0 + w), 0.0, 1.0) + vec3(0.55, 0.09, 0.035) * fina * clamp(0.25 - dot(Ng, L), 0.0, 1.0); }
// a strand is a thin cylinder: it shines in a band across the hair, not in a spot
float mechon(vec3 T, vec3 V, vec3 L) { float h = dot(T, normalize(V + L)), s = max(0.0, 1.0 - h * h); s *= s; s *= s; float a = s * s * s * s; return 0.10 * s * s + 0.34 * a * a * a; }
#endif
vec3 fres(vec3 f0, float c) { return f0 + (1.0 - f0) * pow(1.0 - c, 5.0); }
void main() {
  float capa = vMat.x, relf = min(vMat.w, 199.0) / 100.0, metal = vMat.z / 255.0; vec3 Ng = normalize(vN);
  #ifndef PELO
  if (!gl_FrontFacing) { Ng = -Ng; }  // strips of hair have the slope of the head under them, on both sides
  #endif
  #ifdef CAPA_SUELTA
  { vec3 ojo = normalize(cameraPosition - vP); float d = dot(Ng, ojo); if (d < 0.0) { Ng = normalize(Ng - 1.0 * d * ojo + 0.45 * ojo); } }  // a bent cloth cannot look away from who sees it: its edge shone white
  #endif
  vec3 V = normalize(cameraPosition - vP); vec4 rel; vec3 alb, N; vec3 tinte = pow(vTin.rgb, vec3(2.2));
  float dith = hash12(gl_FragCoord.xy), cubre = 1.0;
  #ifdef ROSTRO
  // the packer keeps strips of hair apart from skin: told so, the compiler drops the holes from the skin and the card can skip what is hidden
  #ifdef PELO
  const bool zOjo = false, zPelo = true;
  #else
  const bool zPelo = false; bool zOjo = abs(capa - 1.0) < 0.5;
  #endif
  float fina = metal, cabello = 0.0, peinado = 1.0; metal = 0.0; vec3 hebra = vec3(0.0, 1.0, 0.0);
  #endif
  #ifdef SE_VA
  if (dith < uVelo) { discard; }  // the lens is on her neck: she turns into grain instead of filling the picture
  #endif
  #ifdef MOVIL
  if (uTri > 0.0) {
    // cloth has no seams to unfold: the weave is projected from three sides, in the resting pose
    vec3 w = pow(abs(normalize(vRN)), vec3(4.0)); w /= w.x + w.y + w.z; vec3 q = vR / uTri;
    vec4 a = texture(tRel, vec3(q.zy, capa)), b = texture(tRel, vec3(q.xz, capa)), c = texture(tRel, vec3(q.xy, capa)); rel = a * w.x + b * w.y + c * w.z;
    alb = texture(tColor, vec3(q.zy, capa)).rgb * w.x + texture(tColor, vec3(q.xz, capa)).rgb * w.y + texture(tColor, vec3(q.xy, capa)).rgb * w.z;
    vec3 dp1 = dFdx(vP), dp2 = dFdy(vP); vec3 T = normalize(cross(vec3(0.0, 1.0, 0.0), Ng) + 1e-4), B = cross(Ng, T); vec2 s = (rel.xy * 2.0 - 1.0) * relf; N = normalize(Ng + T * s.x + B * s.y);
  } else
  #endif
  #ifdef ROSTRO
  {
    rel = texture(tPielR, vUv); vec4 pc = texture(tPielC, vUv); alb = pc.rgb; cubre = 1.0; vec2 u = vUv;
    vec3 dp1 = dFdx(vP), dp2 = dFdy(vP); vec2 du1 = dFdx(vUv), du2 = dFdy(vUv); vec3 p2 = cross(dp2, Ng), p1 = cross(Ng, dp1), T = p2 * du1.x + p1 * du2.x, B = p2 * du1.y + p1 * du2.y; float im = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-20)); T *= im; B *= im;
    if (zOjo) {
      // the iris sits behind a lens: it slides against the edge when seen from the side, and only the lens shines
      vec2 e = (vUv - uOjo.xy) / uOjo.z; float r = length(e), en = 1.0 - smoothstep(0.24, 0.33, r); vec3 Vt = vec3(dot(V, T), dot(V, B), max(dot(V, Ng), 0.25));
      vec2 fuera = -Vt.xy / Vt.z * 0.085 * en * (1.0 - r * r * 6.0 * step(r, 0.4)); vec2 q = e + fuera * (1.0 - smoothstep(0.20, 0.30, r)); alb = texture(tPielC, uOjo.xy + q * uOjo.z).rgb;
      N = normalize(Ng + (T * e.x + B * e.y) * (0.95 * en - 0.5 * smoothstep(0.24, 0.30, r) * (1.0 - smoothstep(0.30, 0.40, r)))); rel = vec4(0.5, 0.5, mix(0.22, 0.07, en), 1.0);
    } else {
      vec2 s = rel.xy * 2.0 - 1.0; cabello = capa < 0.5 ? 1.0 - pc.a : zPelo ? 1.0 : 0.0;
      if (capa < 0.5) {
        // from very close the picture runs out of points: a patch of finer skin repeats over it and fades with distance
        vec2 k = fract(vUv * 23.0), m = clamp(k, 0.004, 0.996) * 0.25 + 0.75; float cerca = 1.0 - smoothstep(0.15, 0.55, max(length(dFdx(vUv)), length(dFdy(vUv))) * 23.0 * 40.0);
        if (cerca > 0.0) { s += (textureGrad(tPielR, m, dFdx(vUv) * 5.75, dFdy(vUv) * 5.75).xy * 2.0 - 1.0) * 0.30 * cerca * smoothstep(0.25, 0.36, rel.z); }
      }
      N = normalize(Ng + (T * s.x - B * s.y) * relf * (1.0 - cabello));
      if (cabello > 0.0) { peinado = smoothstep(0.10, 0.95, length(s)); float an = 0.5 * atan(s.y, s.x); hebra = normalize(T * cos(an) + B * sin(an) + Ng * (rel.z - 0.5) * 0.55); }
      #ifdef PELO
      { cubre = pc.a; float w = fwidth(cubre);
        #ifdef CON_MUESTRAS
        cubre = clamp((cubre - 0.42) / max(w, 0.08) + 0.5, 0.0, 1.0); if (cubre < 0.02) { discard; }
        #else
        if (cubre < 0.42) { discard; } cubre = 1.0;
        #endif
      }
      #endif
    }
  }
  #else
  {
    rel = texture(tRel, vec3(vUv, capa)); alb = texture(tColor, vec3(vUv, capa)).rgb;
    vec3 dp1 = dFdx(vP), dp2 = dFdy(vP); vec2 du1 = dFdx(vUv), du2 = dFdy(vUv); vec3 p2 = cross(dp2, Ng), p1 = cross(Ng, dp1), T = p2 * du1.x + p1 * du2.x, B = p2 * du1.y + p1 * du2.y; float im = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-20));
    vec2 s = (rel.xy * 2.0 - 1.0) * relf; N = normalize(Ng + (T * s.x - B * s.y) * im);
  }
  #endif
  #ifdef FOTO
  alb = pow(texture(tFoto, vUv).rgb, vec3(2.2)) * 0.72; rel = vec4(0.5, 0.5, 0.42, 1.0); N = Ng;
  #endif
  #ifdef OCULTO
  // silver that only film can see: drawings lose their black, solids are silver all over
  { float br = dot(alb, vec3(0.333)); if (capa > 31.5 && br < 0.10) { discard; } sale = vec4(vec3(1.0, 0.97, 0.90) * uPlata * (capa > 31.5 ? 0.25 + br : 1.0), 1.0); return; }
  #endif
  alb *= tinte; float rug = clamp(rel.z * vMat.y / 100.0, 0.09, 1.0), ao = rel.w;
  // distant relief turns into roughness, or the varnish would sparkle
  float var = dot(fwidth(N), fwidth(N)); rug = sqrt(min(1.0, rug * rug + min(var * 0.35, 0.3)));
  #ifdef ROSTRO
  if (cabello > 0.5) { rug = 0.55; }
  #endif
  // a bevel thinner than a pixel cannot hold a highlight: at night it drew dotted white lines around every panel
  float fino = 1.0 - 0.88 * smoothstep(0.02, 0.22, var);
  #ifdef PLANO
    float aoG = texture(tAO, vLuz).r;
  #else
    float aoG = vTin.a;
  #endif
  // dirt gathers where things meet
  alb *= mix(vec3(0.55, 0.50, 0.44), vec3(1.0), smoothstep(0.15, 0.75, aoG)); 
  #ifdef MOVIL
  // they came out of old plates: whatever sinks in a face goes to ink, or the flash leaves them without eyes
  if (uAguanta < 0.99) { alb *= (0.30 + 0.70 * alb) * mix(0.10, 1.0, smoothstep(0.30, 0.85, aoG * ao)); }
  #endif
  float base = 0.04;
  #ifdef MOVIL
    // wool and velvet have no varnish: what does not go into the cloth gets lost between its threads
    if (capa > 16.5 && capa < 20.5 && abs(capa - 18.0) > 0.5) { base = mix(0.04, 0.009, smoothstep(0.55, 0.80, rug)); }
  #endif
  vec3 f0 = mix(vec3(base), alb, metal), difC = alb * (1.0 - metal); float nv = max(dot(N, V), 0.02); vec3 F = fres(f0, nv);
  vec3 dif = vec3(0.0), esp = vec3(0.0);
  #ifdef ROSTRO
  float piel = capa < 0.5 ? 1.0 : 0.0; f0 = vec3(zOjo ? 0.034 : zPelo ? 0.05 : 0.029); F = fres(f0, nv);
  piel *= 1.0 - cabello; f0 = mix(f0, 0.03 + alb * 0.55, cabello); F = mix(F, f0, cabello);
  #define DIFUSA(L, nl) (cabello > 0.01 ? mix(carne(N, Ng, L, fina), vec3(clamp((dot(Ng, L) + 0.25) / 1.4, 0.0, 1.0)) * (0.55 + 0.45 * sqrt(max(0.0, 1.0 - dot(hebra, L) * dot(hebra, L)))), cabello) : piel > 0.5 ? carne(N, Ng, L, fina) : vec3(nl))
  #define BRILLO(L, r) (cabello > 0.01 ? mix(0.62 * ggx(N, V, L, r), mechon(hebra, V, L) * peinado * smoothstep(-0.15, 0.35, dot(Ng, L)), cabello) : piel > 0.5 ? 0.62 * ggx(N, V, L, r) + 0.38 * ggx(N, V, L, min(1.0, r * 1.55)) : ggx(N, V, L, r))
  #else
  #define DIFUSA(L, nl) vec3(nl)
  #define BRILLO(L, r) ggx(N, V, L, r)
  #ifdef PLANO
  #define BRUTO 0.45  // nobody hung these lamps: the glass of a picture must not show one as a white disc
  #else
  #define BRUTO 0.0
  #endif
  float piel = step(26.5, capa) * step(capa, 27.5);  // light travels a little under the skin: shadows end in red, not in a cut
  #endif

  // bodies near this point close part of its sky
  float tapa = 1.0; vec3 dom = vec3(0.0);
  vec3 L0, L1, L2, D0, D1, D2; float f0c = 0.65, f1c = 0.65, f2c = 0.65;
  #ifdef PLANO
    L0 = texture(tL0, vLuz).rgb; L1 = texture(tL1, vLuz).rgb; L2 = texture(tL2, vLuz).rgb; D0 = texture(tD0, vLuz).rgb * 2.0079 - 1.0079; D1 = texture(tD1, vLuz).rgb * 2.0079 - 1.0079; D2 = texture(tD2, vLuz).rgb * 2.0079 - 1.0079; f0c = length(D0); f1c = length(D1); f2c = length(D2); D0 /= max(f0c, 0.01); D1 /= max(f1c, 0.01); D2 /= max(f2c, 0.01);
  #endif
  #ifdef SOLIDO
    L0 = vL0; L1 = vL1; L2 = vL2; D0 = normalize(vD0); D1 = normalize(vD1); D2 = normalize(vD2);
  #endif
  #ifdef MOVIL
    D0 = normalize(uSH[1] * 0.3 + uSH[2] * 0.0 + 1e-4); // replaced below
    vec3 g0 = vec3(dot(uSH[1], vec3(0.3, 0.59, 0.11)), dot(uSH[2], vec3(0.3, 0.59, 0.11)), dot(uSH[3], vec3(0.3, 0.59, 0.11))), g1 = vec3(dot(uSH[5], vec3(0.3, 0.59, 0.11)), dot(uSH[6], vec3(0.3, 0.59, 0.11)), dot(uSH[7], vec3(0.3, 0.59, 0.11))), g2 = vec3(dot(uSH[9], vec3(0.3, 0.59, 0.11)), dot(uSH[10], vec3(0.3, 0.59, 0.11)), dot(uSH[11], vec3(0.3, 0.59, 0.11)));
    D0 = normalize(g0 + vec3(0.0, 1e-5, 0.0)); D1 = normalize(g1 + vec3(0.0, 1e-5, 0.0)); D2 = normalize(g2 + vec3(0.0, 1e-5, 0.0));
    const float A = 0.0795775, Bq = 0.159155;
    L0 = max(uSH[0] * A + (uSH[1] * N.x + uSH[2] * N.y + uSH[3] * N.z) * Bq, uSH[0] * 0.012); L1 = max(uSH[4] * A + (uSH[5] * N.x + uSH[6] * N.y + uSH[7] * N.z) * Bq, uSH[4] * 0.012); L2 = max(uSH[8] * A + (uSH[9] * N.x + uSH[10] * N.y + uSH[11] * N.z) * Bq, uSH[8] * 0.012);
    f0c = f1c = f2c = 0.0; // the slope is already in the probes
    float e0 = clamp(length(g0) / max(dot(uSH[0], vec3(0.3, 0.59, 0.11)), 1e-5), 0.0, 1.0), e1 = clamp(length(g1) / max(dot(uSH[4], vec3(0.3, 0.59, 0.11)), 1e-5), 0.0, 1.0), e2 = clamp(length(g2) / max(dot(uSH[8], vec3(0.3, 0.59, 0.11)), 1e-5), 0.0, 1.0);
  #else
    #define e0 f0c
    #define e1 f1c
    #define e2 f2c
  #endif
  L0 *= uCapas.x; L1 *= uCapas.y; L2 *= uCapas.z;
  #ifndef MOVIL
  if (uNEsf > 0) {
    float l0 = dot(L0, vec3(0.33)), l1 = dot(L1, vec3(0.33)), l2 = dot(L2, vec3(0.33)); vec3 Dm = l0 > l1 && l0 > l2 ? D0 : l1 > l2 ? D1 : D2; float amb = 1.0, dire = 1.0;
    for (int i = 0; i < uNEsf; i++) { vec3 q = uEsf[i].xyz - vP; float d2 = dot(q, q), r = uEsf[i].w; if (d2 > r * r * 90.0) { continue; } float d = sqrt(d2); vec3 u = q / d; float s2 = min(r * r / d2, 1.0); amb *= 1.0 - s2 * clamp(dot(Ng, u) * 0.8 + 0.25, 0.0, 1.0) * 0.75; float c = dot(Dm, u), ang = sqrt(max(0.0, 1.0 - s2)); dire *= 1.0 - 0.72 * smoothstep(ang - 0.30, ang + 0.12 * (1.0 - ang) + 0.02, c) * min(1.0, s2 * 12.0) * step(0.0, dot(Ng, u) + 0.1); }
    tapa = amb * dire;
  }
  #endif
  #define CAPA(L, D, f, e) { float g = max(dot(Ng, D), 0.28), h = max(dot(N, D), 0.0); dif += L * mix(1.0, min(h / g, 2.2), f); esp += L * PI * e * F * BRILLO(D, max(rug, 0.28)); }
  CAPA(L0, D0, f0c, e0) CAPA(L1, D1, f1c, e1) CAPA(L2, D2, f2c, e2)
  dif *= tapa * ao; esp *= tapa * ao;
  // reflection of the room, bent so it matches its walls
  { vec3 R = reflect(-V, N); vec3 ia = (uCuboA - vP) / R, ib = (uCuboB - vP) / R, m = max(ia, ib); float t = min(min(m.x, m.y), m.z); vec3 q = vP + R * max(t, 0.0) - uCuboP; vec3 c = textureLod(tCubo, q, rug * 6.0).rgb * (uCuboK.x * uReflejo); vec4 k = rug * vec4(-1.0, -0.0275, -0.572, 0.022) + vec4(1.0, 0.0425, 1.04, -0.04); float a004 = min(k.x * k.x, exp2(-9.28 * nv)) * k.x + k.y; vec2 ab = vec2(-1.04, 1.04) * a004 + k.zw; esp += c * (f0 * ab.x + ab.y) * smoothstep(0.0, 0.6, aoG) * ao * mix(1.0, tapa, 0.7) * fino
    #ifdef ROSTRO
    * (1.0 - 0.72 * cabello)
    #endif
    ; }
  // moonlight that enters by the windows
  if (uLunaCol.b > 0.0) { vec3 L = -uLunaDir; float nl = dot(N, L); if (nl > 0.0 && dot(Ng, L) > 0.0) { float s = sombraLuna(vP, Ng, dith); if (s > 0.0) { vec3 c = uLunaCol * mix(vec3(s), pow(vec3(s), vec3(0.45, 0.85, 1.0)), piel); dif += c * DIFUSA(L, nl) * 0.318; esp += c * F * BRILLO(L, rug) * fino; } } }
  // the flash and what it bounces back
  if (uFlashCol.r > 0.0005) {
    #ifdef MOVIL
      float aguanta = uAguanta;  // a white face two steps from the lamp would lose its eyes
    #else
      const float aguanta = 1.0;
    #endif
    vec3 q = uFlashPos - vP; float d2 = dot(q, q); vec3 L = q * inversesqrt(d2); float nd = dot(N, L), nl = max(nd, 0.0), cono = conoFlash(L);
    if (piel > 0.5) { dif += uFlashCol * vec3(0.10, 0.030, 0.018) * smoothstep(-0.35, 0.15, nd) * smoothstep(0.55, 0.05, nd) * aguanta * cono / (d2 * 1.85 + 2.1); }
    if (nl > 0.0 && cono > 0.0) { float s = sombraFlash(vP, Ng, dith); vec3 c = uFlashCol * (aguanta * 1.1 * cono / (d2 * 1.85 + 2.1)); dif += c * DIFUSA(L, nl) * mix(vec3(s), pow(vec3(s), vec3(0.6, 0.9, 1.0)), piel); esp += c * s * PI * F * BRILLO(L, max(rug, 0.2)); }
    vec3 r = uRebP - vP; float r2 = dot(r, r); dif += uRebC * (0.35 + 0.65 * max(dot(N, r * inversesqrt(r2)), 0.0)) / (r2 * 0.34 + 2.2) * aoG * ao;
  }
  for (int i = 0; i < ${
    PUNTOS}; i++) { if (uPunto[i].w > 0.0) { vec3 q = uPunto[i].xyz - vP; float d2 = dot(q, q), a = clamp(1.0 - d2 / (uPunto[i].w * uPunto[i].w), 0.0, 1.0); if (a > 0.0) { vec3 L = q * inversesqrt(d2); float nd = dot(N, L), nl = max(nd, 0.0); vec3 c = uPuntoC[i] * a * a / (d2 + 0.12); 
    #ifdef ROSTRO
    dif += c * DIFUSA(L, nl) * max(tapa, 0.7); esp += c * PI * F * BRILLO(L, max(rug, 0.12));
    #else
    dif += c * (nl + piel * vec3(0.16, 0.05, 0.03) * smoothstep(-0.4, 0.2, nd) * smoothstep(0.6, 0.1, nd)) * max(tapa, 0.7); esp += c * PI * F * ggx(N, V, L, max(rug, BRUTO));
    #endif
    } } }
  // eyes used to the dark: a breath of sky that only shapes things
  dif += uNoche * (0.62 + 0.38 * N.y + 0.22 * N.x) * aoG * aoG * ao * tapa;
  #ifndef MOVIL
  // painted canvases are dark on dark: on an unlit wall they were black rectangles as tall as a door. Varnish gives back a little of the room
  if (abs(capa - 28.0) < 0.5 || abs(capa - 34.0) < 0.5) { esp += uNoche * 1.25 * pow(alb + 0.003, vec3(0.62)) * aoG; }
  #endif
  #ifdef MOVIL
  esp += uNoche * 0.35 * pow(1.0 - nv, 3.0) * aoG * fino * smoothstep(0.0, 0.7, N.y);
  #else
  esp += uNoche * 0.35 * pow(1.0 - nv, 3.0) * aoG * fino;
  #endif
  #ifdef ROSTRO
  if (abs(capa - 4.0) < 0.5) { esp *= 0.30 * aoG; }  // teeth are inside a dark mouth: every candle turned one into a fang
  #endif
  vec3 col = dif * difC + esp;
  if (vMat.w > 200.5) { float k = vMat.w - 200.0; vec3 e = tinte * (0.6 + 0.8 * alb); if (k < 1.5) { col = e * 9.0 * uCapas.y; } else if (k < 2.5) { float b = smoothstep(0.12, 0.45, alb.r * 2.2 + 0.12 * sin(uT * 1.7 + vP.x * 21.0) * sin(uT * 1.1 + vP.z * 17.0)); col = mix(vec3(0.02), vec3(2.6, 0.55, 0.08) * b, 1.0) * uCapas.y; } else if (k < 3.5) { col = tinte * (0.05 + 7.0 * uCapas.z); } else { col = vec3(3.6, 0.12, 0.04) * uCapas.y; } }
  #ifdef MOVIL
    // rim and own light, for the few things the player has to be able to find
    // a key from one side and above gives her a lit half and a dark half. The rim only runs along what looks up: drawn all around, the
    // arm in front of the body was a pale outline with coat showing through it
    { vec3 lado = normalize(cross(V, vec3(0.0, 1.0, 0.0)) * 0.55 + vec3(0.0, 0.75, 0.0) + V * 0.30); float k = 0.5 + 0.5 * dot(N, lado);
      #ifdef ROSTRO
      if (zOjo) { col += uAyuda * 9.0 * pow(max(dot(reflect(-V, N), normalize(lado + V * 0.35)), 0.0), 260.0) * ao; }  // an eye without a spark is a dead one
      #endif
      col += uAyuda * (difC * (0.10 + 1.45 * k * k) * mix(0.45, 1.0, aoG) + (0.03 + 0.55 * difC) * pow(1.0 - nv, 3.0) * smoothstep(0.15, 0.75, N.y) * 1.6) * ao; }
    col += uBrillo * (0.25 + 0.75 * pow(1.0 - nv, 2.0)); col = mix(col, mix(uExtra.rgb * (0.62 + 0.38 * nv) * (0.86 + 0.14 * N.y), uExtra.rgb * dif + esp, uMoja), uExtra.a);
    #ifdef QUEMA
    // film that burns: first every fold and feature goes pale, then the light eats it from the edges in
    if (uQuema > 0.0) {
      float forma = (0.30 + 0.70 * nv) * (0.72 + 0.28 * N.y) * mix(0.35, 1.0, aoG) * ao, tono = pow(clamp(dot(alb, vec3(0.34, 0.54, 0.12)), 0.0, 1.0), 0.55);
      col = mix(col, vec3(1.0, 0.95, 0.85) * (0.10 + 1.25 * tono) * forma, min(1.0, uQuema * 1.9));
      vec3 q = vR * 9.0; float n = 0.5 * ruido3(q) + 0.3 * ruido3(q * 2.3 + 7.0) + 0.2 * ruido3(q * 5.1 + 3.0), corte = (uQuema - 0.38) * 1.75 - 0.10 * (1.0 - nv);
      if (n < corte) { discard; }
      col += vec3(3.4, 1.5, 0.45) * smoothstep(0.085, 0.0, n - corte) * smoothstep(0.38, 0.45, uQuema);
    }
    #endif
  #endif
  sale = vec4(max(col, 0.0), cubre);
}`;

export function crearMateria(tipo, propios = {}, mas = {}) {
  const uniforms = {
    ...U,
    uCajaO: un(v3()),
    uCajaT: un(v3(1, 1, 1)),
    uCapas: un(v3(1, 1, 0)),
    tCubo: un(null),
    uCuboP: un(v3()),
    uCuboA: un(v3(-5, -5, -5)),
    uCuboB: un(v3(5, 5, 5)),
    uCuboK: un(v3(1, 0, 0)),
    ...propios
  };
  if (tipo === 'MOVIL') {
    uniforms.uSH ??= un(Array.from({length: 12}, () => v3()));
    uniforms.uTri ??= un(0);
    uniforms.uExtra ??= un(new THREE.Vector4(0, 0, 0, 0));
    uniforms.uMoja ??= un(0);  // 1: a blank sheet, lit like everything else
    uniforms.uBrillo ??= un(v3());
    uniforms.uQuema ??= un(0);
    uniforms.uAguanta ??= un(1);
  }
  return new THREE.ShaderMaterial(
      {glslVersion: THREE.GLSL3, vertexShader: VERTICE, fragmentShader: FRAGMENTO, uniforms, defines: {[tipo]: 1, ...mas}});
}
// depth only: shadows of the moon and of the flash
export const PROFUNDIDAD = new THREE.ShaderMaterial({
  glslVersion: THREE.GLSL3,
  side: THREE.DoubleSide,
  uniforms: {uGrueso: {value: 0}},
  vertexShader: `${
      COMUN}\n#include <common>\n#include <skinning_pars_vertex>\n${TELA}\nuniform vec3 uCajaO, uCajaT; uniform float uGrueso; in vec2 aNor;
vec3 octa(vec2 e) { vec3 n = vec3(e.x, 1.0 - abs(e.x) - abs(e.y), e.y); if (n.y < 0.0) { n.xz = (1.0 - abs(n.zx)) * vec2(n.x >= 0.0 ? 1.0 : -1.0, n.z >= 0.0 ? 1.0 : -1.0); } return normalize(n); }
void main() { vec3 p = position * uCajaT + uCajaO, transformed = p; if (uGrueso > 0.0) { transformed -= octa(aNor) * uGrueso; }\n#include <skinbase_vertex>\n#include <skinning_vertex>\nvec4 w = modelMatrix * vec4(transformed, 1.0);\n#ifdef FALDA\nif (uTela.w > 0.0 && aTela > 0.0) { vec3 lejos; vec4 giro; tela(p, lejos, giro); w.xyz += lejos; }\n#endif\ngl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: 'precision lowp float; out vec4 c; void main() { c = vec4(1.0); }'
});
// flat walls have no thickness: their shadow is cast from 14 cm behind, or light would leak where they meet
export function materiaSombra(m, grueso = 0) {
  const s = PROFUNDIDAD.clone();
  s.uniforms = {uGrueso: un(grueso), uCajaO: m.uniforms.uCajaO, uCajaT: m.uniforms.uCajaT};
  if (m.defines.FALDA) {
    s.defines = {FALDA: 1};
    s.uniforms.tTela = m.uniforms.tTela;
    s.uniforms.uTela = m.uniforms.uTela;
  }
  if (m.defines.PELO) {  // hair is painted on strips: without its holes the shadow would be a helmet
    s.uniforms.tPielC = m.uniforms.tPielC;
    s.vertexShader = s.vertexShader.replace('in vec2 aNor;', 'in vec2 aNor, aUv; out vec2 vUv;').replace('void main() {', 'void main() { vUv = aUv;');
    s.fragmentShader = 'precision mediump float; in vec2 vUv; uniform sampler2D tPielC; out vec4 c; void main() { if (texture(tPielC, vUv).a < 0.45) { discard; } c = vec4(1.0); }';
  }
  return s;
}

// Three numbers of 16 bits take 6 bytes, and the graphics cards of a Mac only read points placed every 4: the browser then keeps a
// second, converted copy of each mesh. With one number to spare per point there is nothing to convert
export function deACuatro(a) {
  const n = a.length / 3, s = new a.constructor(n * 4);
  for (let i = 0; i < n; i++) {
    s[i * 4] = a[i * 3];
    s[i * 4 + 1] = a[i * 3 + 1];
    s[i * 4 + 2] = a[i * 3 + 2];
  }
  return s;
}
// geometry as the builder packed it
export function geometria(d, pre, tipo) {
  const g = new THREE.BufferGeometry(), A = (n, a, t, norm) => g.setAttribute(n, new THREE.BufferAttribute(a, t, norm));
  if (tipo === 'PLANO') {
    A('position', d[`${pre}pos`], 3, false);
    A('aLuz', d[`${pre}luz`], 2, true);
  } else {
    A('position', deACuatro(d[`${pre}pos`]), 4, true);
  }
  A('aNor', d[`${pre}nor`], 2, true);
  A('aUv', d[`${pre}uv`], 2, false);
  A('aMat', d[`${pre}mat`], 4, false);
  A('aTin', d[`${pre}tin`], 4, true);
  if (tipo === 'SOLIDO') {
    const b = new THREE.InterleavedBuffer(d[`${pre}luz`], 16);
    for (let k = 0; k < 4; k++) {
      g.setAttribute(`aL${k}`, new THREE.InterleavedBufferAttribute(b, 4, k * 4, true));
    }
  }
  const n = d[`${pre}pos`].length / 3;
  g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(d[`${pre}ind`]) : d[`${pre}ind`], 1));
  return g;
}

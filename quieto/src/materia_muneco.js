// What the figures are made of: worn cloth, scratched plastic, brushed metal, rubber, horn, teeth, glass eyes and sequins in one shader,
// and the hair as thin shells that share the same light.
import * as THREE from 'three';
import { U, GLSL_LUZ } from './luz.js';

export const HUESOS = 36;
const VERT = /* glsl */`
  precision highp float; precision highp int;
  in vec4 aPeine, aMas, aCol; uniform vec4 uH[${HUESOS * 3}]; uniform vec3 uV[${HUESOS}]; uniform float uSolo, uBrazo[${HUESOS}]; uniform vec3 uAlza;
  #define SOLO_BRAZOS(b) if (uSolo > 0.5) { gl_Position = uBrazo[b] < 0.5 ? vec4(3.0, 3.0, 3.0, 1.0) : projectionMatrix * viewMatrix * vec4(vP + uAlza, 1.0); } // looking through the mask: of yourself you only see arms and hands
  mat4 hueso(int b) { return transpose(mat4(uH[b * 3], uH[b * 3 + 1], uH[b * 3 + 2], vec4(0, 0, 0, 1))); }`;
const SONDA = /* glsl */`
  uniform vec3 uSB[4], uSA[4]; uniform vec2 uSY;
  // two probes, feet and head, mixed by height
  void sonda(vec3 p, out vec3 s0, out vec3 sx, out vec3 sy, out vec3 sz) { float k = clamp((p.y - uSY.x) / uSY.y, 0.0, 1.0); s0 = mix(uSB[0], uSA[0], k); sx = mix(uSB[1], uSA[1], k); sy = mix(uSB[2], uSA[2], k); sz = mix(uSB[3], uSA[3], k); }`;

export function materialMuneco(uniforms, { sombra = false } = {}) {
  if (sombra) { return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms, vertexShader: `${VERT} void main() { gl_Position = projectionMatrix * viewMatrix * hueso(int(aCol.w + 0.5)) * vec4(position, 1.0); }`, fragmentShader: 'precision highp float; void main() {}', colorWrite: false }); }
  return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms, side: THREE.DoubleSide, vertexShader: `${VERT}
    out vec3 vP, vN, vL, vLN, vT; out vec4 vCol; out vec3 vMas; flat out int vM; flat out float vVela; uniform float uCola;
    void main() { mat4 m = hueso(int(aCol.w + 0.5)); vec4 p = m * vec4(position, 1.0); vP = p.xyz; vN = mat3(m) * normal; vT = mat3(m) * aPeine.xyz; vL = position; vLN = normal; vCol = vec4(aCol.rgb / 255.0, 1.0); vMas = vec3(aMas.y, aMas.z, aMas.w) / 255.0; vM = int(aMas.x + 0.5); vVela = abs(aCol.w - uCola) < 0.5 ? 1.0 : 0.0; gl_Position = projectionMatrix * viewMatrix * p; SOLO_BRAZOS(int(aCol.w + 0.5)) }`,
  fragmentShader: /* glsl */`precision highp float; precision highp int; precision highp sampler2DArray; precision highp sampler2DShadow;
    in vec3 vP, vN, vL, vLN, vT; in vec4 vCol; in vec3 vMas; flat in int vM; flat in float vVela; layout(location = 0) out vec4 sale; uniform float uQuien, uVelo, uParche; uniform sampler2D tParche; uniform sampler2DArray tDet, tDetN; uniform vec3 uIris; uniform float uPupila, uBrillo, uMojado; uniform vec3 uBrilloC;
    ${GLSL_LUZ} ${SONDA}
    vec3 lin(vec3 c) { return c * c * (c * 0.305306 + 0.682171) + c * 0.012523; }
    float ruido(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec4 k = vec4(0, 1, 57, 113); float n = dot(i, k.yzw); vec4 a = fract(sin(vec4(n, n + 1.0, n + 57.0, n + 58.0)) * 43758.5453), b = fract(sin(vec4(n + 113.0, n + 114.0, n + 170.0, n + 171.0)) * 43758.5453); vec4 c = mix(a, b, f.z); vec2 d = mix(c.xz, c.yw, f.x); return mix(d.x, d.y, f.y); }
    void main() {
      vec3 n = normalize(vN), v = normalize(uOjo - vP); if (!gl_FrontFacing) { n = -n; } float d = length(uOjo - vP); if (d < uCerca && puntea() > smoothstep(uCerca * 0.35, uCerca, d)) { discard; }
      vec3 alb = lin(vCol.rgb); float ao = vMas.y, cur = vMas.z, rug = 0.75, metal = 0.0, brilla = 0.0; vec3 emi = vec3(0); float f0d = 0.04, trans = 0.0;
      if (vM == 9) { // glass eye: painted iris sunk behind a clear dome
        vec3 q = normalize(vLN), t = normalize(vT); float a = acos(clamp(q.z, -1.0, 1.0)); vec2 dir = normalize(q.xy + 1e-5); float hondo = 0.18 * (1.0 - max(dot(n, v), 0.0)); a += hondo * 0.35;
        float fib = ruido(vec3(atan(dir.y, dir.x) * 9.0, a * 14.0, 2.0)) * 0.6 + ruido(vec3(atan(dir.y, dir.x) * 26.0, a * 5.0, 7.0)) * 0.6; float iris = smoothstep(0.70, 0.64, a), pup = smoothstep(uPupila + 0.03, uPupila - 0.02, a);
        vec3 ci = mix(uIris * 0.35, uIris * 1.25, fib) * mix(0.35, 1.15, smoothstep(0.68, 0.28, a)); vec3 bl = vec3(0.62, 0.56, 0.44) * (0.75 + 0.25 * ruido(vL * 160.0)); float vena = smoothstep(0.58, 0.72, ruido(vec3(dir * 7.0, a * 9.0))) * smoothstep(0.7, 1.3, a); bl = mix(bl, vec3(0.45, 0.14, 0.09), vena * 0.5);
        alb = mix(bl, ci, iris); alb = mix(alb, vec3(0.004), pup); alb *= 1.0 - 0.55 * smoothstep(0.9, 1.5, a); rug = 0.06; f0d = 0.05; ao = 1.0; emi = uBrilloC * uBrillo * (iris * (0.25 + 1.2 * fib) * (1.0 - pup) + pup * 0.9);
      } else if (vM == 10) { // feather: a shaft and slanted barbs. x across, y along
        // the vane is notched where barbs come apart, its two halves fold at the shaft, and light behind it shines through
        float x = vMas.x * 2.0 - 1.0, y = vMas.z, ax = abs(x), q = y * 46.0 - ax * 9.0, an = clamp(fwidth(q) * 1.6, 0.0, 1.0), mecha = floor(y * 15.0 - ax * 2.6), hm = fract(sin(mecha * 12.9898 + (x > 0.0 ? 3.7 : 0.0) + vCol.r * 5.0) * 43758.5453), fm = abs(fract(y * 15.0 - ax * 2.6) - 0.5);
        float borde = 0.80 + 0.20 * hm - smoothstep(0.36, 0.5, fm) * 0.42 * smoothstep(0.35, 1.0, ax); if (ax > borde || (vVela > 0.5 && puntea() < uVelo)) { discard; } float ba = sin(q * 6.2832) * (1.0 - an), raq = smoothstep(0.13, 0.05, ax);
        alb *= (0.84 + 0.16 * ba) * (0.86 + 0.24 * hm) * (1.0 - 0.35 * smoothstep(0.40, 0.5, fm) * smoothstep(0.1, 0.4, ax)); alb = mix(alb, lin(vec3(0.93, 0.82, 0.62)) * 0.8, raq * 0.8); n = normalize(n + vT * 0.20 * ba + normalize(cross(n, vT)) * sign(x) * (1.0 - raq) * 0.22); rug = 0.45; f0d = 0.06; trans = 0.5 * (1.0 - raq);
      } else {
        // photographs of the material, laid from three sides
        float esc = vM == 0 ? 9.0 : vM == 1 ? 2.6 : vM == 2 ? 3.4 : vM == 3 ? 7.5 : vM == 4 ? 7.0 : vM == 5 ? 3.0 : vM == 6 ? 12.0 : vM == 7 ? 8.0 : 5.0; float capa = float(vM > 7 ? 1 : vM);
        vec3 w = pow(abs(normalize(vLN)), vec3(4.0)); w /= w.x + w.y + w.z; vec3 q = vL * esc; vec4 cx = texture(tDet, vec3(q.zy, capa)), cy = texture(tDet, vec3(q.xz, capa)), cz = texture(tDet, vec3(q.xy, capa)), de = cx * w.x + cy * w.y + cz * w.z;
        vec3 nx = texture(tDetN, vec3(q.zy, capa)).xyz * 2.0 - 1.0, ny = texture(tDetN, vec3(q.xz, capa)).xyz * 2.0 - 1.0, nz = texture(tDetN, vec3(q.xy, capa)).xyz * 2.0 - 1.0; vec3 ln = vec3(0.0, nx.y, nx.x) * w.x + vec3(ny.x, 0.0, ny.y) * w.y + vec3(nz.xy, 0.0) * w.z;
        float cerca = smoothstep(9.0, 1.5, d); vec3 T = normalize(vT), B = cross(n, T); vec3 lT = normalize(cross(vec3(0.31, 0.9, 0.2), vLN)); float kn = vM == 3 ? 0.75 : vM == 0 ? 0.6 : vM == 2 ? 0.55 : vM == 1 ? 0.7 : 0.45; n = normalize(n + (T * dot(ln, lT) + B * dot(ln, cross(vLN, lT))) * kn * cerca);
        float lum = dot(de.rgb, vec3(0.34)), sucio = smoothstep(0.62, 0.25, ao) * 0.6 + smoothstep(0.42, 0.2, cur) * 0.55, g = ruido(vL * 21.0) * 0.6 + ruido(vL * 63.0) * 0.4, filo = smoothstep(0.60, 0.80, cur + (g - 0.5) * 0.28);
        if (vM == 0) { alb *= 0.42 + 0.35 * lum; rug = 0.95; } else if (vM == 1) { float ra = smoothstep(0.25, 0.7, de.a); alb = mix(alb, alb * 1.7 + 0.05, ra * 0.55); rug = mix(0.34, 0.7, max(ra, g * 0.5)); alb = mix(alb, alb * 1.9 + 0.06, filo * 0.65); } else if (vM == 2) { metal = 1.0; alb = mix(alb * alb * 1.5, alb * 1.35, clamp(filo + de.r * 0.3, 0.0, 1.0)); float ox = smoothstep(0.50, 0.78, g + sucio * 0.45); alb = mix(alb, lin(vec3(0.42, 0.22, 0.11)) * (0.6 + 0.8 * g), ox * 0.8); metal = 1.0 - ox * 0.85; rug = mix(0.24 + 0.22 * de.a, 0.86, ox); }
        else if (vM == 3) { alb *= 0.62 + 0.85 * lum; alb = mix(alb, alb * 1.55 + 0.025, filo * 0.6); rug = 0.88;
          if (uParche > 0.5) { // Bombo's vest: a woven stripe in the red cloth and the name embroidered on the back, with the relief of the thread
            float roja = smoothstep(0.32, 0.22, vCol.g), an = fwidth(vL.x * 15.0); alb *= mix(1.0, mix(0.66, 1.10, smoothstep(0.16 - an, 0.16 + an, abs(fract(vL.x * 15.0) - 0.5))), roja); vec2 pu = vec2(0.5 - (vL.x - 0.075) / 0.50, (vL.y - 0.155) / 0.40);
            if (vLN.z < -0.1 && all(greaterThan(pu, vec2(0.01))) && all(lessThan(pu, vec2(0.99)))) { vec4 pa = texture(tParche, pu); float hx = texture(tParche, pu + vec2(0.006, 0.0)).a - pa.a, hy = texture(tParche, pu + vec2(0.0, 0.008)).a - pa.a, h = (vL.x * 0.6 + vL.y) * 230.0, ah = fwidth(h); float hebra = 0.5 + 0.5 * sin(h * 6.2832) * (1.0 - smoothstep(0.25, 0.6, ah)); alb = mix(alb, lin(pa.rgb) * (0.66 + 0.42 * hebra) * (0.75 + 0.25 * g), pa.a * 0.96); vec3 ex = normalize(cross(vec3(0, 1, 0), n)); n = normalize(n + (ex * hx - vec3(0, 1, 0) * hy) * 0.9 * cerca); rug = mix(rug, 0.55, pa.a); }
          } } else if (vM == 4) { alb *= 0.8 + 0.4 * lum; rug = 0.52 + 0.2 * g; } else if (vM == 5) { alb *= 0.6 + 0.7 * lum; rug = 0.42 + 0.25 * g; } else if (vM == 6) { alb = mix(alb, alb * vec3(0.5, 0.33, 0.16), smoothstep(0.5, 0.95, 1.0 - ao + g * 0.35) * 0.8); rug = 0.28 + 0.2 * g; } else if (vM == 7) { alb *= 0.55 + 0.75 * lum; alb = mix(alb, alb * 1.6 + 0.02, filo * 0.5); rug = 0.55 + 0.2 * de.a; }
        else if (vM == 8) { vec3 c = vL * 135.0; vec2 h = w.z > 0.4 ? c.xy : w.x > 0.4 ? c.zy : c.xz; h.x += mod(floor(h.y), 2.0) * 0.5; vec2 id = floor(h), f = fract(h) - 0.5; float ra = azar(id + 3.7), rb = azar(id.yx + 9.1), disco = smoothstep(0.52, 0.40, length(f)); vec3 giro = (T * (ra - 0.5) + B * (rb - 0.5)) * 0.95; float falta = step(0.93, azar(id * 1.31)); n = normalize(n + giro * disco * (1.0 - falta)); metal = disco * (1.0 - falta); rug = mix(0.9, 0.2, metal); alb = mix(alb * 0.3, alb * 1.7, metal); alb *= mix(1.0, 0.45, smoothstep(6.0, 14.0, d) * 0.0); }
        alb = mix(alb, lin(vec3(0.16, 0.125, 0.09)) * (0.5 + 0.5 * g), clamp(sucio, 0.0, 0.8)); rug = mix(rug, 0.95, sucio * 0.6); float polvo = smoothstep(0.35, 1.0, n.y) * (0.35 + 0.65 * g) * 0.30 * (1.0 - uMojado); alb = mix(alb, vec3(0.20, 0.185, 0.165), polvo); rug = mix(rug, 0.95, polvo); }
      vec3 s0, sx, sy, sz; sonda(vP, s0, sx, sy, sz); vec3 irr = max(s0 + sx * n.x + sy * n.y + sz * n.z, vec3(0.0)); vec3 dif = alb * (1.0 - metal) * 0.3183, f0 = mix(vec3(f0d), alb, metal); float a = max(rug * rug, 0.004);
      if (trans > 0.0) { irr += max(s0 - sx * n.x - sy * n.y - sz * n.z, vec3(0.0)) * trans; } vec3 c = irr * alb * (1.0 - metal) * ao * mix(vec3(1), vec3(1) + alb * 0.6 * (1.0 - ao), 0.7); vec3 L = vec3(dot(sx, vec3(0.3, 0.6, 0.1)), dot(sy, vec3(0.3, 0.6, 0.1)), dot(sz, vec3(0.3, 0.6, 0.1))); float ll = length(L); vec3 ld = L / max(ll, 1e-4); c += una(n, v, ld, (s0 + abs(sx) + abs(sy) + abs(sz)) * 1.1, vec3(0), f0, max(a, 0.02)) * ao;
      vec3 l; vec3 fo = focoEn(vP, normalize(vN), l); c += una(n, v, l, fo, dif, f0, max(a, 0.01)); for (int i = 0; i < 4; i++) { vec3 e = uLP[i].xyz - vP; float r = length(e), k = 1.0 - min(r * uLP[i].w, 1.0); if (k > 0.0) { c += una(n, v, e / r, uLC[i] * k * k / (0.2 + r * r), dif, f0, max(a, 0.02)); } }
      c += reflejo(n, v, f0, rug) * ao * (vM == 9 ? 1.6 : 1.0); c += uContra * (alb * 0.55 + 0.05) * pow(1.0 - max(dot(n, v), 0.0), 2.6) * (0.35 + 0.65 * max(n.y, 0.0)) * ao; c += emi; sale = vec4(bruma(c, d), uQuien);
    }` });
}

export function materialPelo(uniforms) {
  return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms, vertexShader: `${VERT} uniform float uCapasPelo, uGrosor;
    out vec3 vP, vN, vT, vB; out vec4 vCol; out vec3 vMas; out float vH;
    void main() { int b = int(aCol.w + 0.5); mat4 m = hueso(b); float h = (float(gl_InstanceID) + 1.0) / uCapasPelo, l = aMas.y / 255.0 * 0.12 * uGrosor; vec3 n = mat3(m) * normal, t = mat3(m) * aPeine.xyz; vec4 p = m * vec4(position, 1.0);
      // hair leans along its comb, falls a little and trails behind the movement
      vec3 cae = t * 0.95 + vec3(0, -0.35, 0) - clamp(uV[b] * 0.22, -0.9, 0.9); cae -= n * dot(cae, n) * 0.85; vec3 dir = n * (1.0 - 0.42 * h) + cae * h * 0.95; p.xyz += normalize(dir) * l * h; vP = p.xyz; vN = n; vT = normalize(n * (1.0 - 0.7 * h) + cae * (0.35 + 0.9 * h)); vB = position; vCol = vec4(aCol.rgb / 255.0, l); vMas = vec3(aMas.y, aMas.z, aMas.w) / 255.0; vH = h; gl_Position = projectionMatrix * viewMatrix * p; SOLO_BRAZOS(b) }`,
  fragmentShader: /* glsl */`precision highp float; precision highp int; precision highp sampler2DShadow;
    in vec3 vP, vN, vT, vB; in vec4 vCol; in vec3 vMas; in float vH; layout(location = 0) out vec4 sale; uniform float uQuien; uniform float uHebra, uCapasPelo;
    ${GLSL_LUZ} ${SONDA}
    vec3 lin(vec3 c) { return c * c * (c * 0.305306 + 0.682171) + c * 0.012523; }
    vec3 h3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
    void main() {
      if (vCol.w < 0.0015) { discard; } float d = length(uOjo - vP); if (d < uCerca && puntea() > smoothstep(uCerca * 0.35, uCerca, d)) { discard; }
      // tufts: strands lean towards the middle of their own clump, more at the tip
      vec3 q = vB * 34.0, ci = floor(q), cc = ci + 0.25 + 0.5 * h3(ci); vec3 b = mix(vB, cc / 34.0, vH * vH * 0.42 * (0.4 + 0.6 * h3(ci + 7.0).x));
      vec3 s = b * uHebra, id = floor(s), az = h3(id), f = fract(s) - 0.5 - (az - 0.5) * 0.5; float largo = 0.52 + 0.48 * az.x; largo *= 0.72 + 0.28 * h3(ci + 3.0).y; float h = vH / largo; if (h > 1.0) { discard; }
      float r = length(f), g = mix(0.58, 0.10, h * h), px = fwidth(vB.x) + fwidth(vB.y) + fwidth(vB.z), an = clamp(px * uHebra * 0.5, 0.03, 1.0); float al = smoothstep(g + an * 0.5, g - an * 0.5, r); al = mix(al, 0.62 - 0.35 * h, smoothstep(0.6, 1.4, an)); if (al < 0.04 + 0.94 * puntea()) { discard; }
      vec3 n = normalize(vN), v = normalize(uOjo - vP), t = normalize(vT + (az - 0.5) * 0.35); vec3 alb = lin(vCol.rgb) * (0.62 + 0.75 * az.z) * mix(0.62, 1.22, h); alb = mix(alb, alb * vec3(0.72, 0.66, 0.6), h3(ci + 11.0).z * 0.6);
      float ao = vMas.y * mix(0.22, 1.0, pow(vH, 0.75)); vec3 s0, sx, sy, sz; sonda(vP, s0, sx, sy, sz); vec3 m = normalize(n + t * 0.35); vec3 c = max(s0 + sx * m.x + sy * m.y + sz * m.z, vec3(0)) * alb * ao;
      // two highlights along the strand, as in real hair: one white near the root, one coloured further
      vec3 L = vec3(dot(sx, vec3(0.3, 0.6, 0.1)), dot(sy, vec3(0.3, 0.6, 0.1)), dot(sz, vec3(0.3, 0.6, 0.1))); vec3 ld = L / max(length(L), 1e-4), lc = (s0 + abs(sx) + abs(sy) + abs(sz)) * 0.55;
      for (int i = 0; i < 6; i++) { vec3 l, lz; if (i == 0) { l = ld; lz = lc * 0.55; } else if (i == 1) { lz = focoEn(vP, n, l) * 0.32; } else { vec3 e = uLP[i - 2].xyz - vP; float rr = length(e), k = 1.0 - min(rr * uLP[i - 2].w, 1.0); if (k <= 0.0) { continue; } l = e / rr; lz = uLC[i - 2] * k * k / (0.2 + rr * rr) * 0.32; } if (lz.r + lz.g + lz.b <= 0.0) { continue; }
        float tl = dot(t, l), se = sqrt(max(1.0 - tl * tl, 0.0)), wr = clamp((dot(n, l) + 0.35) / 1.35, 0.0, 1.0); vec3 hv = normalize(l + v); float th = dot(normalize(t + n * 0.12), hv), th2 = dot(normalize(t - n * 0.18), hv); float e1 = pow(max(1.0 - th * th, 0.0), 42.0), e2 = pow(max(1.0 - th2 * th2, 0.0), 12.0); if (i > 0) { c += lz * alb * se * wr * ao; } c += lz * wr * ao * (e1 * 0.10 + e2 * alb * 0.55); }
      float bo = pow(1.0 - abs(dot(n, v)), 3.0); c += s0 * alb * bo * 0.5 * vH; c += uContra * (alb * 0.9 + 0.09) * pow(1.0 - abs(dot(n, v)), 1.7) * (0.35 + 0.65 * max(n.y, 0.0)) * vH * vH * vMas.y; sale = vec4(bruma(c, d), uQuien);
    }` });
}

// Ribbons of hair and round cables that hang by themselves: their points come from the core in a small picture.
export function materialHebra(uniforms, tubo) {
  return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms, side: THREE.DoubleSide, vertexShader: /* glsl */`precision highp float; precision highp sampler2D;
    in vec4 aCosa, aTinte; uniform sampler2D tPuntos; out vec3 vP, vN, vT; out vec2 vU; out vec4 vC; out float vFi; uniform vec3 uOjo; uniform float uPx;
    vec3 pt(int i, int k) { return texelFetch(tPuntos, ivec2(clamp(k, 0, 7), i), 0).xyz; }
    void main() { int i = int(aCosa.x + 0.5); float n = aCosa.y, u = position.y * (n - 1.0); int k = int(min(floor(u), n - 2.0)); float f = u - float(k); vec3 a = pt(i, max(k - 1, 0)), b = pt(i, k), c = pt(i, k + 1), d = pt(i, min(k + 2, int(n) - 1));
      vec3 p = 0.5 * (2.0 * b + (c - a) * f + (2.0 * a - 5.0 * b + 4.0 * c - d) * f * f + (3.0 * b - a - 3.0 * c + d) * f * f * f), t = normalize((c - a) + (4.0 * a - 10.0 * b + 8.0 * c - 2.0 * d) * f + 3.0 * (3.0 * b - a - 3.0 * c + d) * f * f + 1e-5);
      ${tubo ? 'vec3 l = normalize(cross(t, vec3(0.31, 0.2, 0.93))), m = cross(t, l); float an = position.x * 6.2832, r = max(mix(aCosa.z, aCosa.w, position.y), length(uOjo - p) * uPx * 0.6); vFi = 1.0; vN = l * cos(an) + m * sin(an); p += vN * r;' : 'vec3 v = normalize(uOjo - p), l = normalize(cross(t, v)); float w0 = aCosa.z * mix(1.0, aCosa.w, position.y * position.y), mn = length(uOjo - p) * uPx * 0.9, w = max(w0, mn); vFi = w0 / w; vN = normalize(v + l * position.x * 0.9); p += l * position.x * w;'}
      vP = p; vT = t; vU = vec2(position.x, position.y); vC = aTinte; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
  fragmentShader: /* glsl */`precision highp float; precision highp sampler2DShadow; in vec3 vP, vN, vT; in vec2 vU; in vec4 vC; in float vFi; layout(location = 0) out vec4 sale; uniform float uQuien;
    ${GLSL_LUZ} ${SONDA} float h1(float x) { return fract(sin(x * 91.7) * 43758.5); }
    void main() { vec3 v = normalize(uOjo - vP), n = normalize(vN); float d = length(uOjo - vP), al = 1.0; vec3 alb = vC.rgb; if (d < uCerca && puntea() > smoothstep(uCerca * 0.35, uCerca, d)) { discard; }
      ${tubo ? 'float an = 0.5 + 0.5 * sin(vU.y * vC.w); alb *= 0.65 + 0.35 * an; if (!gl_FrontFacing) { n = -n; } vec3 t = normalize(vT);' : `float x = vU.x * 7.0 + vC.w * 40.0 + sin(vU.y * 5.0 + vC.w * 20.0) * 0.5, id = floor(x), f = fract(x) - 0.5, az = h1(id + vC.w * 13.0); float punta = 0.55 + 0.45 * az, k = vU.y / punta; if (k > 1.0) { discard; } float g = 0.5 * (1.0 - k * k * 0.85); float an = clamp(fwidth(x), 0.0, 1.0); al = smoothstep(g + an * 0.3, g - 0.16 - an * 0.3, abs(f)); al *= smoothstep(1.02, 0.86, abs(vU.x)); al = mix(al, 0.72 * (1.0 - vU.y * vU.y * 0.75), smoothstep(0.45, 0.9, an)) * mix(1.0, vFi, 0.85); if (al < 0.04 + 0.94 * puntea()) { discard; } alb *= (0.55 + 0.8 * az) * mix(0.55, 1.15, vU.y); vec3 t = normalize(vT + n * (az - 0.5) * 0.3);`}
      vec3 s0, sx, sy, sz; sonda(vP, s0, sx, sy, sz); float ao = ${tubo ? '0.9' : 'mix(0.45, 1.0, vU.y)'}; vec3 c = max(s0 + sx * n.x + sy * n.y + sz * n.z, vec3(0)) * alb * ao;
      vec3 l; vec3 fo = focoEn(vP, n, l) * 0.32; for (int i = -1; i < 4; i++) { vec3 lz = fo; if (i >= 0) { vec3 e = uLP[i].xyz - vP; float r = length(e), k2 = 1.0 - min(r * uLP[i].w, 1.0); if (k2 <= 0.0) { continue; } l = e / r; lz = uLC[i] * k2 * k2 / (0.2 + r * r) * 0.32; } float tl = dot(t, l), se = sqrt(max(1.0 - tl * tl, 0.0)), wr = clamp((dot(n, l) + 0.4) / 1.4, 0.0, 1.0); vec3 hv = normalize(l + v); float th = dot(t, hv); c += lz * wr * ao * (alb * se + pow(max(1.0 - th * th, 0.0), 30.0) * 0.12); }
      sale = vec4(bruma(c, d), uQuien); }` });
}
export { U };

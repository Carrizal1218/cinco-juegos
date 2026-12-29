// One shader for the whole building: photographed materials, paint, wear, the light that was baked for it, the living red light and the shade of the bodies.
import * as THREE from 'three';
import { U, GLSL_LUZ, CAPS } from './luz.js';

// mean colour of each picture (linear), so the tint chosen in the workshop is the colour that ends on the wall
const srgb = (r, g, b) => new THREE.Vector3(...[r, g, b].map((v) => Math.pow(v / 255, 2.2)));
const MEDIA = [srgb(190, 191, 186), srgb(180, 179, 172), srgb(229, 229, 229), srgb(247, 247, 247), srgb(92, 88, 85), srgb(37, 43, 52), srgb(153, 121, 92), srgb(204, 156, 110), srgb(116, 51, 54), srgb(110, 109, 106), srgb(127, 69, 34), srgb(99, 56, 41), srgb(184, 143, 76), srgb(134, 134, 131), srgb(201, 168, 122), srgb(152, 147, 136), new THREE.Vector3(1, 1, 1), new THREE.Vector3(1, 1, 1)];
export const UM = { ...U, tMun: { value: null }, tMunN: { value: null }, tLam: { value: null }, tLA: { value: null }, tLB: { value: null }, tLC: { value: null }, tLD: { value: null }, uMedia: { value: MEDIA }, tEspejo: { value: null }, uEspejo: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uDetalle: { value: 1 } };
const SH = 'uniform vec3 uSB[4];';

// modo: 'muro' (light map), 'mueble' (light in the vertices), 'suelto' (probes), 'vidrio'
export function materialMundo(modo, extra = {}) {
  const u = { ...UM, ...extra }, d = { muro: '#define MURO', mueble: '#define MUEBLE', suelto: '#define SUELTO', vidrio: '#define MUEBLE\n#define VIDRIO' }[modo];
  return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u, transparent: modo === 'vidrio', depthWrite: modo !== 'vidrio', vertexShader: /* glsl */`${d}
    precision highp float; in vec4 aMat, aTin; in vec2 aUV; in vec4 aLA, aLB, aLC, aLD; in vec2 aLM; out vec3 vP; centroid out vec3 vN; out vec2 vUV; flat out vec4 vMat; flat out vec3 vTin; 
    #ifdef MURO
      centroid out vec2 vLM;
    #endif
    #ifdef MUEBLE
      centroid out vec3 vA, vB, vC, vD;
    #endif
    void main() {
      #ifdef SUELTO
        vec4 p = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal);
      #else
        vec4 p = vec4(position, 1.0); vN = normal;
      #endif
      vP = p.xyz; vMat = floor(aMat + 0.5); vTin = aTin.rgb / 255.0; vUV = aUV / (vMat.x == 20.0 ? 32767.0 : 1024.0);
      #ifdef MURO
        vLM = aLM;
      #endif
      #ifdef MUEBLE
        vA = aLA.rgb; vB = aLB.rgb; vC = aLC.rgb; vD = aLD.xyz;
      #endif
      gl_Position = projectionMatrix * viewMatrix * p; }`,
  fragmentShader: /* glsl */`${d}
    precision highp float; precision highp int; precision highp sampler2DArray; precision highp sampler2DShadow;
    in vec3 vP; centroid in vec3 vN; in vec2 vUV; flat in vec4 vMat; flat in vec3 vTin; layout(location = 0) out vec4 sale;
    #ifdef MURO
      centroid in vec2 vLM; uniform sampler2D tLA, tLB, tLC, tLD;
    #endif
    #ifdef MUEBLE
      centroid in vec3 vA, vB, vC, vD;
    #endif
    uniform sampler2DArray tMun, tMunN; uniform sampler2D tLam, tEspejo; uniform vec3 uMedia[18], uCajaLo, uCajaHi, uCentro; uniform vec4 uCA[${CAPS}], uCB[${CAPS}], uCE[3]; uniform float uEspejo, uDetalle, uBrilla; uniform vec2 uRes;
    ${GLSL_LUZ} ${SH}
    vec3 lin(vec3 c) { return c * c * (c * 0.305306 + 0.682171) + c * 0.012523; }
    float ruido(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec4 k = vec4(0, 1, 57, 113); float n = dot(mod(i, 289.0), k.yzw); vec4 a = fract(sin(vec4(n, n + 1.0, n + 57.0, n + 58.0)) * 43758.5453), b = fract(sin(vec4(n + 113.0, n + 114.0, n + 170.0, n + 171.0)) * 43758.5453); vec4 c = mix(a, b, f.z); vec2 d = mix(c.xz, c.yw, f.x); return mix(d.x, d.y, f.y); }
    // shade of the bodies: every limb is a capsule that hides part of the sky of this point, more so on the side the light comes from
    float cuerpos(vec3 p, vec3 n, vec3 l) { float s = 1.0; for (int f = 0; f < 3; f++) { vec3 e = p - uCE[f].xyz; if (dot(e, e) > uCE[f].w * uCE[f].w) { continue; } for (int i = f * 7; i < f * 7 + 7; i++) { vec3 a = uCA[i].xyz, ab = uCB[i].xyz - a; float r = uCA[i].w; if (r <= 0.0) { continue; } vec3 c = a + ab * clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-5), 0.0, 1.0) - p; float d = max(length(c), r * 1.02); vec3 dir = c / d; float an = r / d; s *= 1.0 - clamp(dot(n, dir) * 0.5 + 0.5, 0.0, 1.0) * an * an * 0.55; float t = max(dot(p - a, -l), 0.0); vec3 q = p + l * clamp(dot(a + ab * 0.5 - p, l), 0.0, 3.0); vec3 w = a + ab * clamp(dot(q - a, ab) / max(dot(ab, ab), 1e-5), 0.0, 1.0); float h = length(w - q), le = max(dot(w - p, l), 0.0); s *= 1.0 - 0.5 * smoothstep(r + 0.10 + le * 0.35, r * 0.4, h) * step(0.02, le) / (1.0 + le * 0.9); t *= 0.0; s += t; } } return max(s, 0.12); }
    void main() {
      vec3 n0 = normalize(vN), v = normalize(uOjo - vP), n = n0; float d = length(uOjo - vP), mat = vMat.x;
      #ifndef MURO // curtains, lamps and balloons open up when they get between the lens and the figure
      if (uCerca > 0.0 && uMira.w > 0.0) { vec3 eje = uMira.xyz - uOjo; float t = dot(vP - uOjo, eje) / dot(eje, eje); if (t > 0.0 && t < 0.86) { float q = length(vP - uOjo - eje * t) / mix(0.30, uMira.w, t); if (q < 1.0 && puntea() > 0.10 + 0.90 * smoothstep(0.5, 1.0, q)) { discard; } } float pegado = distance(vP, uOjo); if (pegado < 0.95 && puntea() > smoothstep(0.40, 0.95, pegado)) { discard; } } // and whatever touches the lens
      #endif
      vec3 tin = lin(vTin), alb; float rug = 0.6, metal = 0.0, ax = 0.0; vec4 te = vec4(1);
      vec3 px = dFdx(vP), py = dFdy(vP); vec2 tx = dFdx(vUV), ty = dFdy(vUV);
      if (mat > 19.5) { if (mat > 20.5) { alb = tin; rug = 0.05; } else { te = texture(tLam, vUV); if (te.a < 0.5) { discard; } alb = te.rgb * tin; rug = 0.55; } }
      else { float capa = mat > 17.5 ? 3.0 : mat; te = texture(tMun, vec3(vUV, capa)); alb = te.rgb / uMedia[int(capa)] * tin; rug = te.a;
        if (mat > 17.5) { vec2 c = floor(vUV * 8.0); float par = mod(c.x + c.y, 2.0), az = fract(sin(dot(c, vec2(12.7, 78.3))) * 43758.5); vec3 otro = mat < 18.5 ? vec3(0.115, 0.018, 0.012) : tin * vec3(0.20, 0.30, 0.26); alb = mix(alb, te.rgb / uMedia[3] * otro, par) * (0.82 + 0.3 * az); rug = 0.34 + 0.12 * az; }
        // bumps from the photograph, laid on the surface with its own derivatives
        float cerca = smoothstep(11.0, 2.0, d) * uDetalle; if (cerca > 0.01) { vec3 m = texture(tMunN, vec3(vUV, capa)).xyz * 2.0 - 1.0; vec3 r1 = cross(py, n0), r2 = cross(n0, px); vec3 T = r1 * tx.x + r2 * ty.x, B = r1 * tx.y + r2 * ty.y; float iv = inversesqrt(max(dot(T, T), dot(B, B)) + 1e-12); n = normalize(n0 + (T * iv * m.x + B * iv * m.y) * cerca * (mat == 13.0 || mat == 10.0 ? 1.0 : 0.8)); }
        // years of use: broad stains, dirt that gathers low, scuffs
        float g1 = ruido(vP * 0.9), g2 = ruido(vP * 3.7 + 9.0), g = g1 * 0.6 + g2 * 0.4; alb *= mix(0.74 + 0.46 * g, 1.0, mat == 2.0 ? 0.62 : 0.0); 
        if (mat == 2.0) { // hung ceiling: every tile has its own age, its bar and the shadow beside it, and the damp ones a brown ring
          vec2 c = vUV * 6.0, id = floor(c), f = fract(c) - 0.5, q = abs(f), aa = fwidth(c); float h1 = fract(sin(dot(id, vec2(12.7, 78.3))) * 43758.5), h2 = fract(sin(dot(id, vec2(39.3, 11.1))) * 24634.6), lejos = 1.0 - smoothstep(0.20, 0.55, max(aa.x, aa.y)); alb *= mix(1.0, 0.74 + 0.36 * h1, lejos);
          float r = length(f + (vec2(g2, ruido(vP * 3.1 + 40.0)) - 0.5) * 0.52), mancha = step(0.93, h2) * smoothstep(0.45, 0.37, r) * (0.45 + 0.55 * smoothstep(0.24, 0.40, r)) * lejos; alb *= mix(vec3(1), vec3(0.58, 0.40, 0.22), mancha);
          vec2 som2 = smoothstep(vec2(0.40), vec2(0.475), q), bar = smoothstep(vec2(0.478) - aa, vec2(0.478) + aa, q); float ba = max(bar.x, bar.y); alb *= 1.0 - 0.42 * max(som2.x, som2.y) * (1.0 - ba) * lejos; alb = mix(alb, tin * 1.18, ba * 0.75 * lejos); rug = mix(rug, 0.5, ba); }
        rug = clamp(rug + (g2 - 0.5) * 0.22, 0.05, 1.0);
        #ifdef MURO
          if (abs(n0.y) < 0.5) { float base = vP.y < -0.3 ? vP.y + 3.2 : vP.y; alb *= mix(vec3(0.50, 0.44, 0.38), vec3(1), smoothstep(0.0, 0.7, base + (g - 0.5) * 0.7)); } else if (n0.y > 0.5) { float hue = smoothstep(0.52, 0.75, g); alb *= mix(vec3(1), vec3(0.55, 0.50, 0.44), hue * 0.7); rug = mix(rug, 0.75, hue * 0.6); }
        #endif
      }
      float me = vMat.w >= 0.0 ? vMat.z / 255.0 : 0.0; metal = me; if (vMat.y > 0.5) { rug = mix(rug, vMat.y / 255.0, 0.78); }
      vec3 nx = dFdx(n), ny = dFdy(n); float a = max(rug * rug, 0.006); a = sqrt(min(1.0, a * a + min(0.5 * (dot(nx, nx) + dot(ny, ny)), 0.3))); vec3 dif = alb * (1.0 - metal) * 0.3183, f0 = mix(vec3(0.04), min(alb * 1.1, vec3(1)), metal);
      // baked light: strength in three layers and the direction most of it comes from
      vec3 E, D;
      #ifdef MURO
        vec3 la = texture(tLA, vLM).rgb, lb = texture(tLB, vLM).rgb, lc = texture(tLC, vLM).rgb; E = (la * la * uCapas.x + lb * lb * uCapas.y + lc * lc * uCapas.z) * 4.0; D = texture(tLD, vLM).rgb * 2.0 - 1.0;
      #endif
      #ifdef MUEBLE
        E = (vA * vA * uCapas.x + vB * vB * uCapas.y + vC * vC * uCapas.z) * 4.0; D = vD;
      #endif
      #ifdef SUELTO
        E = max(uSB[0] + uSB[1] * n.x + uSB[2] * n.y + uSB[3] * n.z, vec3(0)); D = vec3(dot(uSB[1], vec3(0.33)), dot(uSB[2], vec3(0.33)), dot(uSB[3], vec3(0.33))) / max(dot(uSB[0], vec3(0.33)), 1e-4) * 0.5;
      #endif
      float dl = min(length(D), 1.0); vec3 l0 = D / max(dl, 1e-3); 
      #ifndef SUELTO
        E *= clamp(1.0 + dl * (dot(n, l0) - dot(n0, l0)) * 1.7, 0.25, 1.9);
      #endif
      float som = cuerpos(vP, n0, l0); E *= som;
      vec3 c = E * alb * (1.0 - metal) + una(n, v, l0, E * dl * 2.2, vec3(0), f0, max(a, 0.02));
      vec3 l; vec3 fo = focoEn(vP, n0, l); c += una(n, v, l, fo, dif, f0, max(a, 0.012));
      for (int i = 0; i < 4; i++) { vec3 e = uLP[i].xyz - vP; float r = length(e), k = 1.0 - min(r * uLP[i].w, 1.0); if (k > 0.0) { c += una(n, v, e / r, uLC[i] * k * k / (0.2 + r * r), dif, f0, max(a, 0.02)); } }
      // the room itself in the polish: a small picture of it, straightened to its walls
      vec3 rr = reflect(-v, n), q1 = (uCajaHi - vP) / rr, q2 = (uCajaLo - vP) / rr, fu = max(q1, q2); float di = max(min(min(fu.x, fu.y), fu.z), 0.0); vec3 rp = vP + rr * di - uCentro; float nv = max(dot(n, v), 0.0); vec3 en = textureLod(tEnt, rp, rug * 5.5).rgb * uEntK * mix(0.6, 1.0, som);
      vec2 ab = vec2(-1.04, 1.04) * (min((1.0 - rug) * (1.0 - rug), exp2(-9.28 * nv)) * (1.0 - rug) + rug * -0.0275 + 0.0425) + vec2(rug * -0.572 + 1.04, rug * 0.022 - 0.04); vec3 fs = f0 * ab.x + ab.y;
      #ifdef MURO
        if (uEspejo > 0.5 && n0.y > 0.9 && abs(vP.y) < 0.02 && rug < 0.62) { vec2 s = gl_FragCoord.xy / uRes; s.x = s.x; vec3 es = textureLod(tEspejo, vec2(s.x, s.y) + n.xz * 0.035, rug * 5.0).rgb; en = mix(es, en, smoothstep(0.42, 0.62, rug)); }
      #endif
      c += en * fs;
      int em = int(vMat.w + 0.5); if (em > 3) { float k = float(em >> 2) / 63.0; int ca = em & 3; float viva = ca == 0 ? uCapas.x : ca == 1 ? uCapas.y : ca == 2 ? uCapas.z : 1.0; c += alb * k * k * 12.0 * viva * uBrilla; }
      c = min(c, vec3(em > 3 ? 60.0 : 9.0));
      #ifdef VIDRIO
        sale = vec4(bruma(c, d), 0.16 + 0.5 * pow(1.0 - nv, 3.0) + (em > 3 ? 0.4 : 0.0));
      #else
        sale = vec4(bruma(c, d), 1.0);
      #endif
    }` });
}

// only depth, for the shadow of the living light
export const sombraMundo = () => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { tLam: UM.tLam }, side: THREE.DoubleSide, vertexShader: 'in vec4 aMat; in vec2 aUV; out vec2 vU; flat out float vK; void main() { vK = aMat.x; vU = aUV / 32767.0; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }', fragmentShader: 'precision highp float; in vec2 vU; flat in float vK; layout(location = 0) out vec4 o; uniform sampler2D tLam; void main() { if (vK > 19.5 && vK < 20.5 && texture(tLam, vU).a < 0.5) { discard; } o = vec4(1); }' });
// screens that show what the cameras see: the office monitors
export const materialPantalla = (u) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { ...UM, ...u }, vertexShader: 'out vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }', fragmentShader: /* glsl */`precision highp float; in vec2 vU; layout(location = 0) out vec4 sale; uniform sampler2D tVe; uniform float uSale, uTiempo, uViva, uSube; uniform vec4 uCapas; float r(vec2 p) { return fract(sin(dot(p + fract(uTiempo) * 7.0, vec2(12.9, 78.2))) * 43758.5); }
  void main() { vec2 q = vU * 2.0 - 1.0; q *= 1.0 + 0.05 * dot(q.yx, q.yx); vec2 s = q * 0.5 + 0.5; if (abs(q.x) > 1.0 || abs(q.y) > 1.0) { sale = vec4(0, 0, 0, 1); return; } float n = r(floor(s * vec2(160.0, 120.0))); vec3 c = texture(tVe, s).rgb; float gr = dot(c, vec3(0.3, 0.6, 0.1)) * uSube; c = vec3(gr / (0.32 + gr)) * 0.62; c = mix(vec3(0.05, 0.07, 0.09) + n * 0.10, c, uViva); c = mix(c, vec3(n), uSale * uViva); c *= 0.82 + 0.18 * sin(s.y * 520.0); c *= 1.0 - 0.45 * dot(q * 0.75, q * 0.75); sale = vec4(c * vec3(0.72, 1.0, 1.12) * 2.1 * uCapas.y, 1.0); }` });

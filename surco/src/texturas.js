// The skin of each world, painted by the card when it is needed: color, dents, shine and metal. Nothing is downloaded.
import * as THREE from 'three';
import { U } from './materia.js';
import { pantalla } from './imagen.js';

const RUIDO = /* glsl */ `
  varying vec2 vUv;
  float h1(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  vec2 h2(vec2 p) { return vec2(h1(p), h1(p + 17.7)); }
  float vn(vec2 p, float per) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h1(mod(i, per)), h1(mod(i + vec2(1.0, 0.0), per)), f.x), mix(h1(mod(i + vec2(0.0, 1.0), per)), h1(mod(i +
      1.0, per)), f.x), f.y);
  }
  float vn2(vec2 p, vec2 per) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h1(mod(i, per)), h1(mod(i + vec2(1.0, 0.0), per)), f.x), mix(h1(mod(i + vec2(0.0, 1.0), per)), h1(mod(i +
      1.0, per)), f.x), f.y);
  }
  float fbm(vec2 p, float per) {
    float s = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) { s += a * vn(p * per, per); per *= 2.0; a *= 0.5; }
    return s;
  }
  vec3 wor(vec2 p, float per) {
    vec2 i = floor(p * per), f = fract(p * per);
    float a = 9.0, b = 9.0, id = 0.0;
    for (int y = -1; y <= 1; y++) {
      for (int x = -1; x <= 1; x++) {
        vec2 g = vec2(x, y), o = h2(mod(i + g, per));
        float d = length(g + o - f);
        if (d < a) { b = a; a = d; id = h1(mod(i + g, per) + 3.1); }
        else if (d < b) { b = d; }
      }
    }
    return vec3(a, b - a, id);
  }
  float raya(vec2 p, float n, float per) { return vn2(vec2(p.x * per, p.y * n), vec2(per, n)); }
`;
// each recipe fills: c color, a shade, z height, r roughness, m metal
const PIEL = {
  vinilo: `
    float n = 16.0, k = floor(p.y * n), y = fract(p.y * n), id = h1(vec2(k, 3.0));
    float bor = pow(abs(y * 2.0 - 1.0), 6.0);
    z = 0.5 - 0.42 * bor + 0.05 * raya(p, 256.0, 4.0);
    c = vec3(0.022, 0.022, 0.027) * (0.8 + 0.5 * id);
    if (id > 0.86) { c = vec3(0.24, 0.018, 0.03); }
    else if (id > 0.78) { c = vec3(0.30, 0.13, 0.02); }
    else if (id < 0.07) { c = vec3(0.03, 0.09, 0.20); }
    float po = smoothstep(0.52, 0.8, fbm(p, 6.0));
    r = 0.24 + 0.30 * po + 0.1 * raya(p, 128.0, 8.0);
    c += 0.02 * po;
    a = 1.0 - 0.7 * bor;
  `,
  piano: `
    float t = floor(p.y * 4.0), fr = fract(p.y * 4.0);
    vec2 q = vec2(p.x + h1(vec2(t, 1.0)), p.y);
    float an = raya(vec2(q.x, q.y + 0.012 * vn(q * 6.0, 6.0)), 96.0, 3.0), fi = raya(q, 384.0, 14.0);
    c = mix(vec3(0.34, 0.165, 0.062), vec3(0.60, 0.345, 0.15), an) * (0.80 + 0.30 * fi) * (0.82 + 0.3 * h1(vec2(t, 9.0)));
    float ju = smoothstep(0.03, 0.0, min(fr, 1.0 - fr));
    c *= 1.0 - 0.75 * ju;
    z = 0.5 + 0.05 * fi - 0.35 * ju;
    r = 0.30 + 0.12 * an + 0.2 * smoothstep(0.55, 0.75, fbm(p + 3.0, 5.0));
    a = 1.0 - 0.5 * ju;
  `,
  cinta: `
    float l = raya(p, 512.0, 6.0) * 0.6 + raya(p + 0.3, 170.0, 3.0) * 0.4, de = smoothstep(0.50, 0.85, fbm(p, 5.0));
    vec2 pa = floor(p * 2.0), pq = fract(p * 2.0) - 0.5, pb = abs(pq);
    float cual = mod(pa.x + 2.0 * pa.y, 4.0);
    m = 1.0;
    c = mix(vec3(0.44, 0.43, 0.42), vec3(0.62, 0.60, 0.57), l) * (1.0 - 0.10 * de) * (0.86 + 0.09 * cual);
    r = 0.28 + 0.16 * l + 0.14 * de;
    z = 0.5 + 0.03 * l;
    // the top of a tape deck: plates with a seam, one with slots, one with a dial and one with a scale
    float ju = smoothstep(0.486, 0.492, max(pb.x, pb.y)), hu = 0.0, gr = 0.0;
    if (cual < 0.5) {
      vec2 k = vec2(abs(fract(pq.x * 12.0) - 0.5), pb.y);
      hu = smoothstep(0.20, 0.13, k.x) * smoothstep(0.24, 0.225, k.y) * step(pb.x, 0.291);
    } else if (cual < 1.5) {
      float d = length(pq), an = atan(pq.y, pq.x);
      gr = smoothstep(0.008, 0.003, abs(d - 0.27)) + smoothstep(0.10, 0.05, abs(fract(an * 24.0 / 6.2832) - 0.5)) * step(0.29, d) * step(d, 0.335);
      hu = smoothstep(0.075, 0.066, d);
      z += 0.10 * smoothstep(0.20, 0.19, d) * (1.0 - hu);
    } else if (cual > 2.5) {
      float al = mod(floor(pq.x * 40.0), 5.0) < 0.5 ? 0.13 : 0.07;
      gr = smoothstep(0.28, 0.12, abs(fract(pq.x * 40.0) - 0.5)) * step(0.0, pq.y + 0.10) * step(pq.y + 0.10, al) * step(pb.x, 0.34) + smoothstep(0.007, 0.003, abs(pq.y + 0.11)) * step(pb.x, 0.35);
    }
    gr = min(gr, 1.0);
    c = mix(c, vec3(0.035, 0.030, 0.028), max(hu, 0.85 * gr));
    r = mix(r, 0.75, max(hu, gr));
    m = mix(m, 0.0, max(hu, gr));
    z -= 0.45 * hu + 0.40 * ju + 0.08 * gr;
    vec2 s = abs(fract(p * 2.0) - 0.5);
    float t = length(s - 0.42);
    float cab = smoothstep(0.040, 0.034, t);
    z += 0.25 * cab;
    c = mix(c, vec3(0.75, 0.62, 0.42), cab);
    vec2 e = fract(p * 2.0) - 0.5;
    e = abs(e) - 0.42;
    float ra = smoothstep(0.008, 0.004, abs(e.x + e.y * 0.6)) * cab;
    z -= 0.3 * ra;
    a = (1.0 - 0.6 * ra - 0.5 * smoothstep(0.052, 0.040, t) * (1.0 - cab)) * (1.0 - 0.75 * ju) * (1.0 - 0.8 * hu);
  `,
  arena: `
    float mu = fbm(p, 4.0), gr = vn(p * 256.0, 256.0), ma = smoothstep(0.40, 0.80, mu);
    m = 1.0;
    float l = raya(p, 300.0, 5.0);
    c = mix(vec3(0.78, 0.50, 0.19), vec3(0.50, 0.30, 0.13), ma * 0.7) * (0.85 + 0.2 * l);
    r = 0.28 + 0.12 * l + 0.14 * ma;
    z = 0.5 + 0.03 * l - 0.04 * ma;
    float X = sin(p.x * 25.1327) * sin(p.y * 12.566) - 0.75 * sin(p.x * 12.566) * sin(p.y * 25.1327), li = smoothstep(0.21,
      0.03, abs(X)) * smoothstep(0.18, 0.5, gr + 0.25 * mu);
    c = mix(c, vec3(0.80, 0.64, 0.40) * (0.75 + 0.5 * gr), li);
    m = mix(m, 0.0, li);
    r = mix(r, 0.95, li);
    z += li * (0.10 + 0.12 * gr);
    // each figure stands on its own plate, held by a screw on every corner
    vec2 pb = abs(fract(p * 2.0) - 0.5);
    float ju = smoothstep(0.484, 0.491, max(pb.x, pb.y)), to = length(pb - 0.44), cab = smoothstep(0.022, 0.018, to);
    c = mix(c, vec3(0.70, 0.62, 0.50), cab);
    m = mix(m, 1.0, cab);
    r = mix(r, 0.25, cab);
    z += 0.2 * cab - 0.4 * ju;
    a = (1.0 - 0.8 * ju) * (1.0 - 0.6 * smoothstep(0.034, 0.022, to) * (1.0 - cab));
  `,
  cristal: `
    vec3 w = wor(p, 5.0), v = wor(p + 0.37, 11.0);
    float bo = smoothstep(0.05, 0.0, w.y);
    c = mix(vec3(0.07, 0.17, 0.24), vec3(0.20, 0.36, 0.46), w.z) + 0.10 * smoothstep(0.03, 0.0, v.y);
    z = 0.5 + 0.22 * w.z * (1.0 - w.x) + 0.10 * v.z * v.x - 0.15 * bo;
    r = 0.06 + 0.10 * w.z + 0.35 * smoothstep(0.6, 0.8, fbm(p, 6.0));
    c += 0.22 * bo;
    a = 1.0;
  `,
  organo: `
    float n = 6.0, x = fract(p.x * n), k = floor(p.x * n), pli = 0.5 - 0.5 * cos(x * 6.2832 * 2.0);
    float ve = raya(p.yx + vec2(0.0, 0.01 * vn(p * 5.0, 5.0)), 220.0, 4.0);
    float cap = smoothstep(0.90, 0.92, fract(p.y));
    c = mix(vec3(0.085, 0.040, 0.018), vec3(0.20, 0.10, 0.045), ve) * (0.8 + 0.3 * h1(vec2(k, 4.0)));
    z = 0.35 + 0.35 * pli * (1.0 - cap) + 0.03 * ve;
    r = 0.38 + 0.14 * ve;
    a = 0.45 + 0.55 * mix(pli, 1.0, cap);
    float oro = smoothstep(0.012, 0.006, abs(fract(p.y) - 0.90)) + smoothstep(0.012, 0.006, abs(fract(p.y) - 0.985));
    c = mix(c, vec3(0.86, 0.56, 0.20), oro);
    m = oro;
    r = mix(r, 0.26, oro);
  `,
  valvulas: `
    vec3 w = wor(p, 26.0);
    float g = 1.0 - w.x;
    c = mix(vec3(0.10, 0.115, 0.105), vec3(0.17, 0.185, 0.165), g) ;
    z = 0.45 + 0.10 * g;
    r = 0.32 + 0.14 * w.z;
    m = 0.15;
    vec2 q = fract(p * 8.0) - 0.5;
    float fila = step(0.5, fract(p.y));
    float ag = smoothstep(0.30, 0.27, length(q)) * fila;
    z -= 0.45 * ag;
    c = mix(c, vec3(0.012, 0.008, 0.006), ag);
    a = 1.0 - 0.85 * ag;
    float ox = smoothstep(0.60, 0.78, fbm(p + 1.7, 5.0));
    c = mix(c, vec3(0.16, 0.07, 0.03), ox * 0.6 * (1.0 - ag));
    r += 0.3 * ox;
  `,
  modular: `
    float g = vn(p * 256.0, 256.0);
    c = vec3(0.045, 0.048, 0.056) * (0.85 + 0.3 * g);
    r = 0.42 + 0.1 * g;
    m = 0.4;
    z = 0.5 + 0.02 * g;
    vec2 q = fract(p * 4.0) - 0.5, id = floor(p * 4.0);
    float t = h1(id + 2.0), d = length(q);
    float tu = smoothstep(0.23, 0.215, d) - smoothstep(0.135, 0.12, d), ho = smoothstep(0.13, 0.115, d);
    if (t > 0.42) {
      z += 0.22 * tu - 0.45 * ho;
      c = mix(c, vec3(0.62, 0.62, 0.64), tu);
      m = mix(m, 1.0, tu);
      r = mix(r, 0.22, tu);
      c = mix(c, vec3(0.006), ho);
      a = 1.0 - 0.8 * ho;
    }
    float li = smoothstep(0.012, 0.006, abs(d - 0.32)) * step(0.42, t) + smoothstep(0.012, 0.006, abs(q.x)) * step(0.32,
      abs(q.y)) * step(0.65, t) + smoothstep(0.012, 0.006, abs(q.y)) * step(0.32, abs(q.x)) * step(t, 0.3);
    c = mix(c, vec3(0.70, 0.72, 0.75), clamp(li, 0.0, 1.0) * 0.8);
    vec2 b = abs(fract(p) - 0.5);
    float ju = smoothstep(0.494, 0.498, max(b.x, b.y));
    z -= 0.3 * ju;
    a *= 1.0 - 0.6 * ju;
  `,
};
export function crearTexturas(r) {
  const N = 1024,
    blanco = (tipo, color) => {
      const t = new THREE.WebGLRenderTarget(N, N, {
        type: tipo,
        minFilter: color ? THREE.LinearMipmapLinearFilter : THREE.NearestFilter,
        magFilter: color ? THREE.LinearFilter : THREE.NearestFilter,
        wrapS: THREE.RepeatWrapping,
        wrapT: THREE.RepeatWrapping,
        generateMipmaps: color,
        depthBuffer: false,
        anisotropy: color ? 8 : 1,
      });
      return t;
    };
  const alto = blanco(THREE.HalfFloatType, false),
    t1 = blanco(THREE.UnsignedByteType, true),
    t2 = blanco(THREE.UnsignedByteType, true),
    esc = new THREE.Scene(),
    cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
    hechos = {};
  U.uSup1.value = t1.texture;
  U.uSup2.value = t2.texture;
  const cuerpo = (id, fin) =>
    `${RUIDO} void main() { vec2 p = vUv; vec3 c = vec3(0.1); float a = 1.0, z = 0.5, r = 0.5, m = 0.0; ${PIEL[id]} ${fin} }`;
  return {
    vestir(id) {
      hechos[id] ??= [
        pantalla(cuerpo(id, 'gl_FragColor = vec4(z, r, m, 1.0);'), {}),
        pantalla(cuerpo(id, 'gl_FragColor = vec4(sqrt(clamp(c, 0.0, 1.0)), clamp(a, 0.0, 1.0));'), {}),
      ];
      const nor = (hechos.nor ??= pantalla(
        `
          varying vec2 vUv;
          uniform sampler2D t;
          void main() {
            float e = 1.0 / 1024.0;
            vec4 q = texture2D(t, vUv);
            float x = texture2D(t, vUv + vec2(e, 0.0)).r - texture2D(t, vUv - vec2(e, 0.0)).r, y = texture2D(t, vUv + vec2(0.0,
              e)).r - texture2D(t, vUv - vec2(0.0, e)).r;
            vec2 n = -vec2(x, y) * 7.0;
            n /= sqrt(1.0 + dot(n, n));
            gl_FragColor = vec4(n * 0.5 + 0.5, q.g, q.b);
          }
        `,
        { t: { value: alto.texture } },
      ));
      const antes = r.getRenderTarget();
      for (const [m, d] of [
        [hechos[id][0], alto],
        [hechos[id][1], t1],
        [nor, t2],
      ]) {
        esc.clear();
        esc.add(m);
        r.setRenderTarget(d);
        r.render(esc, cam);
      }
      r.setRenderTarget(antes);
    },
    t1,
    t2,
  };
}

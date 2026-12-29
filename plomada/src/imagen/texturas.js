// Loads the photographed materials into two texture arrays and draws by code what no photo gives: growth rings, cracks, leaves and noise.
import * as THREE from 'three';

export const CAPAS = ['pasto', 'tierra', 'suelo', 'arena', 'piedra', 'pizarra', 'pino', 'roble', 'tablas', 'viejas', 'viga', 'adoquin', 'laja', 'ladrillo', 'grava', 'nieve', 'paja', 'hojarasca', 'musgo', 'cantera', 'cuero', 'hierro', 'oxido', 'lino'];
export const ANILLOS = 24, N_CAPAS = 25;
const K = Object.fromEntries(CAPAS.map((n, i) => [n, i])); K.anillos = ANILLOS;

// top, side, bottom, broken · tiles per metre, relief, roughness, 0 · tint, 1 if the ground is wide and natural · tint of the broken face, same flag
const g = [1, 1, 1];
const FILAS = {
  1: [['pizarra', 'pizarra', 'pizarra', 'pizarra'], [0.5, 1, 1], [0.6, 0.6, 0.65, 1], [0.6, 0.6, 0.65, 1]], 2: [['piedra', 'piedra', 'piedra', 'cantera'], [0.4, 1.1, 1], [0.62, 0.63, 0.64, 1], [0.82, 0.92, 1.05, 1]],
  3: [['tierra', 'tierra', 'tierra', 'tierra'], [0.42, 1.1, 1], [0.74, 0.70, 0.66, 1], [0.66, 0.60, 0.55, 1]], 4: [['pasto', 'tierra', 'tierra', 'tierra'], [0.5, 1, 1], [0.62, 0.78, 0.42, 1], [0.66, 0.60, 0.55, 1]],
  5: [['arena', 'arena', 'arena', 'arena'], [0.5, 1, 1], [1, 0.97, 0.9, 1], [0.9, 0.87, 0.8, 1]], 6: [['grava', 'grava', 'grava', 'grava'], [0.6, 1.2, 1], [0.95, 0.92, 0.9, 1], [0.8, 0.8, 0.8, 1]],
  7: [['anillos', 'pino', 'anillos', 'anillos'], [0.6, 1.4, 1], [0.98, 0.80, 0.64, -0.65], [1.05, 0.9, 0.7, 0]], 9: [['anillos', 'roble', 'anillos', 'anillos'], [0.6, 1.4, 1], [0.74, 0.66, 0.57, 0], [1, 0.82, 0.62, 0]],
  11: [['tablas', 'tablas', 'tablas', 'tablas'], [0.5, 1, 1], [0.9, 0.84, 0.78, 0], [1.1, 0.98, 0.85, 0]], 12: [['viejas', 'viejas', 'viejas', 'viejas'], [0.5, 1.1, 1], [1.05, 0.98, 0.92, 0], [1.5, 1.3, 1.05, 0]], 13: [['anillos', 'viga', 'anillos', 'anillos'], [0.55, 1.2, 1], [0.92, 0.80, 0.68, 0], [1.1, 0.9, 0.7, 0]],
  14: [['adoquin', 'adoquin', 'adoquin', 'cantera'], [0.5, 1.2, 1], [2.1, 2.05, 2, 0], [0.82, 0.92, 1.05, 0]], 15: [['ladrillo', 'ladrillo', 'ladrillo', 'cantera'], [0.5, 1.1, 1], [1.42, 1.38, 1.32, -0.6], [0.82, 0.92, 1.05, 0]],
  19: [['nieve', 'tierra', 'nieve', 'nieve'], [0.4, 0.8, 1], [1, 1.02, 1.06, 1], [0.95, 0.98, 1.05, 1]], 20: [['paja', 'paja', 'paja', 'paja'], [0.5, 1.2, 1], [1.9, 1.6, 1.12, 0], [2.2, 1.85, 1.25, 0]],
  21: [['nieve', 'nieve', 'nieve', 'nieve'], [0.5, 0.4, 0.2], [0.5, 0.6, 0.6, 0], [0.6, 0.7, 0.7, 0]], 30: [['laja', 'laja', 'laja', 'cantera'], [0.5, 1.2, 1], [0.92, 0.92, 0.92, 0], [0.82, 0.92, 1.05, 0]],
  40: [['hierro', 'hierro', 'hierro', 'hierro'], [0.8, 1, 0.9], [0.9, 0.9, 0.95, 0], [1, 1, 1, 0]], 41: [['cuero', 'cuero', 'cuero', 'cuero'], [1.2, 0.4, 1.35], [0.86, 1.22, 3.3, 0], [1, 1, 1, 0]], 42: [['lino', 'lino', 'lino', 'lino'], [1.5, 1, 1], [0.30, 0.37, 0.42, 0], [1, 1, 1, 0]],
  43: [['pizarra', 'pizarra', 'pizarra', 'pizarra'], [1.5, 1, 1], [0.5, 0.3, 0.2, 0], [1, 1, 1, 0]], 45: [['nieve', 'nieve', 'nieve', 'nieve'], [0.5, 0.1, 0.1], [0.75, 0.9, 0.95, 0], [1, 1, 1, 0]], 46: [['viga', 'viga', 'viga', 'viga'], [1.4, 1, 1], [0.8, 0.64, 0.48, 0], [1, 1, 1, 0]],
  47: [['lino', 'lino', 'lino', 'lino'], [1.5, 1.3, 1], [0.62, 0.16, 0.12, 0], [1, 1, 1, 0]], 48: [['oxido', 'oxido', 'oxido', 'oxido'], [0.8, 1, 1], [0.7, 0.62, 0.55, 0], [1, 1, 1, 0]],
};
// looks of the sculpted models: layer, tiles per metre, relief, roughness, tint
for (const [m, c, e, r, u, t] of [[49, 'lino', 2.4, 0.9, 1, [2.05, 1.40, 0.84]], [50, 'cuero', 2.6, 0.5, 1, [0.36, 0.86, 4.6]], [51, 'cuero', 2.2, 0.6, 1, [0.84, 1.75, 7.6]], [52, 'lino', 2.5, 0.5, 1, [2.2, 1.50, 0.92]], [53, 'cuero', 3, 0.6, 0.7, [2.6, 0.22, 0.16]], [54, 'arena', 1.6, 0.4, 0.6, [1.5, 1.3, 1.0]], [55, 'cuero', 1, 0, 0.1, [0.04, 0.035, 0.03]], [56, 'hierro', 1.3, 0.5, 0.55, [2.6, 1.55, 0.62]], [57, 'pizarra', 2.4, 1.4, 0.55, [0.22, 0.22, 0.24]], [58, 'cuero', 2.4, 0.7, 0.55, [1.7, 3.1, 19]], [59, 'cuero', 2, 1, 1, [1.9, 2.7, 9.5]], [60, 'hierro', 1.4, 0.35, 0.42, [2.4, 2.4, 2.45]], [61, 'cuero', 1.6, 0.8, 0.5, [2.4, 0.8, 0.3]], [8, 'musgo', 2, 0.6, 1, [0.6, 0.9, 0.4]]]) { FILAS[m] ??= [[c, c, c, c], [e, r, u], [...t, 0], [...t, 0]]; }
FILAS[16] = FILAS[17] = FILAS[18] = FILAS[2]; FILAS[24] = FILAS[31] = FILAS[7]; FILAS[28] = FILAS[40];
export const FILA_DE = FILAS;

export function tablaMateriales() {
  const d = new Float32Array(64 * 16); const pon = (m, k, v) => { d.set(v, (m * 4 + k) * 4); };
  for (let m = 0; m < 64; m++) { const f = FILAS[m] ?? FILAS[2]; pon(m, 0, f[0].map((n) => K[n])); pon(m, 1, [...f[1], 0]); pon(m, 2, f[2]); pon(m, 3, f[3] ?? [...g, 0]); }
  const t = new THREE.DataTexture(d, 4, 64, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t;
}

const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const azarDe = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

// Growth rings of a cut trunk: one full section per block
function anillos(L) {
  const a = new Uint8Array(L * L * 4), b = new Uint8Array(L * L * 4), h = new Float32Array(L * L), az = azarDe(5), fase = Array.from({ length: 8 }, () => az() * 6.28);
  for (let y = 0; y < L; y++) {
    for (let x = 0; x < L; x++) {
      const u = (x + 0.5) / L * 2 - 1, v = (y + 0.5) / L * 2 - 1, an = Math.atan2(v, u); let r = Math.hypot(u + 0.06, v - 0.04) * (1 + 0.05 * Math.sin(an * 2 + fase[0]) + 0.03 * Math.sin(an * 5 + fase[1]) + 0.012 * Math.sin(an * 13 + fase[2])); r = Math.min(r, 1.35);
      const n = r * 15 + 0.5 * Math.sin(r * 9 + fase[3]), f = n - Math.floor(n), raya = Math.pow(f, 3.5), poro = az(), rad = Math.pow(Math.abs(Math.sin(an * 23 + Math.sin(r * 14) * 0.4 + fase[4])), 40) * 0.25, raja = Math.pow(Math.abs(Math.cos(an * 1.5 + fase[5] + 0.08 * Math.sin(r * 22))), 2600) * Math.min(1, r * 1.6);
      const dur = Math.max(0, 1 - r * 0.9), o = (y * L + x) * 4, k = 1 - 0.34 * raya - 0.10 * poro - 0.12 * rad - 0.55 * raja; a[o] = 255 * Math.sqrt(Math.max(0, (0.56 - 0.12 * dur) * k)); a[o + 1] = 255 * Math.sqrt(Math.max(0, (0.38 - 0.13 * dur) * k)); a[o + 2] = 255 * Math.sqrt(Math.max(0, (0.21 - 0.09 * dur) * k)); h[y * L + x] = 0.6 - 0.18 * raya - 0.5 * raja + 0.10 * poro; a[o + 3] = 255 * Math.max(0, h[y * L + x]);
    }
  }
  for (let y = 0; y < L; y++) { for (let x = 0; x < L; x++) { const o = (y * L + x) * 4, dx = h[y * L + (x + 1) % L] - h[y * L + (x + L - 1) % L], dy = h[((y + 1) % L) * L + x] - h[((y + L - 1) % L) * L + x]; b[o] = 128 - 200 * dx; b[o + 1] = 128 + 200 * dy; b[o + 2] = 205; b[o + 3] = 255 * Math.min(1, 0.5 + h[y * L + x]); } }
  return [a, b];
}

async function leer(bajar, ruta, L) {
  const m = await createImageBitmap(new Blob([await bajar(ruta)], { type: 'image/webp' }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), c = typeof OffscreenCanvas === 'undefined' ? lienzo(L, L) : new OffscreenCanvas(L, L), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(m, 0, 0, L, L); m.close(); return x.getImageData(0, 0, L, L).data;
}
export async function materiales(bajar, L, nitidez, avanza) {
  let A = new Uint8Array(L * L * 4 * N_CAPAS), N = new Uint8Array(L * L * 4 * N_CAPAS), hechas = 0;
  const una = async (n, i) => {
    const [c, v, h] = await Promise.all([leer(bajar, `texturas/c_${n}.webp`, L), leer(bajar, `texturas/n_${n}.webp`, L), leer(bajar, `texturas/h_${n}.webp`, L)]), o = i * L * L * 4;
    for (let p = 0; p < L * L * 4; p += 4) { A[o + p] = c[p]; A[o + p + 1] = c[p + 1]; A[o + p + 2] = c[p + 2]; A[o + p + 3] = h[p]; N[o + p] = v[p]; N[o + p + 1] = v[p + 1]; N[o + p + 2] = v[p + 2]; N[o + p + 3] = h[p + 1]; } avanza(++hechas / CAPAS.length);
  };
  for (let i = 0; i < CAPAS.length; i += 6) { await Promise.all(CAPAS.slice(i, i + 6).map((n, k) => una(n, i + k))); }
  const [a, b] = anillos(L); A.set(a, ANILLOS * L * L * 4); N.set(b, ANILLOS * L * L * 4);
  const hace = (d) => { const t = new THREE.DataArrayTexture(d, L, L, N_CAPAS); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = nitidez; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; return t; };
  const r = { color: hace(A), normal: hace(N) }; A = N = null; return r; // the small function above shares this scope, and through it 200 MB of pixels stayed alive after the upload
}

// Distance to a crack network, and which way its walls lean
export function grietas(L = 256) {
  const P = 6, az = azarDe(77), pts = Array.from({ length: P * P }, () => [az(), az()]), h = new Float32Array(L * L), orden = new Float32Array(L * L), d = new Uint8Array(L * L * 4);
  const nudo = Array.from({ length: 64 }, () => az()), rn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, q = (a, b) => nudo[((a & 7) + (b & 7) * 8)]; return (q(xi, yi) * (1 - fx) + q(xi + 1, yi) * fx) * (1 - fy) + (q(xi, yi + 1) * (1 - fx) + q(xi + 1, yi + 1) * fx) * fy; };
  for (let y = 0; y < L; y++) {
    for (let x = 0; x < L; x++) {
      const u = x / L * P + (rn(x / L * 8, y / L * 8) - 0.5) * 0.7 + (rn(x / L * 32, y / L * 32) - 0.5) * 0.22, v = y / L * P + (rn(x / L * 8 + 3, y / L * 8 + 5) - 0.5) * 0.7 + (rn(x / L * 32 + 1, y / L * 32) - 0.5) * 0.22; let a = 9, b = 9, A = [0, 0], C = [0, 0];
      for (let j = -1; j <= 1; j++) { for (let i = -1; i <= 1; i++) { const cx = Math.floor(u) + i, cy = Math.floor(v) + j, p = pts[((cx % P + P) % P) + ((cy % P + P) % P) * P], q = Math.hypot(cx + p[0] - u, cy + p[1] - v); if (q < a) { b = a; C = A; a = q; A = [cx + p[0], cy + p[1]]; } else if (q < b) { b = q; C = [cx + p[0], cy + p[1]]; } } } h[y * L + x] = Math.min(1, (b - a) * 1.6);
      const nx = C[0] - A[0], ny = C[1] - A[1], recta = Math.abs(nx * 0.93 + ny * 0.36) / (Math.hypot(nx, ny) + 1e-4); orden[y * L + x] = 1 - Math.max(0, Math.min(1, (recta - 0.45) / 0.5)); // which cracks open first: those that run the same way, so they join in long lines instead of drawing a net
    }
  }
  for (let y = 0; y < L; y++) { for (let x = 0; x < L; x++) { const o = (y * L + x) * 4, e = 1.5; d[o] = 255 * h[y * L + x]; d[o + 1] = 255 * orden[y * L + x]; d[o + 2] = Math.max(0, Math.min(255, 128 + 255 * e * (h[y * L + (x + 1) % L] - h[y * L + (x + L - 1) % L]))); d[o + 3] = Math.max(0, Math.min(255, 128 - 255 * e * (h[((y + 1) % L) * L + x] - h[((y + L - 1) % L) * L + x]))); } }
  const t = new THREE.DataTexture(d, L, L); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
// Tileable clouds of noise: wind gusts, cloud shadows, mist
export function ruido(L = 256) {
  const d = new Uint8Array(L * L * 4), suma = Array.from({ length: 4 }, () => new Float32Array(L * L)), az = azarDe(9);
  for (let c = 0; c < 4; c++) { for (let o = 0; o < 6; o++) { const P = 4 << o, q = Float32Array.from({ length: P * P }, az), am = 0.5 ** o; for (let y = 0; y < L; y++) { for (let x = 0; x < L; x++) { const u = x / L * P, v = y / L * P, xi = Math.floor(u), yi = Math.floor(v); let fx = u - xi, fy = v - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); const a = q[xi % P + (yi % P) * P], b = q[(xi + 1) % P + (yi % P) * P], e = q[xi % P + ((yi + 1) % P) * P], f = q[(xi + 1) % P + ((yi + 1) % P) * P]; suma[c][y * L + x] += am * ((a * (1 - fx) + b * fx) * (1 - fy) + (e * (1 - fx) + f * fx) * fy); } } } }
  for (let c = 0; c < 4; c++) { let m = 9, M = -9; for (const v of suma[c]) { m = Math.min(m, v); M = Math.max(M, v); } for (let i = 0; i < L * L; i++) { d[i * 4 + c] = 255 * (suma[c][i] - m) / (M - m); } }
  const t = new THREE.DataTexture(d, L, L); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

// Leaf cards: two pine twigs above, two oak sprigs below. Each leaf is painted twice, once with its colour and once with the way it faces
export function hojas(L = 1024) {
  const c = lienzo(L, L), n = lienzo(L, L), x = c.getContext('2d'), m = n.getContext('2d'), H = L / 2, az = azarDe(31); m.fillStyle = 'rgb(128,128,255)'; m.fillRect(0, 0, L, L);
  const color = (r, g, b) => `rgb(${r | 0},${g | 0},${b | 0})`, normal = (a, i) => color(128 + Math.cos(a) * 127 * i, 128 - Math.sin(a) * 127 * i, 200);
  const dentro = (i, j, f) => { for (const k of [x, m]) { k.save(); k.beginPath(); k.rect(i * H, j * H, H, H); k.clip(); k.translate(i * H + H / 2, j * H + H); k.scale(H / 512, H / 512); } f(); x.restore(); m.restore(); };
  const linea = (x0, y0, x1, y1, w, col, nor) => { for (const [k, s] of [[x, col], [m, nor]]) { k.strokeStyle = s; k.lineWidth = w; k.lineCap = 'round'; k.beginPath(); k.moveTo(x0, y0); k.lineTo(x1, y1); k.stroke(); } };
  const rama = (x0, y0, a, l, g) => {
    const x1 = x0 + Math.cos(a) * l, y1 = y0 + Math.sin(a) * l; linea(x0, y0, x1, y1, g, color(92, 66, 48), normal(0, 0));
    const N = Math.floor(l / 2.6); for (let i = 0; i < N; i++) { const t = i / N, px = x0 + (x1 - x0) * t, py = y0 + (y1 - y0) * t, s = i % 2 ? 1 : -1, b = a + s * (0.55 + az() * 0.55), q = (46 - 20 * t) * (0.7 + 0.5 * az()), v = az(); linea(px, py, px + Math.cos(b) * q, py + Math.sin(b) * q, 3.1, color(62 + 34 * v + 30 * t, 92 + 36 * v + 34 * t, 58 + 16 * v), normal(b + 1.57 * s, 0.6)); }
  };
  for (let i = 0; i < 2; i++) { dentro(i, 0, () => { rama(0, 0, -Math.PI / 2, 490, 9); for (let k = 0; k < 13; k++) { const t = 0.05 + k / 14 * 0.86, s = k % 2 ? 1 : -1; rama(0, -490 * t, -Math.PI / 2 + s * (0.85 + 0.2 * az()), (1 - t) * 210 + 74, 5); } }); }
  const hoja = (px, py, a, l) => {
    const v = az(), f = az() * 6.28; for (const [k, s] of [[x, color(98 + 44 * v, 122 + 36 * v, 48 + 20 * v)], [m, normal(f, 0.55)]]) { k.save(); k.translate(px, py); k.rotate(a); k.fillStyle = s; k.beginPath(); k.moveTo(0, 0); for (let q = 1; q <= 4; q++) { const u = q / 4.4, w = Math.sin(Math.min(1, u * 1.05) * Math.PI) * 0.34 + 0.05; k.quadraticCurveTo(l * (u - 0.17), -l * w * 1.25, l * u, -l * w * 0.72); } k.quadraticCurveTo(l * 1.05, -l * 0.06, l * 1.04, 0); for (let q = 4; q >= 1; q--) { const u = q / 4.4, w = Math.sin(Math.min(1, u * 1.05) * Math.PI) * 0.34 + 0.05; k.quadraticCurveTo(l * (u + 0.06), l * w * 1.25, l * (u - 0.1), l * w * 0.72); } k.closePath(); k.fill(); k.restore(); }
    linea(px, py, px + Math.cos(a) * l * 0.96, py + Math.sin(a) * l * 0.96, 1.8, color(150 + 30 * v, 160 + 25 * v, 88), normal(f, 0.2)); for (let q = 1; q < 5; q++) { for (const s of [-1, 1]) { const u = q / 5.4, bx = px + Math.cos(a) * l * u, by = py + Math.sin(a) * l * u; linea(bx, by, bx + Math.cos(a + s * 0.8) * l * 0.2, by + Math.sin(a + s * 0.8) * l * 0.2, 1, color(136, 150, 80), normal(f, 0.3)); } }
  };
  for (let i = 0; i < 2; i++) { dentro(i, 1, () => { linea(0, 0, 8, -330, 8, color(96, 78, 60), normal(0, 0)); for (let k = 0; k < 9; k++) { const t = 0.12 + k / 10, s = k % 2 ? 1 : -1, a = -Math.PI / 2 + s * (0.7 + 0.3 * az()), l = 130 * (1.15 - t * 0.5), bx = 8 * t, by = -330 * t, ex = bx + Math.cos(a) * l, ey = by + Math.sin(a) * l; linea(bx, by, ex, ey, 4, color(100, 84, 60), normal(0, 0)); for (let q = 0; q < 8; q++) { const u = 0.25 + q / 8 * 0.85; hoja(bx + (ex - bx) * u, by + (ey - by) * u, a + (az() - 0.5) * 2.6, 54 + 26 * az()); } } for (let k = 0; k < 30; k++) { hoja((az() - 0.5) * 270, -110 - az() * 285, -Math.PI / 2 + (az() - 0.5) * 3.2, 52 + 30 * az()); } }); }
  // spread the colour under the transparent edge, or the small mips turn the outline dark
  const d = x.getImageData(0, 0, L, L), a = d.data; for (let y = 0; y < L; y++) { for (let i = 0; i < L; i++) { const o = (y * L + i) * 4; if (a[o + 3] < 8) { const pino = y < H; a[o] = pino ? 78 : 118; a[o + 1] = pino ? 110 : 138; a[o + 2] = pino ? 64 : 56; } } }
  const hace = (datos) => { const t = new THREE.DataTexture(new Uint8Array(datos.buffer), L, L); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
  return { color: hace(a), normal: hace(m.getImageData(0, 0, L, L).data) };
}

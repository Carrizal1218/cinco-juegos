// What the player carries, the recipes and the furnace. No picture here: the interface only shows this.
import { B, I, COSA } from '../mundo/bloques.js';
const T = [B.TRONCO_PINO, B.TRONCO_ROBLE], R = [B.ADOQUIN, B.PIEDRA, B.LAJA, B.GRAVA], TB = [B.TABLAS, B.VIEJAS], p = I.PALO, h = I.LINGOTE, c = I.CUARZO;
// forma: rows of the grid; a list means any of them
export const RECETAS = [
  { da: B.TABLAS, n: 4, forma: [[T]], chica: true, dice: 'Aguantan 4 bloques sin apoyo.' }, { da: I.PALO, n: 4, forma: [[TB], [TB]], chica: true }, { da: B.MESA, n: 1, forma: [[TB, TB], [TB, TB]], chica: true, dice: 'Abre la cuadrícula de 3 por 3.' }, { da: B.ANTORCHA, n: 4, forma: [[I.CARBON], [p]], chica: true, dice: 'Alumbra, y mantiene lejos a los Escombros.' },
  { da: B.VIGA, n: 2, forma: [[T, T, T]], dice: 'La madera más larga: aguanta 9 bloques sin apoyo.' }, { da: B.HORNO, n: 1, forma: [[R, R, R], [R, 0, R], [R, R, R]] }, { da: B.LADRILLO, n: 4, forma: [[R, R], [R, R]], chica: true, dice: 'Aguanta 7 bloques y casi no se rompe.' },
  { da: I.PICO_P, n: 1, forma: [[R, R, R], [0, p, 0], [0, p, 0]] }, { da: I.HACHA_P, n: 1, forma: [[R, R], [R, p], [0, p]] }, { da: I.PALA_P, n: 1, forma: [[R], [p], [p]] }, { da: I.ESPADA_P, n: 1, forma: [[R], [R], [p]] },
  { da: I.PICO_H, n: 1, forma: [[h, h, h], [0, p, 0], [0, p, 0]] }, { da: I.HACHA_H, n: 1, forma: [[h, h], [h, p], [0, p]] }, { da: I.PALA_H, n: 1, forma: [[h], [p], [p]] }, { da: I.ESPADA_H, n: 1, forma: [[h], [h], [p]] },
  { da: B.PUERTA, n: 1, forma: [[TB, TB], [TB, TB], [TB, TB]] }, { da: B.CATRE, n: 1, forma: [[I.LANA, I.LANA], [TB, TB]], dice: 'Duerme en él para pasar la noche.' }, { da: B.COFRE, n: 1, forma: [[TB, TB, TB], [TB, 0, TB], [TB, TB, TB]] },
  { da: B.LENTE, n: 1, forma: [[h, c, h], [c, c, c], [h, c, h]], dice: 'Pesa 14 toneladas. Mira bien dónde lo pones.' },
];
export const FUNDE = { [I.MINERAL]: I.LINGOTE, [I.CARNE]: I.ASADO, [B.ARENA]: B.VIDRIO, [B.TRONCO_PINO]: I.CARBON, [B.TRONCO_ROBLE]: I.CARBON };
export const QUEMA = { [I.CARBON]: 8, [B.TRONCO_PINO]: 2, [B.TRONCO_ROBLE]: 2, [B.TABLAS]: 1, [B.VIEJAS]: 1, [I.PALO]: 0.5 };
const va = (q, id) => q === 0 || q === undefined ? !id : Array.isArray(q) ? q.includes(id) : q === id;

export class Inventario {
  constructor() { this.h = Array(36).fill(null); this.sel = 0; this.cambia = 0; }
  get mano() { return this.h[this.sel]; }
  cuenta(q) { const l = Array.isArray(q) ? q : [q]; return this.h.reduce((s, o) => s + (o && l.includes(o.id) ? o.n : 0), 0); }
  // What was just made or found goes down to the row of the hands, in exchange for something that cannot be used from there
  aLaMano(id) { const i = this.h.findIndex((o) => o?.id === id), c = COSA[id]; if (i < 9 || !(c.bloque || c.herramienta)) { return; } const k = this.h.findIndex((o, q) => q < 9 && (!o || !(COSA[o.id].bloque || COSA[o.id].herramienta || COSA[o.id].come))); if (k >= 0) { [this.h[k], this.h[i]] = [this.h[i], this.h[k]]; this.cambia++; } }
  da(id, n = 1, vida) { // returns what did not fit
    const m = COSA[id].pila ?? 64; this.cambia++; if (m > 1) { for (const o of this.h) { if (o && o.id === id && o.n < m) { const k = Math.min(n, m - o.n); o.n += k; n -= k; if (!n) { return 0; } } } } for (let i = 0; i < 36 && n; i++) { if (!this.h[i]) { const k = Math.min(n, m); this.h[i] = { id, n: k }; if (COSA[id].vida) { this.h[i].vida = vida ?? COSA[id].vida; } n -= k; } } return n;
  }
  quita(q, n) { const l = Array.isArray(q) ? q : [q]; this.cambia++; for (let i = 35; i >= 0 && n; i--) { const o = this.h[i]; if (o && l.includes(o.id)) { const k = Math.min(n, o.n); o.n -= k; n -= k; if (!o.n) { this.h[i] = null; } } } return n; }
  gastaMano(n = 1) { const o = this.mano; if (!o) { return; } this.cambia++; o.n -= n; if (o.n <= 0) { this.h[this.sel] = null; } }
  usaMano(n = 1) { const o = this.mano; if (!o?.vida) { return false; } o.vida -= n; this.cambia++; if (o.vida <= 0) { this.h[this.sel] = null; return true; } return false; } // true when the tool breaks
  guarda() { return { h: this.h, sel: this.sel }; } carga(d) { this.h = d.h.map((o) => o ? { ...o } : null); this.sel = d.sel; this.cambia++; }
}
// The recipe that matches a grid of `l` by `l`, wherever it is placed and also mirrored
export function receta(g, l) {
  let x0 = l, x1 = -1, y0 = l, y1 = -1; for (let i = 0; i < l * l; i++) { if (g[i]) { const x = i % l, y = Math.floor(i / l); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } } if (x1 < 0) { return null; } const w = x1 - x0 + 1, a = y1 - y0 + 1;
  for (const r of RECETAS) { const f = r.forma; if (f.length !== a || f[0].length !== w || (l < 3 && !r.chica)) { continue; } for (const esp of [false, true]) { let ok = true; for (let y = 0; y < a && ok; y++) { for (let x = 0; x < w && ok; x++) { ok = va(f[y][esp ? w - 1 - x : x], g[(y0 + y) * l + x0 + x]?.id); } } if (ok) { return r; } } } return null;
}
// Ingredients of a recipe gathered by kind, to know if there is enough
export function falta(r, inv) { const m = new Map(); for (const f of r.forma) { for (const q of f) { if (q) { const k = JSON.stringify(q); m.set(k, (m.get(k) ?? 0) + 1); } } } return [...m].map(([k, n]) => ({ q: JSON.parse(k), n, hay: inv.cuenta(JSON.parse(k)) })); }
export class Horno {
  constructor() { this.entra = null; this.lena = null; this.sale = null; this.fuego = 0; this.max = 1; this.va = 0; }
  paso(dt) { const da = this.entra && FUNDE[this.entra.id], cabe = da && (!this.sale || (this.sale.id === da && this.sale.n < 64)); if (this.fuego <= 0 && cabe && this.lena && QUEMA[this.lena.id]) { this.fuego = this.max = QUEMA[this.lena.id] * 5; this.lena.n--; if (!this.lena.n) { this.lena = null; } } if (this.fuego > 0) { this.fuego -= dt; if (cabe) { this.va += dt / 5; if (this.va >= 1) { this.va = 0; this.entra.n--; if (!this.entra.n) { this.entra = null; } this.sale = { id: da, n: (this.sale?.n ?? 0) + 1 }; return true; } } else { this.va = 0; } } else { this.va = Math.max(0, this.va - dt); } return false; }
}

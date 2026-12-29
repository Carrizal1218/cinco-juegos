// The way on foot from one place to another through the openings of the building, so the sign points at the next door and not at a wall.
import { CUARTOS, PASOS, indice, alturaPiso } from './mapa.js';
const cerca = (a, b) => Math.abs(a - b) < 0.3;
const HUECO = PASOS.map((p) => { const a = CUARTOS[indice[p.a]], b = CUARTOS[indice[p.b]], u = (p.de + p.a_) / 2; return { a: indice[p.a], b: indice[p.b], sotano: Boolean(p.sotano || p.y), oficina: p.puerta !== undefined, x: p.eje === 'x' ? u : (cerca(a.x1, b.x0) ? a.x1 + b.x0 : a.x0 + b.x1) / 2, z: p.eje === 'x' ? (cerca(a.z1, b.z0) ? a.z1 + b.z0 : a.z0 + b.z1) / 2 : u }; });
// the room of a point; a doorway or a grille on the edge belongs to the nearest one. y chooses between the ground floor and the basement
export function cuartoEn(x, z, y = alturaPiso(x, z)) { let m = -1, d = 1e9; CUARTOS.forEach((c, i) => { if (!c.rampa && (c.y < -1) !== (y < -1.4)) { return; } const q = Math.max(c.x0 - x, x - c.x1, 0) + Math.max(c.z0 - z, z - c.z1, 0); if (q < d) { d = q; m = i; } }); return m; }
// null: there is no way. via: the opening to cross now (null in the same room); d: metres on foot
export function ruta(de, a, cerradas = 0, sotano = false) {
  const A = cuartoEn(de.x, de.z, de.y), B = a.cuartoI ?? cuartoEn(a.x, a.z), recta = Math.hypot(a.x - de.x, a.z - de.z); if (A === B) { return { via: null, d: recta }; }
  const sirve = HUECO.map((h, i) => !(cerradas >> i & 1) && !h.oficina && (sotano || !h.sotano)), D = HUECO.map((h, i) => (sirve[i] && (h.a === A || h.b === A) ? Math.hypot(h.x - de.x, h.z - de.z) : Infinity)), antes = HUECO.map(() => -1), visto = HUECO.map(() => false);
  for (;;) { let k = -1; for (let i = 0; i < D.length; i++) { if (!visto[i] && D[i] < Infinity && (k < 0 || D[i] < D[k])) { k = i; } } if (k < 0) { break; } visto[k] = true; const h = HUECO[k]; for (let i = 0; i < D.length; i++) { const q = HUECO[i]; if (!sirve[i] || visto[i] || !(q.a === h.a || q.a === h.b || q.b === h.a || q.b === h.b)) { continue; } const d = D[k] + Math.hypot(q.x - h.x, q.z - h.z); if (d < D[i]) { D[i] = d; antes[i] = k; } } }
  let fin = -1, mejor = Infinity; HUECO.forEach((h, i) => { if (h.a === B || h.b === B) { const d = D[i] + Math.hypot(h.x - a.x, h.z - a.z); if (d < mejor) { mejor = d; fin = i; } } }); if (fin < 0) { return null; }
  const l = []; for (let i = fin; i >= 0; i = antes[i]) { l.unshift(HUECO[i]); } // a doorway that is already underfoot is not a direction any more
  const via = l.find((h) => Math.hypot(h.x - de.x, h.z - de.z) > 1.4) ?? null; return { via, d: mejor };
}

// Saved games. The valley comes back from its seed, so only the cells that changed are kept.
import { P, NX, NY, NZ } from '../mundo/nucleo.js';
const N = NX * NY * NZ, abre = () => new Promise((ok, no) => { const r = indexedDB.open('plomada', 1); r.onupgradeneeded = () => { r.result.createObjectStore('partidas'); }; r.onsuccess = () => { ok(r.result); }; r.onerror = () => { no(r.error); }; });
const pide = async (modo, f) => { const db = await abre(); try { return await new Promise((ok, no) => { const t = db.transaction('partidas', modo), r = f(t.objectStore('partidas')); t.oncomplete = () => { ok(r.result); }; t.onerror = () => { no(t.error); }; }); } finally { db.close(); } };
export class Guardado {
  constructor(j) { this.j = j; this.memoria = {}; this.base = null; }
  // the valley as it was generated, to compare against
  original() { const n = this.j.nu; this.base = [P.B, P.META, P.GIRO].map((p) => n.mapa(p).slice()); }
  foto() {
    const j = this.j, n = j.nu, [b, m, g] = [P.B, P.META, P.GIRO].map((p) => n.mapa(p)), [b0, m0, g0] = this.base, l = [], bi = new Uint32Array(b.buffer, b.byteOffset, N >> 2), b0i = new Uint32Array(b0.buffer, 0, N >> 2), mi = new Uint32Array(m.buffer, m.byteOffset, N >> 2), m0i = new Uint32Array(m0.buffer, 0, N >> 2), gi = new Uint32Array(g.buffer, g.byteOffset, N >> 2), g0i = new Uint32Array(g0.buffer, 0, N >> 2);
    for (let i = 0; i < N >> 2; i++) { if (bi[i] !== b0i[i] || mi[i] !== m0i[i] || gi[i] !== g0i[i]) { for (let k = i * 4; k < i * 4 + 4; k++) { if (b[k] !== b0[k] || m[k] !== m0[k] || g[k] !== g0[k]) { l.push(k, b[k] | m[k] << 8 | g[k] << 16); } } } }
    const q = n.e.asentados(); if (q) { for (const v of n.vista(Uint32Array, 34, q).slice()) { l.push(v & 0xffffff, v >>> 24); } } const p = j.jug.pos;
    return { v: 1, semilla: j.semilla, celdas: Uint32Array.from(l), pos: [p.x, p.y, p.z, j.jug.yaw, j.jug.pitch], inv: j.inv.guarda(), hora: j.hora, dia: j.dia, vida: Math.max(6, j.vida), hambre: Math.max(6, j.hambre), faro: j.faro, libre: j.modoLibre, est: { ...j.est }, mision: j.mision.guarda(), bichos: j.criaturas.guarda(), cofres: [...j.cofres].map(([k, c]) => [k, c.h]), hornos: [...j.hornos].map(([k, h]) => [k, { ...h }]), cosas: j.objetos.l.map((o) => [o.id, o.n, o.x, o.y, o.z, o.vida]), cuando: Date.now() };
  }
  async guarda(...claves) { const f = this.foto(); for (const c of claves) { this.memoria[c] = f; } try { await pide('readwrite', (t) => { let r; for (const c of claves) { r = t.put(f, c); } return r; }); return true; } catch (e) { console.warn('La partida quedó solo en memoria:', e.message); return false; } } // private windows have no database
  async lee(clave) { if (this.memoria[clave]) { return this.memoria[clave]; } try { const d = await pide('readonly', (t) => t.get(clave)); return d?.v === 1 ? d : null; } catch (e) { console.warn('No se pudo leer la partida:', e.message); return null; } }
  async borra() { this.memoria = {}; try { await pide('readwrite', (t) => t.clear()); } catch (e) { console.warn('No se pudo borrar la partida:', e.message); } }
}

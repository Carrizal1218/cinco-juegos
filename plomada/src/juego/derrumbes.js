// The short mode: a building in the meadow, a pick and one question: how few blocks bring it down.
import * as THREE from 'three';
import { I } from '../mundo/bloques.js';
import { LUGAR, NX, NZ, idx } from '../mundo/nucleo.js';
import { OBRAS, levanta } from './obras.js';
const META = 0.3; // it counts as down when less than this is left in its place
export const marcas = () => { try { return JSON.parse(localStorage.getItem('plomada.derrumbes') ?? '{}'); } catch (e) { console.warn('derrumbes:', e.message); return {}; } };
export const medalla = (o, n) => (n === undefined ? '' : n <= o.oro ? 'oro' : n <= o.plata ? 'plata' : 'bronce');

export class Derrumbe {
  constructor(j, i) {
    this.j = j; this.i = i; this.obra = OBRAS[i]; this.n = 0; this.queda = 1; this.reloj = 0; this.fin = 0; this.lento = 0; this.antes = 1; const nu = j.nu;
    j.semilla = 7; nu.generar(7); nu.e.olvida(9); j.reinicia(); const r = this.r = levanta(nu, nu.lugares[LUGAR.PRADERA], this.obra, idx); j.mundo.mundoNuevo(); j.buscaFuegos(); j.mision.nueva(); this.celdas = r.celdas; this.total = r.celdas.size;
    j.hora = 0.44; j.paraReloj = true; j.inv.h.fill(null); j.inv.da(I.PICO_H, 1); j.inv.da(I.HACHA_H, 1); j.inv.da(I.ASADO, 4); j.inv.sel = 0; j.inv.cambia++; j.manos.id = undefined; j.manos.equipa(I.PICO_H); this.centro = [r.x0 + this.obra.w / 2, r.y0, r.z0 + this.obra.d / 2]; // from a corner and far enough to see it whole: a flat front hides which pieces hold it
    const alto = Math.max(...[...r.celdas.keys()].map((k) => Math.floor(k / (NX * NZ)))) - r.y0, dx = this.obra.w * 0.5 + 2, dz = this.obra.d / 2 + 10.6; j.jug.poner(this.centro[0] + dx, r.y0 + 0.05, this.centro[2] + dz, Math.atan2(dx, dz) - 0.10, Math.min(0.34, Math.atan((alto * 0.42 - 1.6) / Math.hypot(dx, dz))));
  }
  // the count goes up only for pieces that were part of the building and were still in place
  quita(x, y, z) { if (this.celdas.has(idx(x, y, z)) && !this.fin) { this.n++; } }
  mide() { let n = 0; for (const [i, id] of this.celdas) { const y = Math.floor(i / (NX * NZ)), q = i - y * NX * NZ, z = Math.floor(q / NX); n += this.j.nu.bloque(q - z * NX, y, z) === id; } return n / this.total; }
  resumen() { const o = this.obra; return { id: 'derrumbe', titulo: o.nombre, texto: `${o.pista} Oro\u00a0con\u00a0${o.oro}, plata\u00a0con\u00a0${o.plata}.`, hay: null, cuenta: `${this.n} ${this.n === 1 ? 'bloque' : 'bloques'}`, barra: Math.max(0, (this.queda - META) / (1 - META)), marca: null }; }
  paso(dt) {
    const j = this.j; if (this.lento > 0) { this.lento -= dt / j.ritmo; j.ritmo = this.lento > 0 ? 0.38 : 1; } this.reloj -= dt;
    if (this.reloj < 0) { this.reloj = 0.25; this.queda = this.mide(); if (this.antes - this.queda > 0.07 && !this.vio) { this.vio = true; this.lento = 2.2; } this.antes = this.queda; if (this.queda < META && !this.fin && this.n) { this.fin = j.t; } }
    if (this.fin && !this.dicho && j.t - this.fin > 4.2 && j.vivo && j.estado === 'jugando') { this.dicho = true; this.acaba(); }
  }
  acaba() {
    const j = this.j, m = marcas(), o = this.obra, vieja = m[o.id], c = this.centro; if (vieja === undefined || this.n < vieja) { m[o.id] = this.n; try { localStorage.setItem('plomada.derrumbes', JSON.stringify(m)); } catch (e) { console.warn('derrumbes:', e.message); } }
    j.ritmo = 1; j.estado = 'final'; j.ent.libera(); let t = 0; const p = j.cam.position.clone(), a0 = Math.atan2(p.z - c[2], p.x - c[0]), r0 = Math.hypot(p.x - c[0], p.z - c[2]), mira = new THREE.Vector3(c[0], c[1] + 2.5, c[2]); j.camFija = (cam, dt) => { t += dt; const k = Math.min(1, t / 3), s = k * k * (3 - 2 * k), a = a0 + t * 0.07, r = r0 + (Math.max(20, o.w * 0.9 + 9) - r0) * s; cam.position.set(c[0] + Math.cos(a) * r, p.y + (c[1] + 8.5 - p.y) * s, c[2] + Math.sin(a) * r); cam.lookAt(mira); cam.fov = 60; cam.updateProjectionMatrix(); };
    j.ui.derrumbado(this, vieja);
  }
}

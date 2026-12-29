// Things lying on the ground: they fall, float, settle and come to the player when close.
import * as THREE from 'three';
import { modeloDe } from './manos.js';
const Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3(), M = new THREE.Matrix4();
export class Objetos {
  constructor(j) { this.j = j; this.l = []; }
  suelta(id, x, y, z, n = 1, v = null, vida) {
    if (this.l.length > 110) { const o = this.l.shift(); this.borra(o); } for (const o of this.l) { if (!vida && o.id === id && !o.vida && Math.hypot(o.x - x, o.y - y, o.z - z) < 0.7 && o.n < 64) { o.n += n; o.edad = 0; return o; } }
    const mod = modeloDe(id), o = { id, n, vida, x, y, z, vx: v ? v.x : (Math.random() - 0.5) * 1.6, vy: v ? v.y : 2.2, vz: v ? v.z : (Math.random() - 0.5) * 1.6, edad: 0, g: Math.random() * 6, mod: Boolean(mod) }; if (mod) { o.m = this.j.modelos.crear(mod, { det: 1.6 }).en(this.j.mundo.escena, this.j.mundo.sombra); } else { o.m = this.j.mundo.bloqueSuelto(id); this.j.mundo.escena.add(o.m); } this.l.push(o); return o;
  }
  borra(o) { if (o.mod) { o.m.fuera(); } else { o.m.removeFromParent(); o.m.material.dispose(); } }
  limpia() { for (const o of this.l) { this.borra(o); } this.l = []; }
  paso(dt, p, inv) {
    const e = this.j.nu.e; for (let i = 0; i < this.l.length; i++) {
      const o = this.l[i]; o.edad += dt; const dx = p.x - o.x, dy = p.y + 0.7 - o.y, dz = p.z - o.z, d = Math.hypot(dx, dy, dz); if (o.edad > (o.tirado ? 1.4 : 0.35) && d < 2.1 && this.j.vivo) { const k = (2.4 - d) * 9; o.vx += (dx / d * k - o.vx) * Math.min(1, dt * 9); o.vy += (dy / d * k - o.vy) * Math.min(1, dt * 9); o.vz += (dz / d * k - o.vz) * Math.min(1, dt * 9); if (d < 0.75) { const q = inv.da(o.id, o.n, o.vida); if (q < o.n) { this.j.recoge(o.id, o.n - q); } if (!q) { this.borra(o); this.l.splice(i--, 1); continue; } o.n = q; } } else { o.vy -= 18 * dt; }
      const en = (x, y, z) => { const b = e.bloqueEn(Math.floor(x), Math.floor(y), Math.floor(z)); return b && b !== 25 && b !== 29; }, ag = this.j.nu.agua(Math.floor(o.x), Math.floor(o.y), Math.floor(o.z)); if (ag) { o.vy += (1.0 - o.vy) * dt * 8; o.vx *= 0.97; o.vz *= 0.97; }
      let nx = o.x + o.vx * dt, ny = o.y + o.vy * dt, nz = o.z + o.vz * dt; if (en(nx, o.y, o.z)) { o.vx *= -0.3; nx = o.x; } if (en(nx, o.y, nz)) { o.vz *= -0.3; nz = o.z; } if (en(nx, ny - 0.13, nz)) { if (o.vy < 0) { ny = Math.floor(ny - 0.13) + 1.131; o.vy *= -0.25; if (Math.abs(o.vy) < 0.8) { o.vy = 0; } } else { ny = o.y; o.vy = 0; } o.vx *= 0.86; o.vz *= 0.86; } if (en(nx, ny, nz)) { ny += dt * 3; } o.x = nx; o.y = ny; o.z = nz; if (o.edad > 420) { this.borra(o); this.l.splice(i--, 1); }
    }
  }
  pinta(t) { for (const o of this.l) { const f = Math.sin(t * 2.2 + o.g) * 0.035 + 0.05; Q.setFromEuler(E.set(0, t * 0.9 + o.g, o.mod ? 0.25 : 0)); M.compose(V.set(o.x, o.y + f, o.z), Q, S.setScalar(o.mod ? 0.95 : 0.23)); if (o.mod) { o.m.mundo.copy(M); o.m.aplicar(); } else { o.m.uAntes.copy(o.m.nuevo ? o.m.matrixWorld : M); o.m.nuevo = true; o.m.matrixWorld.copy(M); } } }
}

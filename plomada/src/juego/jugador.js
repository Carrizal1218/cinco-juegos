// Body and eyes of the player. The core moves the box; here live the intentions, the falls and what the camera feels.
import * as THREE from 'three';
const G = 23, SALTO = 7.9, OJOS = 1.62, amor = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export class Jugador {
  constructor(nucleo) { this.nu = nucleo; this.e = nucleo.ente(0); this.yaw = 0; this.pitch = 0; this.ojos = OJOS; this.prev = new THREE.Vector3(); this.pos = new THREE.Vector3(); this.trauma = 0; this.paso_ = 0; this.balanceo = 0; this.hundir = 0; this.vHundir = 0; this.subida = 0; this.subidaAntes = 0; this.ladeo = 0; this.empuje = new THREE.Vector3(); this.fov = 0; this.aire = 0; this.coyote = 0; this.quiereSalto = 0; this.eventos = []; this.agita = 1; }
  f() { if (this.e.buffer !== this.nu.e.memory.buffer) { this.e = this.nu.ente(0); } return this.e; }
  poner(x, y, z, yaw = 0, pitch = 0) { const e = this.f(); e.fill(0); e[0] = x; e[1] = y; e[2] = z; e[6] = 0.3; e[7] = 1.78; e[16] = 1; this.prev.set(x, y, z); this.pos.set(x, y, z); this.yaw = yaw; this.pitch = pitch; this.hundir = this.vHundir = this.subida = this.subidaAntes = 0; this.cae = y; }
  gira(dx, dy, sens) { this.yaw -= dx * 0.0021 * sens; this.pitch = Math.max(-1.55, Math.min(1.55, this.pitch - dy * 0.0021 * sens)); }
  get suelo() { return this.f()[8] > 0; } get agua() { return this.f()[9] > 0; } get pisa() { return this.f()[11]; }
  golpe(f) { this.trauma = Math.min(1, this.trauma + f); }
  paso(dt, m, o) { // m: {x, y} wanted; o: {salta, corre, agacha, libre, cansado}
    const e = this.f(); this.prev.set(e[0], e[1], e[2]); const s = Math.sin(this.yaw), c = Math.cos(this.yaw), agua = e[9] > 0, hondo = e[12 + 10], suelo = e[8] > 0, agacha = o.agacha && !agua; let v = agacha ? 1.9 : o.corre && m.y > 0.3 && !o.cansado ? 6.1 : 4.2; if (agua) { v = hondo > 1 ? 2.7 : 3.2; } const q = Math.min(1, Math.hypot(m.x, m.y)); let vx = (m.x * c - m.y * s) * v, vz = (-m.x * s - m.y * c) * v;
    if (agacha && suelo && q > 0) { // crouched, one does not step off an edge
      const hay = (x, z) => { for (const [a, b] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) { if (!this.nu.e.libreEn(x + a, e[1] - 0.6, z + b, 0.05, 0.5)) { return true; } } return false; }; if (!hay(e[0] + vx * dt * 2, e[2])) { vx = 0; } if (!hay(e[0], e[2] + vz * dt * 2)) { vz = 0; }
    }
    const k = suelo ? (q > 0.05 ? 13 : 16) : agua ? 5 : 2.6; e[3] = amor(e[3], vx, k, dt); e[5] = amor(e[5], vz, k, dt); this.coyote = suelo ? 0.1 : this.coyote - dt; this.quiereSalto = o.salta ? 0.12 : this.quiereSalto - dt;
    if (agua && hondo > 0.7) { e[4] = amor(e[4], o.salta ? 2.6 : agacha || o.agacha ? -2.6 : hondo > 1.45 ? 0.5 : -0.4, 5, dt); if (o.salta && hondo < 1.1 && e[10] > 0) { e[4] = 6; } } else { if (this.quiereSalto > 0 && this.coyote > 0) { e[4] = SALTO; this.coyote = 0; this.quiereSalto = 0; this.eventos.push({ t: 'salta' }); } e[4] = Math.max(-46, e[4] - G * dt); }
    const vy = e[4], sobre = e[20]; this.nu.e.mover(0, dt, agacha ? 0.5 : o.sube ?? 0.55); const alza = e[1] - this.pos.y; this.pos.set(e[0], e[1], e[2]);
    this.subidaAntes = this.subida; if (vy <= 0 && suelo && alza > 0.3) { this.subida -= alza; } this.subida = amor(this.subida, 0, 11, dt); // the body climbs a step at once; the eyes take a moment, so the picture does not jump
    if (e[8] > 0) { if (!suelo && vy < -3.5) { this.vHundir -= Math.min(3.2, -vy * 0.17); this.eventos.push({ t: 'aterriza', v: -vy, pisa: e[11], agua: e[9] > 0 }); } this.aire = 0; } else { this.aire += dt; } if (e[9] > 0 && !this.antesAgua && vy < -4) { this.eventos.push({ t: 'chapuzon', v: -vy }); } this.antesAgua = e[9] > 0;
    if (e[12] > 0) { this.eventos.push({ t: 'golpe', f: e[12], n: [e[13], e[14], e[15]] }); } void sobre;
    const an = Math.hypot(this.pos.x - this.prev.x, this.pos.z - this.prev.z); this.andado = an / dt; if (e[8] > 0 || (e[9] > 0 && hondo < 1)) { this.paso_ += an; const largo = o.corre ? 2.3 : 1.75; if (this.paso_ > largo) { this.paso_ -= largo; this.pie = !this.pie; this.eventos.push({ t: 'paso', corre: o.corre, pisa: e[11], agua: e[9] > 0, pie: this.pie }); } }
    this.agachado = agacha; this.ojos = amor(this.ojos, agacha ? 1.36 : OJOS, 12, dt); this.vHundir += (-this.hundir * 160 - this.vHundir * 15) * dt; this.hundir += this.vHundir * dt; this.trauma = Math.max(0, this.trauma - dt * 1.35); this.balanceo = amor(this.balanceo, e[8] > 0 ? Math.min(1, this.andado / 5.5) : 0, 8, dt); this.fase = (this.fase ?? 0) + an / (o.corre ? 2.3 : 1.75) * Math.PI; this.fov = amor(this.fov, o.corre && m.y > 0.3 && this.andado > 4.6 ? 1 : 0, 6, dt); this.ladeo = amor(this.ladeo, -m.x * 0.010 * Math.min(1, this.andado / 4), 7, dt);
  }
  camara(cam, alfa, t, base) {
    const b = this.balanceo * this.agita, x = Math.cos(this.fase ?? 0) * 0.030 * b, y = Math.abs(Math.sin(this.fase ?? 0)) * 0.045 * b, tr = this.trauma ** 2 * this.agita, r = (k) => Math.sin(t * 31.7 * k + k * 17) * 0.6 + Math.sin(t * 57.3 * k + k * 5) * 0.4; const s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    cam.position.set(THREE.MathUtils.lerp(this.prev.x, this.pos.x, alfa) + x * c, THREE.MathUtils.lerp(this.prev.y, this.pos.y, alfa) + THREE.MathUtils.lerp(this.subidaAntes, this.subida, alfa) + this.ojos + y - 0.02 * b + this.hundir * 0.14, THREE.MathUtils.lerp(this.prev.z, this.pos.z, alfa) - x * s); cam.position.x += r(1.1) * tr * 0.05; cam.position.y += r(1.3) * tr * 0.05;
    cam.rotation.set(this.pitch + r(0.9) * tr * 0.045 + this.hundir * 0.02, this.yaw + r(1.2) * tr * 0.045, this.ladeo + r(1.5) * tr * 0.05 - x * 0.12, 'YXZ'); const f = base + this.fov * 6 * this.agita; if (Math.abs(cam.fov - f) > 0.01) { cam.fov = f; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(true);
  }
}

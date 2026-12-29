// The camera of a small toy: low, close, opening with speed. It follows where the kart goes, not where it points, so a drift reads as a drift.
import * as THREE from 'three';
import { K } from './simula.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), hacia = (r, dt) => 1 - Math.exp(-r * dt), { min, max, abs, sin } = Math;

export function crearCamara(simula) {
  const cam = new THREE.PerspectiveCamera(62, 16 / 9, 0.12, 420), dir = V(0, 0, 1), arriba = V(0, 1, 0), pos = V(), mira = V(), fwd = V(), vel = V(), q = new THREE.Quaternion(), tmp = V(), tmp2 = V(), e = { lista: false, dist: 5.35, alto: 2.5, vuela: 0, golpe: 0, fov: 62, agita: 0, t: 0, atras: false, foco: 6, roll: 0, vibra: 1, vertical: 1, base: V() };
  function saltar() { e.lista = false; }
  function seguir(k, p, rot, dt, { atras = false } = {}) { // k: numbers of the kart; p and rot already blended between two steps
    e.t += dt; q.copy(rot); fwd.set(0, 0, 1).applyQuaternion(q); const up = tmp2.set(0, 1, 0).applyQuaternion(q), sp = abs(k[K.vel]), rapido = min(1, sp / 27), vuela = k[K.aire] > 0.25; vel.set(k[K.vx], 0, k[K.vz]); const plana = vel.length();
    const meta = tmp.copy(fwd); if (plana > 5 && k[K.golpe] <= 0 && k[K.vel] > 0) { vel.multiplyScalar(1 / plana); meta.lerp(vel, k[K.derrapa] ? 0.62 : 0.4); } if (k[K.golpe] > 0) { meta.copy(dir); } meta.normalize(); if (!e.lista) { dir.copy(meta); arriba.copy(up); }
    dir.lerp(meta, hacia(k[K.derrapa] ? 6.0 : 7.5, dt)).normalize(); arriba.lerp(up.lerp(V(0, 1, 0), vuela ? 0.85 : 0.35).normalize(), hacia(vuela ? 2 : 5, dt)).normalize();
    const turbo = k[K.turbo] > 0 ? min(1, k[K.turbo] * 2.5) : 0, aire = e.vuela += ((vuela ? 1 : 0) - e.vuela) * hacia(5, dt), lejos = e.dist + rapido * 0.45 + turbo * 0.7 * (1 - aire) - aire * 0.9 + (k[K.avion] > 0 ? 1.4 : 0), s = atras !== e.atras; if (s) { e.atras = atras; e.lista = false; }
    const d = atras ? -1 : 1, lado = tmp.crossVectors(arriba, dir).normalize(), base = V().copy(p).addScaledVector(dir, -lejos * d).addScaledVector(arriba, e.alto * e.vertical - turbo * 0.15).addScaledVector(lado, k[K.derrapa] * 0.42 * d);
    if (!e.lista) { pos.copy(base); mira.copy(p); e.lista = true; } pos.lerp(base, hacia(26, dt)); // the pull is short: what lags is the direction
    // never behind a wall: the view is brought closer instead
    const o = V().copy(p).addScaledVector(arriba, 1.5), v = V().copy(pos).sub(o), l = v.length(), libre = simula.m._rayoLibre(o.x, o.y, o.z, v.x / l, v.y / l, v.z / l, l + 0.35); const f = libre < l + 0.35 ? max(0.25, (libre - 0.35) / l) : 1; e.corta = min(f, (e.corta ?? 1) + dt * 1.6); cam.position.copy(o).addScaledVector(v, e.corta);
    { const c = cam.position, bajo = simula.m._rayoLibre(c.x, c.y, c.z, 0, -1, 0, 1.6); e.sube = (e.sube ?? 0) + (max(0, 1.5 - bajo) * e.corta - (e.sube ?? 0)) * hacia(9, dt); c.y += e.sube + max(0, 0.6 - e.corta) * 2.4; } // cloth has folds that the solid ground does not: some air is kept under the lens, and when it is pushed very close it looks from higher up
    mira.copy(p).addScaledVector(arriba, 1.35 + rapido * 0.1).addScaledVector(dir, d * (2.6 + rapido * 1.6)); e.agita = max(0, e.agita - dt * 2.6); const a = e.agita * e.agita * 0.22 * e.vibra + (turbo * 0.012 + (k[K.sobre] === 2 && k[K.suelo] ? 0.02 * rapido : 0)) * e.vibra; cam.position.x += sin(e.t * 71) * a; cam.position.y += sin(e.t * 83 + 1) * a; mira.y += sin(e.t * 67 + 2) * a * 0.7;
    e.viento = (e.viento ?? 0) + ((max(0, rapido - 0.72) * 0.9 + turbo * 0.75) * min(1, e.vibra) - (e.viento ?? 0)) * hacia(turbo > 0 ? 10 : 4, dt); e.roll += ((k[K.derrapa] ? -k[K.giro] * 0.045 - k[K.derrapa] * 0.018 : -k[K.giro] * 0.018 * rapido) - e.roll) * hacia(5, dt); cam.up.copy(arriba).applyAxisAngle(dir, -e.roll * d); cam.lookAt(mira); e.fov += (57 + rapido * 11 + turbo * 12 * (1 - aire * 0.7) - e.fov) * hacia(turbo > 0 ? 9 : 4, dt); poner(e.fov); e.foco = cam.position.distanceTo(p) + 0.4;
  }
  function poner(fov) { const f = cam.aspect < 1 ? min(100, fov * (1 + (1 - cam.aspect) * 0.75)) : fov; if (abs(cam.fov - f) > 0.01) { cam.fov = f; cam.updateProjectionMatrix(); } }
  // a path of [[from], [to]] pairs travelled smoothly in 0..1
  function viaje(l, t) { const c = (k) => new THREE.CatmullRomCurve3(l.map((q) => V(...q[k])), false, 'centripetal'); e.curvas ??= new WeakMap(); if (!e.curvas.has(l)) { e.curvas.set(l, [c(0), c(1)]); } const [a, b] = e.curvas.get(l), s = min(1, max(0, t)), w = s * s * (3 - 2 * s); cam.position.copy(a.getPoint(w)); mira.copy(b.getPoint(w)); cam.up.set(0, 1, 0); cam.lookAt(mira); poner(58); e.foco = cam.position.distanceTo(mira); e.lista = false; }
  function fija(p, m, fov = 50) { cam.position.set(...p); mira.set(...m); cam.up.set(0, 1, 0); cam.lookAt(mira); poner(fov); e.foco = cam.position.distanceTo(mira); e.lista = false; }
  return { cam, e, mira, seguir, viaje, fija, saltar, poner, golpear(f) { e.agita = min(1.4, max(e.agita, f)); } };
}

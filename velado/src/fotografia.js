// The camera: charge, film, the flash itself, and the print that comes out of it.
import * as THREE from 'three';
import {U} from './materia.js';
import {CAPA} from './imagen.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), un = V(1, 0.965, 0.90), brasa = V(1, 0.42, 0.12);
export const ROLLO = 12, CARGA = 1.7, FOTO_W = 512, FOTO_H = 384;

export function crearFotografia({imagen, scene, nucleo, jugador, ojo}) {
  const cam = new THREE.PerspectiveCamera(52, FOTO_W / FOTO_H, 0.12, 60);
  cam.layers.enable(CAPA.MOVIL);
  cam.layers.enable(CAPA.OCULTO);
  cam.layers.enable(CAPA.FUERA);
  const e = {
    cuadros: ROLLO,
    carga: 1,
    t: 99,
    fuerza: 0,
    disparo: false,
    retina: false,
    pos: V(),
    dir: V(0, 0, -1),
    ult: null,
    resta: 0,
    quemar: false
  },
        w = V(), col = V();
  // light of the lamp after the shot: a white blow, its fall, and the wire cooling down
  const curva = (t) => (t < 0.055 ? 1 : Math.exp(-(t - 0.055) / 0.075));
  // `claro`: how much light the room gives back. The lamp measures it, so white wallpaper keeps its drawing
  function disparar({fuerza = 1, pos = null, dir = null, claro = 0.16} = {}) {
    e.t = 0;
    e.fuerza = fuerza;
    e.medida = Math.min(1, Math.max(0.5, (0.16 / claro) ** 0.9));
    e.carga = 0;
    e.disparo = true;
    e.quemar = true;
    if (pos) {
      e.pos.copy(pos);
      e.dir.copy(dir);
    } else {
      jugador.frente(e.dir);
      const j = jugador.estado;
      e.pos.copy(j.vista);
      e.pos.y += 1.52;
      const s = Math.sin(j.camYaw), c = Math.cos(j.camYaw);
      w.copy(e.pos).addScaledVector(e.dir, 0.42);
      w.x += -c * 0.10;
      w.z += s * 0.10;
      w.y += 0.09;
      const k = nucleo.w.hasta(e.pos.x, e.pos.y, e.pos.z, w.x, w.y, w.z, 0.06);
      e.pos.lerp(w, k);
      e.dir.subVectors(jugador.punto(w, ojo), e.pos).normalize();
    }
    // what the walls give back: a soft lamp where the beam lands
    w.copy(e.pos).addScaledVector(e.dir, 9);
    const k = nucleo.w.hasta(e.pos.x, e.pos.y, e.pos.z, w.x, w.y, w.z, 0.1);
    U.uRebP.value.copy(e.pos).addScaledVector(e.dir, Math.max(0.5, Math.min(2.6, 9 * k - 0.7)));
    e.lejos = 9 * k;
    // with the wall at arm's length the lamp closes, as an automatic one does: a white hole says nothing
    e.medida *= Math.min(1, 0.34 + 0.30 * e.lejos);
    U.uFlashPos.value.copy(e.pos);
    U.uFlashDir.value.copy(e.dir);
    return e;
  }
  function retratar(exp) {
    cam.position.copy(e.pos);
    w.copy(e.pos).add(e.dir);
    cam.up.set(0, 1, 0);
    cam.lookAt(w);
    cam.updateMatrixWorld(true);
    e.disparo = false;
    e.ult = imagen.foto(scene, cam, FOTO_W, FOTO_H, exp, true);
    return e.ult;
  }
  function avanzar(dt) {
    e.t += dt;
    e.carga = Math.min(1, e.carga + dt / CARGA);
    const f = curva(e.t) * e.fuerza, r = 0.018 * Math.exp(-e.t / 0.45) * e.fuerza;
    col.copy(un).multiplyScalar(26 * f * (e.medida ?? 1)).addScaledVector(brasa, 26 * r);
    if (e.t > 2.6) {
      col.set(0, 0, 0);
      if (e.faro) {
        col.set(...e.faro.color);
        U.uFlashPos.value.copy(e.faro.pos);
        U.uFlashDir.value.copy(e.faro.dir);
      }
    }
    U.uFlashCol.value.copy(col);
    const cerca = 1 / (0.6 + 0.10 * (e.lejos ?? 4) ** 2);
    U.uRebC.value.copy(col).multiplyScalar(e.faro && e.t > 2.6 ? 0 : 0.12 * Math.min(1, cerca + 0.35));
    e.brillo = f;
    // the retina: a positive that fades at once and a negative that stays a couple of seconds
    const t = e.t;
    e.pos1 = t < 0.05 ? 0 : (0.60 * Math.exp(-(t - 0.05) / 0.16) + 0.30 * Math.exp(-(t - 0.05) / 1.05)) * e.fuerza;
    e.tinte = Math.min(1, Math.max(0, (t - 0.12) / 0.35));
    e.neg1 = t < 0.2 ? 0 : 0.30 * Math.exp(-(t - 0.2) / 1.6) * e.fuerza;
    if (e.pos1 < 0.006) {
      e.pos1 = e.neg1 = 0;
    }
    e.ciega = Math.exp(-Math.max(0, t - 0.1) / 0.9) * e.fuerza;
  }
  return {estado: e, cam, disparar, retratar, avanzar, activa: () => U.uFlashCol.value.x > 0.0005};
}

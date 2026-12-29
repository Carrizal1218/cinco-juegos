// A long lens on a rail beside the track. It leans towards where you are going, breathes with the bass and changes its
// seat in every section, but what matters is always at the same distance from the player.
import * as THREE from 'three';
import { NAVE, BOLA, ONDA, INVERTIDO, CUERDA, CLIMAX, CALMA, SUBIDA, PUENTE } from './datos.js';

const ASIENTO = {
  [CALMA]: [0.1, 0.12, 1.0],
  [SUBIDA]: [0.17, 0.15, 0.98],
  [CLIMAX]: [0.21, 0.19, 1.04],
  [PUENTE]: [0.05, 0.1, 1.03],
  4: [0.14, 0.15, 0.98],
};
export function crearCamara() {
  const c = new THREE.PerspectiveCamera(32, 16 / 9, 1, 400),
    e = { y: 3.4, h: 10.4, yaw: 0.24, pit: 0.13, ade: 5, listo: false },
    a = { x: 0, y: 0, fuerza: 0, t: 0 },
    tan = () => Math.tan(THREE.MathUtils.degToRad(c.fov / 2));
  const suave = (v, meta, dt, k) => v + (meta - v) * (1 - Math.exp(-dt * k));
  const api = {
    c,
    e,
    sacude: 1,
    ancho: 20,
    mira: new THREE.Vector3(),
    aspecto(v) {
      c.aspect = v;
      c.updateProjectionMatrix();
    },
    golpe(f) {
      a.fuerza = Math.min(1.2, a.fuerza + f);
    },
    saltar() {
      e.listo = false;
    },
    // x of the player, its height, way of moving, section, bass 0..1
    mover({ x, y, modo, seccion, grave, dt }) {
      const [yaw, pit, lejos] = ASIENTO[seccion] ?? ASIENTO[4],
        vuela = modo === NAVE || modo === ONDA;
      // flying and on the string there are things near the top: they stay clear of the progress bar
      let alto = vuela ? 12.5 : modo === INVERTIDO ? 10 : modo === BOLA ? 9.2 : modo === CUERDA ? 11.8 : 10.2,
        cy = vuela
          ? 4.75
          : modo === INVERTIDO
            ? 3.4
            : modo === BOLA
              ? 2.4
              : modo === CUERDA
                ? Math.max(3.6, 3.1 + 0.55 * y)
                : 3.15 + Math.max(0, y - 1.4) * 0.62;
      // on a narrow screen what counts is how far ahead you can see
      const vertical = c.aspect < 1,
        falta = vertical ? 11.4 : 16.5;
      alto = Math.max(alto * lejos, falta / c.aspect);
      const ancho = alto * c.aspect;
      api.ancho = ancho;
      const parte = vertical ? 0.17 : 0.285,
        ade = ancho * (0.5 - parte);
      if (vertical) {
        cy = vuela ? 4.75 : cy + alto * 0.06;
      }
      if (!e.listo) {
        Object.assign(e, { y: cy, h: alto, yaw: yaw * (vertical ? 0.6 : 1), pit, ade, listo: true });
      }
      const k = dt;
      e.y = suave(e.y, cy, k, modo === CUERDA ? 5 : 3.4);
      e.h = suave(e.h, alto, k, alto > e.h ? 3 : 1.6); // opening the view cannot wait; closing it can
      e.yaw = suave(e.yaw, yaw * (vertical ? 0.6 : 1), k, 0.9);
      e.pit = suave(e.pit, pit, k, 0.9);
      e.ade = suave(e.ade, ade, k, 1.6);
      const h = e.h * (1 - 0.014 * grave),
        d = h / 2 / tan();
      a.t += dt;
      a.fuerza *= Math.exp(-dt * 7);
      const f = a.fuerza * api.sacude * 0.28,
        sx = f * Math.sin(a.t * 71),
        sy = f * Math.sin(a.t * 93 + 1);
      api.mira.set(x + e.ade, e.y + sy, 0);
      c.position.set(
        api.mira.x - Math.sin(e.yaw) * Math.cos(e.pit) * d + sx,
        api.mira.y + Math.sin(e.pit) * d,
        Math.cos(e.yaw) * Math.cos(e.pit) * d,
      );
      c.up.set(Math.sin(f * 0.1 * Math.sin(a.t * 60)), 1, 0);
      c.lookAt(api.mira.x + sx, api.mira.y, 0);
      c.updateMatrixWorld();
    },
  };
  return api;
}

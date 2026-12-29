// A body in motion: captured walk and rest, plus what the hands, the back and the head do on top of it.
import * as THREE from 'three';
import {crearPersonaje, giroCorto} from './personaje.js';
import {AGARRES} from './agarres.js';
import {crearRostro} from './rostro.js';
import {crearCapa, crearFalda} from './telas.js';
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), EY = new THREE.Vector3(0, 1, 0), {clamp} = THREE.MathUtils;
export const hacia = (a, b, tasa, dt) => a + (b - a) * (1 - Math.exp(-tasa * dt));

export function crearAnimador(cuerpo, mov, {ciega = false, semilla = 1} = {}) {
  const
      pj = crearPersonaje(
          {grupo: cuerpo.grupo, huesos: Object.fromEntries(mov.huesos.map((n) => [n, cuerpo.huesos[n]])), uSinCabeza: {value: 0}},
          mov),
      h = cuerpo.huesos, t1 = V(), t2 = V(), t3 = V(), q1 = Q(), q2 = Q(), qp = Q();
  const mano = {
    I: {peso: 0, meta: V(), giro: Q(), codo: V(), conGiro: 0},
    D: {peso: 0, meta: V(), giro: Q(), codo: V(), conGiro: 0}
  },
        e = {inclina: 0, tuerce: 0, encorva: 0, cabezaX: 0, cabezaY: 0, cabezaZ: 0, dedos: {I: 0, D: 0}, agarre: {I: null, D: null}, aire: 0, pulsa: 0},
        rostro = crearRostro(cuerpo, {ciega, semilla}), falda = crearFalda(cuerpo), capa = crearCapa(cuerpo);
  const largo = (a, b) => cuerpo.sitio[a].distanceTo(cuerpo.sitio[b]), A = largo('brazoI', 'antebrazoI'),
        B = largo('antebrazoI', 'manoI'), reposoDedo = {};
  for (const [n, b] of Object.entries(h)) {
    if (/^\d\d/.test(n)) {
      reposoDedo[n] = b.quaternion.clone();
    }
  }
  const suelto = Object.fromEntries(Object.entries(reposoDedo).map(([n, r]) => [n, r.clone()])), qd = Q();
  let recien = true;
  // turns a bone by a rotation given in the axes of the body
  function girar(b, q) {
    b.parent.getWorldQuaternion(qp);
    const g = q1.copy(cuerpo.grupo.quaternion).multiply(q).multiply(q2.copy(cuerpo.grupo.quaternion).invert());
    b.quaternion.premultiply(qp.clone().invert().multiply(g).multiply(qp));
  }
  const eje = (x, y, z, a) => Q().setFromAxisAngle(V().set(x, y, z), a);
  // two bones and a target: shoulder, elbow, wrist
  function brazo(L) {
    const m = mano[L];
    if (m.peso < 0.002) {
      return;
    }
    const b = h[`brazo${L}`], a = h[`antebrazo${L}`], w = h[`mano${L}`];
    b.updateWorldMatrix(true, true);
    const S = b.getWorldPosition(t1).clone(), E = a.getWorldPosition(t2).clone(), W = w.getWorldPosition(t3).clone(),
          k = m.peso * m.peso * (3 - 2 * m.peso), T = W.clone().lerp(m.meta, k), u = T.clone().sub(S),
          d = clamp(u.length(), Math.abs(A - B) + 0.02, (A + B) * 0.997);
    u.normalize();
    const polo = E.clone().sub(S);
    polo.addScaledVector(u, -polo.dot(u)).normalize();
    const pc = m.codo.clone().sub(S);
    pc.addScaledVector(u, -pc.dot(u)).normalize();
    polo.lerp(pc, k).normalize();
    const cos = clamp((A * A + d * d - B * B) / (2 * A * d), -1, 1),
          E2 = S.clone().addScaledVector(u, A * cos).addScaledVector(polo, A * Math.sqrt(1 - cos * cos)),
          W2 = S.clone().addScaledVector(u, d);
    const gira = (hueso, de, a2) => {
      const q = Q().setFromUnitVectors(de.normalize(), a2.normalize());
      hueso.parent.getWorldQuaternion(qp);
      hueso.quaternion.premultiply(qp.clone().invert().multiply(q).multiply(qp));
      hueso.updateWorldMatrix(false, true);
    };
    const antes = w.getWorldQuaternion(Q());
    gira(b, E.clone().sub(S), E2.clone().sub(S));
    const W1 = w.getWorldPosition(V()), E1 = a.getWorldPosition(V());
    gira(a, W1.sub(E1), W2.clone().sub(E1));
    if (m.conGiro > 0) {
      const quiere = antes.slerp(m.giro, k * m.conGiro);
      // half of the twist of the wrist belongs to the forearm, or the cuff wrings like a wet cloth
      const r = quiere.clone().multiply(w.getWorldQuaternion(Q()).invert()), ej = W2.clone().sub(E2).normalize();
      let ang = 2 * Math.atan2(r.x * ej.x + r.y * ej.y + r.z * ej.z, r.w);
      if (ang > Math.PI) {
        ang -= 2 * Math.PI;
      }
      if (ang < -Math.PI) {
        ang += 2 * Math.PI;
      }
      a.parent.getWorldQuaternion(qp);
      a.quaternion.premultiply(qp.clone().invert().multiply(Q().setFromAxisAngle(ej, ang * 0.5)).multiply(qp));
      a.updateWorldMatrix(false, true);
      a.getWorldQuaternion(qp);
      w.quaternion.copy(qp.invert().multiply(quiere));
      w.updateWorldMatrix(false, true);
    }
  }
  function dedos(L, dt) {
    const f = e.dedos[L], s = L === 'I' ? -1 : 1, coge = AGARRES[e.agarre[L]]?.[L].dedos, k = Math.min(1, 1 - Math.exp(-16 * dt) + (recien ? 1 : 0));
    for (const [n, r] of Object.entries(reposoDedo)) {
      if (n.slice(-1) !== L) {
        continue;
      }
      const b = h[n], pulgar = n[0] === '0', g = pulgar ? 0.25 * f : (n[1] === '0' ? 0.75 : 1.05) * f + 0.12;
      if (coge?.[n]) {
        qd.fromArray(coge[n]);
        if (n[0] === '1' && L === 'I' && n[1] !== '2' && e.agarre.I === 'camara') {  // it waits over the button, and presses it
          qd.multiply(eje(0, 0, 1, s * -0.22 * (1 - Math.min(1, e.pulsa * 1.6))));
        }
      } else if (pulgar) {
        qd.copy(r).multiply(eje(0, 1, 0, -s * g * 0.8)).multiply(eje(1, 0, 0, -g * 0.5));
      } else {
        qd.copy(r).multiply(eje(0, 0, 1, s * g));
      }
      // a hand does not change its grip in one frame
      b.quaternion.copy(suelto[n].slerp(qd, k));
    }
  }
  return {
    ...pj,
    cuerpo,
    mano,
    gesto: e,
    reiniciar() {
      recien = true;
      pj.reiniciar();
    },
    rostro,
    huesos: h,
    actualizar(dt, c) {
      pj.actualizar(dt, c);
      const g = cuerpo.grupo;
      g.updateMatrixWorld(true);
      if (e.aire) {  // the ribs open and the shoulders go up with them; the neck gives the head its level back
        girar(h.torax, eje(1, 0, 0, -e.aire));
        g.updateMatrixWorld(true);
        girar(h.cuello, eje(1, 0, 0, e.aire * 0.9));
        for (const L of ['I', 'D']) {
          girar(h[`hombro${L}`], eje(0, 0, 1, (L === 'I' ? 1 : -1) * e.aire * 0.9));
        }
        g.updateMatrixWorld(true);
      }
      if (e.encorva || e.inclina || e.tuerce) {
        girar(h.columna, eje(1, 0, 0, e.inclina * 0.4 + e.encorva * 0.25));
        girar(h.columna, eje(0, 1, 0, e.tuerce * 0.3));
        g.updateMatrixWorld(true);
        girar(h.pecho, eje(1, 0, 0, e.inclina * 0.35 + e.encorva * 0.4));
        girar(h.pecho, eje(0, 1, 0, e.tuerce * 0.35));
        g.updateMatrixWorld(true);
        girar(h.torax, eje(1, 0, 0, e.inclina * 0.25 + e.encorva * 0.35));
        girar(h.torax, eje(0, 1, 0, e.tuerce * 0.35));
        g.updateMatrixWorld(true);
      }
      if (e.cabezaX || e.cabezaY || e.cabezaZ) {
        girar(h.cuello, eje(0, 1, 0, e.cabezaY * 0.4));
        girar(h.cuello, eje(1, 0, 0, e.cabezaX * 0.4));
        g.updateMatrixWorld(true);
        girar(h.cabeza, eje(0, 1, 0, e.cabezaY * 0.6));
        girar(h.cabeza, eje(1, 0, 0, e.cabezaX * 0.6));
        girar(h.cabeza, eje(0, 0, 1, e.cabezaZ));
        g.updateMatrixWorld(true);
      }
      e.antes?.(dt);
      brazo('I');
      brazo('D');
      dedos('I', dt);
      dedos('D', dt);
      recien = false;
      e.despues?.(dt);
      rostro?.avanzar(dt);
      g.updateMatrixWorld(true);
      falda?.(dt);
      capa?.(dt);
    },
  };
}
export {giroCorto, EY};

// What a face does by itself: it blinks, looks, breathes and gives away what its owner feels. It only moves the small
// bones that came with the graft, always from the resting face, so two gestures never add up into a grimace.
import * as THREE from 'three';
const V = () => new THREE.Vector3(), {clamp} = THREE.MathUtils, hacia = (a, b, tasa, dt) => a + (b - a) * (1 - Math.exp(-tasa * dt));

// Millimetres that each bone travels when the gesture is complete: [outwards, up, forwards]. The two sides mirror each other.
// `parpado` opens (+) or closes (-) the eye, `quijada` drops the jaw in radians.
export const GESTOS = {
  miedo: {
    parpado: 0.24, bajo: 0.05, quijada: 0.055, sube: 0.05,
    InnerEyebrow: [-3.2, 8.4, 1.0], OuterEyebrow: [0.2, 0.8, 0], MiddleEyebrow: [0, 6.0, 0.8],
    MouthCorner: [2.6, -2.0, -0.8], Upperlip: [0.4, 0.5, 0], MouthBottom: [1.2, -0.7, 0], Caninus: [0.4, -0.4, 0], Masseter: [0.6, 0, 0]
  },
  sorpresa: {
    parpado: 0.30, bajo: 0.02, quijada: 0.150,
    InnerEyebrow: [0, 8.6, 0.4], OuterEyebrow: [0, 9.0, 0], MiddleEyebrow: [0, 7.0, 0],
    MouthCorner: [-2.0, -0.6, 0.6], Upperlip: [-0.2, 0.7, 0.5], Cheek: [0, -0.6, 0]
  },
  // one brow asks and the other one doubts: the only gesture that is not the same on both sides
  duda: {
    parpado: -0.10, bajo: 0.07, quijada: -0.012,
    InnerEyebrow: [-3.4, -4.2, 1.6], OuterEyebrow: [0, -0.8, 0], MiddleEyebrow: [0, -2.4, 1.2],
    MouthCorner: [-0.9, -1.0, -0.4], Upperlip: [0, -0.4, -0.3], MouthBottom: [0, 1.0, -0.4],
    I: {OuterEyebrow: [0, 7.0, 0], InnerEyebrow: [-0.6, 4.6, 0], MouthCorner: [0.8, 0.8, -0.4]}
  },
  pena: {
    parpado: -0.16, bajo: 0.05,
    InnerEyebrow: [-1.8, 7.2, 0.6], OuterEyebrow: [0, -2.8, 0], MiddleEyebrow: [0, 3.4, 0.4],
    MouthCorner: [0.4, -2.2, -0.2], MouthBottom: [0, 0.9, 0.3], Cheek: [0, 0.4, 0]
  },
  dolor: {
    parpado: -0.52, bajo: 0.20, quijada: 0.07,
    InnerEyebrow: [-4.4, -5.0, 2.0], OuterEyebrow: [0, -3.0, 0], MiddleEyebrow: [0, -4.0, 1.4],
    MouthCorner: [3.4, -0.4, -1.0], Upperlip: [0.6, 1.6, 0], Caninus: [0.4, 1.4, 0.2], Cheek: [0.4, 2.2, 0.6]
  },
  alivio: {parpado: -0.10, bajo: 0.06, InnerEyebrow: [0, 1.0, 0], MouthCorner: [1.8, 1.4, -0.5], Cheek: [0.4, 1.0, 0.4]}
};
const PAR = ['InnerEyebrow', 'OuterEyebrow', 'MouthCorner', 'Upperlip', 'Caninus', 'Cheek', 'Masseter', 'MouthBottom'], CIERRA = 0.80;

// `ciega`: eyes that see nothing drift instead of jumping from one thing to the next, and never blink
export function crearRostro(cuerpo, {ciega = false, semilla = 1} = {}) {
  const h = cuerpo.huesos;
  if (!h.ojo_I || !h.parpado_I) {
    return null;
  }
  let azar = semilla * 7919 % 2147483647;
  const dado = () => (azar = azar * 48271 % 2147483647) / 2147483647, reposo = new Map(), t = V(), p = V(), eje = new THREE.Vector3(1, 0, 0),
        giro = new THREE.Quaternion(), eu = new THREE.Euler(0, 0, 0, 'YXZ');
  for (const [n, b] of Object.entries(h)) {
    if (/^(L|R|M)[A-Z]|^ojo_|^parpado_/.test(n)) {
      reposo.set(n, b.position.clone());
    }
  }
  const lado = ['I', 'D'].map((L) => ({
                               L,
                               s: L === 'I' ? 1 : -1,
                               ojo: h[`ojo_${L}`],
                               alto: h[`parpado_${L}`],
                               bajo: h[`parpado_bajo_${L}`],
                               pares: PAR.map((n) => [n, h[(L === 'I' ? 'L' : 'R') + n], reposo.get((L === 'I' ? 'L' : 'R') + n)]).filter((x) => x[1])
                             })),
        medio = [['MiddleEyebrow', h.MMiddleEyebrow, reposo.get('MMiddleEyebrow')]].filter((x) => x[1]);
  const e = {
    mira: null,      // point of the world it is looking at
    quiere: {},      // how much of each gesture
    siente: {},      // how much there is right now
    ansia: 0,        // breath: 0 asleep in a chair, 1 after running for her life
    dormida: 0,
    quijada: 0,      // extra opening of the jaw, in radians
    yaw: 0,
    pitch: 0,
    parpado: 0,
    t: dado() * 9
  };
  const vista = {yaw: 0, pitch: 0, salta: 0, dy: 0, dp: 0}, pest = {t: 1 + dado() * 3, k: 0, doble: false};
  // around the middle of the eyeball, as the real one: a lid that goes straight down cuts through the eye
  function parpado(b, ojo, a) {
    if (!b) {
      return;
    }
    const o = reposo.get(ojo.name);
    giro.setFromAxisAngle(eje, a);
    b.position.copy(reposo.get(b.name)).sub(o).applyQuaternion(giro).add(o);
    b.quaternion.copy(giro);
  }
  const suma = (campo, L) => {
    let s = 0;
    for (const [g, k] of Object.entries(e.siente)) {
      s += k * (GESTOS[g][L]?.[campo] ?? GESTOS[g][campo] ?? 0);
    }
    return s;
  };
  const mueve = ([n, b, r], s, L) => {
    p.set(0, 0, 0);
    for (const [g, k] of Object.entries(e.siente)) {
      const d = GESTOS[g][L]?.[n] ?? GESTOS[g][n];
      if (d && k > 0.001) {
        p.x += d[0] * k * s;
        p.y += d[1] * k;
        p.z += d[2] * k;
      }
    }
    b.position.copy(r).addScaledVector(p, 0.001);
  };
  function avanzar(dt) {
    e.t += dt;
    for (const g of Object.keys(GESTOS)) {
      const q = e.quiere[g] ?? 0, a = e.siente[g] ?? 0;
      // a fright takes the face in a tenth of a second and leaves it slowly
      e.siente[g] = hacia(a, q, q > a ? (g === 'sorpresa' || g === 'dolor' ? 16 : 7) : 2.2, dt);
    }
    // where: the eyes get there first and jump; the head, which someone else moves, arrives later and gives them back their centre
    let yaw = 0, pitch = 0;
    if (e.mira) {
      h.cabeza.worldToLocal(t.copy(e.mira));
      t.sub(p.copy(reposo.get('ojo_I')).add(reposo.get('ojo_D')).multiplyScalar(0.5));
      yaw = Math.atan2(t.x, Math.max(0.05, t.z));
      pitch = Math.atan2(t.y, Math.max(0.05, Math.hypot(t.x, t.z)));
    }
    if (ciega) {
      yaw = yaw * 0.5 + 0.22 * Math.sin(e.t * 0.7) + 0.1 * Math.sin(e.t * 1.9 + 1);
      pitch = pitch * 0.5 + 0.10 * Math.sin(e.t * 0.9 + 2) + 0.08;
    } else {
      vista.salta -= dt;
      if (vista.salta <= 0) {
        const nervio = 1 + 1.6 * (e.siente.miedo ?? 0) + 0.8 * (e.siente.duda ?? 0);
        vista.salta = (0.4 + dado() * 1.7) / nervio;
        vista.dy = (dado() - 0.5) * (e.mira ? 0.05 : 0.16) * nervio;
        vista.dp = (dado() - 0.6) * (e.mira ? 0.03 : 0.08) * nervio;
      }
      yaw += vista.dy;
      pitch += vista.dp;
    }
    yaw = clamp(yaw, -0.58, 0.58);
    pitch = clamp(pitch, -0.42, 0.34);
    if (!ciega && Math.abs(yaw - vista.yaw) > 0.35 && pest.k <= 0) {
      pest.t = Math.min(pest.t, 0.02);  // a long jump of the eyes goes with a blink
    }
    vista.yaw = yaw;
    vista.pitch = pitch;
    e.yaw = hacia(e.yaw, yaw, ciega ? 3 : 34, dt);
    e.pitch = hacia(e.pitch, pitch, ciega ? 3 : 34, dt);
    // blinking: closes in 70 ms, opens in 160. Nobody blinks while something frightening is in front
    if (!ciega) {
      pest.t -= dt * (1 - 0.7 * (e.siente.miedo ?? 0) - 0.9 * Math.min(1, e.siente.sorpresa ?? 0));
      if (pest.t <= 0 && pest.k <= 0) {
        pest.k = 0.24;
        pest.doble = !pest.doble && dado() < 0.16;
        pest.t = pest.doble ? 0.12 : 2.0 + dado() * 3.8;
      }
      pest.k = Math.max(0, pest.k - dt);
    }
    const x = 0.24 - pest.k, cierra = pest.k > 0 ? (x < 0.07 ? x / 0.07 : 1 - ((x - 0.07) / 0.17) ** 0.8) : 0;
    const aire = Math.sin(e.t * (1.5 + 2.6 * e.ansia)), quijada = suma('quijada') + e.quijada + 0.045 * e.ansia + 0.018 * e.ansia * aire + 0.002 * aire;
    for (const q of lado) {
      eu.set(-e.pitch, e.yaw, 0);
      q.ojo.quaternion.setFromEuler(eu);
      // the lid rides on the bulge of the cornea: it follows the eye down almost whole
      const abre = suma('parpado', q.L), sigue = e.pitch * (e.pitch < 0 ? 0.75 : 0.45);
      const alto = Math.max(cierra, e.dormida) * (CIERRA + Math.min(0, abre) * 0.6) - abre * (1 - cierra) - sigue * (1 - cierra);
      parpado(q.alto, q.ojo, clamp(alto, -0.34, CIERRA));
      parpado(q.bajo, q.ojo, -suma('bajo', q.L) - 0.10 * cierra - e.pitch * 0.30);
      for (const b of q.pares) {
        mueve(b, q.s, q.L);
      }
    }
    for (const b of medio) {
      mueve(b, 1);
    }
    if (h.MJaw) {
      h.MJaw.quaternion.setFromAxisAngle(eje, Math.max(-0.03, quijada));
      // what the jaw opens the corners of the mouth follow by a third
      for (const q of lado) {
        for (const [n, b] of q.pares) {
          if (n === 'MouthCorner') {
            b.position.y -= quijada * 0.026;
          }
        }
      }
    }
    if (h.MNose) {
      h.MNose.position.copy(reposo.get('MNose'));
      h.MNose.position.y += 0.0004 * e.ansia * aire;
    }
  }
  // a cut in the film: the face of the new shot is already there when it opens
  function poner(g) {
    e.quiere = g;
    for (const k of Object.keys(GESTOS)) {
      e.siente[k] = g[k] ?? 0;
    }
    vista.salta = 0;
  }
  return {estado: e, avanzar, poner};
}

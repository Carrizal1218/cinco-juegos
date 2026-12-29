// Scenes told by the engine: a list of shots. Each shot moves the eye, says something and lets things happen.
import * as THREE from 'three';
const V = (a) => (a.isVector3 ? a.clone() : new THREE.Vector3(...a)), {clamp, lerp} = THREE.MathUtils,
      suave = (t) => t * t * (3 - 2 * t);
export function crearCine({cam, ui, actua = null}) {
  const e = {planos: null, k: 0, t: 0, fin: null, salta: 0, dichos: 0, activa: false, total: 0}, p = new THREE.Vector3(),
        m = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  // what her face does along the shot: [second, gestures, where she looks, what her hands do]. What is not said stays as it was
  function siente(q) {
    while (q.cara && e.gestos < q.cara.length && e.t >= q.cara[e.gestos][0]) {
      const [t, g, mira, manos] = q.cara[e.gestos++];
      actua?.(g, mira && V(mira), t === 0, manos);
    }
  }
  function entra() {
    const q = e.planos[e.k];
    e.t = 0;
    e.dichos = 0;
    e.gestos = 0;
    actua?.({}, null, true);
    q.al?.(q);
    siente(q);
    if (q.de) {
      q.P0 = V(q.de);
      q.P1 = V(q.a ?? q.de);
      q.M0 = V(q.mira);
      q.M1 = V(q.miraA ?? q.mira);
    }
  }
  function correr(planos, fin) {
    Object.assign(e, {planos, k: 0, fin, salta: 0, activa: true, total: 0});
    ui.barras(true);
    ui.usar(null);
    ui.visor(0, 1, 0);
    ui.consejo(null);
    ui.objetivo(null);
    entra();
  }
  function acabar() {
    const f = e.fin;
    actua?.(null, null, false, null);
    e.activa = false;
    e.planos = null;
    ui.barras(false);
    ui.saltar(0);
    ui.subtitulo('');
    f?.();
  }
  function sigue() {
    e.planos[e.k].al2?.();
    e.k++;
    if (e.k >= e.planos.length) {
      acabar();
      return false;
    }
    entra();
    return true;
  }
  function avanzar(dt, quiereSaltar) {
    if (!e.activa) {
      return;
    }
    e.salta = quiereSaltar ? e.salta + dt / 0.9 : Math.max(0, e.salta - dt * 2);
    e.total += dt;
    ui.saltar(clamp(e.salta, 0, 1), e.total > 0.6 && e.total < 5);
    if (e.salta >= 1) {
      while (e.activa) {
        const q = e.planos[e.k];
        q.salta?.();
        if (!sigue()) {
          return;
        }
      }
      return;
    }  // every shot still does its part
    const q = e.planos[e.k];
    e.t += dt;
    const k = clamp(e.t / q.dur, 0, 1);
    while (q.dice && e.dichos < q.dice.length && e.t >= q.dice[e.dichos][0]) {
      const d = q.dice[e.dichos++];
      ui.subtitulo(d[1], d[2] ?? 3.5, d[3] ?? '');
    }
    siente(q);
    q.cada?.(k, e.t, dt);
    if (e.t >= q.dur) {
      sigue();
    }
  }
  function ojo() {
    if (!e.activa) {
      return false;
    }
    const q = e.planos[e.k];
    if (!q.P0) {
      return Boolean(q.sinOjo);
    }
    const k = q.recto ? clamp(e.t / q.dur, 0, 1) : suave(clamp(e.t / q.dur, 0, 1));
    p.lerpVectors(q.P0, q.P1, k);
    m.lerpVectors(q.M0, q.M1, k);
    const s = q.pulso ?? 0.006;
    p.x += Math.sin(e.t * 1.7) * s;
    p.y += Math.sin(e.t * 2.3 + 1) * s;
    cam.position.copy(p);
    cam.up.copy(up);
    cam.lookAt(m);
    if (q.gira) {
      cam.rotateZ(q.gira * k);
    }
    let f = q.fov ? lerp(q.fov[0], q.fov[1] ?? q.fov[0], k) : 45;
    // shots are framed for a wide screen; on a tall one the lens opens so what matters at the sides stays in
    if (cam.aspect < 1.3) {
      f = 2 * Math.atan(Math.tan(f * Math.PI / 360) * Math.min(1.9, 1.3 / cam.aspect)) * 180 / Math.PI;
    }
    if (Math.abs(cam.fov - f) > 0.01) {
      cam.fov = f;
      cam.updateProjectionMatrix();
    }
    cam.updateMatrixWorld(true);
    return true;
  }
  // stops without telling the end: another game was loaded
  function cortar() {
    if (!e.activa) {
      return;
    }
    actua?.(null, null, false, null);
    e.activa = false;
    e.planos = null;
    ui.barras(false);
    ui.saltar(0);
    ui.subtitulo('');
  }
  return {estado: e, cortar, correr, avanzar, ojo};
}

// The movable pieces of each room, placed on their anchors, with the light of the place where they are.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export function crearUtileria({scene, mundo, objetos}) {
  const todo = {}, A = mundo.casa.anclas;
  function ancla(n) {
    const a = A[n];
    if (!a) {
      throw new Error(`No existe el ancla ${n}`);
    }
    return {p: V(a[0], a[1], a[2]), ry: a[3] ?? 0};
  }
  // `d`: offset in the axes of the anchor. `rot`: extra turn in degrees (x, y, z)
  function poner(id, modelo, cuarto, n, {d = [0, 0, 0], rot = [0, 0, 0], escala = 1, brillo = 0} = {}) {
    quitar(id);
    const g = objetos.crear(modelo), a = typeof n === 'string' ? ancla(n) : n, base = new THREE.Group();
    base.position.copy(a.p);
    base.rotation.y = a.ry;
    base.position.add(V(...d).applyAxisAngle(V(0, 1, 0), a.ry));
    g.rotation.set(...rot.map((x) => x * Math.PI / 180), 'YXZ');
    g.scale.setScalar(escala);
    base.add(g);
    scene.add(base);
    base.visible = false;
    return (todo[id] = {id, g, base, cuarto, brillo, t: 0, sucia: true, centro: base.position.clone(), visible: true});
  }
  function quitar(id) {
    const q = todo[id];
    if (q) {
      scene.remove(q.base);
      delete todo[id];
    }
  }
  function pintar(dt, vis, ojo, escena = false) {
    for (const q of Object.values(todo)) {
      q.base.visible = q.visible && vis.has(q.cuarto);
      if (!q.base.visible) {
        continue;
      }
      const c = mundo.cuartos[q.cuarto], u = q.g.userData.u;
      mundo.sonda(q.cuarto, q.centro, q.g.userData.uSH.value);
      u.uCapas.value.copy(c.uCapas.value);
      u.tCubo.value = c.tCubo.value;
      u.uCuboA.value.set(c.R.r[0], c.R.y, c.R.r[1]);
      u.uCuboB.value.set(c.R.r[2], c.R.y + c.R.h, c.R.r[3]);
      q.t += dt;
      if (q.brillo) {
        const l = q.centro.distanceTo(ojo),
              // in a scene nothing calls the hand, and that glow so close turns leather into plaster
              k = (escena ? 0 : q.brillo) * Math.max(0, 1 - l / 7) * (0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(q.t * 2.6), 6));
        u.uBrillo.value.set(0.55 * k, 0.48 * k, 0.34 * k);
      }
      // the chosen piece of a lock comes out a little and takes a warm sheen: enough to see it without hiding what it is made of
      if (q.saca) {
        q.marca += ((q.fija ?? 0) - q.marca) * (1 - Math.exp(-12 * dt));
        q.g.position.copy(q.saca).multiplyScalar(q.marca);
        const k = q.marca * q.fulgor * (0.75 + 0.25 * Math.sin(q.t * 3.2));
        u.uBrillo.value.set(k, 0.72 * k, 0.36 * k);
      }
      q.cada?.(dt, q);
    }
  }
  function elegible(q, x, y, z, fulgor = 0.07) {
    q.saca ??= V(x, y, z);
    q.fulgor = fulgor;
    q.marca ??= 0;
    return q;
  }
  return {todo, ancla, poner, quitar, pintar, elegible, hay: (id) => Boolean(todo[id])};
}

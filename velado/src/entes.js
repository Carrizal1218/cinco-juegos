// The photographed: how they look, how they move and what the flash does to them. What they decide lives in the C++ core.
import * as THREE from 'three';
import {crearAnimador, giroCorto, hacia} from './animador.js';
import {ESTADO, EVENTO} from './nucleo.js';
import {U} from './materia.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), {clamp, lerp} = THREE.MathUtils,
      {sin, cos, atan2, hypot, PI, max, floor} = Math;
export const VELADO = 0, SUBEXPUESTA = 1, REVELADOR = 2;
// pictures per second of each kind: the velados move like the film they came from
const RITMO = {
  0: 1 / 12,
  1: 1 / 16,
  2: 0
};
// Each flash finds them in another portrait. Hands and elbows in arm lengths from the chest: [her left side, up, forward]
const POSES = [
  {n: 'hanging, the neck broken', z: 0.52, x: 0.10, y: 0.1, c: 0.30, i: 0.05, t: 0.25},
  {n: 'holds a camera that is not there', D: [-0.16, 0.42, 0.40], I: [0.16, 0.42, 0.40], cod: 0.2, z: 0.10, x: 0.12, c: 0.35, i: 0.10, t: 0, dedos: 0.7},
  {n: 'covers one eye', D: [0.02, 0.50, 0.24], cod: 0.5, z: -0.34, x: 0.05, y: 0.15, c: 0.40, i: 0.05, t: -0.35, dedos: 0.05},
  {n: 'points at whoever is looking', I: [0.10, 0.16, 0.95], cod: 0.3, z: 0.40, x: -0.05, c: 0.15, i: 0.18, t: 0.30, dedos: 0.25},
  {n: 'folded in two, looks up', D: [-0.34, -0.60, 0.42], I: [0.30, -0.66, 0.36], cod: 0.1, z: -0.22, x: -0.75, c: 1.15, i: 0.75, t: 0.15, dedos: 0.0},
  {n: 'laid out for the last portrait', D: [0.17, 0.02, 0.24], I: [-0.17, 0.06, 0.26], cod: 0.45, z: 0.0, x: -0.28, c: -0.10, i: -0.12, t: 0, dedos: 0.12},
  {n: 'pulls at its own face', D: [-0.12, 0.40, 0.26], I: [0.13, 0.36, 0.27], cod: 0.75, z: 0.28, x: -0.55, c: -0.25, i: -0.20, t: 0.2, dedos: 0.85}
];

export function crearEntes({scene, mundo, nucleo, mov, cuerpo, puertas, suena}) {
  const lista = [], pos = V(), tmp = V(), der = V(), fre = V();
  // slot: place in the core. Each body is made once and reused
  function crear(i, id, tipo, nombre) {
    const c = cuerpo(nombre), an = crearAnimador(c, mov, {ciega: true, semilla: i + 2}), e = {
      i,
      id,
      tipo,
      cuerpo: c,
      an,
      activo: false,
      pos: V(),
      yaw: 0,
      sala: null,
      t: 0,
      reloj: 0,
      puerta: 0,
      flash: 0,
      pose: POSES[(i * 3) % POSES.length],
      ultima: 0,
      papel: 0,
      susto: 0,
      brazos: 0,
      vista: V(),
      fase: i * 1.7,
      golpes: 0,
      crujido: 0,
      ruge: 0,
      v: 0,
      alerta: 0,
      estado: ESTADO.QUIETO
    };
    c.grupo.visible = false;
    scene.add(c.grupo);
    an.gesto.antes = () => posar(e);
    lista[i] = e;
    return e;
  }
  function poner(i, p, yaw, radio, {sala, quieto = false} = {}) {
    const e = lista[i];
    nucleo.w.ponerEnte(i, e.tipo, p.x, p.y, p.z, yaw, quieto ? 0 : radio);
    if (quieto) {
      nucleo.caja(i)[7] = ESTADO.QUIETO;
    }
    e.estado = quieto ? ESTADO.QUIETO : ESTADO.RONDA;
    e.v = e.alerta = 0;  // a scene may draw it before the core has taken a single step: without these the pose is NaN
    e.activo = true;
    e.pos.copy(p);
    e.vista.copy(p);
    e.yaw = yaw;
    e.sala = sala;
    e.papel = 0;
    e.golpes = 0;
    e.brazos = 0;
    e.quietoSiempre = quieto;
    e.luz = false;
    e.puerta = 0;
    e.an.reiniciar();
    e.cuerpo.grupo.scale.setScalar(1);
    e.cuerpo.mallas.forEach((m) => {
      m.material.uniforms.uExtra.value.set(0, 0, 0, 0);
    });
  }
  function quitar(i) {
    const e = lista[i];
    if (!e) {
      return;
    }
    nucleo.w.quitarEnte(i);
    e.activo = false;
    e.cuerpo.grupo.visible = false;
  }
  // arms: hanging and crooked; on the hunt they reach for her face, that is where the camera is
  function posar(e) {
    const {an} = e, g = e.cuerpo.grupo, t = an.huesos.torax;
    t.getWorldPosition(tmp);
    fre.set(sin(g.rotation.y), 0, cos(g.rotation.y));
    der.set(-fre.z, 0, fre.x);
    const k = e.brazos, A = e.cuerpo.sitio.brazoI.y / 1.41;
    for (const [L, s] of [['D', -1], ['I', 1]]) {
      const m = an.mano[L], temb = sin(e.t * 9 + s) * 0.02 * k;
      m.meta.copy(tmp)
          .addScaledVector(der, -s * lerp(0.24, 0.13, k))
          .addScaledVector(fre, lerp(0.10, 0.62 + 0.08 * s, k) * A + temb);
      m.meta.y += lerp(-0.42, 0.12 + s * 0.05, k) * A + temb;
      m.codo.copy(tmp).addScaledVector(der, -s * 0.5).addScaledVector(fre, -0.1);
      m.codo.y -= 0.35;
      m.peso = k * 0.95;
      m.conGiro = 0;
      an.gesto.dedos[L] = lerp(e.tipo === REVELADOR ? 0.1 : 0.45, 0.02, k);
      // the portrait it was caught in, on top of whatever it was doing
      const q = e.pose[L], w = q ? 1 - k * 0.75 : 0;
      if (w > 0) {
        const B = A * 0.62 / 0.95;
        pos.copy(tmp).addScaledVector(der, -q[0] * B).addScaledVector(fre, q[2] * B);
        pos.y += q[1] * B;
        m.meta.lerp(pos, w);
        pos.copy(tmp).addScaledVector(der, -s * (0.32 + 0.3 * e.pose.cod)).addScaledVector(fre, 0.05);
        pos.y += lerp(-0.35, 0.12, e.pose.cod);
        m.codo.lerp(pos, w);
        m.peso = Math.max(m.peso, 0.97 * w);
        an.gesto.dedos[L] = lerp(an.gesto.dedos[L], e.pose.dedos, w);
      }
    }
  }
  function evento(e, ev, j) {
    if (ev & EVENTO.VE) {
      e.susto = 1;
      suena(['velado_ve', 'agnes_ve', 'rev_ve'][e.tipo], e);
    }
    if (ev & EVENTO.OYE) {
      suena(['velado_oye', 'agnes_oye', 'rev_oye'][e.tipo], e);
    }
    if (ev & EVENTO.PIERDE) {
      suena(['velado_pierde', 'agnes_oye', 'rev_pierde'][e.tipo], e);
    }
    if (ev & EVENTO.FALLA) {
      suena('manotazo', e);
    }
    if (ev & (EVENTO.GOLPE | EVENTO.AGARRA)) {
      j.golpear(e, Boolean(ev & EVENTO.AGARRA));
    }
  }
  function avanzar(dt, j) {  // after the core has taken its step
    for (const e of lista) {
      if (!e?.activo) {
        continue;
      }
      const c = nucleo.caja(e.i), st = c[7];
      if (c[13]) {
        evento(e, c[13], j);
      }
      e.estado = st;
      e.alerta = c[12];
      e.v = c[6];
      // doors: the tall one opens them at once; the others have to push for a while
      const p = c[14];
      if (p >= 0 && st !== ESTADO.CONGELADO) {
        const id = nucleo.puertas[p], q = puertas.lista[id];
        tmp.set(c[2], c[3], c[4]);
        if (hypot(q.p.x - tmp.x, q.p.z - tmp.z) < 1.25) {
          e.puerta += dt;
          if (e.tipo === REVELADOR ? e.puerta > 0.55 : e.puerta > 2.6) {
            if (puertas.abrir(id, tmp, {rapido: e.tipo === REVELADOR ? 1.5 : 0.7})) {
              suena(e.tipo === REVELADOR ? 'puerta_golpe' : 'puerta_abre', {pos: q.centro});
            }
            e.puerta = 0;
          } else if (e.puerta > (e.crujido + 0.8)) {
            e.crujido = e.puerta;
            suena('forcejeo', {pos: q.centro});
          }
        }
      } else {
        e.puerta = 0;
        e.crujido = 0;
      }
      e.pos.set(c[2], c[3], c[4]);
      e.yaw = c[5];
      e.sala = mundo.donde(e.pos, e.sala);
    }
  }
  function pintar(dt, visibles, jug) {
    const flash = U.uFlashCol.value.x;
    for (const e of lista) {
      if (!e?.activo) {
        continue;
      }
      const g = e.cuerpo.grupo, ve = visibles.has(e.sala), hielo = e.estado === ESTADO.CONGELADO, un = e.cuerpo.mallas;
      e.t += dt;
      e.susto *= Math.exp(-1.4 * dt);
      e.flash = hielo ? 1 : e.flash * Math.exp(-3 * dt);
      if (e.papel > 0) {
        papel(e, dt);
        continue;
      }
      g.visible = ve && (e.tipo !== SUBEXPUESTA || flash > 0.03 || e.luz);
      if (!ve) {
        e.vista.copy(e.pos);
        continue;
      }
      // the lamp goes off and it is already another portrait. That instant is the scare
      const salta = flash > 1.5 && e.ultima <= 1.5 && e.tipo !== REVELADOR;
      e.ultima = flash;
      if (salta) {
        e.pose = POSES[(POSES.indexOf(e.pose) + 1 + floor(Math.random() * (POSES.length - 1))) % POSES.length];
      }
      // the pose changes a few times per second; frozen, it does not change
      e.reloj += dt;
      const R = RITMO[e.tipo];
      if (salta || (!hielo && (e.reloj >= R || R === 0))) {
        const paso = salta ? 1.5 : e.reloj, P = e.tipo === REVELADOR ? null : e.pose;
        e.reloj = 0;
        e.vista.copy(e.pos);
        const G = e.an.gesto,
              caza = e.estado === ESTADO.PERSIGUE || e.estado === ESTADO.ATACA ? 1 :
            e.estado === ESTADO.INVESTIGA && e.tipo === 1                      ? 0.7 :
                                                                                 0;
        e.brazos = hacia(e.brazos, caza * (e.estado === ESTADO.ATACA ? 1.15 : e.tipo === REVELADOR ? 0.55 : 0.8), 4, paso);
        const dx = jug.x - e.pos.x, dz = jug.z - e.pos.z,
              mira = e.alerta > 0.2 ? clamp(giroCorto(atan2(dx, dz) - e.yaw), -1, 1) : sin(e.t * 0.7 + e.fase) * 0.5;
        G.cabezaY = hacia(G.cabezaY, mira, 5, paso);
        G.cabezaZ = e.tipo === VELADO ?
            0.22 * sin(floor(e.t * 12) * 2.4 + e.fase) * (0.25 + e.alerta * 0.75) + 0.18 * sin(e.fase) :
            e.tipo === REVELADOR ? 0.10 * sin(e.t * 0.9) :
                                   0.3 * sin(e.t * 1.1);
        G.cabezaX = hacia(G.cabezaX, e.tipo === REVELADOR ? 0.25 : e.brazos * -0.1 + 0.12, 4, paso);
        G.encorva = hacia(G.encorva, e.tipo === REVELADOR ? 0.55 : 0.25 + 0.35 * e.brazos, 4, paso);
        G.inclina = hacia(G.inclina, 0.10 + e.brazos * 0.16, 4, paso);
        G.tuerce = 0.18 * sin(e.t * 0.8 + e.fase);
        if (P) {
          const w = 1 - e.brazos * 0.6;
          G.cabezaZ += P.z * w;
          G.cabezaX = hacia(G.cabezaX, P.x * w - e.brazos * 0.1, 8, paso);
          G.encorva = hacia(G.encorva, P.c * w + 0.45 * e.brazos, 8, paso);
          G.inclina = hacia(G.inclina, P.i * w + 0.18 * e.brazos, 8, paso);
          G.tuerce += P.t * w;
        }
        const r = e.an.rostro;
        if (r) {  // the jaw drops with the arms: what is left of the scream they were taken in
          r.estado.mira = e.alerta > 0.2 ? tmp.set(jug.x, 1.55 + e.pos.y, jug.z).clone() : null;
          r.estado.quijada = (e.tipo === SUBEXPUESTA ? 0.10 : 0.20) * e.brazos + 0.015 * sin(e.t * 13) * e.brazos;
          r.estado.quiere = {miedo: 0.5 + 0.3 * sin(e.fase), dolor: 0.25 * e.brazos};
        }
        e.an.actualizar(
            salta ? 0.001 : max(paso, 0.001),
            {pos: e.vista, vel: {x: 0, z: e.v}, yaw: e.yaw, piso: (x, z) => nucleo.w.piso(x, z, e.vista.y + 0.05)});
      } else if (hielo && flash > 0.4) {
        g.position.x = e.vista.x + (Math.random() - 0.5) * 0.012;
      }
      mundo.sonda(e.sala, {x: e.vista.x, y: e.vista.y + 1.1, z: e.vista.z}, e.cuerpo.uSH.value);
      const cu = mundo.cuartos[e.sala];
      for (const m of un) {
        const u = m.material.uniforms;
        u.uCapas.value.copy(cu.uCapas.value);
        u.tCubo.value = cu.tCubo.value;
        const k = e.flash * (0.35 + 0.65 * (0.5 + 0.5 * sin(e.t * 7))) * (1 - 0.94 * Math.min(1, flash * 0.8)) *
            (e.tipo === REVELADOR ? 0.6 : 1);
        u.uBrillo.value.set(0.10 * k, 0.105 * k, 0.115 * k);
        u.uAguanta.value = 0.5;
        if (e.tipo === SUBEXPUESTA && !e.luz) {
          u.uExtra.value.set(0.10, 0.115, 0.15, 0.66);  // underexposed: the lamp never quite reaches her
        }
      }
    }
  }
  // it goes back to being a photograph: loses its thickness, its colour, and falls to the floor as paper
  function devolver(i) {
    const e = lista[i], c = nucleo.caja(i);
    c[7] = ESTADO.IDO;
    e.papel = 0.001;
    e.papelYaw = e.cuerpo.grupo.rotation.y;
    suena('papel_grande', e);
  }
  function papel(e, dt) {
    e.papel += dt;
    const t = e.papel, g = e.cuerpo.grupo, a = clamp(t / 0.55, 0, 1), b = clamp((t - 0.55) / 1.1, 0, 1);
    g.visible = t < 1.7;
    g.scale.set(lerp(1, 0.62, b), lerp(1, 0.62, b), lerp(1, 0.012, a * a));
    g.rotation.x = -b * b * PI / 2 * 0.98;
    g.position.y = e.vista.y + 0.02 + sin(b * PI) * 0.12;
    g.position.x = e.vista.x + sin(b * 5) * 0.12;
    g.updateMatrixWorld(true);
    for (const m of e.cuerpo.mallas) {
      m.material.uniforms.uExtra.value.set(0.42, 0.40, 0.37, a * 0.75);
      m.material.uniforms.uBrillo.value.setScalar(0.5 * (1 - b));
    }
    if (t > 1.7) {
      e.alCaer?.(e);
      quitar(e.i);
      e.papel = 0;
    }
  }
  return {lista, crear, poner, quitar, avanzar, pintar, devolver, activos: () => lista.filter((e) => e?.activo && !e.papel)};
}

const PENA = {pena: 0.85, duda: 0.15};
// Adela: only light and film can see her. She does not walk, she is there
export function crearAdela({scene, mundo, mov, cuerpo, capa, nucleo}) {
  const c = cuerpo('adela'), an = crearAnimador(c, mov, {semilla: 11}),
        e = {visible: false, sala: null, senala: V(), k: 0, solo: 'foto', pos: V(), yaw: 0, t: 0, alza: 1, alfa: 0}, tor = V(),
        d = V();
  c.grupo.visible = false;
  scene.add(c.grupo);
  an.gesto.antes = () => {
    an.huesos.torax.getWorldPosition(tor);
    if (an.rostro) {  // she looks at whoever is being shown the way, and she is sorry
      an.rostro.estado.mira = e.senala;
      an.rostro.estado.quiere = PENA;
    }
    d.copy(e.senala).sub(tor).normalize();
    const m = an.mano.I;
    m.meta.copy(tor).addScaledVector(d, 0.72).add(V(0, 0.08, 0));
    m.codo.copy(tor).add(V(0, -0.5, 0));
    m.peso = e.alza;
    m.conGiro = 0;
    an.gesto.dedos.I = 0.0;
    an.gesto.dedos.D = 0.3;
  };
  // solo: 'foto' (only the picture), 'flash' (also the eye, while the lamp burns), 'siempre'
  function poner(p, mira, sala, {solo = 'foto', alza = 1} = {}) {
    e.visible = true;
    e.pos.copy(p);
    e.senala.copy(mira);
    e.yaw = atan2(mira.x - p.x, mira.z - p.z);
    e.sala = sala;
    e.solo = solo;
    e.alza = alza;
    an.reiniciar();
    for (const m of c.mallas) {
      m.layers.set(solo === 'foto' ? capa.OCULTO : capa.MOVIL);
    }
    for (let k = 0; k < 3; k++) {
      an.actualizar(0.02, {pos: e.pos, vel: {x: 0, z: 0}, yaw: e.yaw, piso: (x, z) => nucleo.w.piso(x, z, e.pos.y + 0.05)});
    }
  }
  function quitar() {
    e.visible = false;
    c.grupo.visible = false;
  }
  function pintar(dt, visibles) {
    if (!e.visible) {
      c.grupo.visible = false;
      return;
    }
    e.t += dt;
    e.relampago = Math.max(0, (e.relampago ?? 0) - dt * 1.5);
    const f = Math.max(U.uFlashCol.value.x, 16 * e.relampago * (Math.sin(e.t * 47) > -0.3 ? 1 : 0.2));
    c.grupo.visible = visibles.has(e.sala) && (e.solo !== 'flash' || f > 0.03);
    if (!c.grupo.visible) {
      return;
    }
    if (e.solo !== 'flash') {
      an.actualizar(dt, {pos: e.pos, vel: {x: 0, z: 0}, yaw: e.yaw, piso: (x, z) => nucleo.w.piso(x, z, e.pos.y + 0.05)});
    }
    mundo.sonda(e.sala, {x: e.pos.x, y: e.pos.y + 1.1, z: e.pos.z}, c.uSH.value);
    for (const m of c.mallas) {
      const u = m.material.uniforms;
      u.uCapas.value.copy(mundo.cuartos[e.sala].uCapas.value);
      u.uBrillo.value.setScalar(e.solo === 'foto' ? 0.05 : 0.02 + 0.10 * e.relampago);
      // to the eye she is silver and fades with the lamp: lit like anybody else, her white dress burns out and takes the face with it
      const plata = Math.min(1, f / 9);
      const r = 1 + 5 * e.relampago;
      u.uExtra.value.set(0.075 * plata * r, 0.085 * plata * r, 0.11 * plata * r, e.solo === 'flash' ? 0.78 : 0);
    }
  }
  return {estado: e, cuerpo: c, an, poner, quitar, pintar};
}

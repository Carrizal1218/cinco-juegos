// Nora: how she walks, how she holds the camera, and the eye that follows her over the shoulder.
import * as THREE from 'three';
import {AGARRES} from './agarres.js';
import {crearAnimador, giroCorto, hacia} from './animador.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), {clamp, lerp} = THREE.MathUtils;
export const RADIO = 0.27, ANDA = 1.55, CORRE = 3.35, APUNTA = 0.95;

export function crearJugador({cuerpo, mov, nucleo, aparato, ajustes}) {
  const an = crearAnimador(cuerpo, mov), e = {
    pos: V(),
    antes: V(),
    vista: V(),
    yaw: 0,
    yawAntes: 0,
    camYaw: 0,
    camPitch: 0,
    v: 0,
    apunta: 0,
    corre: false,
    camara: true,
    quieta: false,
    contra: 0,
    golpe: 0,
    sacude: 0,
    retro: 0,
    empuje: V(),
    hombro: 1,
    paso: 0,
    pisada: null,
    tieneCamara: true,
    usa: null,
    usaT: 0,
    agacha: 0,
    mirar: null,
    cara: null,      // what a scene asks of her face; null while she plays
    interes: null,   // what the eyes go to when nobody says where
    sobresalto: 0,
    manos: null,     // 'foto': both hands on a print; 'pecho': the left one closed on her scarf
    sostiene: null,  // the print itself
    pomo: null,      // knob of the door she is opening, and the leaf it travels with
    respira: 0,
    distancia: 1,
    velo: 0,
    manoPuerta: 0
  };
  const ojo = {pos: V(), mira: V(), fov: 60, listo: false, dist: 2, lado: 0.4, elige: 1, espera: 0}, cab = V(), piv = V(), fin = V(), der = V(), fre = V(),
        q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion(),
        eu = new THREE.Euler(0, 0, 0, 'YXZ'), tor = V();
  function colocar(x, y, z, yaw) {
    e.pos.set(x, y, z);
    e.antes.copy(e.pos);
    e.vista.copy(e.pos);
    e.yaw = e.yawAntes = e.camYaw = yaw;
    e.camPitch = -0.04;
    e.v = 0;
    an.reiniciar();
    ojo.listo = false;
  }
  // walking straight into a table is not a dead end: if there is a way round within a metre, to which side? 0 if it is a wall
  const ensayo = V();
  function rodeo(x, z) {
    const y = e.pos.y + 0.6, r = RADIO - 0.05, lado = e.rodea ? [e.rodea, -e.rodea] : [1, -1];
    for (let d = 0.2; d <= 1.05; d += 0.17) {
      for (const s of lado) {
        const a = e.pos.x + z * s * d, b = e.pos.z - x * s * d;
        if (nucleo.w.hasta(e.pos.x, y, e.pos.z, a, y, b, r) === 1 && nucleo.w.hasta(a, y, b, a + x * 0.8, y, b + z * 0.8, r) === 1) {
          // the ray does not see a shut door and the body does: that one is pushed, not gone round
          ensayo.set(a, e.pos.y, b);
          nucleo.mover(ensayo, x * 0.3, z * 0.3, RADIO);
          if (Math.hypot(ensayo.x - a, ensayo.z - b) < 0.2) {
            continue;
          }
          e.rodea = s;  // once it starts to go round it does not change its mind
          return s;
        }
      }
    }
    e.rodea = 0;
    return 0;
  }
  // fixed step
  function paso(dt, ent, puede) {
    e.antes.copy(e.pos);
    e.yawAntes = e.yaw;
    let quiere = 0, dir = e.yaw;
    const l = puede ? Math.hypot(ent.x, ent.y) : 0, apunta = puede && ent.apunta && e.tieneCamara && e.golpe <= 0;
    e.apunta = hacia(e.apunta, apunta ? 1 : 0, apunta ? 9 : 7, dt);
    e.golpe = Math.max(0, e.golpe - dt);
    e.corre = false;
    if (l > 0.12 && e.golpe <= 0) {
      dir = e.camYaw + Math.atan2(-ent.x, -ent.y);
      e.corre = ent.corre && !apunta;
      quiere = apunta ? APUNTA * l : e.corre ? CORRE : ANDA * Math.min(1, 0.35 + l * 0.65);
    }
    const cuerpoA = e.apunta > 0.4 ? e.camYaw : dir, dif = giroCorto(cuerpoA - e.yaw);
    if (l > 0.12 || e.apunta > 0.4) {
      e.yaw = giroCorto(e.yaw + clamp(dif * Math.min(1, (e.apunta > 0.4 ? 14 : 9) * dt), -9 * dt, 9 * dt));
      if (e.apunta < 0.4) {
        quiere *= clamp(1.25 - Math.abs(dif) * 0.55, 0.25, 1);
      }
    }
    const atras = e.apunta > 0.4 && l > 0.12 && Math.cos(dir - e.yaw) < -0.3;
    an.andar.estado.atras = atras;
    e.v = an.andar.decidir(dt, quiere, e.contra > 0.12);
    const s = Math.sin(e.apunta > 0.4 ? dir : e.yaw), c = Math.cos(e.apunta > 0.4 ? dir : e.yaw),
          dx = s * e.v * dt + e.empuje.x * dt, dz = c * e.v * dt + e.empuje.z * dt;
    e.empuje.multiplyScalar(Math.exp(-6 * dt));
    if (dx || dz) {
      nucleo.mover(e.pos, dx, dz, RADIO);
      let hecho = Math.hypot(e.pos.x - e.antes.x, e.pos.z - e.antes.z);
      const pide = Math.hypot(dx, dz);
      if (pide > 0.004 && hecho < pide * 0.3) {
        const s = rodeo(dx / pide, dz / pide);
        if (s) {
          nucleo.mover(e.pos, dz / pide * s * pide * 0.9, -dx / pide * s * pide * 0.9, RADIO);
          hecho = Math.hypot(e.pos.x - e.antes.x, e.pos.z - e.antes.z);
        }
      }
      e.contra = pide > 0.004 && hecho < pide * 0.22 ? e.contra + dt : 0;
    } else {
      e.contra = 0;
    }
    e.velReal = Math.hypot(e.pos.x - e.antes.x, e.pos.z - e.antes.z) / dt;
    e.agacha = hacia(e.agacha, e.quiereAgacha ? 1 : 0, 6, dt);
    an.estado.agacha = e.agacha;
  }
  const papel = new THREE.Matrix4(), leyendo = V(), hoja = new THREE.Matrix4(), UNO = V(1, 1, 1), PECHO = {x: 0.01, y: 0.02, z: 0.150}, {PI} = Math;
  // hands and camera, in the axes of her chest
  function posar(dt) {
    const t = an.huesos.torax;
    t.getWorldPosition(tor);
    fre.set(Math.sin(cuerpo.grupo.rotation.y), 0, Math.cos(cuerpo.grupo.rotation.y));
    der.set(-fre.z, 0, fre.x);  // her right
    const a = e.apunta * e.apunta * (3 - 2 * e.apunta), corr = clamp((e.v - 2) / 1.2, 0, 1) * (1 - a),
          tiene = e.tieneCamara ? 1 : 0, y = lerp(-0.255 - corr * 0.03, 0.155, a) + Math.sin(e.respira * 1.6) * 0.004,
          z = lerp(0.275, 0.285, a) - e.retro * 0.05, x = lerp(0.03, 0.02, a),
          pitch = lerp(0.42, -e.camPitch, a) - e.retro * 0.12;
    aparato.position.copy(tor).addScaledVector(der, x).addScaledVector(fre, z);
    aparato.position.y += y + Math.sin(-e.camPitch) * -0.10 * a;
    eu.set(pitch, cuerpo.grupo.rotation.y, 0);
    q.setFromEuler(eu);
    aparato.quaternion.copy(q);
    aparato.visible = e.tieneCamara && !e.oculta;
    aparato.updateMatrixWorld(true);
    if (e.manos === 'foto') {  // at reading distance, tilted towards her eyes
      eu.set(-0.62, cuerpo.grupo.rotation.y + PI, 0);
      q3.setFromEuler(eu);
      cab.copy(tor).addScaledVector(fre, 0.31);
      cab.y += -0.10 + Math.sin(e.respira * 1.6) * 0.003;
      papel.compose(cab, q3, UNO);
      leyendo.copy(cab);
      if (e.sostiene) {
        e.sostiene.matrixAutoUpdate = false;
        e.sostiene.parent.updateWorldMatrix(true, false);
        e.sostiene.matrix.copy(e.sostiene.parent.matrixWorld).invert().multiply(papel);
        e.sostiene.updateMatrixWorld(true);
      }
    }
    for (const [L, s] of [['D', -1], ['I', 1]]) {
      const m = an.mano[L];
      let peso = tiene * (1 - corr * 0.0);
      // her left hand around the battery tube of the lamp, the right one under the case, as those cameras were carried
      const g = AGARRES.camara[L];
      m.meta.fromArray(g.p).applyQuaternion(q).add(aparato.position);
      m.codo.copy(tor).addScaledVector(der, -s * 0.36).addScaledVector(fre, 0.02);
      m.codo.y -= 0.42;
      m.giro.copy(q).multiply(q2.fromArray(g.q));
      m.conGiro = 1;
      an.gesto.agarre[L] = tiene ? 'camara' : null;
      an.gesto.dedos[L] = 0.35;
      if (e.manos === 'foto') {
        const f = AGARRES.foto[L];
        q3.setFromRotationMatrix(papel);
        m.meta.fromArray(f.p).applyMatrix4(papel);
        m.giro.copy(q3).multiply(q2.fromArray(f.q));
        m.codo.copy(tor).addScaledVector(der, -s * 0.30).addScaledVector(fre, -0.02);
        m.codo.y -= 0.40;
        an.gesto.agarre[L] = 'foto';
        peso = 1;
      } else if (e.manos === 'pecho' && L === 'I') {
        const f = AGARRES.puno.I;
        eu.set(0, cuerpo.grupo.rotation.y - PI / 2 - 0.25, 0.35);
        q3.setFromEuler(eu);
        m.meta.fromArray(f.p).applyQuaternion(q3).add(tor).addScaledVector(fre, PECHO.z).addScaledVector(der, -PECHO.x);
        m.meta.y += PECHO.y;
        m.giro.copy(q3).multiply(q2.fromArray(f.q));
        m.codo.copy(tor).addScaledVector(der, -0.34).addScaledVector(fre, 0.06);
        m.codo.y -= 0.30;
        an.gesto.agarre.I = 'puno';
        peso = 1;
      }
      if (e.manoPuerta > 0 && L === 'D' && e.pomo) {
        // the hand goes with the knob while the leaf swings, for as long as the arm reaches
        const f = AGARRES.pomo.D;
        e.pomo.h.updateWorldMatrix(true, false);
        hoja.multiplyMatrices(e.pomo.h.matrixWorld, e.pomo.m);
        q3.setFromRotationMatrix(hoja);
        m.meta.lerp(cab.fromArray(f.p).applyMatrix4(hoja), e.manoPuerta);
        m.giro.slerp(q3.multiply(q2.fromArray(f.q)), e.manoPuerta);
        m.conGiro = 1;
        an.gesto.agarre.D = 'pomo';
        peso = Math.max(peso, e.manoPuerta);
      } else if (e.manoPuerta > 0 && L === 'D') {
        m.meta.lerp(e.puntoPuerta, e.manoPuerta);
        eu.set(0, cuerpo.grupo.rotation.y - Math.PI / 2, 0);
        q3.setFromEuler(eu);
        eu.set(-2.75, 0, 0);
        m.giro.slerp(q3.multiply(q2.setFromEuler(eu)), e.manoPuerta);
        an.gesto.agarre.D = e.manoPuerta > 0.35 ? null : an.gesto.agarre.D;
        an.gesto.dedos.D = lerp(an.gesto.dedos.D, 0.02, e.manoPuerta);
        m.codo.addScaledVector(der, 0.12 * e.manoPuerta);
        peso = Math.max(peso, e.manoPuerta);
      }
      m.peso = hacia(m.peso, peso, 8, dt);
    }
    // the finger falls on the red button with the flash and comes back up slowly
    e.pulsa = Math.max(0, (e.pulsa ?? 0) - dt * 3.4);
    an.gesto.pulsa = e.pulsa;
  }
  an.gesto.antes = posar;
  // her face: in a scene, what the shot says; playing, what is happening to her
  const lejos = V();
  function sentir(dt) {
    const r = an.rostro;
    if (!r) {
      return;
    }
    const miedo = e.miedo ?? 0, mal = 1 - (e.salud ?? 1);
    e.sobresalto = Math.max(0, e.sobresalto - dt / 0.9);
    r.estado.quiere = e.cara ?? {miedo: clamp(miedo * 0.95 + mal * 0.35, 0, 1), sorpresa: e.sobresalto > 0.3 ? 0.8 : 0, dolor: e.golpe > 0.15 ? 1 : mal * 0.12, duda: 0.12};
    r.estado.ansia = hacia(r.estado.ansia, clamp((e.v - 1.7) * 0.5 + miedo * 0.6 + mal * 0.4 + (r.estado.quiere.miedo ?? 0) * 0.35, 0, 1), e.v > 2 ? 0.4 : 0.8, dt);
    if (e.mirar || e.manos === 'foto') {
      r.estado.mira = e.mirar ?? leyendo;
    } else if (e.interes && e.apunta < 0.5) {
      r.estado.mira = e.interes;
    } else {
      lejos.set(Math.sin(e.camYaw) * Math.cos(e.camPitch), Math.sin(e.camPitch), Math.cos(e.camYaw) * Math.cos(e.camPitch)).multiplyScalar(6).add(e.vista);
      lejos.y += 1.6;
      r.estado.mira = lejos;
    }
    an.gesto.aire = (0.008 + 0.020 * r.estado.ansia) * Math.sin(r.estado.t * (1.5 + 2.6 * r.estado.ansia));
  }
  // a scene directs her: gestures, where to look, and whether the shot has just been cut
  function actuar(g, mira, corte, manos) {
    e.cara = g;
    if (corte || manos !== undefined) {
      e.manos = manos ?? null;
      if (corte && manos) {
        an.mano.I.peso = an.mano.D.peso = 1;
      }
    }
    if (mira !== undefined) {
      e.mirar = mira;
    }
    if (corte && g) {
      an.rostro?.poner(g);
    }
  }
  function pintar(dt, alfa) {
    e.vista.lerpVectors(e.antes, e.pos, alfa);
    const yaw = e.yawAntes + giroCorto(e.yaw - e.yawAntes) * alfa;
    e.respira += dt * (1 + e.v * 0.6 + (e.miedo ?? 0));
    e.retro = Math.max(0, e.retro - dt * 4);
    if (!e.manoFija) {
      e.manoT = Math.max(0, (e.manoT ?? 0) - dt);
      e.manoPuerta = hacia(e.manoPuerta, e.manoT > 0 ? 1 : 0, 9, dt);
      if (e.manoPuerta < 0.01) {
        e.manoPuerta = 0;
        e.pomo = null;
      }
    }
    const g = an.gesto;
    g.inclina = hacia(
        g.inclina,
        clamp((e.v - 1.8) * 0.12, 0, 0.2) + e.apunta * (-e.camPitch * 0.35 + 0.04) + e.golpe * 0.4 + (1 - (e.salud ?? 1)) * 0.10 + (e.pomo ? 0.14 * e.manoPuerta : 0),
        7, dt);
    g.tuerce = hacia(g.tuerce, e.pomo ? 0.42 * e.manoPuerta : 0, 10, dt);  // the shoulder goes with the hand that reaches
    g.encorva = hacia(g.encorva, 0.10 + (e.miedo ?? 0) * 0.10, 4, dt);
    let cy = 0, cx = 0;
    const mira = e.mirar ?? (e.manos === 'foto' ? leyendo : null);
    if (mira) {
      cy = clamp(giroCorto(Math.atan2(mira.x - e.vista.x, mira.z - e.vista.z) - yaw), -1, 1);
      cx = clamp(-(mira.y - e.vista.y - 1.5) * 0.4, -0.35, 0.45);
    } else if (e.apunta < 0.5 && !e.quieta) {
      cy = clamp(giroCorto(e.camYaw - yaw), -0.95, 0.95) * 0.65;
      cx = -e.camPitch * 0.45;
    } else {
      cx = -e.camPitch * 0.3;
    }
    g.cabezaY = hacia(g.cabezaY, cy, 5, dt);
    g.cabezaX = hacia(g.cabezaX, cx, 5, dt);
    g.cabezaZ = hacia(g.cabezaZ, -0.03 * e.apunta, 5, dt);
    sentir(dt);
    an.actualizar(dt, {pos: e.vista, vel: {x: 0, z: e.v}, yaw, piso: (x, z) => nucleo.w.piso(x, z, e.vista.y + 0.05)});
    // the foot that has just touched the floor
    an.pies.forEach((f, k) => {
      if (f.fijo && !f.antes && e.v > 0.4) {
        e.pisada?.(f.lugar, e.v, k);
      }
      f.antes = f.fijo;
    });
  }
  // how far back the lens can go with the pivot at this side of her head, in metres
  function hueco(lado, atras) {
    piv.copy(cab).addScaledVector(der, lado);
    piv.y += 0.10;
    piv.lerpVectors(cab, piv, nucleo.w.hasta(cab.x, cab.y, cab.z, piv.x, piv.y, piv.z, 0.14));
    fin.copy(piv).addScaledVector(fre, -atras);
    return atras * nucleo.w.hasta(piv.x, piv.y, piv.z, fin.x, fin.y, fin.z, 0.16);
  }
  // a pillar or a corner behind one shoulder: the lens looks for room over the other one, or a step further out
  function eligeLado(atras, dt) {
    ojo.espera -= dt;
    if (ojo.espera > 0) {
      return;
    }
    const ahora = hueco(ojo.elige * 0.4, atras);
    if (ojo.elige === 1 && ahora > 1.0) {
      return;
    }
    let mejor = {k: ojo.elige, v: ahora + 0.25};
    for (const k of [1, -1, 2, -2]) {
      const v = Math.min(hueco(k * 0.4, atras), 1.2) - (k === 1 ? 0 : k === -1 ? 0.12 : 0.24);
      if (v > mejor.v) {
        mejor = {k, v};
      }
    }
    if (mejor.k !== ojo.elige) {
      ojo.elige = mejor.k;
      ojo.espera = 0.7;
    }
  }
  function camara(cam, dt, mira) {
    if (mira) {
      e.camYaw = giroCorto(e.camYaw - mira.x * lerp(1, 0.62, e.apunta));
      e.camPitch = clamp(e.camPitch - mira.y * (ajustes.invertir ? -1 : 1) * lerp(1, 0.62, e.apunta), -0.95, 0.85);
    }
    const a = e.apunta * e.apunta * (3 - 2 * e.apunta), s = Math.sin(e.camYaw), c = Math.cos(e.camYaw), cp = Math.cos(e.camPitch),
          sp = Math.sin(e.camPitch);
    fre.set(s * cp, sp, c * cp);
    der.set(-c, 0, s);
    cab.copy(e.vista);
    cab.y += 1.5 - e.agacha * 0.4;
    const atras = lerp(1.75, 0.80, a) * e.distancia, arriba = 0.10;
    if (!ojo.listo) {
      ojo.elige = 1;
      ojo.espera = 0;
    }
    eligeLado(atras, dt);
    // aiming she steps out of the frame: what is inside the marks belongs to the photograph
    const quiere = (Math.abs(ojo.elige) === 1 ? lerp(0.40, 0.62, a) : 0.80) * Math.sign(ojo.elige) * e.hombro;
    ojo.lado = ojo.listo ? hacia(ojo.lado, quiere, 7, dt) : quiere;
    const lado = ojo.lado;
    piv.copy(cab).addScaledVector(der, lado);
    piv.y += arriba;
    let k = nucleo.w.hasta(cab.x, cab.y, cab.z, piv.x, piv.y, piv.z, 0.14);
    piv.lerpVectors(cab, piv, k);
    fin.copy(piv).addScaledVector(fre, -atras);
    k = nucleo.w.hasta(piv.x, piv.y, piv.z, fin.x, fin.y, fin.z, 0.16);
    const d = Math.max(0.28, atras * k);
    ojo.dist = !ojo.listo ? d : d < ojo.dist ? hacia(ojo.dist, d, 22, dt) : hacia(ojo.dist, d, 4.5, dt);
    fin.copy(piv).addScaledVector(fre, -ojo.dist);
    // with a wall at her back the lens is almost on her neck: it slides over the shoulder so she does not fill the picture
    const junto = clamp((lerp(0.95, 0.76, a) - ojo.dist) / lerp(0.6, 0.4, a), 0, 1);
    if (junto > 0) {
      piv.copy(fin).addScaledVector(der, lerp(0.2, 0.26, a) * junto * Math.sign(lado || 1));
      piv.y += lerp(0.16, 0.08, a) * junto;
      fin.lerp(piv, nucleo.w.hasta(fin.x, fin.y, fin.z, piv.x, piv.y, piv.z, 0.12));
    }
    const sac = e.sacude * (ajustes.sacudida ?? 1), t = e.respira;
    cam.position.copy(fin);
    cab.y += 0.06;
    // half dissolved she is only noise: with the lens on her neck she goes in one breath, and comes back in another
    const cerca = cab.distanceTo(fin);
    const roza = a * (0.52 - ojo.dist);  // aiming with a wall behind, all that is left of her is a loose hand at the edge
    // `roza` is zero with the camera down: it can only keep her dissolved while she aims, or one touch of a wall erased her for the rest of the walk
    e.pegada = cerca < 0.54 || roza > 0.04 || (e.pegada && (cerca < 0.62 || (a > 0.15 && roza > -0.06)));
    e.velo = hacia(e.velo, e.pegada ? 1.05 : -0.05, 16, dt);
    cam.position.x += Math.sin(t * 31) * 0.02 * sac;
    cam.position.y += Math.sin(t * 37 + 1) * 0.02 * sac + Math.sin(t * 1.6) * 0.0035;
    e.sacude *= Math.exp(-5 * dt);
    eu.set(e.camPitch + Math.sin(t * 29) * 0.012 * sac + e.retro * 0.018, e.camYaw + Math.PI, Math.sin(t * 23) * 0.01 * sac);
    cam.quaternion.setFromEuler(eu);
    const f = lerp(62, 47, a) + clamp(e.v - 2, 0, 1.4) * 2.5;
    ojo.fov = ojo.listo ? hacia(ojo.fov, f, 8, dt) : f;
    if (Math.abs(cam.fov - ojo.fov) > 0.01) {
      cam.fov = ojo.fov;
      cam.updateProjectionMatrix();
    }
    ojo.listo = true;
    cam.updateMatrixWorld(true);
  }
  // the point the middle of the picture falls on: the lens is over her shoulder, and she has to photograph what the player sees
  function punto(v, cam) {
    fin.copy(cam.position).addScaledVector(fre, 7);
    const L = clamp(7 * nucleo.w.hasta(cam.position.x, cam.position.y, cam.position.z, fin.x, fin.y, fin.z, 0.05), 1.6, 5);
    return v.copy(cam.position).addScaledVector(fre, L);
  }
  return {
    estado: e,
    actuar,
    animador: an,
    punto,
    cuerpo,
    ojo,
    colocar,
    paso,
    pintar,
    camara,
    frente: (v) =>
        v.set(Math.sin(e.camYaw) * Math.cos(e.camPitch), Math.sin(e.camPitch), Math.cos(e.camYaw) * Math.cos(e.camPitch))
  };
}

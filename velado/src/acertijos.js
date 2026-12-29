// The locks of the house, seen up close. Each one is a small list of moves that keys, pad and mouse share.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const ORDEN_CAMPANAS = [1, 3, 0, 2], NOMBRE_CAMPANA = ['el ave', 'el ciervo', 'el pez', 'la rosa'], CODIGO = '5114',
             HORA = 9 * 60 + 20, ORDEN_BANOS = [1, 2, 0], ANIOS = [1957, 1953, 1959, 1955];
export function crearAcertijos(J) {
  const {util, ui, suena, G} = J, A = (n) => util.ancla(n);
  // eye in front of an anchor, looking straight at it
  const frente = (n, lejos, {alto = 0, lado = 0, mira = 0, fov = 40} = {}) => {
    const a = A(n), f = V(Math.sin(a.ry), 0, Math.cos(a.ry)), r = V(Math.cos(a.ry), 0, -Math.sin(a.ry));
    return {
      pos: a.p.clone().addScaledVector(f, lejos).addScaledVector(r, lado).add(V(0, alto, 0)),
      mira: a.p.clone().add(V(0, mira, 0)),
      fov
    };
  };
  const flechas = (o, salir) =>
      [{tecla: 'A', texto: '◀', hacer: () => o.lado(-1)}, {tecla: 'D', texto: '▶', hacer: () => o.lado(1)},
       ...(o.sube ? [{tecla: 'W', texto: '▲', hacer: () => o.sube(1)}, {tecla: 'S', texto: '▼', hacer: () => o.sube(-1)}] : []),
       {tecla: 'E', texto: o.verbo, clase: 'fuerte', hacer: () => o.usar()}, {tecla: 'Esc', texto: 'Salir', hacer: salir}];
  function abrir(o) {
    o.salir = () => J.cerrarCerca();
    J.abrirCerca(o);
    ui.cerca({titulo: o.titulo(), botones: flechas(o, o.salir)});
  }
  const di = (o) => ui.cercaTitulo(o.titulo());

  function casillero() {
    const R = [0, 1, 2, 3].map((i) => util.todo[`rueda_${i}`]), o = {
      cam: frente('casillero', 0.46, {fov: 34, alto: 0.03, mira: -0.03}),
      k: 0,
      verbo: 'Abrir',
      titulo: () => 'Cuatro ruedas de latón',
      marca() {
        R.forEach((q, i) => {
          q.fija = i === o.k ? 1 : 0;
        });
      },
      lado(s) {
        o.k = (o.k + s + 4) % 4;
        suena('roza');
        o.marca();
      },
      sube(s) {
        R[o.k].cifra += s;
        suena('rueda');
      },
      alSalir() {
        R.forEach((q) => {
          q.fija = 0;
        });
      },
      usar() {
        if (R.map((q) => ((q.cifra % 10) + 10) % 10).join('') === CODIGO) {
          suena('cerrojo');
          J.cerrarCerca();
          J.hecho('casillero');
          J.dar('llave_fuelle');
          ui.subtitulo('Una llave. Y el abrigo de un hombre que nunca salió.', 4, 'nora');
        } else {
          suena('traba');
          ui.subtitulo(
              J.tiene('codigo_visto') ? 'No es esa. La clave salió en la foto.' :
                                        'Trabado. El portero anotó la clave donde solo la ve la película.',
              3.4, 'nora');
        }
      }
    };
    abrir(o);
    o.marca();
  }
  function campanas() {
    let van = [];
    const o = {
      cam: (() => {  // over the four bells, not over the floor she stands on
        const c = frente('campanas', 0.12, {alto: 1.66, fov: 46});
        c.sigue = () => A(`campana_${o.k}`).p;
        c.mira = A('campana_1').p.clone().lerp(A('campana_2').p, 0.5).add(V(0, 0.05, 0));
        return c;
      })(),
      k: 1,
      verbo: 'Tocar',
      titulo: () => `Campanilla: <b>${NOMBRE_CAMPANA[o.k]}</b><span class="cuenta">${
              [0, 1, 2, 3].map((i) => `<i class="${i < van.length ? 'si' : ''}"></i>`).join('')}</span>`,
      marca() {
        for (let i = 0; i < 4; i++) {
          util.elegible(util.todo[`campana_${i}`], 0, 0.022, 0.012).fija = i === o.k ? 1 : 0;
        }
      },
      lado(s) {
        o.k = (o.k + s + 4) % 4;
        suena('roza');
        o.marca();
        di(o);
      },
      usar() {
        const q = util.todo[`campana_${o.k}`];
        q.golpe = 1;
        suena(`campana_${o.k}`, {pos: q.centro});
        if (ORDEN_CAMPANAS[van.length] === o.k) {
          van.push(o.k);
        } else {
          van = [];
          o.falla = (o.falla ?? 0) + 1;
          J.ruido(q.centro, 9);
          setTimeout(() => {
            if (G.cerca === o) {
              suena('traba');
              ui.subtitulo(
                  o.falla > 1 && !J.tiene('respaldos_vistos') ?
                      'No. El orden está en los respaldos de las sillas. Hay que verlos en una foto.' :
                      'No era ese el orden.',
                  3, 'nora');
            }
          }, 500);
        }
        di(o);
        if (van.length === 4) {
          setTimeout(() => {
            suena('cajon', {pos: q.centro});
            J.cerrarCerca();
            J.hecho('campanas');
            J.dar('fusible_a');
            J.hecho('fusible_a');
            ui.subtitulo('El cajón se abrió solo. Un fusible.', 3, 'nora');
            J.despues(2.6, () => {
              suena('silla', {pos: V(-11.4, 0, 1.4)});
            });
          }, 900);
        }
      }
    };
    abrir(o);
    o.marca();
  }
  function reloj() {
    if (!J.tiene('manecillas_puestas')) {
      if (!J.lleva('manecillas')) {
        ui.subtitulo(
            J.tiene('hora_vista') ? 'En la foto tiene manecillas. Aquí no. Alguien se las quitó.' :
                                    'Un reloj sin manecillas. Alguien se las quitó.',
            3.6, 'nora');
        return;
      }
      J.gastar('manecillas');
      J.hecho('manecillas_puestas');
      suena('metal');
    }
    J.P.minutos ??= 0;
    const o = {
      cam: frente('reloj', 0.62, {fov: 47, alto: -0.07, mira: -0.07}),  // the dial sits high: the time is written under it
      verbo: 'Soltar',
      titulo: () => {
        const m = J.P.minutos;
        return `Las agujas marcan<span class="hora">${Math.floor(m / 60) || 12}:${String(m % 60).padStart(2, '0')}</span>`;
      },
      lado(s) {
        J.P.minutos = (J.P.minutos + s * 5 + 720) % 720;
        suena('tic');
        J.agujas();
        di(o);
      },
      sube(s) {
        J.P.minutos = (J.P.minutos + s * 60 + 720) % 720;
        suena('tic');
        J.agujas();
        di(o);
      },
      usar() {
        if (J.P.minutos === HORA) {
          suena('reloj_abre');
          J.cerrarCerca();
          J.dar('placa_1');
          J.hecho('placa_1');
          ui.subtitulo('Una placa de vidrio detrás del péndulo. Silas Harrow, sin cara.', 4, 'nora');
        } else {
          suena('traba');
          ui.subtitulo(
              J.tiene('hora_vista') ? 'No es esa hora. En la foto marcaba las nueve y veinte.' :
                                      'El reloj se paró a una hora exacta. La película puede acordarse.',
              3.6, 'nora');
        }
      }
    };
    abrir(o);
  }
  function retratos() {
    J.P.retratos ??= [...ANIOS];
    let tomado = -1;
    const o = {
      cam: {...frente('retrato_1', 2.2, {lado: -0.42, fov: 62}), sigue: () => A(`retrato_${o.k}`).p},
      k: 0,
      verbo: 'Descolgar',
      titulo: () => (tomado < 0 ? 'Cuatro cumpleaños, mal colgados' : 'Elige con cuál cambiarlo'),
      marca() {
        for (let i = 0; i < 4; i++) {
          util.elegible(util.todo[`retrato_${i}`], 0, 0, 0.10, 0.012).fija = i === tomado ? 1.7 : i === o.k ? 0.8 : 0;
        }
      },
      lado(s) {
        o.k = (o.k + s + 4) % 4;
        suena('roza');
        o.marca();
      },
      usar() {
        if (tomado < 0) {
          tomado = o.k;
          suena('cuadro');
        } else {
          const r = J.P.retratos;
          [r[tomado], r[o.k]] = [r[o.k], r[tomado]];
          tomado = -1;
          suena('cuadro');
          J.colgar();
          if (r.every((x, i) => i === 0 || x > r[i - 1])) {
            suena('cerrojo');
            J.cerrarCerca();
            J.hecho('caja_abierta');
            ui.subtitulo('Algo se destrabó abajo, en la caja fuerte.', 3.2, 'nora');
            return;
          }
        }
        o.marca();
        di(o);
      }
    };
    const c = A('retrato_1').p.clone().lerp(A('retrato_2').p, 0.5);
    o.cam.pos.z = c.z;
    o.cam.mira.copy(c);
    abrir(o);
    o.marca();
  }
  function cubetas() {
    if (!J.lleva('papel')) {
      ui.subtitulo('Tres baños. Los tres frascos dicen lo mismo: N.º 9.', 3.4, 'nora');
      return;
    }
    let van = 0, ocupada = false;
    const NOM = ['de la izquierda', 'del centro', 'de la derecha'];
    const o = {
      cam: {...frente('cubeta_1', 0.05, {alto: 0.95, mira: 0, fov: 74}), tono: [1.0, 0.13, 0.05]},  // only red may enter here
      k: 1,
      verbo: 'Bañar',
      titulo: () => `Cubeta <b>${NOM[o.k]}</b><span class="cuenta">${
              [0, 1, 2].map((i) => `<i class="${i < van ? 'si' : ''}"></i>`).join('')}</span>`,
      mover() {
        const a = A(`cubeta_${o.k}`);
        J.papelEn(a.p, van / 3);
      },
      lado(s) {
        if (ocupada) {
          return;
        }
        o.k = (o.k + s + 3) % 3;
        suena('roza');
        o.mover();
        di(o);
      },
      usar() {
        if (ocupada) {
          return;
        }
        ocupada = true;
        suena('agua', {pos: A(`cubeta_${o.k}`).p});
        const bien = ORDEN_BANOS[van] === o.k;
        J.banar(bien ? (van + 1) / 3 : -1, () => {
          ocupada = false;
          if (G.cerca !== o) {
            return;
          }
          if (!bien) {
            van = 0;
            ui.subtitulo(
                J.tiene('banos_vistos') ? 'Se quemó. Queda otra hoja. El orden es: primero el centro.' :
                                          'Negro. El orden está escrito en la pared, con plata.',
                3.6, 'nora');
            J.papelEn(A(`cubeta_${o.k}`).p, 0);
            di(o);
            return;
          }
          van++;
          di(o);
          if (van === 3) {
            J.cerrarCerca();
            J.gastar('papel');
            J.dar('llave_obturador');
            J.hecho('revelado');
          }
        });
      }
    };
    o.alSalir = () => J.papelEn(null);
    o.cam.pos.add(V(-0.55, 0.05, 0));
    abrir(o);
    o.mover();
  }
  return {casillero, campanas, reloj, retratos, cubetas};
}

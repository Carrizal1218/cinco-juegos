// The scenes: what the camera sees, what is said, and what is left changed in the house afterwards.
import * as THREE from 'three';
import {U} from './materia.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), {clamp, lerp} = THREE.MathUtils, PI = Math.PI;
const POSTER = [
  // the title walks around the sleeping house and lights it for a moment
  {
    sala: ['pasillo'],
    de: [-7.2, 1.5, 4.5],
    a: [-9.4, 1.45, 4.3],
    mira: [-18, 1.2, 4.2],
    adela: [-13.6, 0, 4.4],
    rumbo: [-7, 1.4, 4.4]
  },
  {
    sala: ['vestibulo'],
    de: [3.4, 1.7, 6.2],
    a: [1.8, 1.9, 6.4],
    mira: [-0.6, 2.6, -3],
    adela: [0, 2.4, -5.9],
    rumbo: [2, 1.6, 6]
  },
  {
    sala: ['nina'],
    de: [-15.0, 5.7, 5.0],
    a: [-15.4, 5.6, 4.2],
    mira: [-18.2, 5.0, 1.4],
    adela: [-17.6, 4.2, 2.0],
    rumbo: [-15, 5.6, 5]
  },
  {
    sala: ['biblioteca'],
    de: [7.2, 1.6, 1.2],
    a: [8.2, 1.6, 0.2],
    mira: [13, 1.4, -4.5],
    adela: [12.2, 0, -3.4],
    rumbo: [7, 1.4, 1]
  },
];
export function crearGuiones(J) {
  const {
    G,
    H,
    x,
    util,
    ui,
    suena,
    adela,
    entes,
    REV
  } = J,
  {mundo, jugador, foto, cine, puertas, nora, cam, sonido, entrada, objetos, nucleo} = x, je = jugador.estado,
  A = (n) => util.ancla(n), gen = {poster: 0, tPoster: 0, pasos: 0};
  // ---------- helpers
  function escena(planos, fin, {sala = null, vivo = false} = {}) {
    G.modo = 'cine';
    G.mundoVivo = vivo;
    G.salaCine = sala;
    je.apunta = 0;
    entrada.limpiar();
    ui.pelicula(J.P?.cuadros ?? 12, 0);
    cine.correr(planos, () => {
      G.modo = 'juego';
      G.salaCine = null;
      G.mundoVivo = false;
      mundo.especial = null;
      G.luzCine = 0;
      G.metaNegro = 0;
      foto.estado.faro = null;
      entrada.limpiar();
      entrada.capturar();
      jugador.ojo.listo = false;
      fin?.();
    });
  }
  const ver = (...s) => () => {
    mundo.especial = s;
    G.salaCine = s[0];
    if (s[0] === 'jardin' || s[0] === 'camino') {
      G.luna = 0.2;
    } else if (G.luna === 0.2) {
      G.luna = 1;
    }
  }, negro = (seg, extra = {}) => ({
       dur: seg,
       sinOjo: true,
       al: () => {
         G.negro = 1;
         G.metaNegro = 1;
       },
       ...extra,
       al2: () => {
         extra.al2?.();
         G.metaNegro = 0;
         G.vNegro = 1.4;
       }
     });
  const quieta = (p, yaw) => {
    je.pos.set(...p);
    je.antes.copy(je.pos);
    je.vista.copy(je.pos);
    je.yaw = je.yawAntes = je.camYaw = yaw;
    je.v = 0;
    jugador.animador.reiniciar();
  };
  const rayo = (f = 0.8) => {
    G.rayoT = 0;
    J.despues(f, () => suena('trueno', {cerca: true}));
  }, destello = (p, m, f = 1) => {
    const d = V(...m).sub(V(...p)).normalize();
    foto.disparar({fuerza: f, pos: V(...p), dir: d});
    suena('flash');
  };

  const recoger = () => {
    if (gen.suelto) {
      mundo.scene.remove(gen.suelto);
      gen.suelto = null;
    }
  };
  // ---------- title
  function fondoTitulo() {
    je.tieneCamara = false;
    quieta([8.6, 0, 3.2], 0);
    gen.poster = (gen.poster + 1) % POSTER.length;
    gen.tPoster = 0;
    G.luna = 1;
    poster();
  }
  function poster() {
    const q = POSTER[gen.poster];
    mundo.especial = q.sala;
    G.aqui = q.sala[0];
    adela.poner(V(...q.adela), V(...q.rumbo), q.sala[0], {solo: 'flash', alza: 0.15});
    gen.luz = false;
    G.negro = 1;
    G.metaNegro = 0;
    G.vNegro = 0.7;
  }
  function ojoTitulo(c, dt) {
    gen.tPoster += dt;
    const q = POSTER[gen.poster], t = gen.tPoster, k = clamp(t / 13, 0, 1);
    c.position.lerpVectors(V(...q.de), V(...q.a), k);
    c.position.y += Math.sin(t * 0.8) * 0.01;
    c.up.set(0, 1, 0);
    c.lookAt(V(...q.mira));
    if (c.fov !== 52) {
      c.fov = 52;
      c.updateProjectionMatrix();
    }
    c.updateMatrixWorld(true);
    if (!gen.luz && t > 5.4) {
      gen.luz = true;
      destello(q.de, [q.adela[0], q.adela[1] + 1.2, q.adela[2]], 0.9);
    }
    if (t > 12) {
      G.metaNegro = 1;
    }
    if (t > 13.4) {
      gen.poster = (gen.poster + 1) % POSTER.length;
      gen.tPoster = 0;
      poster();
    }
  }

  // ---------- prologue: one corridor, four shots
  const LEJOS = [8.2, 5.0, 2.7, 1.05];
  function figura(n) {  // in front of where she looks, if there is corridor left on that side
    let s = Math.sin(je.camYaw) >= 0 ? 1 : -1;
    const hay = (k) => (k > 0 ? -7.0 - je.pos.x : je.pos.x + 19.2);
    if (hay(s) < 1.8) {
      s = -s;
    }
    // on the side the camera looks past her shoulder: straight ahead, her own back hid the last two
    const d = Math.min(LEJOS[n], hay(s) - 0.2), z = clamp(je.pos.z + s * [0.1, 0.3, 0.55, 0.5][n], 3.5, 5.1);
    adela.poner(
        V(je.pos.x + s * d, 0, z), V(je.pos.x, 1.45, je.pos.z), 'pasillo', {solo: 'flash', alza: [0.15, 0.5, 0.85, 1][n]});
  }
  const META = 'pasillo_cocina';  // the door with a light behind, at the end of the dream
  function prologo() {
    G.prologo = {n: 0, t: 0, espera: 0};
    G.modo = 'juego';
    G.luna = 0.16;
    G.negro = 1;
    G.metaNegro = 0;
    G.vNegro = 0.5;
    je.tieneCamara = true;
    G.sucio = true;
    mundo.cuartos.pasillo.fuego = 0.0;
    jugador.colocar(-7.6, 0, 4.3, -PI / 2);
    G.aqui = G.sala = 'pasillo';
    foto.estado.cuadros = 12;
    figura(0);
    sonido.musica('prologo');
    entrada.capturar();
    for (const id of Object.keys(puertas.lista)) {
      puertas.llave(id, true);
    }
    // who she is and what she wants, then where to, then the first key. The gap of light at the far end is the answer to "where"
    puertas.entornar(META, 0.16);
    const d = puertas.lista[META].p;
    G.prologo.meta = V(d.x - 0.32, d.y + 1.45, d.z);  // on the gap, not on the hinges: from the corridor that half hides behind a frame
    G.prologo.luz = V(d.x, d.y + 1.45, d.z);
    G.prologo.texto = 'Llega a la puerta con luz naranja, al final a la derecha';
    J.despues(0.7, () => G.prologo && ui.subtitulo('Soy Nora Vance. Busco a la mujer de una foto: tiene mi misma cara.', 5.5, 'nora'));
    J.despues(1.0, () => G.prologo && ui.objetivo(G.prologo.texto, 9999));
    J.despues(1.4, () => {
      if (G.prologo) {
        J.guia.pide('andar');
        J.guia.pide('flash', {siempre: true});  // without this one the dream does not go on, aids or not
      }
    });
  }
  function pasoPrologo(dt) {
    const p = G.prologo;
    p.t += dt;
    if (p.fin) {
      p.fin -= dt;
      if (p.fin <= 0) {
        G.prologo = null;
        U.uPunto.value[0].w = U.uPunto.value[1].w = 0;  // the lamps of the corridor stay in the corridor
        viaje(p.lienzo);
      }
      return;
    }
    // whoever does not dare to press gets the first scare for free: lightning draws her at the end of the corridor
    if (p.n === 0 && p.t > (p.rayo ?? 9)) {
      p.rayo = p.t + 11;
      adela.estado.relampago = 1;
      rayo(1.3);
      J.despues(0.5, () => suena('crujido', {pos: adela.estado.pos}));
    }
    // she waits wherever the camera looks: whoever walks or turns before shooting must not photograph an empty corridor
    if (p.espera <= 0 && foto.estado.t > 0.7 && !(adela.estado.relampago > 0.01) && (p.lejos = (p.lejos ?? 0) - dt) <= 0) {
      p.lejos = 0.4;
      figura(p.n);
    }
    const m = p.meta;
    if (m && !p.llego && p.n === 0 && (je.pos.x < m.x + 1.2)) {
      p.llego = true;
      ui.subtitulo('Cerrada. Y hay alguien detrás de mí.', 4, 'nora');
      suena('respira_cerca', {pos: adela.estado.pos});
      J.guia.insiste();
      J.guia.insiste();
    }
    if (p.espera > 0) {
      p.espera -= dt;
      if (p.espera <= 0) {
        figura(p.n);
        suena(p.n >= 3 ? 'respira_cerca' : 'crujido', {pos: adela.estado.pos});
        if (p.n === 1) {
          J.guia.pide('otra');
        }
      }
    }
    if (foto.estado.t < dt * 1.5 && !p.visto && p.t > 0.5) {
      p.visto = true;
      p.n++;
      if (p.n === 1) {
        J.guia.olvida();  // she has already found the key: no more talk about walking to the door
        J.despues(0.9, () => G.prologo && ui.subtitulo('¡Es ella! Solo la veo con el flash.', 3.6, 'nora'));
        J.despues(0.9, () => {
          if (G.prologo) {
            p.texto = 'Fotografíala otra vez antes de que se acerque';
            p.meta = null;
            ui.objetivo(p.texto, 9999);
          }
        });
      }
      if (p.n >= 4) {
        p.fin = 0.62;
        suena('golpe_musica');
      } else {
        p.espera = 1.0;
      }
    }
    if (foto.estado.t > 0.5) {
      p.visto = false;
    }
    if (p.fin && p.fin < 0.34) {
      G.corte = true;
    }
  }

  // ---------- the letter, the road, the house
  function viaje(lienzo = null) {
    adela.quitar();
    J.guia.olvida();
    puertas.entornar(META, 0);
    puertas.lista[META].traba = false;
    mundo.cuartos.pasillo.fuego = 1;
    G.luna = 1;
    G.corte = false;
    G.negro = 1;
    G.metaNegro = 1;
    je.tieneCamara = false;
    J.aplicar(null);
    for (const s of ['cosa_letra']) {
      util.quitar(s);
    }
    const c = A('carta').p, F = foto.estado, coche = objetos.crear('coche');
    let foco = null;
    const carta = util.poner('foto_carta', 'foto', 'mesa', 'carta', {rot: [-90, 0, 0], escala: 1.15});
    const pone = (g, sala, p, ry) => {
      mundo.scene.add(g);
      gen.suelto = g;
      g.position.copy(p);
      g.rotation.y = ry;
      g.visible = true;
      mundo.sonda(sala, V(p.x, p.y + 1, p.z), g.userData.uSH.value);
      g.userData.u.uCapas.value.copy(mundo.cuartos[sala].uCapas.value);
      g.userData.u.tCubo.value = mundo.cuartos[sala].tCubo.value;
    };
    const faros = (g, f = 1) => {
      const d = V(Math.sin(g.rotation.y), -0.055, Math.cos(g.rotation.y)),
            p = g.position.clone().add(V(0, 0.72, 0)).addScaledVector(V(d.x, 0, d.z), 2.45);
      F.faro = {pos: p, dir: d.normalize(), color: [5.2 * f, 4.4 * f, 3.0 * f]};
    }, curva = (z) => 72 + 1.6 * Math.sin((z + 40) / 80 * 5.2);
    const fin = () => {
      mundo.scene.remove(coche);
      util.quitar('foto_carta');
      F.faro = null;
      ui.lamina(null);
    };
    escena(
        [
          negro(lienzo ? 3.4 : 1.2, {
            al: () => {
              G.negro = 1;
              G.metaNegro = 1;
              if (lienzo) {
                ui.lamina(lienzo, 'Nueve horas antes', 3.2);
                suena('copia');
              }
              sonido.musica('carta');
              sonido.lluvia(0.5);
            },
            salta: () => ui.lamina(null)
          }),
          {
            dur: 7.5,
            al: () => {
              ver('mesa')();
              G.luzCine = 1;
              quieta([35.85, 0, -9.55], 0.12);
              je.sostiene = carta.g;
            },
            al2: () => {  // from her hands to the table
              je.sostiene = null;
              carta.g.matrixAutoUpdate = true;
            },
            de: [38.0, 1.78, -11.6],
            a: [37.45, 1.66, -11.15],
            mira: [35.95, 1.26, -9.0],
            fov: [46, 43],
            cara: [[0, {duda: 0.5}, null, 'foto'], [2.6, {duda: 1}], [4.6, {duda: 0.5, sorpresa: 0.45}], [6.2, {duda: 0.8, miedo: 0.25}]],
            dice: [
              [0.9, 'Nora Vance. Revelo fotografías para la policía.', 3.4, 'nora'],
              [4.5, 'Esta llegó en un sobre sin remitente.', 3.0, 'nora']
            ]
          },
          {
            dur: 7.2,
            al: () => {
              ver('mesa')();
              ui.lamina(x.retratoDormida(), 'Una mujer dormida. Tiene mi cara.', 7);
              suena('papel');
            },
            de: [c.x + 0.16, c.y + 0.62, c.z - 0.42],
            a: [c.x + 0.08, c.y + 0.46, c.z - 0.30],
            mira: [c.x, c.y, c.z],
            fov: [38, 34],
            dice: [[3.4, 'La sombra de la mano que sostenía la cámara tiene cuatro dedos.', 3.6, 'nora']],
            salta: () => ui.lamina(null),
            al2: () => ui.lamina(null)
          },
          {
            dur: 6.2,
            al: () => {
              ver('mesa')();
              suena('papel');
              ui.reverso('Casa Harrow.<br>Trae la tuya, si todavía revelas.<br><br>Y perdóname por mirarte de lejos.', 6);
            },
            de: [36.95, 1.36, -10.2],
            a: [36.75, 1.32, -10.05],
            mira: [36.25, 1.1, -8.9],
            fov: [38, 36],
            salta: () => ui.reverso(null),
            al2: () => {
              ui.reverso(null);
              util.quitar('foto_carta');
            }
          },
          {
            dur: 6.4,
            al: () => {
              ver('camino')();
              G.luzCine = 0;
              quieta([8.6, 0, 3.2], 0);
              sonido.lluvia(1);
              suena('motor');
              G.negro = 1;
              G.metaNegro = 0;
              G.vNegro = 2;
            },
            cada: (k) => {
              const z = lerp(-30, 6, k);
              pone(coche, 'camino', V(curva(z), 0.04, z), Math.atan2(curva(z + 1) - curva(z), 1));
              faros(coche);
              if (k > 0.55 && !foco) {
                foco = true;
                rayo(0.45);
              }
            },
            de: [77.4, 1.15, 5.5],
            a: [76.6, 1.25, 7.0],
            mira: [72.6, 1.0, -22],
            miraA: [72.4, 0.9, -4],
            fov: [46, 44],
            recto: true,
            dice: [[1.2, 'Todo lo que recuerdo empieza a los ocho años.', 3.6, 'nora']]
          },
          {
            dur: 6.0,
            al: () => {
              ver('camino')();
            },
            cada: (k) => {
              const z = lerp(-6, 32, k);
              pone(coche, 'camino', V(curva(z), 0.04, z), Math.atan2(curva(z + 1) - curva(z), 1));
              faros(coche);
              cam.userData.sigue = coche.position;
            },
            de: [72.2, 1.95, -13.5],
            a: [71.6, 1.8, 24.0],
            mira: [72.4, 1.0, 6],
            miraA: [71.4, 0.95, 44],
            fov: [52, 50],
            recto: true,
            dice: [[0.6, 'Antes de eso, nada. Ni una casa, ni una cara.', 3.8, 'nora']],
            al2: () => {
              G.negro = 1;
            }
          },
          {
            dur: 8.2,
            al: () => {
              ver('jardin', 'vestibulo')();
              suena('motor_para');
              sonido.lluvia(0.8);
              G.negro = 1;
              G.metaNegro = 0;
              G.vNegro = 1;
              pone(coche, 'jardin', V(-2.6, -0.48, 21.5), PI * 0.97);
              faros(coche, 0.7);
              quieta([1.0, -0.47, 21.2], PI);
              J.despues(2.6, () => {
                G.rayoT = 0;
                J.despues(1.2, () => suena('trueno', {cerca: true}));
              });
            },
            cada: () => {
              je.pos.y = -0.47;
              je.vista.y = -0.47;
              mundo.sonda('jardin', V(1, 0.6, 21), nora.uSH.value);
            },
            de: [2.6, 0.75, 25.6],
            a: [2.2, 1.35, 24.6],
            mira: [0.0, 3.0, 8],
            miraA: [0, 5.0, 8],
            fov: [50, 54],
            dice: [[1.0, 'Casa Harrow. Cerrada desde 1962.', 3.2, 'nora'], [4.7, 'Alguien dejó la puerta abierta.', 3.0, 'nora']],
            al2: () => {
              G.negro = 1;
            }
          },
          {
            dur: 5.4,
            al: () => {
              ver('vestibulo')();
              F.faro = null;
              mundo.scene.remove(coche);
              quieta([0, 0, 6.2], PI);
              puertas.llave('principal', false);
              G.negro = 1;
              G.metaNegro = 0;
              G.vNegro = 1.6;
              suena('puerta_golpe', {pos: V(0, 1.4, 7)});
              rayo(1.4);
              sonido.lluvia(0.35);
            },
            // a second bolt while she speaks: without it the shot was a coat in the dark
            cada: (k, t, dt) => {
              if (t > 2.0 && t - dt <= 2.0) {
                rayo(1.2);
              }
            },
            de: [1.9, 1.75, 1.7],
            a: [1.35, 1.62, 2.7],
            mira: [0, 1.25, 6.2],
            fov: [46, 42],
            // the slam behind her, the dark in front, and the second bolt that shows her how big the room is
            cara: [[0, {sorpresa: 1}, [0.5, 1.6, 3]], [0.6, {miedo: 0.9}, [-4.5, 1.9, 3.5], 'pecho'], [2.0, {sorpresa: 0.8, miedo: 0.4}, [3.5, 2.6, 2]], [3.0, {miedo: 0.75, duda: 0.4}, [1.0, 1.5, 0]]],
            dice: [[1.4, 'La puerta se cerró sola.', 2.8, 'nora']]
          },
        ],
        () => {
          fin();
          G.luzCine = 0;
          // the stairs on one side, the door left ajar with the lamp behind it on the other
          J.empezarEn([0, 0, 5.7], 2.36, 'vestibulo');
          J.hecho('llegada');
          sonido.musica('casa');
          J.despues(1.2, () => {
            J.guia.pide('andar');
            J.guia.pide('mirar');
          });
          J.despues(3.6, () => {
            const o = J.objetivo();
            ui.objetivo(o.texto, 8);
          });
          J.despues(0.4, () => J.guardar());
        });
  }

  // ---------- the camera, and what the first picture shows
  function camara() {
    const p = A('camara').p;
    J.despues(0.2, () => suena('cuero'));
    escena(
        [
          {
            dur: 3.6,
            al: () => {
              ver('porteria')();
              quieta([8.7, 0, 5.98], 0);
              G.oculta = true;
            },
            al2: () => {
              G.oculta = false;
            },
            de: [p.x - 0.42, p.y + 0.42, p.z - 0.55],
            a: [p.x - 0.26, p.y + 0.26, p.z - 0.42],
            mira: [p.x, p.y + 0.08, p.z],
            fov: [34, 30],
            dice: [[0.4, 'Una Harrow 9. Es la cámara de la foto.', 3.2, 'nora']]
          },
          {
            dur: 3.4,
            al: () => {
              ver('porteria')();
              J.hecho('camara');
              suena('toma');
              quieta([8.7, 0, 5.7], PI);
              foto.estado.cuadros = J.P.cuadros = 12;
            },
            de: [8.2, 1.35, 3.4],
            a: [8.3, 1.45, 3.7],
            mira: [8.7, 1.25, 5.7],
            fov: [36, 32],
            cara: [[0, {duda: 0.7}, [8.66, 0.95, 5.25]], [1.5, {alivio: 0.7, sorpresa: 0.2}], [2.5, {duda: 0.5}, [8.0, 1.45, 3.2]]],
            dice: [[0.5, 'Le quedan doce fotos. Sin fotos no hay flash.', 2.9, 'nora']]
          },
        ],
        () => {
          jugador.colocar(8.6, 0, 5.4, -PI * 0.62);
          G.sucio = true;
          J.hecho('camara');
          J.entrar('porteria');
          J.guia.pide('apuntar');
          J.guia.pide('retratar');
        },
        {sala: 'porteria'});
  }
  function primeraFoto() {  // she was right there. She is not
    const a = [7.0, 0, 3.0];
    escena(
        [
          {
            dur: 4.4,
            al: () => {
              ver('porteria')();
              adela.quitar();
              suena('presencia', {pos: V(...a)});
              quieta([je.pos.x, 0, je.pos.z], je.yaw);
              je.mirar = V(a[0], 1.4, a[2]);
            },
            de: [a[0] - 0.35, 1.72, a[2] - 0.25],
            a: [a[0] - 0.05, 1.6, a[2] + 0.15],
            mira: [je.pos.x, 1.35, je.pos.z],
            fov: [48, 40],
            cara: [[0, {sorpresa: 0.5, duda: 0.5}], [0.8, {miedo: 0.9, sorpresa: 0.3}], [2.6, {miedo: 0.6, duda: 0.7}]],
            dice: [[0.5, 'En la foto hay una mujer. En la portería, no.', 3.6, 'nora']]
          },
        ],
        () => {
          je.mirar = null;
          H.add('primera_foto');
          J.P.hechos = [...H];
        },
        {sala: 'porteria'});
  }

  // ---------- the big camera in the studio
  function toma() {
    const c = A('camara_estudio').p, s = A('silla_retrato').p;
    let tirado = false;
    escena(
        [
          {
            dur: 3.4,
            al: () => {
              ver('estudio')();
              quieta([c.x + 0.72, c.y, c.z + 0.12], PI + 0.25);
              suena('cristal');
            },
            de: [c.x - 2.5, c.y + 1.75, c.z - 1.5],
            a: [c.x - 2.1, c.y + 1.65, c.z - 1.2],
            mira: [c.x, c.y + 1.2, c.z - 0.1],
            fov: [44, 40],
            cara: [[0, {duda: 0.6}, [c.x, c.y + 1.2, c.z - 0.2]], [1.9, {duda: 0.3, alivio: 0.3}, [s.x, s.y + 1.1, s.z]]],
            dice: [[0.3, 'Las tres placas, juntas. Una sola toma.', 3, 'nora']]
          },
          {
            dur: 3.6,
            al: () => {
              ver('estudio')();
              suena('cuerda');
            },
            cada: (k, t) => {
              if (!tirado && t > 2.2) {
                tirado = true;
                destello([c.x + 0.3, c.y + 2.0, c.z - 0.6], [s.x, s.y + 1, s.z], 1.25);
                G.metaBlanco = 0;
              }
            },
            de: [s.x + 0.3, s.y + 1.25, s.z - 0.4],
            a: [s.x + 0.1, s.y + 1.25, s.z + 0.2],
            mira: [c.x, c.y + 1.4, c.z],
            fov: [46, 42],
            cara: [[0, {duda: 0.6}, [s.x, s.y + 1.1, s.z]], [1.4, {miedo: 0.35, duda: 0.4}], [2.2, {dolor: 0.8}], [2.7, {sorpresa: 0.7}]]
          },
          {
            dur: 3.4,
            al: () => {
              ver('estudio')();
              J.dar('papel');
            },
            de: [c.x + 1.1, c.y + 1.8, c.z + 1.3],
            a: [c.x + 0.9, c.y + 1.7, c.z + 1.15],
            mira: [c.x, c.y + 1.2, c.z],
            miraA: [c.x + 0.9, c.y + 1.2, c.z - 1.4],
            fov: [42, 40],
            dice: [[0.3, 'El papel sigue en blanco. Hay que revelarlo.', 3, 'nora']],
            salta: () => {}
          },
        ],
        () => {
          jugador.colocar(c.x + 0.1, c.y, c.z + 0.8, PI);
          if (!J.lleva('papel')) {
            J.dar('papel');
          }
          J.hecho('papel');
          J.despues(1.4, () => suena('silla', {pos: V(13.3, 4.2, 1.5)}));
        },
        {sala: 'estudio'});
  }

  // ---------- the picture comes up, and so does he
  function aparicion() {
    const d = puertas.lista.oscuro, p = A('cubeta_2').p, e = entes.lista[REV];
    for (const o of entes.lista) {
      if (o?.activo && (o.sala === 'estudio' || o.sala === 'oscuro')) {
        entes.quitar(o.i);
      }
    }
    escena(
        [
          {
            dur: 5.0,
            al: () => {
              ver('oscuro')();
              J.papelEn(A('cubeta_0').p, 1);
              quieta([9.7, 4.2, 4.2], PI / 2);
              suena('agua');
              sonido.musica('nada');
              ui.lamina(x.retratoFamilia(), 'La familia. Y detrás, de pie, alguien más.', 4.8);
            },
            de: [p.x - 0.5, p.y + 0.62, 4.2],
            a: [p.x - 0.4, p.y + 0.5, 4.0],
            mira: [p.x, p.y, 3.7],
            fov: [44, 38],
            salta: () => ui.lamina(null),
            al2: () => {
              ui.lamina(null);
              J.papelEn(null);
            }
          },
          {
            dur: 2.6,
            al: () => {
              ver('oscuro', 'estudio')();
              suena('rev_paso', {pos: V(8.4, 4.2, 0.4)});
              suena('forcejeo', {pos: d.centro});
            },
            cada: (k, t, dt) => {
              if (t > 1.3 && t - dt <= 1.3) {
                puertas.llave('oscuro', false);
                puertas.abrir('oscuro', V(8.4, 4.2, 5), {rapido: 0.35, queda: 9});
                suena('puerta_abre', {pos: d.centro});
              }
            },
            de: [9.3, 5.5, 4.9],
            a: [9.1, 5.5, 4.7],
            mira: [8.4, 5.4, 2.3],
            fov: [44, 40]
          },
          {
            dur: 4.8,
            al: () => {
              ver('estudio', 'oscuro')();
              G.salaCine = 'oscuro';
              entes.poner(REV, V(8.4, 4.2, 0.2), 0, 0, {sala: 'estudio', quieto: true});
              suena('rev_ve', e);
              sonido.musica('revelador');
              rayo(0.5);
            },
            cada: (k, t, dt) => {
              const z = lerp(0.2, 1.55, clamp(t / 3.6, 0, 1));
              e.pos.z = z;
              e.v = t < 3.6 ? 0.375 : 0;
              e.luz = true;
              // the red lamp of this room reaches him as he comes in: first the glass, then the apron
              U.uPunto.value[1].set(8.9, 6.1, 3.3, 5.5);
              U.uPuntoC.value[1].set(1.0, 0.13, 0.05).multiplyScalar(0.7 * clamp(t / 1.5, 0, 1));
              if (Math.floor(t / 1.2) !== Math.floor((t - dt) / 1.2) && t < 3.7) {
                suena('rev_paso', {pos: V(8.4, 4.2, z)});
              }
            },
            de: [8.05, 4.75, 4.6],
            a: [8.0, 4.7, 4.75],
            mira: [8.4, 5.5, 1.4],
            miraA: [8.4, 5.9, 1.6],
            fov: [52, 46],
            dice: [[2.2, 'No está muerto. Está trabajando.', 2.4, 'nora']]
          },
        ],
        () => {
          U.uPunto.value[1].w = 0;
          J.papelEn(null);
          ui.lamina(null);
          jugador.colocar(8.9, 4.2, 4.95, -PI / 2);
          G.aqui = 'oscuro';
          H.add('revelador');
          J.P.hechos = [...H];
          entes.poner(REV, V(8.4, 4.2, 0.35), 0, 16, {sala: 'estudio'});
          nucleo.caja(REV)[7] = 2;
          nucleo.w.mandar(REV, je.pos.x, je.pos.y, je.pos.z, 2);
          G.invul = 2;
          J.guardar();
          ui.objetivo('Huye por la puerta de la galería y baja a la cocina.', 7);
          J.guia.pide('correr');
        },
        {sala: 'oscuro', vivo: false});
  }

  // ---------- the corridor again, and now it is understood
  function pasilloOtraVez() {
    G.eco = {n: 0, t: 0, espera: 0.4};
    G.luna = 0.35;
    mundo.cuartos.pasillo.fuego = 0.25;
    adela.estado.solo = 'flash';
  }
  function pasoEco(dt) {
    const p = G.eco;
    p.t += dt;
    if (G.aqui !== 'pasillo') {
      finEco();
      return;
    }
    if (p.espera > 0) {
      p.espera -= dt;
      if (p.espera <= 0 && p.n < 4) {
        const meta = V(-17.4, 1.3, 2.9), px = [-11.5, -13.6, -15.6, -16.6][p.n];
        adela.poner(V(px, 0, 4.7), p.n < 2 ? V(je.pos.x, 1.45, je.pos.z) : meta, 'pasillo', {solo: 'flash', alza: 1});
        if (p.n === 0) {
          ui.subtitulo('Este pasillo. Ya lo soñé.', 3, 'nora');
        }
      }
    }
    if (foto.estado.t < dt * 1.5 && !p.visto) {
      p.visto = true;
      p.n++;
      p.espera = 0.9;
      suena('presencia', {pos: adela.estado.pos});
      if (p.n === 1) {
        ui.subtitulo('Me tiende la mano. Le falta un dedo.', 3.2, 'nora');
      }
      if (p.n === 3) {
        ui.subtitulo('No me persigue. Me enseña el camino.', 3.6, 'nora');
      }
      if (p.n >= 4) {
        finEco();
        H.add('eco');
        J.P.hechos = [...H];
      }
    }
    if (foto.estado.t > 0.5) {
      p.visto = false;
    }
  }
  function finEco() {
    G.eco = null;
    G.luna = 1;
    mundo.cuartos.pasillo.fuego = 1;
    adela.quitar();
  }

  // ---------- the plates as tall as people
  function laboratorio() {
    const q = [0, 1, 2, 3, 4].map((i) => A(`expuesto_${i}`).p);
    escena(
        [
          {
            dur: 6.4,
            al: () => {
              ver('laboratorio')();
              sonido.musica('laboratorio');
              suena('zumbido', {pos: q[2]});
            },
            de: [q[0].x - 0.6, -1.75, q[0].z + 1.9],
            a: [q[4].x + 0.2, -1.7, q[0].z + 1.7],
            mira: [q[0].x + 0.6, -2.0, q[0].z],
            miraA: [q[4].x + 0.8, -2.0, q[0].z],
            fov: [50, 48],
            recto: true,
            dice: [[0.8, 'Los invitados. El portero. La niñera.', 3.0, 'nora'], [4.0, 'Uno por uno. Para aprender.', 2.6, 'nora']]
          },
          {
            dur: 3.8,
            al: () => {
              ver('laboratorio')();
              suena('latido', {pos: V(-3.4, -2, -1.6)});
            },
            de: [-6.4, -1.7, -1.2],
            a: [-5.4, -1.75, -1.4],
            mira: [-3.4, -2.0, -1.8],
            fov: [46, 40],
            dice: [[0.6, 'Y una puerta sin cerradura.', 2.8, 'nora']]
          },
        ],
        () => {
          H.add('lab_visto');
          J.P.hechos = [...H];
          J.despues(0.6, () => ui.objetivo(J.objetivo().texto, 8));
        },
        {sala: 'laboratorio'});
  }
  // the hand that opens it
  function mano() {
    const p = A('placa_mano').p;
    let puesta = 0;
    escena(
        [
          {
            dur: 4.6,
            al: () => {
              ver('laboratorio')();
              quieta([p.x - 0.52, -3.2, p.z + 0.05], PI / 2);
              je.puntoPuerta = V(p.x - 0.045, p.y - 0.10, p.z);
              suena('vidrio_toca', {pos: p});
            },
            cada: (k, t) => {
              puesta = clamp((t - 0.5) / 0.9, 0, 1);
              je.manoPuerta = puesta;
              je.manoFija = true;
            },
            de: [p.x - 0.62, p.y + 0.34, p.z - 0.70],
            a: [p.x - 0.50, p.y + 0.22, p.z - 0.56],
            mira: [p.x - 0.08, p.y - 0.03, p.z],
            fov: [40, 34],
            cara: [[0, {duda: 0.8}, [p.x, p.y, p.z]], [2.6, {sorpresa: 0.7, miedo: 0.3}]],
            dice: [[0.5, 'Hecha para una sola mano.', 2.4, 'nora'], [3.0, 'La mía encaja.', 2.4, 'nora']]
          },
          {
            dur: 4.4,
            al: () => {
              ver('laboratorio', 'camara')();
              je.manoPuerta = 0;
              je.manoFija = false;
              suena('boveda', {pos: V(-3.25, -2, -1.6)});
              puertas.llave('camara', false);
              puertas.abrir('camara', V(-5, -3.2, -1.6), {rapido: 0.3, queda: 12});
            },
            de: [-5.6, -1.65, -0.9],
            a: [-5.0, -1.7, -1.15],
            mira: [-3.2, -2.0, -1.6],
            fov: [46, 42]
          },
        ],
        () => {
          je.manoPuerta = 0;
          je.manoFija = false;
          J.hecho('camara_abierta');
          jugador.colocar(p.x - 0.75, -3.2, -2.0, PI / 2);
          const e = entes.lista[REV];
          if (e.activo) {
            nucleo.w.mandar(REV, p.x, -3.2, p.z, 2);
          }
        },
        {sala: 'laboratorio'});
  }
  function dentro() {  // the door closes behind her and nobody else comes in
    puertas.cerrar('camara');
    J.hecho('dentro');
    G.sucio = true;
    sonido.musica('camara');
    J.despues(1.2, () => suena('puerta_golpe', {pos: V(-3.2, -2, -1.6), hierro: true}));
    J.despues(3.4, () => {
      suena('golpe_puerta', {pos: V(-3.2, -2, -1.6)});
      ui.subtitulo('Está del otro lado. No entra. Nunca ha entrado.', 4.2, 'nora');
    });
    J.despues(0.3, () => J.guardar());
  }

  // ---------- endings
  function cuenta(nombre, cita, nota) {
    const P = J.P, m = Math.floor(P.tiempo / 60);
    x.guardarFinal(nombre, {tiempo: P.tiempo, devueltos: P.devueltos.length, adelas: P.adelas.length, papeles: P.docs.length});
    return {
      nombre,
      cita,
      nota,
      // the night as the player saw it: the pictures that said something first, then the latest, in the order they were taken
      fotos: P.fotos.map((f, i) => ({f, i})).sort((a, b) => Boolean(b.f.pie) - Boolean(a.f.pie) || b.i - a.i).slice(0, 6)
                 .sort((a, b) => a.i - b.i).map((q) => q.f),
      filas: [
        ['Tiempo', `${m} min`], ['Fotos', P.disparos], ['Devueltos al papel', `${P.devueltos.length} de 6`],
        ['Veces que apareció en tus fotos', `${P.adelas.length} de 9`], ['Papeles leídos', `${P.docs.length} de 18`],
        ['Veces expuesta', P.muertes]
      ]
    };
  }
  function cierra(d) {
    G.modo = 'panel';
    ui.visible(false);
    entrada.soltar();
    J.G.final = true;
    ui.final(d, {
      claro: d.nombre === 'Luz',
      titulo: () => {
        ui.cerrar();
        J.titulo();
      }
    });
    x.borrar();
  }
  const blanquear = (e, k) => {
    for (const m of e.cuerpo.mallas) {
      m.material.uniforms.uQuema.value = k;
    }
  };
  function finLuz() {
    H.add('final');
    const n = A('eleanor').p, q = A('frente_postigos').p, neg = util.todo.negativo;
    let ph = null;
    const ojo = new THREE.Mesh(new THREE.PlaneGeometry(1.96, 1.54), new THREE.MeshBasicMaterial({color: 0}));
    ojo.rotation.x = PI / 2;
    ojo.position.set(0.9, -0.349, -1.5);
    ojo.layers.set(1);
    mundo.scene.add(ojo);
    ojo.updateMatrixWorld(true);
    gen.suelto = ojo;
    // the sun comes down the shaft: a lamp in its mouth, and the room wakes up with it
    const sol = (k) => {
      G.alba = k * 0.55;
      foto.estado.t = 99;
      ojo.material.color.setRGB(9 * k, 7.4 * k, 5.2 * k);
      foto.estado.faro =
          k > 0.01 ? {pos: V(0.9, -0.42, -1.5), dir: V(-0.06, -1, 0.04).normalize(), color: [17 * k, 13.6 * k, 9.4 * k]} : null;
    }, noche = () => {
      foto.estado.faro = null;
      G.alba = 0;
    };
    const devuelto = (id, sala, p, yaw, ojo, mira) => ({
      dur: 3.8,
      al: () => {
        ver(sala)();
        noche();
        G.luna = 1;
        const e = entes.lista[id];
        entes.poner(id, V(...p), yaw, 0, {sala, quieto: true});
        e.t = 0;
        e.luz = true;
        suena('luz');
      },
      cada: (k) => {
        const e = entes.lista[id];
        G.alba = k * 0.35;
        G.luna = 1 + k * 1.6;
        blanquear(e, clamp((k - 0.15) / 0.6, 0, 1));
        e.cuerpo.grupo.scale.setScalar(1 - 0.02 * k);
        if (k > 0.9) {
          e.cuerpo.grupo.visible = false;
        }
      },
      de: ojo,
      a: ojo.map((v, i) => v + (mira[i] - v) * 0.08),
      mira,
      fov: [44, 40],
      al2: () => entes.quitar(id)
    });
    escena(
        [
          {
            dur: 5.2,
            al: () => {
              ver('camara')();
              quieta([q.x, -3.2, q.z], PI / 2);
              J.hecho('postigos');
              suena('palanca', {pos: q});
              sonido.musica('luz');
            },
            cada: (k, t, dt) => {
              const w = util.todo.palanca;
              if (w) {
                w.g.rotation.x = lerp(-0.66, 0.66, clamp(t / 0.9, 0, 1));
              }
              sol(clamp((t - 1.2) / 3.6, 0, 1));
              if (t > 1.2 && t - dt <= 1.2) {
                suena('postigos', {pos: n});
              }
            },
            de: [-1.9, -1.5, -3.9],
            a: [-1.6, -1.45, -3.5],
            mira: [1.4, -2.0, -2.2],
            fov: [58, 54],
            cara: [[0, {pena: 0.6}, [n.x, n.y, n.z]], [1.4, {dolor: 0.3, alivio: 0.4}, [0.9, -0.5, -1.5]], [3.0, {alivio: 0.7, pena: 0.3}, [n.x, n.y, n.z]]],
            dice: [[1.6, 'Buenos días, Nora.', 3.2, 'nora']]
          },
          {
            dur: 4.6,
            al: () => {
              ver('camara')();
            },
            cada: (k) => {
              sol(1);
              if (neg) {
                neg.brillo = 0;
                neg.g.userData.u.uBrillo.value.setScalar(k * 0.35);
              }
            },
            de: [n.x - 0.9, -1.85, 0.35],
            a: [n.x - 0.5, -1.95, 0.1],
            mira: [n.x, -2.15, -0.7],
            fov: [42, 36],
            dice: [[0.6, 'La placa se aclara. Yo también.', 3.4, 'nora']]
          },
          devuelto(1, 'comedor', [-10.6, 0, -4.4], 0.9, [-7.4, 1.5, -1.6], [-10.6, 1.2, -4.4]),
          devuelto(4, 'pasillo_alto', [-10.4, 4.2, 4.3], 1.57, [-7.0, 5.6, 4.5], [-10.4, 5.3, 4.3]),
          devuelto(REV, 'laboratorio', [-5.2, -3.2, -1.7], 1.57, [-8.6, -1.6, -0.6], [-5.2, -1.7, -1.7]),
          {
            dur: 6.6,
            al: () => {
              ver('camara')();
              quieta([0.75, -3.2, 0.15], PI);
              je.mirar = V(n.x, n.y, n.z);
            },
            cada: (k) => {
              sol(1.15);
              for (const m of nora.mallas) {
                m.material.uniforms.uQuema.value = clamp((k - 0.2) / 0.7, 0, 1);
              }
              if (k > 0.9) {
                nora.grupo.visible = false;
                G.metaBlanco = 1;
                G.vBlanco = 1.6;
              }
            },
            de: [-1.6, -1.6, 1.1],
            a: [-1.2, -1.65, 0.9],
            mira: [0.75, -1.9, 0.0],
            fov: [48, 42],
            cara: [[0, {pena: 0.7}], [1.2, {alivio: 0.9, pena: 0.2}], [4.2, {alivio: 0.6, pena: 0.6}]],
            dice: [
              [0.5, 'No duele. Es como cuando sale una foto.', 3.4, 'nora'],
              [4.2, 'Cuídala. Es la única que tienes.', 2.4, 'nora']
            ],
            al2: () => {
              G.blanco = 1;
            }
          },
          {
            dur: 6.4,
            al: () => {
              ver('jardin', 'vestibulo')();
              G.blanco = 1;
              G.metaBlanco = 0;
              G.vBlanco = 1;
              noche();
              G.alba = 1;
              G.luna = 1.5;
              sonido.lluvia(0);
              puertas.llave('principal', false);
              puertas.abrir('principal', V(0, 0, 9), {rapido: 9, queda: 99});
              sonido.musica('final');
              suena('pajaros');
            },
            de: [1.4, 0.9, 16.5],
            a: [1.1, 1.0, 15.6],
            mira: [0, 1.6, 7.2],
            fov: [44, 40],
            dice: [[0.8, 'Dicen que dormí veintiocho años.', 3.2, 'nora'], [4.0, 'Me acuerdo de todo. De las dos.', 2.6, 'nora']]
          },
          {
            dur: 7.6,
            al: () => {
              ver('jardin', 'vestibulo')();
              G.alba = 1;
              G.luna = 1.5;
              destello([0.9, 0.95, 15.2], [0, 1.3, 7.4], 0.35);
              J.despues(0.25, () => {
                ph = x.retratoUmbral();
                ui.lamina(ph, 'El umbral estaba vacío. En la foto, no.', 7);
                suena('copia');
              });
            },
            de: [1.1, 1.0, 15.6],
            a: [1.0, 1.0, 15.3],
            mira: [0, 1.6, 7.2],
            fov: [40, 38],
            salta: () => ui.lamina(null),
            al2: () => {
              ui.lamina(null);
              G.negro = 1;
              G.metaNegro = 1;
            }
          },
        ],
        () => {
          nora.grupo.visible = true;
          for (const m of nora.mallas) {
            m.material.uniforms.uQuema.value = 0;
          }
          noche();
          recoger();
          G.luna = 1;
          cierra(cuenta(
              'Luz', '«Lo que se fija, no se pierde. Lo que se suelta, a veces vuelve a saludar.»',
              x.leerFinales().Fijador ? 'Ya viste los dos finales. En Opciones hay imagen nueva: blanco y negro, y negativo.' :
                                        'Queda otro final: la placa se puede llevar. En Opciones hay imagen nueva.'));
        },
        {sala: 'camara'});
  }
  function finFijador() {
    H.add('final');
    const n = V(0.9, -2.0, -0.42);
    let tomado = false;
    escena(
        [
          {
            dur: 5.0,
            al: () => {
              ver('camara')();
              quieta([0.9, -3.2, 0.3], PI);
              je.puntoPuerta = n.clone();
              sonido.musica('fijador');
            },
            cada: (k, t) => {
              je.manoFija = true;
              je.manoPuerta = clamp(t / 1.2, 0, 1) * (1 - clamp((t - 2.2) / 1, 0, 1));
              if (t > 1.8 && !tomado) {
                tomado = true;
                J.hecho('negativo_tomado');
                suena('vidrio_toca', {pos: n});
              }
            },
            de: [-0.95, -1.5, 0.35],
            a: [-0.7, -1.55, 0.25],
            mira: [0.85, -1.86, -0.12],
            fov: [46, 42],
            cara: [[0, {pena: 0.9}, [0.9, -2.0, -0.45]], [2.4, {pena: 1, miedo: 0.2}, [1.6, -2.35, -1.5]]],
            dice: [[0.4, 'Perdóname. Yo también quiero ver qué sigue.', 3.8, 'nora']],
            salta: () => J.hecho('negativo_tomado')
          },
          {
            dur: 5.4,
            al: () => {
              ver('camara', 'laboratorio')();
              je.manoFija = false;
              je.manoPuerta = 0;
              quieta([-1.55, -3.2, -2.0], -PI / 2);
              puertas.llave('camara', false);
              puertas.abrir('camara', V(0, -3.2, -1.6), {rapido: 0.4, queda: 30});
              suena('boveda', {pos: V(-3.2, -2, -1.6)});
              entes.poner(REV, V(-5.2, -3.2, -1.45), 1.45, 0, {sala: 'laboratorio', quieto: true});
            },
            de: [0.3, -1.6, -0.95],
            a: [-0.05, -1.65, -1.0],
            mira: [-3.4, -1.95, -1.55],
            fov: [46, 42],
            cara: [[0, {miedo: 0.9}, [-5.2, -1.6, -1.45]], [2.6, {miedo: 0.5, pena: 0.5}]],
            dice: [[1.8, 'Me dejó pasar. Llevaba veintiocho años esperando un retrato que caminara.', 3.6, 'nora']],
            al2: () => {
              entes.quitar(REV);
              G.negro = 1;
            }
          },
          negro(2.6, {dice: [[0.2, 'Cuatro meses después', 2.2, 'texto']]}),
          {
            dur: 6.0,
            al: () => {
              ver('mesa')();
              G.luzCine = 1;
              quieta([35.85, 0, -9.55], 0.12);
              G.negro = 1;
              G.metaNegro = 0;
              sonido.lluvia(0.3);
              suena('agua');
            },
            de: [38.0, 1.78, -11.6],
            a: [37.5, 1.66, -11.2],
            mira: [35.95, 1.26, -9.0],
            fov: [46, 43],
            cara: [[0, {pena: 0.3}, [36.2, 0.9, -8.7]], [3.6, {duda: 0.7}], [5.0, {miedo: 0.6}, [36.6, 1.6, -11.5]]],
            dice: [[0.8, 'Una película nueva. Una prueba de luz, en mi taller, sola.', 4, 'nora']]
          },
          {
            dur: 8.4,
            al: () => {
              ver('mesa')();
              G.oculta = true;
              suena('copia');
              ui.lamina(x.retratoTaller(), 'Sola no.', 8.2);
            },
            de: [36.6, 1.5, -9.6],
            a: [36.4, 1.35, -9.3],
            mira: [36.2, 0.8, -8.6],
            fov: [40, 34],
            cada: (k, t, dt) => {
              if (t > 5.4 && t - dt <= 5.4) {
                suena('respira_cerca');
              }
            },
            salta: () => ui.lamina(null),
            al2: () => {
              ui.lamina(null);
              G.negro = 1;
              G.metaNegro = 1;
            }
          },
        ],
        () => {
          G.oculta = false;
          G.luzCine = 0;
          cierra(cuenta(
              'Fijador', '«Una imagen no se enfría. Una imagen no se apaga.»',
              x.leerFinales().Luz ? 'Ya viste los dos finales. En Opciones hay imagen nueva: blanco y negro, y negativo.' :
                                    'Queda otro final: la palanca abre los postigos. En Opciones hay imagen nueva.'));
        },
        {sala: 'camara'});
  }

  // ---------- rooms: what happens the first time
  const LINEAS = {
    vestibulo: null,
    comedor: 'Cuatro sillas para cuatro invitados. Los platos siguen puestos.',
    cocina: 'Huele a pan de hace veintiséis años.',
    biblioteca: 'El reloj es lo único que no tiene polvo.',
    pasillo_alto: 'Alguien tararea. No hay nadie.',
    nina: 'Conozco este papel tapiz. No sé de dónde.',
    adela: 'Una mesa de retoque. Y otra prensa de contacto.',
    estudio: 'Una silla. Un telón. Y maniquíes que no son maniquíes.',
    oscuro: 'Fijador fresco. Alguien trabaja aquí.',
    bodega: 'Los baúles de los invitados. Nunca los recogieron.'
  };
  function alEntrar(id) {
    if (G.prologo || G.modo !== 'juego') {
      return;
    }
    if (id === 'camara' && H.has('camara_abierta') && !H.has('dentro')) {
      G.alPaso = () => je.pos.x > -2.3 && dentro();
      return;
    }
    if (id === 'laboratorio' && !H.has('lab_visto')) {
      laboratorio();
      return;
    }
    if (id === 'pasillo' && H.has('revelador') && !H.has('eco') && !H.has('bodega_abierta')) {
      pasilloOtraVez();
      return;
    }
    // a new picture on the wall is announced once: it is behind whoever comes in
    const n = J.P.caidas?.length ?? 0;
    if (id === 'vestibulo' && n > 0 && (J.P.anunciado ?? 0) !== J.P.muertes) {
      J.P.anunciado = J.P.muertes;
      J.despues(1.4, () => {
        if (G.modo === 'juego' && G.persigue < 0.3) {
          suena('presencia', {pos: V(-5.9, 1.8, 6.0)});
          ui.subtitulo(n === 1 ? 'Junto a la puerta del oeste cuelga un retrato que no estaba.' : 'Hay otro retrato en la pared.', 3.8, 'nora');
        }
      });
    }
    if (id === 'pasillo_alto' && H.has('luz') && !J.P.devueltos.includes('agnes')) {
      J.despues(4.4, () => G.modo === 'juego' && G.aqui === 'pasillo_alto' && J.guia.pide('agnes'));
    }
    const k = `l_${id}`;
    if (LINEAS[id] && !H.has(k)) {
      H.add(k);
      J.P.hechos = [...H];
      J.despues(1.6, () => {
        if (G.modo === 'juego' && G.persigue < 0.3) {
          ui.subtitulo(LINEAS[id], 3.8, 'nora');
        }
      });
    }
    if (id === 'pasillo' && !H.has('c_velado')) {
      H.add('c_velado');
      J.despues(1.4, () => {
        if (G.modo === 'juego') {
          ui.subtitulo('Hay alguien al fondo. No se mueve como la gente.', 3.6, 'nora');
          J.guia.pide('velado');
        }
      });
    }
  }
  function avanzar(dt) {
    if (G.prologo) {
      pasoPrologo(dt);
      return;
    }
    if (G.eco) {
      pasoEco(dt);
    }
    if (G.alPaso?.()) {
      G.alPaso = null;
    }
    if (H.has('codigo_visto') && !H.has('primera_foto') && G.t && foto.estado.t > 2.2) {
      primeraFoto();
      return;
    }
    if (H.has('revelado') && !H.has('revelador')) {
      aparicion();
    }
  }
  return {
    recoger,
    fondoTitulo,
    ojoTitulo,
    prologo,
    viaje,
    camara,
    toma,
    aparicion,
    laboratorio,
    mano,
    finLuz,
    finFijador,
    alEntrar,
    avanzar
  };
}

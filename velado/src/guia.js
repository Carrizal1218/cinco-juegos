// What a newcomer needs: one lesson at a time, on screen until it is obeyed, the exact next step, and a mark over the place where it is done.
// It never plays for anybody: with the aids off, none of this shows.
import * as THREE from 'three';
import {CONSEJOS, MARCAS} from './datos.js';
import {VELADO} from './entes.js';

const PASEO = 1.4;                  // metres that prove somebody knows how to walk
const LLEGA = 1.5;                  // from here on the key next to the thing speaks for itself
const SALTO = 0.3;                  // a floor is another floor from this height on
export function crearGuia(J, {jugador, cam}) {
  const {G, H, ui, util} = J, x = J.x, je = jugador.estado, casa = x.mundo.casa, V = (a, b, c) => new THREE.Vector3(a, b, c);
  const w = V(0, 0, 0), foto = x.foto, ayuda = () => x.ajustes.ayudas !== false;

  // ---------- lessons
  // `cumple`: what proves it was understood. `flojo`: only information, it steps aside for anything that needs doing.
  // `sabe`: it was already done before its turn came, so there is nothing left to teach.
  // `cuando`: where it makes sense; elsewhere it waits its turn again instead of talking about what is not there
  const cercaDe = (tipo) => () => J.entes.activos().some((e) => e.tipo === tipo && e.sala === G.aqui && e.pos.distanceTo(je.pos) < 13);
  const LECCIONES = {
    andar: {cumple: (l) => l.andado > PASEO},
    mirar: {cumple: (l) => l.girado > 0.7},
    flash: {cumple: () => foto.estado.t < 0.3},
    otra: {cumple: () => !G.prologo || G.prologo.n >= 2},
    apuntar: {cumple: (l) => l.apuntado > 0.35},
    retratar: {cumple: () => H.has('codigo_visto'), sabe: () => H.has('codigo_visto')},
    album: {cumple: () => G.modo === 'panel', flojo: true, tope: 25},
    velado: {cumple: () => H.has('a_velado_flash'), cuando: cercaDe(VELADO)},
    devolver: {cumple: () => J.P.devueltos.length > 0, cuando: cercaDe(VELADO), flojo: true, tope: 16},
    agnes: {cumple: () => H.has('a_agnes_flash'), cuando: () => G.aqui === 'pasillo_alto'},
    rollo: {cumple: () => J.P.cuadros > 0 || G.recarga > 0 || !J.cuantos('rollo'), repite: true},
    curar: {cumple: () => J.P.salud > 0.6 || !J.lleva('fijador'), repite: true, flojo: true, tope: 14},
    correr: {cumple: (l) => l.corrido > 0.8 || G.aqui === 'laboratorio'}
  };
  let cola = [], l = null;
  const texto = (k, n) => {
    const c = CONSEJOS[k], m = ui.modo() === 'mando' ? 'mando' : 'raton', s = c.insiste?.[m] ?? [];
    return n > 0 && s.length ? s[Math.min(n, s.length) - 1] : c[m];
  };
  function pide(k, {siempre = false} = {}) {
    const q = LECCIONES[k];
    if ((!ayuda() && !siempre) || (!q.repite && H.has(`a_${k}`)) || l?.k === k || cola.includes(k)) {
      return;
    }
    if (l && LECCIONES[l.k].flojo && !q.flojo) {
      l = null;
    }
    cola.push(k);
  }
  function olvida() {
    cola = [];
    l = null;
    ui.consejo(null);
  }
  function insiste() {
    if (l) {
      l.t = Math.max(l.t, 9 * (l.n + 1));
    }
  }
  function lecciones(dt) {
    if (!l) {
      cola = cola.filter((k) => !LECCIONES[k].sabe?.());
    }
    const i = l ? -1 : cola.findIndex((k) => LECCIONES[k].cuando?.() ?? true);
    if (i >= 0) {
      l = {k: cola.splice(i, 1)[0], t: 0, n: 0, andado: 0, girado: 0, apuntado: 0, corrido: 0, pos: je.pos.clone(), yaw: je.camYaw};
    }
    if (!l) {
      return;
    }
    const q = LECCIONES[l.k];
    if (l.bien) {
      l.bien -= dt;
      if (l.bien <= 0) {
        l = null;
        ui.consejo(null);
      }
      return;
    }
    if (q.cuando && !q.cumple(l) && !q.cuando()) {
      if (!q.flojo) {
        cola.push(l.k);
      }
      l = null;
      ui.consejo(null);
      return;
    }
    l.t += dt;
    l.andado += Math.min(0.3, Math.hypot(je.pos.x - l.pos.x, je.pos.z - l.pos.z));
    l.girado += Math.min(0.2, Math.abs(je.camYaw - l.yaw));
    l.apuntado = je.apunta > 0.6 ? l.apuntado + dt : 0;
    l.corrido += je.corre && je.v > 2 ? dt : 0;
    l.pos.copy(je.pos);
    l.yaw = je.camYaw;
    if (q.cumple(l)) {
      H.add(`a_${l.k}`);
      l.bien = 0.8;
      ui.consejo(texto(l.k, l.n), 'bien');
      return;
    }
    if (q.tope && l.t > q.tope) {
      l = null;
      ui.consejo(null);
      return;
    }
    l.n = Math.min(2, Math.floor(l.t / 9));
    ui.consejo(texto(l.k, l.n), l.n ? 'insiste' : '');
  }

  // ---------- the next step: words and place
  const A = (n) => util.ancla(n).p, marca = (id) => {
    const m = MARCAS.find((q) => q.id === id);
    return {sala: m.cuarto, p: V(...m.p), foto: true};
  }, en = (sala, p, alto = 0.35) => ({sala, p: p && V(p.x, p.y + alto, p.z)}), puerta = (id, sala) => {
    const p = casa.PUERTAS[id];
    return {sala, p: V(p.x, p.y + 1.45, p.z)};
  }, tarde = () => (G.nPista ?? 0) > 0;
  const PASOS = {
    camara: () => (G.aqui === 'porteria' ? ['Toma la cámara del escritorio', en('porteria', A('camara'))] :
                                           ['Entra a la portería: hay luz', en('porteria', A('camara'))]),
    codigo_visto: () => ['Fotografía la pared marcada', marca('codigo')],
    casillero: () => ['Abre el casillero 7 con el número de la foto', en('porteria', A('casillero'))],
    pasillo_abierto: () => ['Abre la puerta del ala oeste con la llave', puerta('pasillo', 'vestibulo')],
    fusible_a: () => (H.has('respaldos_vistos') ? ['Toca las campanillas en el orden de la foto', en('comedor', A('campanas'))] :
                                                  ['Fotografía los respaldos de las sillas del comedor', marca('respaldos')]),
    fusible_b: () => ['Busca el otro fusible en la cocina', en('cocina', tarde() ? A('horno') : null)],
    luz: () => ['Pon los dos fusibles en la caja de la cocina', en('cocina', A('caja_fusibles'))],
    placa_1: () => {
      if (!J.P.tomados.includes('llave_biblioteca')) {
        return ['Toma la llave de la vitrina de la cocina', en('cocina', A('vitrina'))];
      }
      if (!H.has('manecillas_puestas') && !J.lleva('manecillas')) {
        return ['Busca en la biblioteca las manecillas del reloj', en('biblioteca', tarde() ? A('cosa_biblio_2') : null)];
      }
      return H.has('hora_vista') ? ['Pon el reloj a la hora de la foto', en('biblioteca', A('reloj'), 0)] :
                                   ['Fotografía el reloj: la foto muestra la hora', {...en('biblioteca', A('reloj'), 0), foto: true}];
    },
    placa_2: () => ['Placa 2: abre la casa de muñecas de Eleanor', en('nina', A('casa_munecas'), 0.7)],
    placa_3: () => (H.has('caja_abierta') ? ['Placa 3: vacía la caja fuerte de Adela', en('adela', A('caja_fuerte'))] :
                        H.has('anios_vistos') ? ['Ordena los retratos, del año más viejo al más nuevo', marca('anios')] :
                                                ['Fotografía los cuatro retratos del cuarto de Adela', marca('anios')]),
    papel: () => ['Pon las tres placas en la cámara grande del estudio', en('estudio', A('camara_estudio'), 0.5)],
    revelado: () => (H.has('banos_vistos') ? ['Moja el papel en las cubetas, en el orden de la foto', en('oscuro', A('cubetas'))] :
                                             ['Fotografía la pared encima de las cubetas', marca('banos')]),
    bodega_abierta: () => ['Baja a la cocina y abre la puerta de hierro', puerta('bodega', 'cocina')],
    valvula_0: () => ['Abre las dos válvulas: mantén la tecla', valvula()],
    valvula_1: () => ['Falta una válvula', valvula()],
    camara_abierta: () => ['Pon la mano en la placa de la puerta', en('laboratorio', A('placa_mano'))],
    carta_leida: () => ['Lee la carta de Adela', en('camara', V(0.55, -3.2, -2.75), 1.2)],
    final: () => ['Decide: abre los postigos con la palanca, o llévate la placa', en('camara', null)]
  };
  function valvula() {
    const q = [0, 1].filter((i) => !H.has(`valvula_${i}`)).map((i) => A(`frente_valvula_${i}`))
                  .sort((a, b) => a.distanceTo(je.pos) - b.distanceTo(je.pos))[0];
    return en('laboratorio', q ?? null);
  }
  const paso = () => {
    const o = J.objetivo(), f = o && PASOS[o.hasta];
    if (!f) {
      return null;
    }
    const [t, d] = f();
    return {hasta: o.hasta, texto: t, ...d};
  };

  // ---------- the way there: doors as the links of a chain, then the stairs of the room she is in
  function sigue(desde, hasta, pasa) {
    const de = new Map([[desde, null]]), fila = [desde];
    while (fila.length) {
      const c = fila.shift();
      if (c === hasta) {
        let q = null;
        for (let k = c; de.get(k); k = de.get(k).c) {
          q = de.get(k).id;
        }
        return q;
      }
      for (const [id, p] of Object.entries(casa.PUERTAS)) {
        const otro = p.b && (p.a === c ? p.b : p.b === c ? p.a : null);
        if (otro && !de.has(otro) && pasa(id, c)) {
          de.set(otro, {c, id});
          fila.push(otro);
        }
      }
    }
    return null;
  }
  const punta = (r, arriba) => {  // the end of a flight of stairs, on the side asked for
    const mx = (r.x0 + r.x1) / 2, mz = (r.z0 + r.z1) / 2, y = (arriba ? r.y1 : r.y0) + 1.3;
    return r.eje === 0 ? V(mx, y, arriba ? r.z0 : r.z1) :
        r.eje === 180  ? V(mx, y, arriba ? r.z1 : r.z0) :
        r.eje === 90   ? V(arriba ? r.x0 : r.x1, y, mz) :
                         V(arriba ? r.x1 : r.x0, y, mz);
  };
  function escalera(p, piso) {
    const [x0, z0, x1, z1] = casa.CUARTOS[G.aqui].r, y = je.pos.y, sube = piso > y;
    if (Math.abs(piso - y) < 1) {
      return p;
    }
    const r = casa.rampas
                  .filter((q) => q.x0 >= x0 - 0.5 && q.x1 <= x1 + 0.5 && q.z0 >= z0 - 0.5 && q.z1 <= z1 + 0.5 &&
                              (sube ? q.y1 > y + SALTO && q.y0 <= y + SALTO : q.y0 < y - SALTO && q.y1 >= y - SALTO))
                  .map((q) => punta(q, sube))
                  .sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
    return r ?? p;
  }
  function lugar(d) {
    if (!d?.sala) {
      return null;
    }
    if (d.sala === G.aqui) {
      return d.p && escalera(d.p, Math.abs(d.p.y - je.pos.y) < 2.2 ? je.pos.y : d.p.y - 1.2);
    }
    const id = sigue(G.aqui, d.sala, J.pasa) ?? sigue(G.aqui, d.sala, () => true);
    if (!id) {
      return null;
    }
    const p = casa.PUERTAS[id];
    return escalera(V(p.x, p.y + 1.45, p.z), p.y);
  }

  // ---------- the mark
  let quieto = 0, meta = null, tMeta = 0;
  function senal(dt) {
    const p = G.prologo ? (G.prologo.meta ?? null) : (tMeta -= dt) > 0 ? meta : (tMeta = 0.25, meta = lugar(paso()));
    const d = p ? Math.hypot(p.x - je.pos.x, p.z - je.pos.z) : 0, d3 = p ? Math.hypot(d, p.y - 1.3 - je.pos.y) : 0;
    const fija = !G.prologo && paso()?.foto && G.aqui === paso().sala;
    const calla = !ayuda() || !p || G.modo !== 'juego' || G.cerca || G.eco || foto.estado.t < 0.5 || (je.apunta > 0.3 && !fija) ||
        (d3 < LLEGA && !fija);
    quieto = calla ? 0 : quieto + dt;
    if (calla || quieto < 0.25) {
      ui.marca(null);
      return;
    }
    w.copy(p).project(cam);
    let X = w.x, Y = w.y;
    // room for the texts above and below, and for the thumb of the film
    const fuera = w.z > 1 || Math.abs(X) > 0.94 || Y > 0.76 || Y < -0.72;
    if (w.z > 1) {  // behind her: the side to turn to, never the floor under her own feet
      X = X > 0 ? -0.92 : 0.92;
      Y = -0.1;
    } else if (fuera) {
      const k = Math.max(Math.abs(X) / 0.92, Y > 0 ? Y / 0.70 : -Y / 0.62, 1e-3);
      X /= k;
      Y /= k;
    }
    ui.marca({x: (X * 0.5 + 0.5) * 100, y: (0.5 - Y * 0.5) * 100, gira: !fuera ? null : w.z > 1 ? (X > 0 ? 0 : Math.PI) : Math.atan2(-Y * innerHeight, X * innerWidth), d: Math.round(d3), tenue: je.apunta > 0.3});
  }
  function avanzar(dt) {
    if (G.modo !== 'juego') {
      ui.marca(null);
      if (l && G.modo === 'panel' && LECCIONES[l.k].cumple(l)) {
        H.add(`a_${l.k}`);
        l = null;
        ui.consejo(null);
      }
      return;
    }
    lecciones(dt);
    senal(dt);
    const q = !G.prologo && ayuda() ? paso() : null;
    ui.paso(q?.texto ?? null);
  }
  return {pide, olvida, insiste, avanzar, paso, lugar, get leccion() { return l?.k ?? null; }};
}

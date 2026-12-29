// The game itself: what has happened, what can be touched, who is awake, and when a scene takes over.
import * as THREE from 'three';
import {crearGuia} from './guia.js';
import {PISTAS, TONOS, ADELAS, COSAS, DOCUMENTOS, FRASES_MUERTE, HUECOS, MARCAS, MARCO, OBJETIVOS, SUELTOS} from './datos.js';
import {ESTADO} from './nucleo.js';
import {ROLLO} from './fotografia.js';
import {borrarPartida, guardarPartida, leerPartida} from './guardado.js';
import {minutos} from './interfaz.js';
import {crearAcertijos} from './acertijos.js';
import {crearGuiones} from './guiones.js';
import {dibujarMapa} from './mapa.js';
import {REVELADOR, SUBEXPUESTA, VELADO} from './entes.js';
import {U} from './materia.js';
import {crearPared, MARCOS} from './pared.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), {clamp, lerp} = THREE.MathUtils, PI = Math.PI;
const PISO = {
  vestibulo: 'marmol',
  cocina: 'baldosa',
  laboratorio: 'baldosa',
  camara: 'marmol',
  oscuro: 'concreto',
  bodega: 'concreto'
},
      SEGUROS = ['porteria', 'adela'];
// who waits where. `si`: flag that wakes them up
const GENTE = [
  {
    i: 0,
    id: 'walter',
    tipo: VELADO,
    cuerpo: 'velado',
    cuarto: 'pasillo',
    p: [-17.6, 0, 4.3],
    yaw: 0.6,
    radio: 4.5,
    si: 'casillero',
    nombre: 'Walter Crane, portero'
  },
  {
    i: 1,
    id: 'ave',
    tipo: VELADO,
    cuerpo: 'velada',
    cuarto: 'comedor',
    p: [-12.4, 0, 1.5],
    yaw: 2.6,
    radio: 6,
    si: 'campanas',
    nombre: 'Invitada, silla del ave'
  },
  {
    i: 2,
    id: 'pez',
    tipo: VELADO,
    cuerpo: 'velado_b',
    cuarto: 'cocina',
    p: [-19.2, 0, 2.1],
    yaw: 1.6,
    radio: 6,
    si: 'luz',
    nombre: 'Invitado, silla del pez'
  },
  {
    i: 3,
    id: 'rosa',
    tipo: VELADO,
    cuerpo: 'velada_b',
    cuarto: 'biblioteca',
    p: [13.0, 0, 0.6],
    yaw: -2.2,
    radio: 6,
    si: 'biblioteca_abierta',
    nombre: 'Invitada, silla de la rosa'
  },
  {
    i: 4,
    id: 'agnes',
    tipo: SUBEXPUESTA,
    cuerpo: 'subexpuesta',
    cuarto: 'pasillo_alto',
    p: [-13.2, 4.2, 4.3],
    yaw: 1.57,
    radio: 7,
    si: 'luz',
    nombre: 'Agnes Pell, niñera'
  },
  {
    i: 5,
    id: 'ciervo',
    tipo: VELADO,
    cuerpo: 'velado_c',
    cuarto: 'estudio',
    p: [13.3, 4.2, 1.5],
    yaw: -2.6,
    radio: 7,
    si: 'papel',
    nombre: 'Invitado, silla del ciervo'
  },
];
const REV = 6, AUTO = new Set([
                 'camara', 'casillero', 'fusible_a', 'luz', 'placa_1', 'placa_2', 'placa_3', 'papel', 'bodega_abierta',
                 'camara_abierta', 'carta_leida'
               ]);

// only the first letter: surnames keep their capital
const minuscula = (t) => t[0].toLowerCase() + t.slice(1);
export function crearJuego(x) {
  const {
    mundo,
    nucleo,
    jugador,
    foto,
    entrada,
    puertas,
    objetos,
    nora,
    ui,
    suena,
    ajustes,
    cam,
    imagen,
    entes,
    adela,
    util,
    cine,
    sonido,
    scene
  } = x,
  je = jugador.estado, A = (n) => util.ancla(n);
  const G = {
    modo: 'titulo',
    t: 0,
    aqui: 'pasillo',
    antes: null,
    rayo: 0,
    tRayo: 14,
    negro: 1,
    metaNegro: 0,
    vNegro: 1.2,
    blanco: 0,
    cerca: null,
    kCerca: 0,
    puntos: [],
    sucio: true,
    mejor: null,
    invul: 0,
    recarga: 0,
    tareas: [],
    vis: new Set(),
    elec: 0,
    parpadea: 0,
    persigue: 0,
    tObjetivo: 0,
    sala: null,
    ocioso: 0,
    rev: false,
    sosten: null,
    encuadre: 0,
    silencio: 0,
    corte: false
  },
        H = new Set();
  let P = null;
  for (const g of GENTE) {
    entes.crear(g.i, g.id, g.tipo, g.cuerpo);
  }
  entes.crear(REV, 'revelador', REVELADOR, 'revelador');
  const J = {
    G,
    H,
    x,
    util,
    ui,
    suena,
    get P() { return P; },
    tiene: (k) => H.has(k),
    despues: (s, f) => {
      G.tareas.push({t: s, f});
    }
  },
        facil = () => P?.dificultad === 'historia';

  // ---------- things in the pocket
  J.lleva = (c) => P.cosas.some((q) => q.cosa === c);
  J.cuantos = (c) => P.cosas.filter((q) => q.cosa === c).reduce((s, q) => s + q.n, 0);
  function meter(lista, c, n, tope) {
    const pila = COSAS[c].pila ?? 1;
    while (n > 0) {
      const q = lista.find((o) => o.cosa === c && o.n < pila);
      if (q) {
        const k = Math.min(n, pila - q.n);
        q.n += k;
        n -= k;
      } else {
        if (lista.length >= tope) {
          return n;
        }
        lista.push({cosa: c, n: 0});
      }
    }
    return 0;
  }
  const SIRVE = {rollo: 'Rollo: doce fotos más', fijador: 'Fijador: cura las heridas'};
  J.dar = (c, n = 1) => {
    if (meter(P.cosas, c, n, HUECOS + 4)) {
      return false;
    }
    ui.aviso(`<small>Llevas</small>${SIRVE[c] ?? COSAS[c].nombre}`);
    suena('toma');
    return true;
  };
  J.gastar = (c) => {
    const k = P.cosas.findIndex((q) => q.cosa === c);
    if (k < 0) {
      return false;
    }
    if (--P.cosas[k].n <= 0) {
      P.cosas.splice(k, 1);
    }
    return true;
  };
  J.ruido = (p, fuerza) => {
    nucleo.w.ruido(p.x, p.y, p.z, fuerza * (facil() ? 0.75 : 1));
  };

  // ---------- flags. Everything in the house is worked out from them
  J.hecho = (k) => {
    if (H.has(k)) {
      return;
    }
    H.add(k);
    P.hechos = [...H];
    G.sucio = true;
    aplicar(k);
    const o = objetivo();
    if (o && o.hasta !== G.obj) {
      G.obj = o.hasta;
      G.tObjetivo = 0;
      G.nPista = 0;
      J.despues(k === 'luz' ? 3.5 : 1.6, () => {
        if (G.modo === 'juego' && !G.prologo) {
          ui.objetivo(o.texto, 8);
        }
      });
    }
    if (AUTO.has(k)) {
      J.despues(0.4, () => auto());
    }
  };
  const objetivo = () => OBJETIVOS.find((o) => !H.has(o.hasta));
  J.objetivo = objetivo;
  const CERROJO = {
    principal: [null, null, 'Se cerró sola. No hay cerradura de este lado.'],
    pasillo: ['pasillo_abierto', 'llave_fuelle', 'Cerrada con llave. La placa dice: «ala oeste».'],
    comedor: ['comedor_abierto', null, 'Tiene un pestillo del otro lado.', 'comedor'],
    pasillo_cocina: ['pc_abierta', null, 'Tiene un pestillo del otro lado.', 'cocina'],
    biblioteca: ['biblioteca_abierta', 'llave_biblioteca', 'Cerrada con llave. Huele a papel viejo.'],
    bodega: ['bodega_abierta', 'llave_obturador', 'Hierro. Cerrada con llave. Del otro lado, frío.'],
    pasillo_alto: ['luz', null, 'Un cerrojo eléctrico. Sin corriente no se mueve.'],
    estudio: ['estudio_abierto', 'llave_estudio', 'Cerrada con llave. «PRIVADO».'],
    escape: ['escape_abierta', null, 'Tiene un pestillo del otro lado.', 'oscuro'],
    camara: ['camara_abierta', null, 'Una puerta sin cerradura. Junto a ella hay una placa de vidrio del tamaño de una mano.'],
  };
  J.pasa = (id, desde) => {
    const q = puertas.lista[id], [, llave, , lado] = CERROJO[id] ?? [];
    return !q.cerrada || Boolean(llave && J.lleva(llave)) || lado === desde;
  };
  J.agujas = () => {
    const m = P?.minutos ?? 0;
    for (const [id, g] of [['minutero', -(m % 60) * 6], ['horario', -(m / 60) * 30]]) {
      const q = util.todo[id];
      if (q) {
        q.g.rotation.z = g * PI / 180;
      }
    }
  };
  const pared = crearPared({util}), enPared = () => Math.min(P.caidas?.length ?? 0, MARCOS);
  J.colgar = () => {
    (P?.retratos ?? [1957, 1953, 1959, 1955]).forEach((a, i) => {
      util.poner(`retrato_${i}`, `retrato_${a}`, 'adela', `retrato_${i}`);
    });
    pared.colgar(P?.caidas);
    G.sucio = true;
  };
  let hoja = null;
const BLANCO = [0.50, 0.40, 0.35];
  J.papelEn = (p, k = 0) => {
    if (!p) {
      util.quitar('papel');
      hoja = null;
      return;
    }
    if (!hoja || !util.hay('papel')) {
      hoja = util.poner('papel', 'papel_bano', 'oscuro', {p: p.clone(), ry: -PI / 2});
      const u = hoja.g.userData.u;
      u.uExtra.value.set(...BLANCO, 1);
      u.uMoja.value = 1;
    }
    hoja.base.position.set(p.x, p.y + 0.012, p.z);
    hoja.g.userData.u.uExtra.value.w = 1 - k;
  };
  J.banar = (k, fin) => {
    let t = 0;
    const u = hoja?.g.userData.u.uExtra.value, w0 = u?.w ?? 1;
    G.sosten = (dt) => {
      t += dt;
      if (hoja && u) {
        hoja.base.position.y += Math.sin(t * 7) * 0.0004;
        if (k > 0) {
          u.w = lerp(w0, 1 - k, clamp(t / 1.7, 0, 1));
        } else {
          u.set(
              lerp(BLANCO[0], 0.01, clamp(t / 1.2, 0, 1)), lerp(BLANCO[1], 0.01, clamp(t / 1.2, 0, 1)),
              lerp(BLANCO[2], 0.01, clamp(t / 1.2, 0, 1)), 1);
        }
      }
      if (t > 1.9) {
        G.sosten = null;
        if (k <= 0 && u) {
          u.set(...BLANCO, 1);
        }
        fin();
      }
    };
  };

  const abre = (id, modelo, cuarto, ancla, o, giro, hecho) => {
    const q = util.poner(id, modelo, cuarto, ancla, o);
    q.k = H.has(hecho) ? 1 : 0;
    q.y0 = q.g.rotation.y;
    q.x0 = q.g.rotation.x;
    q.cada = (dt) => {
      q.k = clamp(q.k + (H.has(hecho) ? dt * 1.4 : -dt), 0, 1);
      const s = q.k * q.k * (3 - 2 * q.k);
      if (giro.y) {
        q.g.rotation.y = q.y0 + s * giro.y * PI / 180;
      }
      if (giro.x) {
        q.g.rotation.x = q.x0 + s * giro.x * PI / 180;
      }
      if (giro.z) {
        q.g.position.z = s * giro.z;
      }
    };
    q.cada(0);
    return q;
  };
  function utileria() {
    for (const id of Object.keys(util.todo)) {
      util.quitar(id);
    }
    const tapa = abre('t_casillero', 'tapa_casillero', 'porteria', 'casillero', {d: [-0.17, 0, 0.0]}, {y: -115}, 'casillero');
    // the wheels of its lock turn on their own axle and go with the door when it opens
    for (let i = 0; i < 4; i++) {
      const q = util.elegible(util.poner(`rueda_${i}`, 'rueda_clave', 'porteria', 'casillero'), 0, 0, 0, 0.10);
      tapa.g.add(q.base);
      q.base.position.set(0.17 - 0.066 + i * 0.044, -0.04, 0.006);
      q.base.rotation.set(0, 0, 0);
      q.cifra = q.va = 0;
      q.cada = (dt) => {
        q.va += (q.cifra - q.va) * (1 - Math.exp(-14 * dt));
        q.g.rotation.x = q.va * Math.PI / 5;
      };
    }
    abre('t_horno', 'tapa_horno', 'cocina', 'horno', {d: [0, -0.22, 0.005]}, {x: 86}, 'fusible_b');
    abre('t_fusibles', 'tapa_fusibles', 'cocina', 'caja_fusibles', {d: [-0.3, 0, 0.0]}, {y: -128}, 'caja_vista');
    abre('v_1', 'hoja_vitrina', 'cocina', 'vitrina', {d: [-0.635, -0.965, 0.235]}, {y: -105}, 'vitrina');
    abre('v_2', 'hoja_vitrina', 'cocina', 'vitrina', {d: [0.635, -0.965, 0.235], rot: [0, 180, 0]}, {y: 105}, 'vitrina');
    abre('cajon', 'cajon', 'comedor', 'cajon_fusible', {}, {z: 0.24}, 'campanas');
    abre('h_1', 'hoja_casa', 'nina', 'casa_munecas', {d: [-0.525, 0, 0.0]}, {y: -112}, 'casa_abierta');
    abre('h_2', 'hoja_casa', 'nina', 'casa_munecas', {d: [0.525, 0, 0.0], rot: [0, 180, 0]}, {y: 112}, 'casa_abierta');
    abre('p_caja', 'puerta_caja', 'adela', 'caja_fuerte', {d: [-0.3, 0, 0.02]}, {y: -118}, 'caja_abierta');
    for (let i = 0; i < 4; i++) {
      const q = util.poner(`campana_${i}`, 'campana', 'comedor', `campana_${i}`);
      q.golpe = 0;
      q.cada = (dt) => {
        q.golpe *= Math.exp(-2.2 * dt);
        q.g.rotation.z = Math.sin(q.t * 34) * 0.22 * q.golpe;
      };
    }
    J.colgar();
    for (let i = 0; i < 4; i++) {
      const q = util.todo[`retrato_${i}`];
      q.cada = () => {};
    }
    if (H.has('manecillas_puestas')) {
      util.poner('minutero', 'minutero', 'biblioteca', 'reloj', {d: [0, 0, 0.012]});
      util.poner('horario', 'horario', 'biblioteca', 'reloj', {d: [0, 0, 0.007]});
      J.agujas();
    }
    for (let i = 0; i < 2; i++) {
      const q = util.poner(`volante_${i}`, 'volante', 'laboratorio', `valvula_${i}`);
      q.cada = () => {
        q.g.rotation.z = (q.vuelta ?? (H.has(`valvula_${i}`) ? 9 : 0));
      };
    }
    util.poner('palanca', 'palanca', 'camara', 'postigos', {rot: [-38, 0, 0]});
    for (const s of [0, 1]) {
      const q = util.poner(`postigo_${s}`, 'postigo', 'camara', {p: V(s ? 1.9 : -0.1, -0.33, -1.5), ry: s ? PI : 0});
      q.k = 0;
      q.cada = (dt) => {
        q.k = clamp(q.k + (H.has('postigos') ? dt * 0.35 : -dt), 0, 1);
        q.g.rotation.z = -q.k * 1.45;
      };
    }
    if (!H.has('negativo_tomado')) {
      util.poner('negativo', 'negativo', 'camara', {p: V(0.9, -2.0, -0.42), ry: 0}, {rot: [-14, 0, 0], brillo: 0.25});
    }
    if (H.has('fusible_a_puesto')) {
      util.poner('f_a', 'fusible', 'cocina', 'fusible_a', {d: [0, -0.08, 0]});
    }
    if (H.has('fusible_b_puesto')) {
      util.poner('f_b', 'fusible', 'cocina', 'fusible_b', {d: [0, -0.08, 0]});
    }
    if (H.has('vitrina') && !P.tomados.includes('llave_biblioteca')) {
      util.poner('llave_b', 'llave_biblioteca', 'cocina', 'vitrina', {d: [0, 0.055, 0.02], brillo: 1});
    }
    if (H.has('casa_abierta') && !H.has('placa_2')) {
      util.poner('pl2', 'placa_2', 'nina', 'placa_nina', {d: [0, -0.18, 0.08], escala: 0.9, brillo: 0.8});
    }
    if (H.has('caja_abierta') && !H.has('placa_3')) {
      util.poner('pl3', 'placa_3', 'adela', 'caja_fuerte', {d: [0, -0.05, 0.03], brillo: 0.8});
    }
    if (!H.has('camara')) {
      util.poner('c_mesa', 'camara', 'porteria', 'camara', {d: [0, 0.085, 0], rot: [0, 25, 0], brillo: 0.9});
    }
    for (const s of SUELTOS) {
      if (!P.tomados.includes(s.id)) {
        util.poner(
            s.id, COSAS[s.cosa].modelo, s.cuarto, s.ancla,
            {brillo: 1, rot: s.cosa === 'manecillas' ? [-90, 30, 0] : [0, (s.id.charCodeAt(1) * 47) % 90 - 45, 0]});
      }
    }
  }
  function cerraduras() {
    for (const id of Object.keys(puertas.lista)) {
      if (!CERROJO[id]) {
        puertas.llave(id, false);
      }
    }
    for (const id of Object.keys(CERROJO)) {
      const [h] = CERROJO[id];
      puertas.llave(id, !h || !H.has(h));
    }
    if (H.has('dentro')) {
      puertas.llave('camara', true);
    }
    // the first errand has to be seen, not read: a door ajar and a lamp on the other side
    if (H.has('llegada') && !H.has('camara') && !puertas.lista.porteria.meta) {
      puertas.entornar('porteria', 0.34);
    }
  }
  // `nuevo`: the flag that has just been raised, or null when a game is loaded
  function aplicar(nuevo = null) {
    cerraduras();
    const luz = H.has('luz') && !H.has('apagon');
    if (nuevo === null) {
      G.elec = luz ? 1 : 0;
    }
    if ([
          'camara', 'vitrina', 'casa_abierta', 'caja_abierta', 'manecillas_puestas', 'fusible_a_puesto', 'fusible_b_puesto',
          'placa_2', 'placa_3', 'negativo_tomado', null
        ].includes(nuevo)) {
      const k = Object.fromEntries(Object.values(util.todo).map((q) => [q.id, q.k]));
      utileria();
      if (nuevo) {
        for (const q of Object.values(util.todo)) {
          if (k[q.id] !== undefined) {
            q.k = k[q.id];
          }
        }
      }
    }
    je.tieneCamara = H.has('camara');
    for (const g of GENTE) {
      const vivo = H.has(g.si) && !P.devueltos.includes(g.id) && !H.has('dentro');
      if (vivo && !entes.lista[g.i].activo) {
        entes.poner(g.i, V(...g.p), g.yaw, g.radio, {sala: g.cuarto});
      } else if (!vivo && nuevo === null) {
        entes.quitar(g.i);
      }
    }
    if (H.has('revelador') && !H.has('dentro') && !entes.lista[REV].activo) {
      soltarRevelador();
    }
    if (H.has('dentro') || !H.has('revelador')) {
      if (nuevo === null || nuevo === 'dentro') {
        entes.quitar(REV);
      }
    }
  }
  function soltarRevelador(p = null) {  // far from her, never in sight
    const S = p ? [p] :
                  [
                    [10.4, 0, -3.8, 'biblioteca'], [-9.85, 0, 1.2, 'comedor'], [10.3, 4.2, -3.2, 'estudio'],
                    [0, 0, 5, 'vestibulo'], [-16.5, 0, 1.6, 'cocina']
                  ].filter((q) => q[3] !== G.aqui && !G.vis.has(q[3]))
                      .sort(
                          (a, b) => Math.hypot(b[0] - je.pos.x, b[2] - je.pos.z) + Math.abs(b[1] - je.pos.y) -
                              Math.hypot(a[0] - je.pos.x, a[2] - je.pos.z) - Math.abs(a[1] - je.pos.y));
    const q = S[0];
    entes.poner(REV, V(q[0], q[1], q[2]), 0, 16, {sala: q[3]});
  }
  J.soltarRevelador = soltarRevelador;
  J.entes = entes;
  J.REV = REV;
  J.adela = adela;

  // ---------- what can be touched
  const doc = (id, ancla, cuarto, p = null) => ({
    id: `doc_${id}`,
    cuarto,
    p: p ?? A(ancla).p,
    alto: 0.9,
    r: 1.25,
    flojo: true,  // a sheet of paper never gets in the way of the thing next to it
    texto: () => (P.docs.includes(id) ? null : `Leer: ${minuscula(DOCUMENTOS[id].titulo)}`),
    hacer: () => leer(id)
  }),
        mirar = (cuarto, ancla, texto, frase, r = 1.15) => ({
          id: `ver_${ancla}`,
          cuarto,
          p: A(ancla).p,
          alto: 1,
          r,
          flojo: true,
          texto: () => (H.has(`v_${ancla}`) ? null : texto),
          hacer: () => {
            H.add(`v_${ancla}`);
            G.sucio = true;
            ui.subtitulo(typeof frase === 'function' ? frase() : frase, 4.2, 'nora');
          }
        });
  function leer(id) {
    J.abrirPanel();
    ui.documento(id, () => {
      if (!P.docs.includes(id)) {
        P.docs.push(id);
        ui.aviso('<small>En el cuaderno</small>Un papel más');
      }
      G.sucio = true;
      J.cerrarPanel();
      if (id === 'carta_adela') {
        J.hecho('carta_leida');
      }
      if (id === 'hojas_contacto') {
        ui.subtitulo('Toda mi vida. De lejos.', 3.5, 'nora');
      }
      if (id === 'lista_expuestos') {
        ui.subtitulo('Copia única. Sin defectos.', 3.5, 'nora');
      }
    });
  }
  const fijos = [
    doc('nota_anonima', 'nota_anonima', 'porteria'),
    doc('libro_portero', 'libro_portero', 'porteria'),
    doc('placa_fundador', 'placa', 'vestibulo'),
    doc('programa_cena', 'programa_cena', 'comedor'),
    doc('nota_cocinera', 'nota_cocinera', 'cocina'),
    doc('catalogo', 'catalogo', 'biblioteca'),
    doc('carta_edmund', 'carta_edmund', 'biblioteca'),
    doc('diario_agnes', 'diario_agnes', 'nina'),
    doc('dibujo', 'dibujo', 'nina'),
    doc('hojas_contacto', 'hojas_contacto', 'adela'),
    doc('cuaderno1', 'cuaderno1', 'estudio'),
    doc('instrucciones', 'instrucciones', 'oscuro'),
    doc('cuaderno2', 'cuaderno2', 'bodega'),
    doc('album_adela', 'album_adela', 'bodega'),
    doc('lista_expuestos', 'lista_expuestos', 'laboratorio'),
    doc('cuaderno3', 'cuaderno3', 'laboratorio'),
    doc('carta_adela', 'carta_adela', 'camara', V(0.55, -3.2, -2.75)),
    mirar('vestibulo', 'espejo_v', 'Mirarse', 'La sala está completa en el espejo. Falto yo.'),
    mirar('vestibulo', 'reloj_v', 'Mirar la hora', 'Las nueve y veinte. También se paró aquí.'),
    {
      id: 'marco',
      cuarto: 'vestibulo',
      p: V(-5.6, 1.0, 6.0),
      alto: 0.7,
      r: 1.35,
      flojo: true,
      texto: () => (H.has(`v_marco_${enPared()}`) ? null : enPared() ? 'Mirar el retrato' : 'Mirar el marco vacío'),
      hacer: () => {
        H.add(`v_marco_${enPared()}`);
        G.sucio = true;
        const n = enPared();
        if (n) {
          ui.lamina(pared.copia(n - 1), MARCO[n], 4.6);
        } else {
          ui.subtitulo(MARCO[0], 4.2, 'nora');
        }
      }
    },
    mirar('porteria', 'calendario', 'Mirar el calendario', 'Noviembre de 1961. Nadie arrancó la hoja del día catorce.'),
    mirar('laboratorio', 'expuesto_1', 'Mirar la placa', 'Son del tamaño de una persona. Respiran, creo. Muy despacio.', 1.3),
    {
      id: 'camara',
      cuarto: 'porteria',
      p: A('camara').p,
      alto: 0.9,
      r: 1.45,
      texto: () => (H.has('camara') ? null : 'Tomar la cámara'),
      hacer: () => guiones.camara()
    },
    {
      id: 'casillero',
      cuarto: 'porteria',
      p: A('casillero').p,
      alto: 0.3,
      r: 1.5,
      texto: () => (H.has('casillero') || !H.has('camara') ? null : 'Casillero 7'),
      hacer: () => acertijos.casillero()
    },
    {
      id: 'campanas',
      cuarto: 'comedor',
      p: A('campanas').p,
      alto: 1,
      r: 1.2,
      texto: () => (H.has('campanas') ? null : 'Las campanillas'),
      hacer: () => acertijos.campanas()
    },
    {
      id: 'horno',
      cuarto: 'cocina',
      p: A('horno').p,
      alto: 0.3,
      r: 1.6,
      texto: () => (H.has('fusible_b') ? null : 'Abrir el horno'),
      hacer: () => {
        suena('horno', {pos: A('horno').p});
        J.dar('fusible_b');
        J.hecho('fusible_b');
        ui.subtitulo('Un fusible, envuelto en un trapo.', 3, 'nora');
        J.ruido(A('horno').p, 7);
      }
    },
    {
      id: 'fusibles',
      cuarto: 'cocina',
      p: A('caja_fusibles').p,
      alto: 0.2,
      r: 1.5,
      texto: () =>
          (H.has('luz')                                     ? null :
               J.lleva('fusible_a') || J.lleva('fusible_b') ? 'Poner fusible' :
                                                              'Caja de fusibles'),
      hacer: fusibles
    },
    {
      id: 'vitrina',
      cuarto: 'cocina',
      p: A('vitrina').p,
      alto: 0.3,
      r: 1.5,
      texto: () =>
          (P.tomados.includes('llave_biblioteca') ? null :
               H.has('vitrina')                   ? 'Tomar la llave' :
               H.has('luz')                       ? 'Abrir la vitrina' :
                                                    'Vitrina con cerrojo eléctrico'),
      hacer: vitrina
    },
    {
      id: 'reloj',
      cuarto: 'biblioteca',
      p: A('reloj').p,
      alto: 0,
      r: 1.6,
      texto: () =>
          (H.has('placa_1')                                          ? null :
               J.lleva('manecillas') && !H.has('manecillas_puestas') ? 'Poner las manecillas' :
                                                                       'El reloj'),
      hacer: () => acertijos.reloj()
    },
    {
      id: 'casa',
      cuarto: 'nina',
      p: A('casa_munecas').p,
      alto: 0.3,
      r: 1.6,
      texto: () =>
          (H.has('placa_2')          ? null :
               H.has('casa_abierta') ? 'Tomar la placa' :
                                       'Abrir la casa de muñecas'),
      hacer: () => {
        if (!H.has('casa_abierta')) {
          suena('casita', {pos: A('casa_munecas').p});
          J.hecho('casa_abierta');
          ui.subtitulo('Es esta casa. En el sótano hay una camita.', 4, 'nora');
        } else {
          J.dar('placa_2');
          J.hecho('placa_2');
          J.despues(1.2, () => suena('nana', {pos: V(-13.4, 5.4, 4.3)}));
        }
      }
    },
    {
      id: 'retratos',
      cuarto: 'adela',
      p: V(-6.5, 5.6, -0.58),
      alto: 0,
      r: 1.7,
      texto: () => (H.has('caja_abierta') ? null : 'Los cuatro retratos'),
      hacer: () => acertijos.retratos()
    },
    {
      id: 'caja',
      cuarto: 'adela',
      p: A('caja_fuerte').p,
      alto: 0.2,
      r: 1.6,
      texto: () => (H.has('placa_3') || !H.has('caja_abierta') ? null : 'Vaciar la caja fuerte'),
      hacer: () => {
        J.dar('placa_3');
        J.dar('llave_estudio');
        J.hecho('placa_3');
      }
    },
    {
      id: 'gran_camara',
      cuarto: 'estudio',
      p: A('camara_estudio').p,
      alto: 1.2,
      r: 1.5,
      texto: () => (H.has('papel') ? null : 'La cámara grande'),
      hacer: granCamara
    },
    {
      id: 'cubetas',
      cuarto: 'oscuro',
      p: A('cubetas').p,
      alto: 1,
      r: 1.25,
      texto: () =>
          (H.has('revelado')    ? null :
               J.lleva('papel') ? 'Revelar el papel' :
                                  'Las tres cubetas'),
      hacer: () => acertijos.cubetas()
    },
    ...[0, 1].map((i) => ({
                    id: `valvula_${i}`,
                    cuarto: 'laboratorio',
                    p: A(`frente_valvula_${i}`).p,
                    alto: 1.1,
                    r: 1.2,
                    mantener: 2.6,
                    texto: () => (H.has(`valvula_${i}`) ? null : 'Mantén para girar la válvula'),
                    girando: (k) => {
                      util.todo[`volante_${i}`].vuelta = k * 9;
                    },
                    hacer: () => valvula(i)
                  })),
    {
      id: 'mano',
      cuarto: 'laboratorio',
      p: A('placa_mano').p,
      alto: 0,
      r: 1.4,
      texto: () => (H.has('camara_abierta') ? null : 'Poner la mano'),
      hacer: () => {
        if (!H.has('valvula_0') || !H.has('valvula_1')) {
          ui.subtitulo('El vidrio está seco. Las dos válvulas tienen que estar abiertas.', 3.4, 'nora');
          suena('traba');
        } else {
          guiones.mano();
        }
      }
    },
    {
      id: 'palanca',
      cuarto: 'camara',
      p: A('frente_postigos').p,
      alto: 1,
      r: 1.1,
      texto: () =>
          (H.has('final') || !H.has('dentro') ? null :
               H.has('carta_leida')           ? 'Abrir los postigos' :
                                                'Una palanca'),
      hacer: () => {
        if (!H.has('carta_leida')) {
          ui.subtitulo('Mueve los postigos del techo. Antes quiero saber qué dice esa carta.', 3.8, 'nora');
        } else {
          J.confirma('Abrir los postigos', 'El sol va a velar el negativo.', () => guiones.finLuz());
        }
      }
    },
    {
      id: 'eleanor',
      cuarto: 'camara',
      p: V(0.9, -3.2, -0.1),
      alto: 1,
      r: 1.1,
      texto: () =>
          (H.has('final') || !H.has('dentro') ? null :
               H.has('carta_leida')           ? 'Llevarse la placa' :
                                                'La mujer dormida'),
      hacer: () => {
        if (!H.has('carta_leida')) {
          ui.subtitulo('Tiene mi cara. Respira una vez por hora.', 3.8, 'nora');
        } else {
          J.confirma('Llevarse la placa', 'Ella seguirá dormida.', () => guiones.finFijador());
        }
      }
    },
    ...['arcon', 'arcon2'].map((n) => ({
                                 id: n,
                                 cuarto: n === 'arcon' ? 'porteria' : 'adela',
                                 p: A(n).p,
                                 alto: 0.6,
                                 r: 1.1,
                                 texto: () => 'Abrir el baúl',
                                 hacer: baul
                               })),
    ...['guardar_porteria', 'guardar_adela'].map((n) => ({
                                                   id: n,
                                                   cuarto: n === 'guardar_porteria' ? 'porteria' : 'adela',
                                                   p: A(n).p,
                                                   alto: 0.2,
                                                   r: 1.5,
                                                   texto: () => 'Guardar en la prensa de contacto',
                                                   hacer: () => {
                                                     suena('prensa');
                                                     guardar(true);
                                                   }
                                                 })),
  ];
  function puntosPuerta() {
    return Object.values(puertas.lista).filter((q) => q.p.b !== undefined).map((q) => ({
                                                                                 id: `puerta_${q.id}`,
                                                                                 puerta: q,
                                                                                 cuarto: q.p.a,
                                                                                 cuarto2: q.p.b,
                                                                                 p: V(q.p.x, q.p.y, q.p.z),
                                                                                 alto: 1.05,
                                                                                 r: 1.35,
                                                                                 flojo: true,
                                                                                 texto: () => {
                                                                                   if (q.meta === 1 || q.abierta > 0.45) {
                                                                                     return null;
                                                                                   }
                                                                                   if (!q.cerrada) {
                                                                                     return 'Abrir';
                                                                                   }
                                                                                   const [, llave, , lado] = CERROJO[q.id] ?? [];
                                                                                   return llave && J.lleva(llave) ?
                                                                                       `Usar: ${
                                                                                           minuscula(COSAS[llave].nombre)}` :
                                                                                       lado && G.aqui === lado ?
                                                                                       'Quitar el pestillo' :
                                                                                       'Abrir';
                                                                                 },
                                                                                 hacer: () => abrirPuerta(q)
                                                                               }));
  }
  // walking up to a door her hand leaves the camera a moment before she arrives: the leaf moves when the fingers are already on it
  function alcanzaPomo() {
    if (je.v < 0.5 || je.apunta > 0.3 || je.manoFija) {
      return;
    }
    const s = Math.sin(je.yaw), c = Math.cos(je.yaw);
    for (const q of Object.values(puertas.lista)) {
      const x = q.p.x - je.pos.x, z = q.p.z - je.pos.z, d = Math.hypot(x, z);
      if (d < 1.15 && q.meta < 1 && q.abierta < 0.2 && q.p.b && Math.abs(q.p.y - je.pos.y) < 1 && x * s + z * c > d * 0.75) {
        tomaPomo(q, 0.14);
      }
    }
  }
  function tomaPomo(q, t) {
    if (je.pomo?.id !== q.id || je.manoPuerta < 0.05) {
      je.pomo = puertas.pomo(q.id, je.pos);
    }
    je.manoT = Math.max(je.manoT ?? 0, t);
    je.puntoPuerta = V(q.p.x, q.p.y + 1.05, q.p.z);
  }
  function abrirPuerta(q, empuje = false) {
    if (q.cerrada) {
      const [h, llave, frase, lado] = CERROJO[q.id] ?? [null, null, 'No abre.'];
      if (llave && J.lleva(llave)) {
        J.gastar(llave);
        suena('llave', {pos: q.centro});
        J.hecho(h);
      } else if (lado && G.aqui === lado) {
        suena('pestillo', {pos: q.centro});
        J.hecho(h);
        ui.subtitulo('Quedó abierta. Es un atajo.', 2.6, 'nora');
        return;
      } else {
        if (empuje) {
          return;
        }
        tomaPomo(q, 0.6);
        suena('puerta_traba', {pos: q.centro});
        ui.subtitulo(
            H.has('dentro') && q.id === 'camara' ? 'No se abre. Del otro lado, alguien apoya la frente en el hierro.' : frase,
            3.2, 'nora');
        J.ruido(je.pos, 3);
        return;
      }
    }
    tomaPomo(q, 0.45);
    if (puertas.abrir(q.id, je.pos, {rapido: je.corre ? 1.5 : 0.85})) {
      suena(je.corre ? 'puerta_golpe' : 'puerta_abre', {pos: q.centro, hierro: /hierro|camara/.test(q.p.estilo ?? '')});
      J.ruido(q.centro, je.corre ? 11 : 4);
    }
  }
  function fusibles() {
    if (!H.has('caja_vista')) {
      J.hecho('caja_vista');
      suena('tapa', {pos: A('caja_fusibles').p});
    }
    let puso = false;
    for (const k of ['a', 'b']) {
      if (J.lleva(`fusible_${k}`)) {
        J.gastar(`fusible_${k}`);
        J.hecho(`fusible_${k}_puesto`);
        suena('metal', {pos: A('caja_fusibles').p});
        puso = true;
      }
    }
    if (H.has('fusible_a_puesto') && H.has('fusible_b_puesto')) {
      J.despues(0.7, () => {
        suena('energia', {pos: A('caja_fusibles').p});
        G.parpadea = 2.2;
        J.hecho('luz');
        J.ruido(A('caja_fusibles').p, 12);
        ui.subtitulo('Luz. Algo se destrabó arriba. Y algo dejó de estar quieto aquí.', 4.2, 'nora');
      });
    } else {
      ui.subtitulo(puso ? 'Falta otro.' : 'Faltan dos fusibles.', 2.8, 'nora');
    }
  }
  function vitrina() {
    if (!H.has('luz')) {
      ui.subtitulo('El cerrojo es eléctrico. Detrás del vidrio brilla una llave.', 3.2, 'nora');
      suena('traba');
      return;
    }
    if (!H.has('vitrina')) {
      suena('casita', {pos: A('vitrina').p});
      J.hecho('vitrina');
      return;
    }
    P.tomados.push('llave_biblioteca');
    util.quitar('llave_b');
    J.dar('llave_biblioteca');
    G.sucio = true;
  }
  function granCamara() {
    const n = [1, 2, 3].filter((k) => J.lleva(`placa_${k}`)).length;
    if (n < 3) {
      ui.subtitulo(
          `Tiene tres ranuras. ${n ? `Llevo ${n === 1 ? 'una placa' : 'dos placas'}.` : 'Las tres están vacías.'}`, 3.2, 'nora');
      suena('traba');
      return;
    }
    for (const k of [1, 2, 3]) {
      J.gastar(`placa_${k}`);
    }
    guiones.toma();
  }
  function valvula(i) {
    J.hecho(`valvula_${i}`);
    suena('vapor', {pos: A(`valvula_${i}`).p});
    J.ruido(A(`valvula_${i}`).p, 34);
    const e = entes.lista[REV];
    if (e.activo && !G.vis.has(e.sala) && nucleo.w.distanciaJugador(e.pos.x, e.pos.y, e.pos.z) > 22) {
      entes.quitar(REV);
      soltarRevelador([-18.6, 0, -4.3, 'bodega']);
      J.ruido(A(`valvula_${i}`).p, 40);
    }
    ui.subtitulo(
        i === 0 && !H.has('valvula_1') ? 'Eso se oyó en toda la casa.' : 'El líquido llega a la puerta. Ahora la mano.', 3.2,
        'nora');
  }
  J.confirma = (t, s, f) => {
    J.abrirPanel();
    const n = ui.crea('nav');
    n.append(ui.boton(t, () => {
      J.cerrarPanel();
      f();
    }, 'fuerte'), ui.boton('Todavía no', () => J.cerrarPanel()));
    ui.abrirHoja([ui.crea('h2', '', t), ui.crea('p', 'cita', s), n], () => J.cerrarPanel());
  };

  // ---------- panels stop the world
  J.abrirPanel = () => {
    if (G.modo !== 'panel') {
      G.volverA = G.modo;
    }
    G.modo = 'panel';
    entrada.soltar();
    entrada.limpiar();
    ui.usar(null);
    sonido.pausa(true);
  };
  J.cerrarPanel = () => {
    ui.cerrar();
    G.modo = G.volverA ?? 'juego';
    entrada.limpiar();
    entrada.capturar();
    sonido.pausa(false);
  };
  const iconos = {};
  function icono(c) {
    const i = document.createElement('img');
    iconos[c] ??= x.retrato(COSAS[c].modelo);
    i.src = iconos[c];
    i.alt = COSAS[c].nombre;
    i.draggable = false;
    return i;
  }
  const datos = () => ({
    cosas: P.cosas,
    fotos: P.fotos,
    docs: P.docs,
    salud: P.salud,
    icono,
    usar: (c) => {
      if (c === 'fijador') {
        curar();
      }
    },
    mapa: () => dibujarMapa({
      casa: mundo.casa,
      vistos: P.vistos,
      aqui: je.pos,
      yaw: je.camYaw,
      meta: objetivo()?.sala,
      puertas: puertas.lista,
      sala: G.aqui
    }),
    objetivo: guia.paso()?.texto,
    carnet: (iconos.nora ??= x.retratoCarnet().toDataURL('image/jpeg', 0.9)),
    cerrar: () => {
      suena('papel');
      J.cerrarPanel();
    }
  });
  function cuaderno(p) {
    J.abrirPanel();
    suena('papel');
    ui.cuaderno(p, datos());
  }
  function baul() {
    suena('baul');
    J.abrirPanel();
    const pasa = (de, a, tope) => (i) => {
      const q = de[i];
      if (!q) {
        return;
      }
      if (meter(a, q.cosa, q.n, tope) === 0) {
        de.splice(i, 1);
      }
    };
    ui.baul({
      cosas: P.cosas,
      baul: P.baul,
      icono,
      meter: pasa(P.cosas, P.baul, 40),
      sacar: pasa(P.baul, P.cosas, HUECOS),
      cerrar: () => J.cerrarPanel()
    });
  }
  function pausa() {
    J.abrirPanel();
    const mando = ui.modo() === 'mando', T = (a, b, t) => [mando ? b : a, t], tiene = H.has('camara') || G.prologo;
    const teclas = [
      T('W A S D', 'Palanca_izquierda', 'Caminar'), T('Ratón', 'Palanca_derecha', 'Mirar'), T('Shift', 'B', 'Correr'),
      ...(tiene ? [T('Clic_izquierdo', 'RT', 'Disparar el flash'), T('Clic_derecho', 'LT', 'Apuntar la cámara')] : []),
      ...(G.prologo ? [] : [T('E', 'A', 'Usar, abrir, leer')]), ...(!G.prologo && J.cuantos('rollo') ? [T('R', 'X', 'Cambiar el rollo')] : []),
      ...(G.prologo ? [] : [T('Tab', 'Y', 'Fotos, cosas y mapa')])
    ];
    const yo = () => ui.pausa({
      objetivo: G.prologo ? G.prologo.texto : guia.paso()?.texto,
      teclas,
      seguir: () => J.cerrarPanel(),
      opciones: () => ui.opciones(x.cambia, yo, Object.keys(x.leerFinales()).length > 0),
      controles: () => ui.controles(yo),
      guardado: () => {
        ui.cerrar();
        cargar(leerPartida());
      },
      titulo: () => {
        ui.cerrar();
        titulo();
      }
    });
    yo();
  }
  function curar() {
    if (P.salud >= 1) {
      ui.aviso('No hace falta');
      return;
    }
    if (J.gastar('fijador')) {
      P.salud = Math.min(1, P.salud + (facil() ? 0.7 : 0.5));
      suena('bebe');
      ui.aviso('<small>Fijador</small>El temblor se calma');
      if (!H.has('v_fijador')) {
        H.add('v_fijador');
        J.despues(1.5, () => ui.subtitulo('Esto quema a cualquiera. A mí me calma.', 3.6, 'nora'));
      }
    }
  }

  // ---------- seeing a lock from up close
  J.abrirCerca = (o) => {
    G.cerca = o;
    G.modo = 'cerca';
    ui.usar(null);
    ui.visor(0, 1, 0);
    entrada.limpiar();
  };
  J.cerrarCerca = () => {
    const o = G.cerca;
    if (!o) {
      return;
    }
    o.alSalir?.();
    G.saliendo = o;
    G.cerca = null;
    ui.cerca(null);
    for (const q of Object.values(util.todo)) {
      if (q.fija) {
        q.fija = 0;
      }
    }
    if (G.modo === 'cerca') {
      G.modo = 'juego';
    }
    entrada.limpiar();
  };
  const acertijos = crearAcertijos(J);

  // ---------- saving
  function guardar(manual = false) {
    P.hechos = [...H];
    P.pos = [je.pos.x, je.pos.y, je.pos.z, je.camYaw];
    P.sala = G.aqui;
    P.cuando = new Date().toLocaleString('es', {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'});
    const ok = guardarPartida(P);
    if (manual) {
      ui.aviso(ok ? '<small>Copia de contacto</small>Partida guardada' : 'Este navegador no deja guardar');
    }
    return ok;
  }
  const auto = () => {
    if (G.modo === 'juego' && G.persigue < 0.1 && P.salud > 0) {
      guardar();
    } else if (P) {
      J.despues(3, auto);
    }
  };
  J.guardar = guardar;
  function nueva(dificultad) {
    P = {
      v: 1,
      dificultad,
      hechos: [],
      cosas: [],
      baul: [],
      cuadros: ROLLO,
      salud: 1,
      fotos: [],
      docs: ['foto_carta'],
      vistos: [],
      tiempo: 0,
      disparos: 0,
      devueltos: [],
      adelas: [],
      tomados: [],
      muertes: 0,
      pos: null,
      sala: 'vestibulo'
    };
    H.clear();
    limpiar();
    ui.cerrar();
    ui.visible(true);
    guiones.prologo();
  }
  function limpiar() {
    G.tareas.length = 0;
    G.alba = 0;
    G.oculta = false;
    if (G.cerca) {
      ui.cerca(null);
    }
    x.cine.cortar();
    guiones.recoger();
    G.salaCine = null;
    G.mundoVivo = false;
    je.manoFija = false;
    je.manoPuerta = 0;
    foto.estado.faro = null;
    for (const p of U.uPunto.value) {
      p.w = 0;
    }
    nora.grupo.visible = true;
    for (const m of nora.mallas) {
      m.material.uniforms.uExtra.value.set(0, 0, 0, 0);
      m.material.uniforms.uQuema.value = 0;
      m.material.uniforms.uBrillo.value.setScalar(0);
    }
    G.prologo = null;
    G.luna = 1;
    G.corte = false;
    G.vNegro = 1.2;
    G.luzCine = 0;
    mundo.cuartos.pasillo.fuego = 1;
    G.cerca = null;
    G.saliendo = null;
    G.persigue = 0;
    G.obj = null;
    G.invul = 0;
    G.recarga = 0;
    G.sosten = null;
    G.blanco = 0;
    G.metaBlanco = 0;
    G.silencio = 0;
    G.tObjetivo = 0;
    G.nPista = 0;
    G.sala = null;
    for (const e of entes.lista) {
      if (e) {
        entes.quitar(e.i);
      }
    }
    adela.quitar();
    for (const q of Object.values(puertas.lista)) {
      q.abierta = q.meta = 0;
      q.traba = false;
      nucleo.puerta(q.id, 0, q.cerrada);
    }
    puertas.refrescar();
    ui.dolor(0);
    ui.subtitulo('');
    ui.usar(null);
    ui.objetivo(null);
    guia.olvida();
    ui.marca(null);
    foto.estado.t = 99;
    foto.avanzar(0.001);
    je.golpe = 0;
    je.oculta = false;
    je.mirar = null;
    sonido.pausa(false);
    mundo.especial = null;
  }
  function cargar(p) {
    if (!p) {
      titulo();
      return;
    }
    P = p;
    H.clear();
    p.hechos.forEach((h) => H.add(h));
    limpiar();
    ui.cerrar();
    ui.visible(true);
    foto.estado.cuadros = P.cuadros;
    P.salud = Math.max(0.5, P.salud);
    const q = p.pos ?? [0, 0, 5.4, PI];
    jugador.colocar(q[0], q[1], q[2], q[3]);
    G.aqui = mundo.donde(je.pos, p.sala);
    aplicar(null);
    G.sucio = true;
    G.modo = 'juego';
    G.negro = 1;
    G.metaNegro = 0;
    G.obj = objetivo()?.hasta;
    entrada.limpiar();
    entrada.capturar();
    J.despues(1, () => {
      const o = objetivo();
      if (o) {
        ui.objetivo(o.texto, 7);
      }
    });
  }
  J.empezarEn = (pos, yaw, sala) => {
    foto.estado.cuadros = P.cuadros;
    jugador.colocar(...pos, yaw);
    G.aqui = sala;
    aplicar(null);
    G.sucio = true;
    G.modo = 'juego';
    G.obj = objetivo()?.hasta;
    entrada.limpiar();
  };
  function morir() {
    G.modo = 'muerte';
    P.muertes++;
    G.metaBlanco = 1;
    G.vBlanco = 0.8;
    suena('muerte');
    entrada.soltar();
    const p = leerPartida();
    if (p) {
      p.muertes = P.muertes;
      p.anunciado = P.anunciado;
      guardarPartida(p);
    }
    // under the white, the house takes its picture of her
    const sala = G.aqui, donde = [je.pos.x, je.pos.y, je.pos.z], yaw = je.yaw;
    J.despues(1.55, () => {
      if (!p) {
        return;
      }
      const c = x.retratoCaida(sala, donde, yaw, Math.min(P.muertes, MARCOS)), q = document.createElement('canvas');
      q.width = 360;
      q.height = 270;
      q.getContext('2d').drawImage(c, 0, 0, 360, 270);
      p.caidas = [...(p.caidas ?? []), {src: q.toDataURL('image/jpeg', 0.72), sala}].slice(-MARCOS);
      guardarPartida(p);
    });
    J.despues(1.9, () => ui.muerte(FRASES_MUERTE[P.muertes % 3], {
      foto: p?.caidas?.at(-1)?.src,
      pie: `Nora. ${mundo.casa.CUARTOS[sala]?.nombre ?? 'La casa'}.`,
      causa: G.causa,
      otra: () => {
        ui.cerrar();
        const q = leerPartida();
        cargar(q);
      },
      titulo: () => {
        ui.cerrar();
        titulo();
      }
    }));
  }

  // ---------- blows
  function golpear(e, agarra) {
    if (G.invul > 0 || G.modo !== 'juego') {
      return;
    }
    G.invul = 2.2;
    const d = (agarra ? 0.5 : 0.3) * (facil() ? 0.55 : 1);
    P.salud -= d;
    // nobody dies of a rule that has only just been told: until the flash has stopped one, a blow hurts and nothing else
    if (H.has('c_velado') && !H.has('a_velado_flash') && e.tipo === VELADO) {
      P.salud = Math.max(P.salud, 0.5);
      guia.insiste();
    }
    G.causa = P.cuadros <= 0 ? (J.cuantos('rollo') ? 'sin_cargar' : 'sin_rollo') : ['velado', 'agnes', 'revelador'][e.tipo];
    const v = V(je.pos.x - e.pos.x, 0, je.pos.z - e.pos.z).normalize();
    je.empuje.copy(v.multiplyScalar(agarra ? 5.5 : 3.4));
    je.golpe = 0.75;
    je.sobresalto = 1;
    je.sacude = 1.6;
    suena(agarra ? 'agarra' : 'golpe', e);
    entrada.vibrar(1, 260);
    G.dolor = 1;
    nucleo.w.destello(e.i, agarra ? 4.5 : 2.4);
    if (P.salud <= 0.001) {
      morir();
      return;
    }
    if (P.salud < 0.45 && J.lleva('fijador') && !H.has('c_fijador')) {
      H.add('c_fijador');
      J.despues(1.6, () => guia.pide('curar'));
    }
  }
  const manos = {golpear};

  // ---------- the shot: what it freezes, what it finds
  const w = V(), w2 = V(), dir = V();
  const enCuadro = (p, camara, margen = 0.92) => {
    w2.copy(p).project(camara);
    return w2.z < 1 && Math.abs(w2.x) < margen && Math.abs(w2.y) < margen;
  }, ve = (a, b) => nucleo.w.visible(a.x, a.y, a.z, lerp(a.x, b.x, 0.94), b.y, lerp(a.z, b.z, 0.94));
  function encuadre() {
    let m = 0;
    if (je.apunta < 0.5) {
      return 0;
    }
    const o = w.copy(cam.position);  // framed is what the player sees inside the marks
    jugador.frente(dir);
    for (const e of entes.activos()) {
      if (e.tipo === SUBEXPUESTA && foto.estado.ciega < 0.2 && e.estado !== ESTADO.CONGELADO) {
        continue;
      }
      const dx = e.pos.x - o.x, dy = e.pos.y + 1.35 - o.y, dz = e.pos.z - o.z, l = Math.hypot(dx, dy, dz);
      if (l > 6.5) {
        continue;
      }
      const c = (dx * dir.x + dy * dir.y + dz * dir.z) / l, k = clamp((c - 0.955) / 0.036, 0, 1) * clamp((6.5 - l) / 1.6, 0, 1);
      if (k > m && ve(o, {x: e.pos.x, y: e.pos.y + 1.4, z: e.pos.z})) {
        m = k;
      }
    }
    return m;
  }
  // the dream taught that a click is a flash: awake, the empty hands have to be explained
  function manosVacias() {
    if (G.t < (G.sinCamara ?? 0)) {
      return;
    }
    G.sinCamara = G.t + 6;
    suena('roza');
    ui.subtitulo('Vine sin cámara. En la portería hay luz: quizá quede una.', 3.6, 'nora');
    ui.objetivo(J.objetivo()?.texto, 6);
  }
  // the first one that is stopped is worth a word: that is the whole game
  function aprendio(tipo) {
    const k = tipo === SUBEXPUESTA ? 'a_agnes_flash' : 'a_velado_flash';
    if (H.has(k)) {
      return;
    }
    H.add(k);
    if (tipo !== SUBEXPUESTA) {
      ui.aviso('<small>Bien hecho</small>Lo detuviste con el flash', 3.4);
      J.despues(0.9, () => guia.pide('devolver'));
    }
  }
  function disparar() {
    if (!H.has('camara') && G.modo === 'juego' && !G.prologo) {
      manosVacias();
      return;
    }
    if (foto.estado.carga < 1 || G.recarga > 0) {
      return;
    }
    if (P.cuadros <= 0) {
      suena('vacio');
      G.ocioso = 0;
      if (J.cuantos('rollo')) {
        guia.pide('rollo');
      } else {
        ui.aviso('Sin fotos: busca un rollo');
      }
      foto.estado.carga = 0.6;
      return;
    }
    if (!G.prologo) {
      P.cuadros--;
      P.disparos++;
    }
    foto.estado.cuadros = P.cuadros;
    foto.disparar({claro: mundo.cuartos[G.aqui]?.ficha.claro});
    je.pulsa = 1;
    G.fotoPendiente = {encuadre: G.encuadre, apuntado: je.apunta > 0.6};
    suena('flash');
    entrada.vibrar(0.5, 90);
    je.retro = 1;
    J.ruido(je.pos, 6);
    const o = foto.estado.pos;
    jugador.frente(dir);
    for (const e of entes.activos()) {
      w.set(e.pos.x - o.x, e.pos.y + 1.3 - o.y, e.pos.z - o.z);
      const l = w.length(), c = w.dot(dir) / l;
      if (l > 11 || c < 0.80 || !ve(o, {x: e.pos.x, y: e.pos.y + 1.4, z: e.pos.z})) {
        continue;
      }
      const base = [5, 4.2, 5.5][e.tipo] * (facil() ? 1.3 : 1),
            s = base * (1 - 0.45 * l / 11) * (je.apunta > 0.6 ? 1 : 0.62) *
          (e.tipo === REVELADOR ? Math.max(0.5, 1 - 0.12 * (e.golpes++)) : 1);
      if (e.tipo === REVELADOR) {
        J.despues(20, () => {
          e.golpes = Math.max(0, e.golpes - 1);
        });
      }
      suena(e.tipo === REVELADOR ? 'rev_flash' : 'velado_flash', e);
      if (e.tipo !== REVELADOR) {
        aprendio(e.tipo);
      }
      if (e.tipo !== REVELADOR && G.encuadre > 0.55 && l < 6.5) {
        e.golpes++;
        if (e.golpes >= (facil() ? 1 : 2)) {
          entes.devolver(e.i);
          const g = GENTE.find((q) => q.i === e.i);
          P.devueltos.push(g.id);
          J.despues(1.9, () => {
            suena('papel_cae', e);
            ui.subtitulo('Volvió al papel.', 2.6, 'nora');
            ui.aviso(`<small>Devuelto, ${P.devueltos.length} de 6</small>${g.nombre}`, 4);
          });
          continue;
        }
        ui.aviso('Bien encuadrado. <b>Otra más.</b>', 2.4);
      }
      nucleo.w.destello(e.i, s);
    }
  }
  // the print is taken with the lamp still burning; afterwards it is read
  function retratar() {
    G.fotoPendiente = null;
    const lienzo = foto.retratar(1.0), pies = [];
    if (!lienzo) {
      return;
    }
    if (G.prologo) {
      lienzo.lista.catch((e) => console.warn('La foto no salió:', e.message));
    }
    for (const m of MARCAS) {
      if (m.cuarto === G.aqui && enCuadro(w.set(...m.p), foto.cam) &&
          w.set(...m.p).distanceTo(foto.cam.position) < (m.lejos ?? 6.5)) {
        if (!H.has(m.bandera)) {
          pies.push(m.pie);
          J.hecho(m.bandera);
        }
      }
    }
    if (adela.estado.visible && adela.estado.solo === 'foto' && adela.estado.sala === G.aqui &&
        enCuadro(w.copy(adela.estado.pos).add(V(0, 1.2, 0)), foto.cam, 1)) {
      const a = ADELAS.find((q) => q.id === adela.estado.id);
      if (a && !P.adelas.includes(a.id)) {
        P.adelas.push(a.id);
        pies.unshift(a.pie);
        suena('presencia', {pos: adela.estado.pos});
      }
    }
    if (G.prologo) {
      return;
    }
    const pie = pies.join(' ');
    ui.copia(lienzo, pie);
    suena('copia');
    const dueno = P, donde = mundo.casa.CUARTOS[G.aqui].nombre;
    lienzo.lista
        .then(() => {
          const c = document.createElement('canvas');
          c.width = 320;
          c.height = 240;
          c.getContext('2d').drawImage(lienzo, 0, 0, 320, 240);
          dueno.fotos.push({src: c.toDataURL('image/jpeg', 0.62), pie, donde});
          while (dueno.fotos.length > 24) {
            const k = dueno.fotos.findIndex((q) => !q.pie);
            dueno.fotos.splice(k < 0 ? 0 : k, 1);
          }
        })
        .catch((e) => console.warn('La foto no se pudo guardar:', e.message));
    if (pie && !H.has('c_album')) {
      H.add('c_album');
      J.despues(4.6, () => guia.pide('album'));
    }
    G.alFoto?.(pies);
  }
  function recargar() {
    if (G.recarga > 0 || P.cuadros >= ROLLO || !H.has('camara')) {
      return;
    }
    if (!J.gastar('rollo')) {
      if (P.cuadros === 0) {
        ui.aviso('No quedan rollos');
        suena('vacio');
      }
      return;
    }
    G.recarga = 1.5;
    suena('rollo');
    J.ruido(je.pos, 4);
  }

  // ---------- rooms: first visit, safety, Adela's places
  function entrar(id) {
    if (!P.vistos.includes(id)) {
      P.vistos.push(id);
      if (G.modo === 'juego') {
        ui.aviso(mundo.casa.CUARTOS[id].nombre, 2.6);
      }
    }
    sonido.sala(id);
    const a = ADELAS.find((q) => q.cuarto === id && !H.has(q.hasta) && H.has('camara'));
    if (a) {
      adela.poner(V(...a.p), V(...a.mira), id);
      adela.estado.id = a.id;
    } else if (adela.estado.solo === 'foto') {
      adela.quitar();
    }
    if (SEGUROS.includes(id) && H.has('casillero')) {
      if (P.cuadros + J.cuantos('rollo') * ROLLO < 4) {
        P.cuadros = 4;
        J.despues(0.8, () => ui.subtitulo('En el cajón quedaban cuatro fotos.', 3, 'nora'));
      }
      J.despues(0.5, auto);
    }
    guiones.alEntrar(id);
  }

  // ---------- one step of the world
  const luzEn = () => {
    const s = nora.uSH.value, c = mundo.cuartos[G.aqui].uCapas.value;
    const q = mundo.estado.queda ?? [1, 1, 1];  // how well they see her does not change with how dark the house is drawn
    return (s[0].y * c.x / q[0] + s[4].y * c.y / q[1] + s[8].y * c.z / q[2]) * 0.08;
  };
  je.pisada = (p, v) => {
    const corre = v > 2.2, piso = PISO[G.aqui] ?? 'madera';
    suena(`paso_${piso}`, {vol: corre ? 1 : je.apunta > 0.5 ? 0.35 : 0.6, corre});
    if (G.modo === 'juego') {
      J.ruido(je.pos, corre ? 9.5 : je.apunta > 0.5 ? 0.9 : 2.3);
    }
  };
  let sobra = 0;
  function mundoPaso(dt, ent) {
    const puede = G.modo === 'juego' && G.recarga <= 0.6;
    jugador.paso(dt, ent, puede && !G.quieta);
    const g = nucleo.jugador;
    g[0] = je.pos.x;
    g[1] = je.pos.y;
    g[2] = je.pos.z;
    g[3] = je.yaw;
    g[4] = clamp(G.luzNora ?? 0.2, 0, 1);
    g[6] = je.v;
    g[7] = 0;
    g[8] = foto.estado.t < 0.8 ? 1 : 0;
    g[11] = SEGUROS.includes(G.aqui) || G.modo !== 'juego' ? 1 : 0;
    nucleo.w.paso(facil() ? dt * 0.86 : dt);
    entes.avanzar(dt, manos);
    puertas.avanzar(
        dt, [je.pos, ...entes.activos().filter((e) => e.estado !== ESTADO.CONGELADO).map((e) => e.pos)],
        (k, q) => suena(
            k === 'golpe' ? 'puerta_cierra' : 'puerta_vuelve', {pos: q.centro, hierro: /hierro|camara/.test(q.p.estilo ?? '')}));
    if (puede && je.contra > 0.10) {  // before the walk gives up, at 0.12, and the count starts again
      const q = Object.values(puertas.lista)
                    .find(
                        (o) => o.meta < 1 && o.abierta < 0.45 && Math.abs(o.p.y - je.pos.y) < 1 &&
                            Math.hypot(o.p.x - je.pos.x, o.p.z - je.pos.z) < 0.95);
      if (q && !q.cerrada) {
        je.contra = 0;
        abrirPuerta(q, true);
      }
    }
  }
  function tareas(dt) {
    for (const q of G.tareas) {
      q.t -= dt;
    }
    const ya = G.tareas.filter((q) => q.t <= 0);
    if (ya.length) {
      G.tareas = G.tareas.filter((q) => q.t > 0);
      ya.forEach((q) => q.f());
    }
  }
  function buscarPunto() {
    if (G.sucio) {
      G.sucio = false;
      G.puntos = [
        ...fijos, ...puntosPuerta(),
        ...SUELTOS.filter((s) => !P.tomados.includes(s.id))
            .map((s) => ({
                   id: s.id,
                   cuarto: s.cuarto,
                   p: A(s.ancla).p,
                   alto: 0.05,
                   r: 1.45,
                   texto: () => `Tomar: ${minuscula(COSAS[s.cosa].nombre)}`,
                   hacer: () => {
                     if (!J.dar(s.cosa)) {
                       ui.aviso('No cabe nada más. Hay baúles en la portería y con Adela');
                       suena('traba');
                       return;
                     }
                     P.tomados.push(s.id);
                     util.quitar(s.id);
                     G.sucio = true;
                   }
                 }))
      ];
    }
    let m = null, md = 1e9;
    const s = Math.sin(je.camYaw), c = Math.cos(je.camYaw);
    for (const q of G.puntos) {
      if (q.cuarto !== G.aqui && q.cuarto2 !== G.aqui) {
        continue;
      }
      const dx = q.p.x - je.pos.x, dz = q.p.z - je.pos.z, d = Math.hypot(dx, dz);
      if (d > q.r || Math.abs(q.p.y - je.pos.y - 0.6) > 1.9) {
        continue;
      }
      const k = d > 0.45 ? (dx * s + dz * c) / d : 1;
      if (k < 0.25) {
        continue;
      }
      const t = q.texto();
      if (!t) {
        continue;
      }
      w.copy(q.p).project(cam);
      const v = (w.z < 1 ? Math.min(1.6, Math.hypot(w.x * 1.3, w.y * 0.6)) : 1.6) + d * 0.35 + (q.flojo ? 0.3 : 0);
      if (v < md) {
        md = v;
        m = {q, t};
      }
    }
    return m;
  }
  function jugando(dt) {
    P.tiempo += dt;
    G.tObjetivo += dt;
    G.invul = Math.max(0, G.invul - dt);
    const m = G.recarga > 0 || G.quieta || G.prologo ? null : buscarPunto();  // nothing can be touched in a dream
    G.mejor = m;
    je.interes = G.acecha ?? m?.q.p ?? null;
    alcanzaPomo();
    ui.usar(m?.t ?? null);
    if (m?.q.mantener) {
      const pide = entrada.teclas.has('KeyE') || entrada.estado.mando?.buttons[0]?.pressed;
      if (G.gira !== m.q.id) {
        G.gira = m.q.id;
        G.kGira = 0;
      }
      if (pide) {
        if (!G.kGira) {
          suena('valvula', {pos: m.q.p});
        }
        G.kGira += dt / m.q.mantener;
        ui.cargaUso(G.kGira);
        m.q.girando(G.kGira);
        if (G.kGira >= 1) {
          ui.cargaUso(0);
          G.gira = null;
          m.q.hacer();
        }
      } else if (G.kGira > 0) {
        G.kGira = Math.max(0, G.kGira - dt * 0.6);
        ui.cargaUso(G.kGira);
        m.q.girando(G.kGira);
      }
      entrada.golpe('usar');
    } else {
      if (G.kGira) {
        G.kGira = 0;
        ui.cargaUso(0);
      }
      if (entrada.golpe('usar') && m) {
        m.q.hacer();
        return;
      }
    }
    if (entrada.golpe('disparar')) {
      disparar();
    }
    if (entrada.estado.apunta && !H.has('camara') && !G.prologo) {
      manosVacias();
    }
    if (entrada.golpe('rollo')) {
      recargar();
    }
    if (entrada.golpe('inventario')) {
      cuaderno('cosas');
      return;
    }
    if (entrada.golpe('fotos')) {
      cuaderno('fotos');
      return;
    }
    if (entrada.golpe('mapa')) {
      cuaderno('mapa');
      return;
    }
    if (entrada.golpe('pausa')) {
      pausa();
      return;
    }
    if (G.recarga > 0) {
      G.recarga -= dt;
      if (G.recarga <= 0) {
        P.cuadros = foto.estado.cuadros = ROLLO;
        suena('rollo_listo');
      }
    }
    if (P.cuadros === 0 && J.cuantos('rollo') && !G.recarga && foto.estado.carga >= 1 && !G.avisoRollo) {
      G.avisoRollo = true;
      guia.pide('rollo');
    }
    if (P.cuadros > 0) {
      G.avisoRollo = false;
    }
    {  // lost for a while: first a vague thought, then a plain one, and never while something is hunting her
      const o = objetivo(), pi = o && PISTAS[o.hasta], n = G.nPista ?? 0, cuando = (facil() ? [70, 140] : [150, 300])[n];
      if (pi && cuando && !G.prologo && G.tObjetivo > cuando && G.persigue < 0.2 && G.recarga <= 0) {
        G.nPista = n + 1;
        ui.subtitulo(pi[n], 5.5, 'nora');
        ui.objetivo(o.texto, 8);
      }
    }
    // spare rolls mean nothing before there is a camera, and in the dream there are none to talk about
    ui.pelicula(P.cuadros, G.prologo ? null : J.cuantos('rollo'), ROLLO, je.tieneCamara && (ajustes.ayudas !== false || je.apunta > 0.2 || P.cuadros < 3));
    ui.sinPelicula(!je.tieneCamara);
  }

  const guia = crearGuia(J, {jugador, cam});
  J.guia = guia;
  const guiones = crearGuiones(J);
  function titulo() {
    P = null;
    H.clear();
    limpiar();
    guiones.fondoTitulo();
    G.modo = 'titulo';
    G.negro = 1;
    G.metaNegro = 0;
    ui.visible(false);
    entrada.soltar();
    sonido.musica('titulo');
    menuTitulo();
  }
  function menuTitulo() {
    const p = leerPartida();
    ui.titulo({
      hay: p ? `${mundo.casa.CUARTOS[p.sala]?.nombre ?? 'Prólogo'} · ${minutos(p.tiempo)}` : '',
      continuar: () => {
        ui.visible(true);
        ui.cerrar();
        cargar(p);
      },
      jugar: () => ui.dificultad(
          (d) => {
            ui.visible(true);
            borrarPartida();
            nueva(d);
          },
          menuTitulo, !Object.keys(x.leerFinales()).length && !p),
      finales: x.leerFinales(),
      opciones: () => ui.opciones(x.cambia, menuTitulo, Object.keys(x.leerFinales()).length > 0),
      controles: () => ui.controles(menuTitulo),
      creditos: () => ui.creditos(menuTitulo)
    });
  }
  J.titulo = titulo;
  J.curar = curar;
  J.cargar = cargar;
  J.nueva = nueva;
  J.disparar = disparar;
  J.aplicar = aplicar;
  J.guiones = guiones;
  J.acertijos = acertijos;
  J.pausa = pausa;
  J.cuaderno = cuaderno;
  J.recargar = recargar;
  J.leer = leer;
  J.entrar = entrar;

  // called when the page loses the mouse or the focus
  J.soltado = () => {
    if (G.modo === 'juego' && !entrada.estado.libre) {
      pausa();
    }
  };
  const ojosDe = V();
  function avanzar(dt) {
    G.t += dt;
    const ent = entrada.leer(dt), golpe = (n) => entrada.golpe(n);
    tareas(dt);
    ui.avanzar(dt);
    guia.avanzar(dt);
    if (ui.e.panel) {
      ui.mandos(golpe, entrada.estado.mando ? {x: ent.x, y: ent.y} : null);
      entrada.tomarMira();
    }
    const vivo = ['juego', 'cine', 'cerca', 'muerte', 'titulo'].includes(G.modo),
          corre = G.modo === 'juego' || (G.modo === 'cine' && G.mundoVivo);
    if (corre) {
      sobra = Math.min(0.12, sobra + dt);
      while (sobra >= 1 / 60) {
        mundoPaso(1 / 60, ent);
        sobra -= 1 / 60;
      }
    } else if (vivo) {
      puertas.avanzar(dt, [], null);
    }
    if (G.modo === 'juego') {
      jugando(dt);
      if (G.modo === 'juego') {
        guiones.avanzar(dt);
      }
    } else if (G.modo === 'cine') {
      cine.avanzar(dt, entrada.teclas.has('Space') || entrada.estado.mando?.buttons[1]?.pressed);
      entrada.limpiar();
    } else if (G.modo === 'cerca') {
      const o = G.cerca;
      if (golpe('izquierda') || golpe('k_izq')) {
        o.lado(-1);
      }
      if (golpe('derecha') || golpe('k_der')) {
        o.lado(1);
      }
      if (golpe('arriba') || golpe('k_arr')) {
        o.sube?.(1);
      }
      if (golpe('abajo') || golpe('k_aba')) {
        o.sube?.(-1);
      }
      if (golpe('usar') || golpe('aceptar')) {
        o.usar();
      } else if (golpe('atras') || golpe('pausa')) {
        suena('clic');
        J.cerrarCerca();
      }
      entrada.tomarMira();
    }
    if (G.modo !== 'panel') {
      G.sosten?.(dt);
      jugador.pintar(dt, corre ? sobra * 60 : 1);
      if (G.modo === 'juego' || G.modo === 'cerca') {
        jugador.camara(cam, dt, G.modo === 'juego' ? entrada.tomarMira() : null);
      }
    }
    cine.ojo();
    if (G.modo === 'titulo') {
      guiones.ojoTitulo(cam, dt);
      entrada.tomarMira();
    }
    ojoCerca(dt);
    // where we are decides what is drawn
    const ref = G.modo === 'cine' && G.salaCine ? G.salaCine : null;
    if (ref) {
      G.aqui = ref;
    } else if (G.modo !== 'titulo') {
      G.aqui = mundo.donde(je.vista, G.aqui);
    }
    if (G.aqui !== G.sala && (G.modo === 'juego' || G.modo === 'cine') && P) {
      G.sala = G.aqui;
      if (!G.salaCine) {
        entrar(G.aqui);
      }
    }
    {
      const t = TONOS[mundo.especial ? 'base' : G.aqui] ?? TONOS.base, k = 1 - Math.exp(-1.8 * dt), q = imagen.ajuste;
      ['uLift', 'uGana', 'uGama'].forEach((n, i) => {
        const v = q[n].value;
        v.set(lerp(v.x, t[i * 3], k), lerp(v.y, t[i * 3 + 1], k), lerp(v.z, t[i * 3 + 2], k));
      });
    }
    G.vis = mundo.especial ? new Set(mundo.especial) : puertas.visibles(G.aqui);
    mundo.mostrar(G.vis);
    puertas.pintar(G.aqui, G.vis);
    // storm: far away, slow, and sometimes useful
    G.tRayo -= dt;
    if (G.tRayo <= 0) {
      G.tRayo = 22 + Math.random() * 34;
      G.rayoT = 0;
      J.despues(1.4 + Math.random() * 2.5, () => suena('trueno'));
    }
    G.rayoT = (G.rayoT ?? 9) + dt;
    G.rayo = G.rayoT < 1.2 ? Math.exp(-G.rayoT * 5) * (Math.sin(G.rayoT * 41) > -0.2 ? 1 : 0.25) : 0;
    const luz = H.has('luz') && !H.has('apagon');
    if (G.parpadea > 0) {
      G.parpadea -= dt;
      mundo.estado.luz = luz ? (Math.sin(G.t * 37) * Math.sin(G.t * 23) > -0.1 ? 1 - G.parpadea * 0.3 : 0.08) :
                               Math.max(0, Math.sin(G.t * 31)) * G.parpadea * 0.4;
    } else {
      mundo.estado.luz = luz ? 1 : G.luzCine ?? 0;
    }
    {  // the lamp of the porter's lodge spills through the gap until somebody goes in
      const p = U.uPunto.value[2], hay = H.has('llegada') && !H.has('camara') && G.modo !== 'titulo' && G.aqui === 'vestibulo';
      // it comes out through the gap, on the side of the handle; from close by the lodge itself is already seen
      const cerca = clamp((Math.hypot(je.pos.x - 6.15, je.pos.z - 4.6) - 0.7) / 1.8, 0, 1);
      p.set(5.86, 1.25, 5.02, hay ? 5.4 : 0);
      U.uPuntoC.value[2].set(1.0, 0.60, 0.27).multiplyScalar((0.25 + 0.75 * cerca) * 1.5 + 0.12 * Math.sin(G.t * 7.3) * Math.sin(G.t * 3.1));
    }
    if (G.prologo) {
      // Before the first flash one has to know where one stands: what the snow outside gives back, only around her.
      // Two lamps with a short reach instead of a general lift, which would lay a grey veil over the blacks
      const [, a, b] = U.uPunto.value, [, ca, cb] = U.uPuntoC.value;
      a.set(je.pos.x - 1.9, 1.75, je.pos.z, 6.0);
      b.set(je.pos.x + 0.6, 2.3, je.pos.z + 0.3, 3.4);
      ca.set(0.42, 0.62, 1.0).multiplyScalar(0.17);
      cb.set(0.42, 0.62, 1.0).multiplyScalar(0.17);
      // and the way: a lamp behind the last door, left ajar. It breathes like a flame, nothing else in the corridor is warm
      const m = G.prologo.luz, k = 1 + 0.06 * Math.sin(G.t * 7.3) * Math.sin(G.t * 3.1);
      U.uPunto.value[0].set(m.x + 0.1, 1.35, m.z - 0.55, 5.6);  // the lamp of the close-ups: there are none in this corridor
      U.uPuntoC.value[0].set(1.0, 0.58, 0.24).multiplyScalar(1.1 * k);
    }
    {  // dark while she walks, half of it in the scenes, and never on what has to be read from close by. The snow of the garden gives light of its own
      const meta = G.aqui === 'jardin' ? 0 : {juego: 1, muerte: 1, cine: 0.5}[G.modo] ?? 0;
      G.oscuro = lerp(G.oscuro ?? meta, meta, 1 - Math.exp(-3.5 * dt));
      mundo.alumbrar(G.t, {rayo: G.rayo, luna: G.luna ?? 1, alba: G.alba ?? 0, oscuro: G.oscuro});
    }
    foto.avanzar(dt);
    if (foto.estado.disparo) {
      G.retratar = true;
    }
    mundo.sonda(G.aqui, {x: je.vista.x, y: je.vista.y + 1.1, z: je.vista.z}, nora.uSH.value);
    for (const m of nora.mallas) {
      const u = m.material.uniforms, q = mundo.cuartos[G.aqui];
      u.uCapas.value.copy(q.uCapas.value);
      u.tCubo.value = q.tCubo.value;
    }
    x.luzAparato?.(mundo.cuartos[G.aqui]);
    G.luzNora = luzEn() + foto.estado.ciega * 0.6;
    entes.pintar(G.modo === 'panel' ? 0 : dt, G.vis, je.pos);
    adela.pintar(dt, G.vis);
    x.dormida.pintar(G.vis);
    util.pintar(dt, G.vis, cam.position, G.modo === 'cine');
    G.encuadre = P && G.modo === 'juego' ? lerp(G.encuadre, encuadre(), 1 - Math.exp(-12 * dt)) : 0;
    if (G.modo === 'juego') {
      ui.visor(je.tieneCamara || G.prologo ? je.apunta : 0, foto.estado.carga, G.encuadre);
    }
    let pers = 0, acecha = null;
    for (const e of entes.activos()) {
      if (e.estado === ESTADO.PERSIGUE || e.estado === ESTADO.ATACA) {
        pers = Math.max(pers, e.tipo === REVELADOR ? 1 : 0.6);
        acecha = ojosDe.copy(e.vista).setY(e.vista.y + 1.55);
      } else if (e.alerta > 0.2) {
        pers = Math.max(pers, 0.25);
      }
    }
    G.acecha = acecha;
    G.persigue = lerp(G.persigue, pers, 1 - Math.exp(-(pers > G.persigue ? 3 : 0.5) * dt));
    je.miedo = G.persigue;
    je.salud = P?.salud ?? 1;
    sonido.avanzar(dt, {G, cam, entes: entes.activos(), nucleo, je, P});
    G.dolor = Math.max(0, (G.dolor ?? 0) - dt * 0.9);
    G.negro += clamp(G.metaNegro - G.negro, -dt * G.vNegro, dt * G.vNegro);
    G.blanco += clamp((G.metaBlanco ?? 0) - G.blanco, -dt * 1.2, dt * (G.vBlanco ?? 1));
    const a = imagen.ajuste;
    a.uNegro.value = G.corte ? 1 : G.negro;
    a.uBlanco.value = G.blanco;
    a.uDano.value = P ? clamp((1 - P.salud) * 0.55 + G.dolor * 0.7, 0, 1) : 0;
    const retina = G.modo === 'cerca' ? 0 : 1;  // the print of one view laid over another is only a stain
    a.uPos.value = foto.estado.pos1 * retina;
    a.uNeg.value = foto.estado.neg1 * retina;
    a.uTinte.value = foto.estado.tinte ?? 0;
    a.uVisor && (a.uVisor.value = je.apunta);
  }
  const p0 = V(), m0 = V(), v0 = V(), q0 = new THREE.Quaternion();
  function ojoCerca(dt) {
    const o = G.cerca ?? G.saliendo;
    if (!o || G.modo === 'cine') {
      G.kCerca = 0;
      if (!G.prologo) {
        U.uPunto.value[0].w = 0;
      }
      je.oculta = G.modo === 'cine' && Boolean(G.oculta);
      if (G.modo === 'cine') {
        G.saliendo = null;
      }
      return;
    }
    G.kCerca = clamp(G.kCerca + (G.cerca ? dt / 0.55 : -dt / 0.45), 0, 1);
    const k = G.kCerca * G.kCerca * (3 - 2 * G.kCerca);
    p0.copy(cam.position);
    q0.copy(cam.quaternion);
    const f0 = jugador.ojo.fov;
    cam.position.copy(o.cam.pos);
    cam.up.set(0, 1, 0);
    cam.lookAt(o.cam.mira);
    m0.copy(cam.position);
    cam.position.lerpVectors(p0, m0, k);
    q0.slerp(cam.quaternion, k);
    cam.quaternion.copy(q0);
    // in a narrow window a wide lock does not fit: a step back, a wider lens, and the view follows the chosen piece
    let abre = o.cam.fov;
    if (cam.aspect < 1.4) {
      const falta = 1.4 / cam.aspect, paso = Math.min(1.45, falta), va = v0.set(0, 0, 0);
      if (o.cam.sigue) {
        va.subVectors(o.cam.sigue(), o.cam.mira).multiplyScalar(0.72 * clamp((1.4 - cam.aspect) / 0.7, 0, 1));
        va.y = 0;
        va.addScaledVector(m0.subVectors(o.cam.mira, o.cam.pos).setY(0).normalize(), -va.dot(m0));  // sideways only
        G.sigue ??= va.clone();
        va.copy(G.sigue.lerp(va, 1 - Math.exp(-9 * dt)));
      }
      m0.subVectors(o.cam.pos, o.cam.mira).multiplyScalar(paso).add(o.cam.mira);
      const libre = nucleo.w.hasta(o.cam.pos.x, o.cam.pos.y, o.cam.pos.z, m0.x, m0.y, m0.z, 0.12), da = 1 + (paso - 1) * libre;
      m0.subVectors(o.cam.pos, o.cam.mira).multiplyScalar(da).add(o.cam.mira).add(va);
      cam.position.lerpVectors(p0, m0, k);
      abre = 2 * Math.atan(Math.tan(abre * Math.PI / 360) * 0.8 * falta / da) * 180 / Math.PI;
      abre = clamp(abre, o.cam.fov, o.cam.sigue ? 68 : 88);
    }
    cam.fov = lerp(f0, abre, k);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
    // a small lamp at her shoulder: a clue that cannot be read is not a puzzle. It takes the colour of the room's own light
    const lejos = o.cam.pos.distanceTo(o.cam.mira);
    let fuerza = (o.cam.luz ?? 1) * k * (0.10 + 0.13 * lejos * lejos);
    m0.copy(o.cam.pos).lerp(o.cam.mira, 0.12);
    m0.y += 0.28;
    if (o.cam.sigue) {  // with several pieces to choose from, the lamp leans over the chosen one: no mark says it better
      const p = o.cam.sigue();
      v0.copy(o.cam.pos).lerp(p, 0.68).setY(lerp(o.cam.pos.y, p.y, 0.68) + 0.14);
      G.lampara = G.lampara ? G.lampara.lerp(v0, 1 - Math.exp(-10 * dt)) : v0.clone();
      m0.copy(G.lampara);
      fuerza = (o.cam.luz ?? 1) * k * 0.62 * (v0.distanceToSquared(p) + 0.12);
    }
    U.uPunto.value[0].set(m0.x, m0.y, m0.z, lejos * 3 + 1.5);
    U.uPuntoC.value[0].set(...(o.cam.tono ?? [1.0, 0.80, 0.56])).multiplyScalar(fuerza);
    je.oculta = k > 0.35;
    if (k <= 0) {
      G.sigue = null;
      G.lampara = null;
      G.saliendo = null;
      je.oculta = false;
      jugador.ojo.listo = false;
    }
  }
  J.avanzar = avanzar;
  J.despuesDePintar = () => {
    if (foto.estado.quemar) {
      imagen.quemarRetina();
      foto.estado.quemar = false;
    }
    if (G.retratar) {
      G.retratar = false;
      if (P) {
        retratar();
      } else {
        foto.estado.disparo = false;
      }
    }
  };
  J.GENTE = GENTE;
  return J;
}

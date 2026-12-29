// The C++ core (cpp/nucleo.cpp): one block of numbers goes in, one comes out, and a short list of what happened.
import { mapaEnNumeros, NOCHES } from './mapa.js';

export const EV = { CONECTA: 1, VE: 2, SUELTA: 3, PASO: 4, PISTA: 5, PUERTA: 6, LUZ: 7, RUIDO: 8, TIC_AVISA: 9, TIC: 10, TIC_BIEN: 11, HORA: 12, SUSTO_CHICO: 13, APAGON: 14, GANA: 15, PIERDE: 16,
  HECHO: 17, SELLO: 18, PULSO_AVISA: 19, PULSO: 20, MURMURA: 21, TAPA: 22, DESTAPA: 23, VOZ: 24, LISTA: 25, GOLPE: 26, TRABA: 27, CARTON: 28, POSE: 29, OYE: 30, REJA: 31 };
export const CAUSA = { MOVER: 0, FALTA: 1, LUGAR: 2, POSE: 3, TAPADA: 4, RUIDO: 5, CARTON: 6, CERCA: 7, TIC: 8 };
export const TOCA = { NADA: 0, RUIDO: 1, TAPAR: 2, REJILLA: 3, CARTON: 4, PONER: 5, PUERTA: 6, COSA: 7 };
export const OJO_O = 20, OJO_E = 21, PASO_FIJO = 1 / 60;

export async function abrirNucleo(bytes, luz) {
  const { instance } = await WebAssembly.instantiate(bytes, {}), x = instance.exports; x._initialize?.();
  const ver = (p, n) => new Float32Array(x.memory.buffer, p, n);
  const buzon = ver(x.dir_buzon(), 40000), mando = ver(x.dir_mando(), 32), e = ver(x.dir_estado(), 256), suc = ver(x.dir_sucesos(), 256 * 6);
  const mapa = mapaEnNumeros(luz); buzon.set(mapa); if (!x.leer_mapa(mapa.length)) { throw new Error('El núcleo no pudo leer el mapa'); }

  const figura = (i) => { const o = 32 + i * 16; return { get x() { return e[o]; }, get y() { return e[o + 1]; }, get z() { return e[o + 2]; }, get giro() { return e[o + 3]; }, get v() { return e[o + 4]; }, get mov() { return e[o + 5]; }, get nivel() { return e[o + 6]; }, get pose() { return e[o + 7]; }, get viva() { return e[o + 8] > 0; }, get cuerda() { return e[o + 9]; }, get tension() { return e[o + 10]; }, get tic() { return e[o + 11]; }, get trabada() { return e[o + 12]; }, get camino() { return e[o + 13]; }, get visto() { return e[o + 14]; }, get traba() { return e[o + 15] > 0; } }; };
  const estado = {
    get t() { return e[0]; }, get hora() { return e[1]; }, get energia() { return e[2]; }, get sospecha() { return e[3]; }, get fin() { return e[4]; }, get cam() { return e[5]; }, get conecta() { return e[6]; }, get viendo() { return e[7]; }, get queda() { return e[8]; }, get acerca() { return e[9]; }, get apagado() { return e[10] > 0; },
    get panico() { return e[12]; }, get busca() { return e[13]; }, get sello() { return e[14]; }, get cual() { return e[15]; }, puerta: (i) => e[16 + i], luz: (i) => e[18 + i], get toca() { return e[20]; }, get tocaDato() { return e[21]; }, get hecho() { return e[22]; }, get vozEspera() { return e[23]; }, get golpeEspera() { return e[24]; }, get pulsoCuarto() { return e[25]; }, get pulsoEn() { return e[26]; },
    get faltan() { return e[27]; }, get cerradas() { return e[28]; }, get abierta() { return e[29]; },
    figura: [0, 1, 2].map(figura), carton: (i) => { const o = 80 + i * 6; return { x: e[o], y: e[o + 1], z: e[o + 2], giro: e[o + 3], de: e[o + 4], cargado: e[o + 5] > 0 }; },
    creencia: (i) => { const o = 98 + i * 5; return { sabe: e[o] > 0, x: e[o + 1], z: e[o + 2], pose: e[o + 3], hace: e[o + 4] }; }, tapada: (i) => e[128 + i], interes: (i) => e[148 + i], cosa: (i) => e[168 + i] > 0, encaja: (pose) => e[191 + pose], get meVe() { return e[196]; }, get aLaVista() { return e[197]; }, get cuarto() { return e[198]; },
  };
  return {
    estado, mando, memoria: x.memory, x, buzon,
    empezar(noche, semilla) {
      const n = NOCHES[noche]; x.empezar(Math.min(noche, 5), semilla, n.quien); if (n.reglas) { buzon.set(n.reglas); x.poner_reglas(); }
      n.cosas.forEach((c, i) => { buzon.set([c.tipo, c.x, c.z, c.radio, c.tarda, c.quien, c.nivel, c.dato], i * 8); }); x.poner_cosas(n.cosas.length);
      x.poner_rejas(n.cerradas, n.finales, n.cosas.filter((c) => c.tipo === 2).length, n.voz, n.sello ?? 0); mando.fill(0); mando[10] = n.cual; x.leer_estado();
    },
    // returns what happened during those steps
    paso(veces) { x.paso(PASO_FIJO, veces); const n = e[11], l = []; for (let i = 0; i < n; i++) { const o = i * 6; l.push({ tipo: suc[o], a: suc[o + 1], b: suc[o + 2], c: suc[o + 3], d: suc[o + 4], t: suc[o + 5] }); } return l; },
    leer() { x.leer_estado(); }, forzar: x.forzar, poner(i, xx, z, giro, pose = 2) { x.mover_figura(i, xx, z, giro, pose); x.leer_estado(); },
    rayo: x.rayo, camino(ax, az, lx, lz) { x.camino(ax, az, lx, lz); return { largo: buzon[0], x: buzon[1], z: buzon[2], directo: buzon[3] < 0 }; },
  };
}

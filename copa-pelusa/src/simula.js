// Talks to the C++ simulation. Everything crosses in whole lists: one block of buttons in, a few lists of numbers out.
import crear from './nucleo.mjs';
import { ficha } from './elenco.js';

export const K = { x: 0, y: 1, z: 2, qx: 3, qy: 4, qz: 5, qw: 6, vel: 7, giro: 8, suelo: 9, sobre: 10, derrapa: 11, nivel: 12, carga: 13, turbo: 14, aire: 15, truco: 16, golpe: 17, golpeTipo: 18, burbuja: 19, avion: 20, iman: 21, pegado: 22, objeto: 23, ruleta: 24, monedas: 25, total: 26, vuelta: 27, puesto: 28, fin: 29, tiempo: 30, rueda: 31, rescate: 35, rebufo: 36, angulo: 37, altura: 38, activo: 39, vx: 40, vy: 41, vz: 42, inmune: 43, atras: 44, usos: 45, contrario: 46, resorte: 47, acel: 48, freno: 49, golpeTotal: 50, mejorVuelta: 51, tVuelta: 52, punto: 53, lateral: 54, velMax: 55, ahogo: 56, fuerza: 57, saldra: 58, s: 59, trucoListo: 60, N: 64 };
export const EV = ['nada', 'salto', 'aterriza', 'choque', 'choqueKart', 'derrape', 'nivel', 'miniturbo', 'turbo', 'caja', 'objeto', 'usa', 'golpe', 'moneda', 'vuelta', 'meta', 'rescate', 'truco', 'salida', 'ahogo', 'cuenta', 'pieza', 'burbuja', 'rebote', 'rompe', 'adelanta', 'pisada', 'pegado', 'vuelve'];
export const PASO = 1 / 120, NEV = 256;

export async function crearSimula(opciones = {}) {
  const m = await crear(opciones), H = () => m.HEAPF32, vista = (p, n) => { const o = p >> 2; return { get a() { return H().subarray(o, o + n); } }; };
  const v = { entrada: vista(m._pEntrada(), 64), karts: vista(m._pEstado(), 512), piezas: vista(m._pPiezas(), 320 * 8), cosas: vista(m._pCosas(), 48 * 12), cajas: vista(m._pCajas(), 48), monedas: vista(m._pMonedas(), 128 * 4), moviles: vista(m._pMoviles(), 24 * 8), mundo: vista(m._pMundo(), 16), eventos: vista(m._pEventos(), NEV * 8) }; let leidos = 0, pista = null;
  const deja = (lista) => { const p = m._zonaDatos(lista.length); H().set(lista, p >> 2); };
  const s = {
    m, v, largo: 0,
    pista(t) { // t: the unpacked track file
      pista = t; const n = t.suelos.length, junto = new Float32Array(n * 10); junto.set(t.choque); for (let i = 0; i < n; i++) { junto[n * 9 + i] = t.suelos[i]; } deja(junto); m._ponerChoque(n); deja(t.camino); s.largo = m._ponerCamino(t.nMain, t.nCamino, t.piso); deja(t.obstaculos.length ? t.obstaculos : [0, 0, 0, 0]); m._ponerObstaculos(t.obstaculos.length / 4); m._listoCamino();
      deja(t.via.length ? t.via : [0, 0, 0]); m._ponerVia(t.via.length / 3); H().fill(0, m._pGuion() >> 2, (m._pGuion() >> 2) + 64); H().set(t.guion, m._pGuion() >> 2); if (t.arena) { deja(t.arena); m._ponerArena(1, ...t.ambiente.arena); } else { m._ponerArena(0, 0, 0, 1); }
    },
    piensa(i) { m._pensarPor(i); const e = v.entrada.a, o = i * 8, r = (x, n) => Math.round(x * n) / n; return { gira: r(e[o], 100), acel: r(e[o + 1], 15), freno: r(e[o + 2], 15), derrape: e[o + 3] > 0.5, objeto: e[o + 4] > 0.5, atras: e[o + 5] > 0.5 }; },
    // corredores: [{ piloto, kart, humano, puesto, maestria... }]
    carrera({ semilla = 1, vueltas = 3, clase = 1, objetos = true, corredores }) {
      m._nuevaCarrera(semilla, vueltas, clase, objetos ? 1 : 0); const t = pista; if (objetos) { for (let i = 0; i < t.cajas.length; i += 3) { m._ponerCaja(t.cajas[i], t.cajas[i + 1], t.cajas[i + 2]); } } for (let i = 0; i < t.monedas.length; i += 3) { m._ponerMoneda(t.monedas[i], t.monedas[i + 1], t.monedas[i + 2]); }
      for (let i = 0; i < t.piezas.length; i += 11) { m._ponerPieza(...t.piezas.subarray(i, i + 11)); } for (const q of t.moviles) { m._ponerMovil(q.tipo, q.cilindro, q.montable, q.pega, ...q.pos, ...q.mitad, q.dato); }
      corredores.forEach((c, i) => { const f = ficha(c.piloto, c.kart); m._ponerKart(i, c.puesto ?? i, c.humano ? 1 : 0, f.veloz, f.empuje, f.giro, f.derrape, f.carga, f.peso, c.maestria ?? 0.8, c.agresivo ?? 0.5, c.nervio ?? 0.3, c.orilla ?? 0, c.gusto ?? 0.8, c.rapidez ?? 1); }); leidos = 0; m._leer();
    },
    mando(i, e) { const o = (m._pEntrada() >> 2) + i * 8, h = H(); h[o] = e.gira; h[o + 1] = e.acel; h[o + 2] = e.freno; h[o + 3] = e.derrape ? 1 : 0; h[o + 4] = e.objeto ? 1 : 0; h[o + 5] = e.atras ? 1 : 0; h[o + 6] = Number(e.ayuda ?? 0); },
    avanzar(n = 1) { m._avanzar(n); }, fase(f) { m._ponerFase(f); m._leer(); },
    eventos(f) { const total = v.mundo.a[3], a = v.eventos.a; for (let i = Math.max(leidos, total - NEV); i < total; i++) { const o = i % NEV * 8; f(EV[a[o]], a[o + 1], a[o + 2], a[o + 3], a[o + 4], a[o + 5], a[o + 6], a[o + 7]); } leidos = total; },
    saltarEventos() { leidos = v.mundo.a[3]; }, guardar() { m._guardar(); }, restaurar() { m._restaurar(); leidos = v.mundo.a[3]; },
    kart: (i) => v.karts.a.subarray(i * 64, i * 64 + 64),
  }; return s;
}
export async function desempacar(bytes) { // Uint8Array of a packed file → { ...head, name: typed array }
  const flujo = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')), b = await new Response(flujo).arrayBuffer(), d = new DataView(b); if (d.getUint32(0, true) !== 0x4c455550) { throw new Error('El archivo de la pista está dañado'); }
  const l = d.getUint32(4, true), { indice, ...cabeza } = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, l))), T = { Float32Array, Int8Array, Uint8Array, Uint16Array, Uint32Array, Int16Array }; for (const [n, [t, o, c]] of Object.entries(indice)) { cabeza[n] = new T[t](b, 8 + l + o, c); }
  if (cabeza.arena16) { const [lo, hi] = cabeza.ambiente.arenaRango, n = cabeza.arena16.length, a = cabeza.arena = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a[i] = lo + cabeza.arena16[i] / 65535 * (hi - lo); a[n + i] = cabeza.firme8[i] / 255; } delete cabeza.arena16; delete cabeza.firme8; }
  return cabeza;
}

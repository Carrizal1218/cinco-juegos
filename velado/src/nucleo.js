// Bridge to the C++ core: one block of numbers in, one call per step, one block out.
export const ESTADO = {
  QUIETO: 0,
  RONDA: 1,
  INVESTIGA: 2,
  PERSIGUE: 3,
  BUSCA: 4,
  CONGELADO: 5,
  ATACA: 6,
  IDO: 7
},
             EVENTO = {
               VE: 1,
               PIERDE: 2,
               GOLPE: 4,
               OYE: 8,
               AGARRA: 16,
               FALLA: 32
             },
             CAMPOS = 24;
export async function cargarNucleo(casa, seguros) {
  const r = await fetch(new URL('./wasm/nucleo.wasm', import.meta.url));
  if (!r.ok) {
    throw new Error(`No se pudo descargar el núcleo (${r.status})`);
  }
  const {instance} = await WebAssembly.instantiate(await r.arrayBuffer(), {
    env: {emscripten_notify_memory_growth() {}},
    wasi_snapshot_preview1: {proc_exit() {}, fd_write: () => 0, fd_close: () => 0, fd_seek: () => 0}
  });
  const w = instance.exports;
  w._initialize?.();
  const mem = w.memory.buffer, ent = new Float32Array(mem, w.memEntrada(), 8192),
        entes = new Float32Array(mem, w.memEntes(), CAMPOS * 8), jugador = new Float32Array(mem, w.memJugador(), 12);
  const ids = Object.keys(casa.CUARTOS).filter((id) => !casa.CUARTOS[id].escena), puertas = Object.keys(casa.PUERTAS), L = [];
  for (const id of ids) {
    const {r: q, y, h} = casa.CUARTOS[id];
    L.push(...q, y, h, seguros.includes(id) ? 1 : 0);
  }
  let extra = 0;
  for (const id of ids) {
    const H = casa.CUARTOS[id].hueco;
    if (H) {
      L.push(H[0], H[1], H[2], H[3], casa.CUARTOS[id].y, H[4], 0);
      extra++;
    }
  }
  const ch = ids.flatMap((id) => casa.choques[id]);
  for (const c of ch) {
    L.push(...c);
  }
  for (const k of puertas) {
    const p = casa.PUERTAS[k];
    L.push(p.x, p.z, p.y, p.n === 'x' ? 0 : 1, p.w, ids.indexOf(p.a), p.b ? ids.indexOf(p.b) : -1, 0, 0);
  }
  for (const q of casa.rampas) {
    L.push(q.x0, q.z0, q.x1, q.z1, q.y0, q.y1, q.eje);
  }
  for (const q of casa.losas) {
    L.push(...q);
  }
  if (L.length + 5 > ent.length) {
    throw new Error(`El núcleo no tiene lugar para ${L.length} números`);
  }
  ent.set([ids.length + extra, ch.length, puertas.length, casa.rampas.length, casa.losas.length], 0);
  ent.set(L, 5);
  w.construir();
  const caja = (i) => entes.subarray(i * CAMPOS, (i + 1) * CAMPOS);
  return {
    w,
    jugador,
    puertas,
    caja,
    ent,
    mover(p, dx, dz, radio) {
      const toca = w.moverJugador(p.x, p.y, p.z, dx, dz, radio);
      p.set(ent[0], ent[1], ent[2]);
      return toca;
    },
    puerta(id, abierta, cerrada) { w.ponerPuerta(puertas.indexOf(id), abierta, cerrada ? 1 : 0); },
    // where a sound seems to come from, and the length of the road it travelled
    oir(p) {
      const d = w.oir(p.x, p.y, p.z);
      return {d, x: ent[0], z: ent[1]};
    },
  };
}

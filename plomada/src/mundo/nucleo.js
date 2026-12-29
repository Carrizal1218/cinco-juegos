// The bridge to the C++ core. Results are read as typed arrays over the module's memory: they are only valid until the next call.
export const NX = 208, NY = 96, NZ = 208, LADO = 16, SX = 13, SY = 6, SZ = 13;
export const P = { B: 0, META: 1, GIRO: 2, ROTO: 3, AGUA: 4, S: 5, TENSION: 6, SUCIO: 7, AGUA_SUCIA: 8, EVENTOS: 9, ENTES: 10, POSES: 11, RAYO: 12, RES: 13, PARAM: 14, LUGARES: 15, CAMBIOS: 16, MV: 20, MI: 21, HV: 22, HI: 23, AV: 24, AI: 25, PV: 26, TV: 27, TI: 28, LA: 30, LD: 31, AMB: 32 };
export const EV = { AVISO: 1, GOLPE: 2, ROMPE: 3, PARTE: 4, HOJAS: 5, ASIENTA: 6, CHAPUZON: 7, POLVO: 8, APLASTA: 9, TALA: 10, GRIETA: 11, CAE: 12 };
export const LUGAR = { INICIO: 0, PINO: 1, CABANA: 2, PUEBLO: 3, CUEVA: 4, SALA_A: 5, SALA_B: 6, PUENTE_O: 7, PUENTE_E: 8, FARO: 9, LINTERNA: 10, PRADERA: 11, APUNTALADO: 12 };
export const idx = (x, y, z) => x + NX * (z + NZ * y);
export const dentro = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < NX && y < NY && z < NZ;

export async function cargarModulo(bytes) {
  let e; const nada = () => 0;
  const { instance } = await WebAssembly.instantiate(bytes, { env: { emscripten_notify_memory_growth: nada }, wasi_snapshot_preview1: { fd_close: nada, fd_write: nada, fd_seek: nada, proc_exit: nada } });
  e = instance.exports; e._initialize(); return e;
}

export class Nucleo {
  constructor(e) {
    this.e = e; e.iniciar(); this.fijo = {};
  }
  // memory grows now and then, and that leaves old views empty: they are rebuilt whenever the buffer changes
  vista(tipo, p, n) { const d = this.e.puntero(p); return new tipo(this.e.memory.buffer, d, n); }
  mapa(p, tipo = Uint8Array) { const b = this.e.memory.buffer, f = this.fijo[p]; if (f && f.buffer === b) { return f; } return this.fijo[p] = this.vista(tipo, p, p === P.SUCIO || p === P.AGUA_SUCIA ? SX * SY * SZ : NX * NY * NZ); }
  generar(semilla) { this.e.generar(semilla); const l = this.vista(Float32Array, P.LUGARES, 39); this.lugares = Array.from({ length: 13 }, (_, i) => [l[i * 3], l[i * 3 + 1], l[i * 3 + 2]]); }
  bloque(x, y, z) { return this.e.bloqueEn(x, y, z); }
  meta(x, y, z) { return dentro(x, y, z) ? this.mapa(P.META)[idx(x, y, z)] : 0; }
  giro(x, y, z) { return dentro(x, y, z) ? this.mapa(P.GIRO)[idx(x, y, z)] : 0; }
  agua(x, y, z) { return dentro(x, y, z) ? this.mapa(P.AGUA)[idx(x, y, z)] : 0; }
  tension(x, y, z) { return dentro(x, y, z) ? this.mapa(P.TENSION)[idx(x, y, z)] : 0; }
  // Copies of the mesh just built: the caller hands them to the graphics card
  malla(v, i) { const nv = this.e.cuantos(v), ni = this.e.cuantos(i); if (!ni) { return null; } return { v: this.vista(Uint32Array, v, nv * 4).slice(), i: this.vista(Uint32Array, i, ni).slice() }; }
  eventos() {
    const n = this.e.cuantos(9); if (!n) { return []; } const f = this.vista(Float32Array, P.EVENTOS, n * 8), i = this.vista(Int32Array, P.EVENTOS, n * 8), r = [];
    for (let k = 0; k < n; k++) { const o = k * 8; r.push({ tipo: i[o], x: f[o + 1], y: f[o + 2], z: f[o + 3], a: f[o + 4], b: f[o + 5], mat: i[o + 6], extra: i[o + 7] }); }
    this.e.olvida(9); return r;
  }
  cambios() { const n = this.e.cuantos(16); if (!n) { return null; } const r = this.vista(Uint32Array, P.CAMBIOS, n).slice(); this.e.olvida(16); return r; }
  rayo(o, d, max, plantas = 0) {
    if (!this.e.lanzar(o.x, o.y, o.z, d.x, d.y, d.z, max, plantas)) { return null; } const i = this.vista(Int32Array, P.RAYO, 15), f = this.vista(Float32Array, P.RAYO, 15);
    return { tipo: i[1], x: i[2], y: i[3], z: i[4], cara: i[5], id: i[6], cuerpo: i[7], d: f[8], px: f[9], py: f[10], pz: f[11], nx: f[12], ny: f[13], nz: f[14] };
  }
  ente(i) { return this.vista(Float32Array, P.ENTES, 48 * 24).subarray(i * 24, i * 24 + 24); }
  plomada(x, y, z) { const n = this.e.plomada(x, y, z); if (!n) { return null; } const r = this.vista(Float32Array, P.RES, 4), p = this.vista(Float32Array, P.PARAM, n * 3); return { apoyo: r[0], carga: r[1], limite: r[2], ruta: p.slice() }; }
}

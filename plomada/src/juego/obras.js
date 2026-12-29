// The buildings of the short mode. Each one hangs from a few pieces: finding them is the whole game.
// `crea` receives pon(x, y, z, id, giro) with y = 0 on the ground. `oro` and `plata` come from pruebas/obras.mjs, which looks for the shortest way down.
const V = 13, T = 11, W = 12, A = 14, L = 15, P = 20, J = 30, PINO = 7, G = 21;
const caja = (pon, x0, y0, z0, x1, y1, z1, id, giro = 0) => { for (let y = y0; y <= y1; y++) { for (let z = z0; z <= z1; z++) { for (let x = x0; x <= x1; x++) { pon(x, y, z, id, giro); } } } };
const muro = (pon, x0, z0, x1, z1, y0, y1, id, hueco = () => false) => { for (let y = y0; y <= y1; y++) { for (let z = z0; z <= z1; z++) { for (let x = x0; x <= x1; x++) { const bx = x === x0 || x === x1, bz = z === z0 || z === z1; if ((bx || bz) && !hueco(x, y, z)) { pon(x, y, z, id, bx ? 2 : 1); } } } } };
const tejado = (pon, x0, z0, x1, z1, y, id) => { for (let k = 0; ; k++) { const a = z0 - 1 + k, b = z1 + 1 - k; if (a > b) { break; } for (let x = x0 - 1; x <= x1 + 1; x++) { pon(x, y + k, a, id, 1); pon(x, y + k, b, id, 1); if (k) { pon(x, y + k - 1, a, id, 1); pon(x, y + k - 1, b, id, 1); } } } };
export const OBRAS = [
  { id: 'mirador', nombre: 'El mirador', pista: 'Se para en ocho patas de madera.', w: 7, d: 7, oro: 2, plata: 4, crea(pon) {
    for (const [x, z] of [[0, 0], [3, 0], [6, 0], [0, 3], [6, 3], [0, 6], [3, 6], [6, 6]]) { caja(pon, x, 0, z, x, 5, z, V); } caja(pon, 0, 6, 0, 6, 6, 6, T, 1); muro(pon, 1, 1, 5, 5, 7, 9, W, (x, y, z) => (y === 8 && (x === 3 || z === 3)) || (x === 3 && z === 5 && y < 9)); tejado(pon, 1, 1, 5, 5, 10, P);
    for (let k = 0; k < 7; k++) { if (k !== 3) { pon(k, 7, 0, V, 1); pon(0, 7, k, V, 2); pon(6, 7, k, V, 2); } }
  } },
  { id: 'tanque', nombre: 'El tanque de agua', pista: 'Lleno de grava pesa más de 200 toneladas.', w: 9, d: 7, oro: 2, plata: 4, crea(pon) {
    for (const [x, z] of [[1, 1], [4, 1], [7, 1], [1, 5], [4, 5], [7, 5]]) { caja(pon, x, 0, z, x, 7, z, PINO); } for (const z of [1, 5]) { caja(pon, 1, 4, z, 7, 4, z, V, 1); } for (const x of [1, 7]) { caja(pon, x, 4, 2, x, 4, 4, V, 2); }
    caja(pon, 0, 8, 0, 8, 8, 6, V, 1); muro(pon, 1, 1, 7, 5, 9, 12, T); caja(pon, 2, 9, 2, 6, 11, 4, A); caja(pon, 0, 13, 0, 8, 13, 6, W, 1);
  } },
  { id: 'acueducto', nombre: 'El acueducto', pista: 'Cada pilar carga dos arcos.', w: 31, d: 4, oro: 7, plata: 11, crea(pon) {
    for (let k = 0; k < 5; k++) { const x = k * 7; caja(pon, x, 0, 1, x + 1, 7, 2, A); caja(pon, x - 1, 7, 1, x + 2, 7, 2, L); caja(pon, x - 1, 0, 0, x + 2, 0, 3, J); }
    caja(pon, -1, 8, 0, 30, 8, 3, L); caja(pon, -1, 9, 0, 30, 9, 0, J); caja(pon, -1, 9, 3, 30, 9, 3, J);
  } },
  { id: 'campanario', nombre: 'El campanario', pista: 'Es hueco: la puerta y las ventanas ya lo debilitan.', w: 7, d: 7, oro: 10, plata: 15, crea(pon) {
    muro(pon, 0, 0, 6, 6, 0, 15, L, (x, y, z) => (y < 3 && ((x === 3 && (z === 0 || z === 6)) || (z === 3 && (x === 0 || x === 6)))) || (y > 5 && y % 4 < 2 && (x === 3 || z === 3))); for (const y of [4, 9, 14]) { caja(pon, 1, y, 1, 5, y, 5, T, 1); }
    caja(pon, 0, 16, 0, 6, 16, 6, J); for (const [x, z] of [[0, 0], [6, 0], [0, 6], [6, 6], [3, 0], [3, 6], [0, 3], [6, 3]]) { caja(pon, x, 17, z, x, 19, z, V); } caja(pon, 0, 20, 0, 6, 20, 6, V, 1); tejado(pon, 0, 0, 6, 6, 21, W);
  } },
  { id: 'bloque', nombre: 'Los ocho pisos', pista: 'Más de 2,500 bloques sobre nueve columnas dobles.', w: 14, d: 14, oro: 2, plata: 5, crea(pon) {
    const doble = (a) => a < 2 || a === 6 || a === 7 || a > 11, orilla = (a) => a === 0 || a === 13; for (let f = 0; f < 8; f++) { const y = f * 3; for (let x = 0; x < 14; x++) { for (let z = 0; z < 14; z++) { const c = doble(x) && doble(z), b = orilla(x) || orilla(z); for (let h = 0; h < 2; h++) { if (c) { pon(x, y + h, z, L, 0); } else if (b && f > 0) { pon(x, y + h, z, h ? G : A, 0); } } pon(x, y + 2, z, c || b || doble(x) || doble(z) ? L : T, 1); } } }
  } },
];
// Clears a square of meadow and raises the building on it. Returns every cell that belongs to it
export function levanta(nu, centro, obra, idx) {
  const e = nu.e, x0 = Math.floor(centro[0]) - Math.floor(obra.w / 2), z0 = Math.floor(centro[2]) - Math.floor(obra.d / 2) - 14, M = 12; let y0 = Math.floor(centro[1]); const l = new Map(), quita = new Set();
  // trees that touch the square leave whole: cutting only their near half dropped the rest on the player
  for (let x = -M; x < obra.w + M; x++) { for (let z = -M; z < obra.d + M; z++) { for (let y = y0; y < 94; y++) { const q = nu.bloque(x0 + x, y, z0 + z); if (q >= 7 && q <= 10) { quita.add(nu.meta(x0 + x, y, z0 + z)); } } } }
  for (let x = -M - 14; x < obra.w + M + 14; x++) { for (let z = -M - 14; z < obra.d + M + 14; z++) { const a = x0 + x, c = z0 + z; if (a < 1 || c < 1 || a > 206 || c > 206) { continue; } const dentro = x >= -M && z >= -M && x < obra.w + M && z < obra.d + M; for (let y = y0 - 6; y < 95; y++) { const q = nu.bloque(a, y, c); if (dentro && y < y0) { if (y === y0 - 1) { e.ponerCrudo(a, y, c, 4, 0, 0); } else if (!q) { e.ponerCrudo(a, y, c, 3, 0, 0); } } else if (q && (dentro || (((q >= 7 && q <= 10) || q === 24) && quita.has(nu.meta(a, y, c))))) { e.ponerCrudo(a, y, c, 0, 0, 0); } } } }
  obra.crea((x, y, z, id, giro = 0) => { const a = x0 + x, b = y0 + y, c = z0 + z; e.ponerCrudo(a, b, c, id, 0, giro); l.set(idx(a, b, c), id); }); e.rehacerApoyo(); e.olvida(9); return { x0, y0, z0, celdas: l };
}

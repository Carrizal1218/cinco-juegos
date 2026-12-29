// What golden notes are for: every song hides three in each difficulty, and they open new faces and trails.
import { CARAS, ESTELAS } from './jugador.js';

export const PIDE = {
  cara: { gato: 2, diana: 5, robot: 8, estrella: 12, casete: 18, colmillos: 27 },
  estela: { doble: 1, chispas: 3, onda: 6, humo: 10, cometa: 15 },
};
export const notasDe = (marcas) => Object.values(marcas).reduce((s, m) => s + [1, 2, 4].filter((b) => m.oro & b).length, 0);
export const falta = (que, id, tengo) => Math.max(0, (PIDE[que][id] ?? 0) - tengo);
// what opened when going from `antes` notes to `ahora`
export function abre(antes, ahora) {
  const v = [];
  for (const [que, l] of Object.entries(PIDE)) {
    for (const [id, n] of Object.entries(l)) {
      if (n > antes && n <= ahora) {
        v.push({ que, id, nombre: que === 'cara' ? CARAS.find((c) => c.id === id).nombre : ESTELAS.find((c) => c[0] === id)[1] });
      }
    }
  }
  return v;
}
// how many more for the next surprise
export const proximo = (tengo) => {
  const v = Object.values(PIDE)
    .flatMap((l) => Object.values(l))
    .filter((n) => n > tengo);
  return v.length ? Math.min(...v) - tengo : 0;
};

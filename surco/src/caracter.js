// How the song sounds decides where it happens: each world waits for a kind of music.
// blows against held notes, how bright it is, how fast, and if it is in a major key
const IDEAL = {
  vinilo: [0.45, 0.3, 0.42, 0.5],
  piano: [0.18, 0.62, 0.3, 0.9],
  cinta: [0.66, 0.74, 0.24, 0.5],
  arena: [0.2, 0.35, 0.64, 0.4],
  cristal: [0.38, 0.9, 0.6, 0.6],
  organo: [0.05, 0.12, 0.3, 0.2],
  valvulas: [0.72, 0.28, 0.5, 0.3],
  modular: [0.9, 0.58, 0.82, 0.3],
};
const PESO = [1.3, 1, 0.9, 0.12],
  lim = (v) => Math.min(1, Math.max(0, v));
export const rasgos = (a) => [
  lim((a.percusion - 0.38) / 0.24),
  lim(Math.log2(Math.max(60, a.brillo) / 700) / 2.6),
  lim((a.bpm - 80) / 110),
  a.mayor ? 1 : 0,
];
export function mundoPara(a) {
  const q = rasgos(a);
  let m = 'vinilo',
    d = 9;
  for (const [k, v] of Object.entries(IDEAL)) {
    const e = v.reduce((s, x, i) => s + PESO[i] * (x - q[i]) ** 2, 0);
    if (e < d) {
      d = e;
      m = k;
    }
  }
  return m;
}
const NOTAS = ['Do', 'Do sostenido', 'Re', 'Mi bemol', 'Mi', 'Fa', 'Fa sostenido', 'Sol', 'La bemol', 'La', 'Si bemol', 'Si'];
export const nombreTono = (tono, mayor) => `${NOTAS[((tono % 12) + 12) % 12]} ${mayor ? 'mayor' : 'menor'}`;

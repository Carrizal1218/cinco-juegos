// A result in a few letters. It says which song it was without carrying the song: only a number that comes from its file.
const ABC = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const suma = (b) => b.reduce((s, v) => (s * 31 + v + 7) & 0xffff, 5381);
export function hacerCodigo({ id, dificultad, parte, intentos, oro, huella }) {
  const b = [
      id >>> 24,
      (id >>> 16) & 255,
      (id >>> 8) & 255,
      id & 255,
      (dificultad << 5) | (oro << 2),
      Math.round(parte * 100),
      Math.min(65535, intentos) >> 8,
      Math.min(65535, intentos) & 255,
      (huella >>> 8) & 255,
      huella & 255,
    ],
    c = suma(b);
  b.push(c >> 8, c & 255);
  let s = '',
    ac = 0,
    n = 0;
  for (const v of [...b, 0]) {
    ac = (ac << 8) | v;
    n += 8;
    while (n >= 5 && s.length < 20) {
      s += ABC[(ac >> (n - 5)) & 31];
      n -= 5;
    }
    ac &= 255;
  }
  return s.replace(/(.{5})(?=.)/g, '$1-');
}
export function leerCodigo(t) {
  const s = t.toUpperCase().replace(/[^0-9A-Z]/g, '');
  if (s.length !== 20) {
    return null;
  }
  const b = [];
  let ac = 0,
    n = 0;
  for (const q of s) {
    const v = ABC.indexOf(q);
    if (v < 0) {
      return null;
    }
    ac = (ac << 5) | v;
    n += 5;
    if (n >= 8) {
      b.push((ac >> (n - 8)) & 255);
      n -= 8;
      ac &= (1 << n) - 1;
    }
  }
  const d = b.slice(0, 10),
    c = suma(d);
  if (c >> 8 !== b[10] || (c & 255) !== b[11] || ac !== 0) {
    return null;
  }
  return {
    id: ((b[0] << 24) | (b[1] << 16) | (b[2] << 8) | b[3]) >>> 0,
    dificultad: b[4] >> 5,
    oro: (b[4] >> 2) & 7,
    parte: b[5] / 100,
    intentos: (b[6] << 8) | b[7],
    huella: (b[8] << 8) | b[9],
  };
}

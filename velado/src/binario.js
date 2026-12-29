// Container for the heavy data: a list of typed arrays, each one stored as differences between neighbours and split by byte,
// which is what makes them small once compressed. The builder writes it and the game reads it with the same code.
const TIPOS = {
  f32: Float32Array,
  i16: Int16Array,
  u16: Uint16Array,
  u8: Uint8Array,
  i8: Int8Array,
  u32: Uint32Array
};
const UNS = {
  1: Uint8Array,
  2: Uint16Array,
  4: Uint32Array
};

function separar(a, paso) {
  const b = a.BYTES_PER_ELEMENT, u = new UNS[b](a.buffer, a.byteOffset, a.length), n = u.length, s = new Uint8Array(n * b),
        cada = Math.ceil(n / paso);
  let o = 0;
  for (let c = 0; c < paso; c++) {
    let ant = 0;
    for (let k = 0, i = c; i < n; i += paso, k++) {
      let d = (u[i] - ant) | 0;
      ant = u[i];
      if (b < 4) {
        d = (d << (32 - b * 8)) >> (32 - b * 8);
      }
      d = ((d << 1) ^ (d >> 31)) >>> 0;
      for (let q = 0; q < b; q++) {
        s[(o + k) + q * n] = (d >>> (q * 8)) & 255;
      }
    }
    o += c < n % paso || n % paso === 0 ? cada : cada - 1;
  }
  return s;
}
function juntar(s, Tipo, n, paso) {
  const b = Tipo.BYTES_PER_ELEMENT, u = new UNS[b](n);
  let o = 0;
  const cada = Math.ceil(n / paso);
  for (let c = 0; c < paso; c++) {
    let ant = 0;
    for (let k = 0, i = c; i < n; i += paso, k++) {
      let d = 0;
      for (let q = 0; q < b; q++) {
        d |= s[(o + k) + q * n] << (q * 8);
      }
      d = (d >>> 1) ^ -(d & 1);
      ant = (ant + d) | 0;
      u[i] = ant;
      ant = u[i];
    }
    o += c < n % paso || n % paso === 0 ? cada : cada - 1;
  }
  return new Tipo(u.buffer);
}
export function escribir(ficha, listas) {
  const partes = [], indice = {};
  let o = 0;
  for (const [k, {t, d, paso = 1}] of Object.entries(listas)) {
    const s = separar(d, paso);
    indice[k] = [t, d.length, paso, o];
    partes.push(s);
    o += s.length;
  }
  const cab = new TextEncoder().encode(JSON.stringify({ficha, indice})), sale = new Uint8Array(4 + cab.length + o);
  new DataView(sale.buffer).setUint32(0, cab.length, true);
  sale.set(cab, 4);
  let p = 4 + cab.length;
  for (const s of partes) {
    sale.set(s, p);
    p += s.length;
  }
  return sale;
}
export function leer(b) {
  const n = new DataView(b.buffer, b.byteOffset).getUint32(0, true),
        {ficha, indice} = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))), base = 4 + n, d = {};
  for (const [k, [t, largo, paso, o]] of Object.entries(indice)) {
    const T = TIPOS[t];
    d[k] = juntar(b.subarray(base + o, base + o + largo * T.BYTES_PER_ELEMENT), T, largo, paso);
  }
  return {ficha, d};
}
// light is stored on a logarithmic scale: in the dark the eye notices steps that a plain byte would leave
export const LOG0 = -9, LOG1 = 5;
export const aLog = (x) =>
    Math.max(0, Math.min(255, Math.round((Math.log2(Math.max(x, 0) + 2 ** LOG0) - LOG0) / (LOG1 - LOG0) * 255)));

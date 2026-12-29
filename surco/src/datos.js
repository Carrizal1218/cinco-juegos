// Reads the flat arrays that come from C++ and gives them names. The order matches cpp/api.cpp.
export const MODOS = ['cubo', 'nave', 'bola', 'onda', 'invertido', 'cuerda'];
export const CUBO = 0,
  NAVE = 1,
  BOLA = 2,
  ONDA = 3,
  INVERTIDO = 4,
  CUERDA = 5;
export const BLOQUE = 0,
  REPISA = 1,
  PUA = 2,
  PUITA = 3,
  SIERRA = 4,
  TRAMPOLIN = 5,
  ORBE = 6,
  BARRA = 7,
  NOTA_ORO = 8,
  TECLA = 9;
export const CALMA = 0,
  SUBIDA = 1,
  CLIMAX = 2,
  PUENTE = 3,
  VERSO = 4;
export const SECCIONES = ['calma', 'subida', 'clímax', 'puente', 'verso'];
export const S = {
  SALTO: 1,
  CAE: 2,
  TRAMPOLIN: 4,
  ORBE: 8,
  VOLTEO: 16,
  CAMBIA: 32,
  RECOGE: 64,
  TENSA: 128,
  SUELTA: 256,
  MUERE: 512,
  LLEGA: 1024,
};
export const PASOS = 240,
  PASO_T = 0.25,
  VOL_HZ = 50,
  PICO_HZ = 100;

export function leerAnalisis(v) {
  const [
    dura,
    inicio,
    fin,
    bpm,
    variable,
    mayor,
    porCompas,
    tono,
    claridad,
    brillo,
    percusion,
    energia,
    contraste,
    np,
    ng,
    ns,
    nn,
    nv,
    nk,
  ] = v;
  let o = 20;
  const toma = (n) => v.subarray(o, (o += n));
  const a = {
    dura,
    inicio,
    fin,
    bpm,
    variable: variable > 0,
    mayor: mayor > 0,
    porCompas,
    tono,
    claridad,
    brillo,
    percusion,
    energia,
    contraste,
    pulsos: toma(np),
    lugar: toma(np),
  };
  const g = toma(ng * 5),
    s = toma(ns * 5),
    n = toma(nn * 4);
  a.golpes = [];
  for (let i = 0; i < ng; i++) {
    a.golpes.push({ t: g[5 * i], fuerza: g[5 * i + 1], bajo: g[5 * i + 2], medio: g[5 * i + 3], alto: g[5 * i + 4] });
  }
  a.secciones = [];
  for (let i = 0; i < ns; i++) {
    a.secciones.push({ t0: s[5 * i], t1: s[5 * i + 1], tipo: s[5 * i + 2], familia: s[5 * i + 3], energia: s[5 * i + 4] });
  }
  a.notas = [];
  for (let i = 0; i < nn; i++) {
    a.notas.push({ t0: n[4 * i], t1: n[4 * i + 1], midi: n[4 * i + 2], claridad: n[4 * i + 3] });
  }
  a.volumen = toma(nv);
  a.graves = toma(nv);
  a.picos = toma(nk * 2);
  return a;
}
export function leerNivel(v) {
  const nt = v[1],
    no = v[2],
    na = v[3],
    np = v[4],
    nk = v[5];
  let o = 20;
  const n = {
    crudo: v,
    T: v[6],
    alto: v[7],
    g: v[8],
    v0: v[9],
    largo: v[10],
    dura: v[11],
    dificultad: v[12],
    corregidas: v[13],
    probadas: v[14],
    ventana: v[15],
    huella: (v[16] * 65536 + v[17]) >>> 0,
    tramos: [],
    obj: [],
    acciones: [],
  };
  for (let i = 0; i < nt; i++, o += 7) {
    n.tramos.push({ t0: v[o], t1: v[o + 1], x0: v[o + 2], v: v[o + 3], modo: v[o + 4], techo: v[o + 5], seccion: v[o + 6] });
  }
  for (let i = 0; i < no; i++, o += 9) {
    n.obj.push({
      i,
      x: v[o],
      y: v[o + 1],
      w: v[o + 2],
      h: v[o + 3],
      tipo: v[o + 4],
      sub: v[o + 5],
      giro: v[o + 6],
      pieza: v[o + 7] & 255,
      t: v[o + 8],
    });
  }
  for (let i = 0; i < na; i++, o += 6) {
    n.acciones.push({ t: v[o], suelta: v[o + 1], tipo: v[o + 2], pieza: v[o + 3] & 255, antes: v[o + 4], despues: v[o + 5] });
  }
  n.piso = v.subarray(o, (o += np));
  n.cielo = v.subarray(o, (o += np));
  n.cuerda = v.subarray(o, (o += np));
  n.teclas = v.subarray(o, o + nk);
  n.tramoEn = (t) => {
    let i = 0;
    while (i + 1 < nt && t >= n.tramos[i + 1].t0) {
      i++;
    }
    return n.tramos[i];
  };
  n.X = (t) => {
    const q = n.tramoEn(t);
    return q.x0 + (t - q.t0) * q.v;
  };
  n.tiempoEn = (x) => {
    let i = 0;
    while (i + 1 < nt && x >= n.tramos[i + 1].x0) {
      i++;
    }
    const q = n.tramos[i];
    return q.t0 + (x - q.x0) / q.v;
  };
  return n;
}
export const lee = (v, x) => {
  const p = Math.max(0, x / PASO_T),
    k = Math.min(v.length - 1, p | 0),
    q = Math.min(v.length - 1, k + 1);
  return v[k] + (v[q] - v[k]) * Math.min(1, p - k);
};
// biggest wave of the song between two moments, 0 to 1
export function pico(a, t0, t1) {
  const n = a.picos.length / 2,
    i0 = Math.max(0, Math.floor(t0 * PICO_HZ)),
    i1 = Math.min(n - 1, Math.max(i0, Math.floor(t1 * PICO_HZ)));
  let m = 0;
  for (let i = i0; i <= i1; i++) {
    const v = Math.max(-a.picos[2 * i], a.picos[2 * i + 1]);
    if (v > m) {
      m = v;
    }
  }
  return m;
}

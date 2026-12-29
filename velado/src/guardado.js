// What stays between visits: options and one game. If the browser does not allow it, the game goes on without saving.
const K = 'velado.partida.v1', KO = 'velado.ajustes.v1', KF = 'velado.finales.v1';
export const AJUSTES = {
  general: 0.9,
  musica: 0.7,
  efectos: 0.9,
  sensibilidad: 1,
  sacudida: 1,
  calidad: 'auto',
  brillo: 1,
  vibracion: true,
  invertir: false,
  pelicula: 'color',
  subtitulos: 1,
  ayudas: true
};
let avisado = false;
const falla = (e) => {
  if (!avisado) {
    avisado = true;
    console.info('No se puede guardar en este navegador:', e.message);
  }
  return null;
};
const lee = (k) => {
  try {
    return JSON.parse(localStorage.getItem(k));
  } catch (e) {
    return falla(e);
  }
}, pone = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
    return true;
  } catch (e) {
    falla(e);
    return false;
  }
};
export const leerAjustes = () => ({...AJUSTES, ...(lee(KO) ?? {})}), guardarAjustes = (a) => pone(KO, a);
export const leerPartida = () => {
  const p = lee(K);
  return p?.v === 1 ? p : null;
};
export function guardarPartida(p) {
  if (pone(K, p)) {
    return true;
  }
  return pone(K, {...p, fotos: p.fotos.slice(-4)});
}  // pictures are what weighs
export function borrarPartida() {
  try {
    localStorage.removeItem(K);
  } catch (e) {
    falla(e);
  }
}
// endings already seen, with the best of each run: what makes it worth coming back
export const leerFinales = () => lee(KF) ?? {};
export function guardarFinal(nombre, d) {
  const F = leerFinales(), a = F[nombre];
  F[nombre] = {
    veces: (a?.veces ?? 0) + 1,
    tiempo: Math.min(a?.tiempo ?? Infinity, d.tiempo),
    devueltos: Math.max(a?.devueltos ?? 0, d.devueltos),
    adelas: Math.max(a?.adelas ?? 0, d.adelas),
    papeles: Math.max(a?.papeles ?? 0, d.papeles)
  };
  pone(KF, F);
  return F;
}

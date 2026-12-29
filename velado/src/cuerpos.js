// Who is who: which skin each one wears, how tall they are and how they stand. The skins come from the sculptor in C++.
import {crearEsqueleto, cargarPiel, mezclar, pielGris, vestir} from './cuerpo.js';
const QUIEN = {
  nora: {piel: 'nora', escala: 1, tinte: [150, 128, 100, 255], capa: 'LANA'},
  velado: {piel: 'velado', escala: 1.05, tinte: [60, 58, 56, 255], capa: 'LANA'},
  velado_b: {piel: 'velado_b', ropa: 'velado', escala: 1.05, tinte: [60, 58, 56, 255], capa: 'LANA'},
  velado_c: {piel: 'velado_c', ropa: 'velado', escala: 1.05, tinte: [60, 58, 56, 255], capa: 'LANA'},
  velada_b: {piel: 'velada_b', ropa: 'velada', escala: 0.98, tinte: [120, 100, 92, 255], capa: 'LINO'},
  velada: {piel: 'velada', escala: 0.98, tinte: [120, 100, 92, 255], capa: 'LINO'},
  subexpuesta: {piel: 'subexpuesta', escala: 0.99, tinte: [220, 214, 200, 255], capa: 'LINO'},
  adela: {piel: 'adela', escala: 0.97, tinte: [200, 190, 172, 255], capa: 'LINO'},
  revelador: {piel: 'revelador', escala: 1.2, tinte: [34, 32, 33, 255], capa: 'LANA'},
  eleanor: {piel: 'eleanor', escala: 1, tinte: [220, 214, 200, 255], capa: 'LINO'}
};
const HAY = ['nora', 'velado', 'velado_b', 'velado_c', 'velada', 'velada_b', 'subexpuesta', 'adela', 'revelador', 'eleanor'];
export async function crearCuerpos(capas, talla = '') {  // '_l': the same bodies with a third of the triangles
  const pieles = Object.fromEntries(await Promise.all(HAY.map(async (n) => [n, await cargarPiel(n + talla, !talla)])));
  return {
    crear(n, base, o = {}) {
      const q = QUIEN[n], piel = q.ropa ? mezclar(pieles[q.ropa], pieles[q.piel]) : pieles[q.piel];
      if (piel) {
        return vestir(crearEsqueleto(piel.ficha.base ?? base, 1, piel.ficha.extra), piel, o);
      }
      return vestir(crearEsqueleto(base, q.escala), pielGris(base, q.escala, capas[q.capa].i, q.tinte), o);
    }
  };
}

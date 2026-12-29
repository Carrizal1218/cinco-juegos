// What the game remembers between visits. A private window may refuse to keep anything: the game still runs, it just forgets.
const CLAVE = 'quieto.ajustes', AVANCE = 'quieto.avance';
const FABRICA = { sensibilidad: 1, volumen: 0.85, musica: 0.6, efectos: 0.9, voces: 0.9, vibracion: 1, campo: 66, brillo: 1, guia: true, ayudas: true, gorros: true, luces: true, confeti: true, calidad: 'auto', subtitulos: true };
const lee = (k, b) => { try { return { ...b, ...JSON.parse(localStorage.getItem(k) ?? '{}') }; } catch (e) { console.warn('No se pudo leer lo guardado:', e.message); return { ...b }; } };
const guarda = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { console.warn('No se pudo guardar:', e.message); } };
export const ajustes = lee(CLAVE, FABRICA); export const guardarAjustes = () => guarda(CLAVE, ajustes);
// noche: the furthest night opened; finales: which ones were seen; recuerdos: found so far; sabe: the lessons that the player already did, so they are not given twice
export const avance = lee(AVANCE, { noche: 0, finales: [], recuerdos: [], mejores: {}, retos: {}, medida: null, records: {}, sabe: {} }); export const guardarAvance = () => guarda(AVANCE, avance);
export const estrellas = (n) => [0, 1, 2].reduce((s, i) => s + ((avance.retos[n] ?? 0) >> i & 1), 0), todasLasEstrellas = () => Object.keys(avance.retos).reduce((s, n) => s + (Number(n) < 6 ? estrellas(n) : 0), 0);
export function borrarAvance() { Object.assign(avance, { noche: 0, finales: [], recuerdos: [], mejores: {}, retos: {}, medida: null, records: {}, sabe: {} }); guardarAvance(); }

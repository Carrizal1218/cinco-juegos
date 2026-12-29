// The building as plain data: rooms, openings, furniture that blocks, cameras, ducts and the places where a figure looks at home.
// Both the game (browser), the baker (node) and the thousand simulated nights (native C++) read this same file, so they can never disagree.
// Metres. x grows to the east, z grows to the south (the office), y is up.

export const GROSOR = 0.2;

// id, name on the guard's screen, x0, x1, z0, z1, floor height, ceiling height over the floor
export const CUARTOS = [
  { id: 'comedor', nombre: 'Comedor', x0: -8, x1: 8, z0: -8, z1: 6, y: 0, alto: 4.2 },
  { id: 'taller', nombre: 'Taller', x0: -16, x1: -8.2, z0: -8, z1: -1, y: 0, alto: 3.4 },
  { id: 'juegos', nombre: 'Juegos', x0: -16, x1: -8.2, z0: -0.8, z1: 6, y: 0, alto: 3.4 },
  { id: 'cocina', nombre: 'Cocina', x0: 8.2, x1: 16, z0: -8, z1: -1, y: 0, alto: 3.2 },
  { id: 'fiestas', nombre: 'Fiestas', x0: 8.2, x1: 16, z0: -0.8, z1: 6, y: 0, alto: 3.4 },
  { id: 'oesteA', nombre: 'Pasillo oeste', x0: -16, x1: -3, z0: 6.2, z1: 8.6, y: 0, alto: 3 },
  { id: 'oesteB', nombre: 'Pasillo oeste', x0: -5.6, x1: -3, z0: 8.6, z1: 17, y: 0, alto: 3 },
  { id: 'esteA', nombre: 'Pasillo este', x0: 3, x1: 16, z0: 6.2, z1: 8.6, y: 0, alto: 3 },
  { id: 'esteB', nombre: 'Pasillo este', x0: 3, x1: 5.6, z0: 8.6, z1: 17, y: 0, alto: 3 },
  { id: 'vestuario', nombre: 'Vestuario', x0: -2.8, x1: 2.8, z0: 6.2, z1: 11.2, y: 0, alto: 3.2 },
  { id: 'oficina', nombre: 'Oficina', x0: -2.8, x1: 2.8, z0: 11.4, z1: 17, y: 0, alto: 3 },
  { id: 'escaleraO', nombre: 'Escalera', x0: -12.4, x1: -10.6, z0: -14, z1: -8.2, y: 0, alto: 3, rampa: true },
  { id: 'escaleraE', nombre: 'Escalera', x0: 10.6, x1: 12.4, z0: -14, z1: -8.2, y: 0, alto: 3, rampa: true },
  { id: 'sotano', nombre: 'Sótano', x0: -15, x1: -4, z0: -24, z1: -14.2, y: -3.2, alto: 2.9 },
  { id: 'tunel', nombre: 'Túnel', x0: -3.8, x1: 12.4, z0: -16.6, z1: -14.2, y: -3.2, alto: 2.5 },
];
export const indice = Object.fromEntries(CUARTOS.map((c, i) => [c.id, i]));

// a, b: rooms it joins; eje 'x': the wall runs along x (you cross it along z); from-to along the wall; height of the hole
export const PASOS = [
  { a: 'comedor', b: 'taller', eje: 'z', de: -6.9, a_: -5.5, alto: 2.6 },
  { a: 'comedor', b: 'juegos', eje: 'z', de: 1.4, a_: 3.8, alto: 2.7 },
  { a: 'comedor', b: 'cocina', eje: 'z', de: -4.4, a_: -2.9, alto: 2.6 },
  { a: 'comedor', b: 'fiestas', eje: 'z', de: 1.4, a_: 3.8, alto: 2.7 },
  { a: 'taller', b: 'juegos', eje: 'x', de: -15.2, a_: -13.7, alto: 2.6 },
  { a: 'cocina', b: 'fiestas', eje: 'x', de: 13.7, a_: 15.2, alto: 2.6 },
  { a: 'comedor', b: 'oesteA', eje: 'x', de: -6.4, a_: -4.4, alto: 2.7 },
  { a: 'comedor', b: 'esteA', eje: 'x', de: 4.4, a_: 6.4, alto: 2.7 },
  { a: 'juegos', b: 'oesteA', eje: 'x', de: -12.9, a_: -11.1, alto: 2.6 },
  { a: 'fiestas', b: 'esteA', eje: 'x', de: 11.1, a_: 12.9, alto: 2.6 },
  { a: 'oesteA', b: 'oesteB', eje: 'x', de: -5.6, a_: -3, alto: 3, libre: true },
  { a: 'esteA', b: 'esteB', eje: 'x', de: 3, a_: 5.6, alto: 3, libre: true },
  { a: 'oesteA', b: 'vestuario', eje: 'z', de: 6.7, a_: 8.1, alto: 2.6 },
  { a: 'esteA', b: 'vestuario', eje: 'z', de: 6.7, a_: 8.1, alto: 2.6 },
  { a: 'oesteB', b: 'oficina', eje: 'z', de: 13.1, a_: 14.7, alto: 2.6, puerta: 0 },
  { a: 'esteB', b: 'oficina', eje: 'z', de: 13.1, a_: 14.7, alto: 2.6, puerta: 1 },
  { a: 'taller', b: 'escaleraO', eje: 'x', de: -12.2, a_: -10.8, alto: 2.6, sotano: true },
  { a: 'cocina', b: 'escaleraE', eje: 'x', de: 10.8, a_: 12.2, alto: 2.6, sotano: true },
  { a: 'escaleraO', b: 'sotano', eje: 'x', de: -12.2, a_: -10.8, alto: 2.5, y: -3.2 },
  { a: 'escaleraE', b: 'tunel', eje: 'x', de: 10.8, a_: 12.2, alto: 2.4, y: -3.2 },
  { a: 'sotano', b: 'tunel', eje: 'z', de: -16.2, a_: -14.7, alto: 2.4, y: -3.2 },
];

// office windows beside each door: you can be seen through them, not walk through them
export const VENTANAS = [
  { a: 'oesteB', b: 'oficina', eje: 'z', de: 15.1, a_: 16.5, y0: 1.05, y1: 2.35 },
  { a: 'esteB', b: 'oficina', eje: 'z', de: 15.1, a_: 16.5, y0: 1.05, y1: 2.35 },
];

export const ESCENARIO = { x0: -5, x1: 5, z0: -8, z1: -4.7, y: 0.55 };

// Furniture: x, z, half width, half depth, height, turn. `t` is what the world builder draws there.
// `bajo`: 1 lets the small one hide behind it; the simulation only needs the box.
const m = (t, x, z, hx, hz, alto, giro = 0, extra = {}) => ({ t, x, z, hx, hz, alto, giro, ...extra });
export const MUEBLES = [
  // dining room: three long party tables and four round ones leave two lanes and a centre aisle
  m('mesaLarga', -3.1, -0.6, 0.46, 1.9, 0.76), m('mesaLarga', 0, -0.6, 0.46, 1.9, 0.76), m('mesaLarga', 3.1, -0.6, 0.46, 1.9, 0.76),
  m('mesaRedonda', -6.2, -2.4, 0.6, 0.6, 0.76), m('mesaRedonda', 6.2, -1.0, 0.6, 0.6, 0.76), m('mesaRedonda', -2.2, 3.7, 0.6, 0.6, 0.76), m('mesaRedonda', 2.2, 3.7, 0.6, 0.6, 0.76),
  m('columna', -5.4, 1.6, 0.22, 0.22, 4.2), m('columna', 5.4, 1.6, 0.22, 0.22, 4.2),
  m('gabinete', -7.45, 0.3, 0.45, 0.55, 1.25), m('gabinete', 7.45, 0.3, 0.45, 0.55, 1.25),
  m('barra', -0.0, 5.55, 1.7, 0.34, 1.12), m('pastelera', 6.9, 5.2, 0.5, 0.42, 1.5),
  m('caballete', -7.3, 5.2, 0.32, 0.3, 1.6),
  // workshop: benches, a shelf with spare heads, crates and a hanging frame
  m('banco', -13.2, -7.55, 1.5, 0.42, 0.95), m('repisa', -15.7, -5.2, 0.28, 1.4, 2.1), m('cajas', -9.0, -2.0, 0.6, 0.7, 1.35),
  m('mesaTaller', -12.1, -4.1, 0.65, 1.15, 0.92), m('compresor', -15.3, -2.2, 0.45, 0.45, 1.05), m('perchero', -9.1, -4.3, 0.35, 0.8, 1.9),
  // arcade: two rows of cabinets, a claw machine and a prize counter
  m('maquina', -15.55, 1.6, 0.42, 0.36, 1.8, 1), m('maquina', -15.55, 2.6, 0.42, 0.36, 1.8, 1), m('maquina', -15.55, 3.6, 0.42, 0.36, 1.8, 1), m('maquina', -15.55, 4.6, 0.42, 0.36, 1.8, 1),
  m('maquina', -12.35, 2.35, 0.36, 0.42, 1.8, 2), m('maquina', -11.45, 2.35, 0.36, 0.42, 1.8, 2), m('maquina', -12.35, 3.2, 0.36, 0.42, 1.8, 0), m('maquina', -11.45, 3.2, 0.36, 0.42, 1.8, 0),
  m('garra', -9.0, 5.1, 0.5, 0.5, 2.0), m('premios', -10.4, -0.3, 1.3, 0.3, 1.1), m('billar', -8.85, 0.55, 0.38, 0.34, 1.3),
  // kitchen: oven line, prep island, fridge, sinks
  m('horno', 15.4, -5.0, 0.55, 1.1, 1.9), m('isla', 12.2, -4.5, 1.15, 0.5, 0.92), m('refri', 9.0, -7.5, 0.6, 0.42, 2.1), m('tarja', 13.9, -7.6, 1.3, 0.34, 0.92),
  m('anaquel', 9.0, -1.45, 0.65, 0.3, 1.9), m('costales', 15.4, -7.4, 0.5, 0.45, 0.8),
  // party room: one big table, gift stand, ball pit
  m('mesaFiesta', 12.3, 2.5, 1.65, 0.55, 0.76), m('alberca', 14.9, 4.9, 0.95, 0.95, 0.75), m('regalos', 9.0, 5.2, 0.55, 0.5, 1.0), m('piano', 12.2, -0.35, 0.75, 0.3, 1.15),
  // halls
  m('expendedora', -15.4, 7.4, 0.42, 0.5, 1.9), m('bote', -8.6, 8.2, 0.24, 0.24, 0.9), m('banca', -9.9, 6.55, 0.8, 0.22, 0.5), m('extintor', -5.3, 12.0, 0.14, 0.14, 1.1), m('cubeta', -5.2, 16.4, 0.26, 0.26, 0.8),
  m('telefono', 15.7, 7.4, 0.22, 0.32, 1.7), m('banca', 9.6, 6.55, 0.8, 0.22, 0.5), m('casilleros', 5.35, 10.6, 0.22, 0.9, 1.9), m('bote', 5.2, 16.5, 0.24, 0.24, 0.9),
  // wardrobe: three glass cases and a rack
  m('vitrina', -1.85, 10.6, 0.55, 0.45, 2.3), m('vitrina', 0, 10.6, 0.55, 0.45, 2.3), m('vitrina', 1.85, 10.6, 0.55, 0.45, 2.3), m('percha', 0, 8.6, 0.8, 0.25, 1.7),
  // office: desk against the south wall
  m('escritorio', 0, 15.6, 1.35, 0.42, 0.78), m('archivero', 2.45, 12.0, 0.3, 0.4, 1.35), m('archivero', -2.45, 12.0, 0.3, 0.4, 1.35),
  // basement: the fallen roof, shelves, the broken party table, a boiler
  m('escombro', -7.0, -20.6, 1.5, 1.3, 1.6), m('caldera', -14.1, -23.0, 0.7, 0.7, 2.2), m('estante', -10.2, -23.6, 1.6, 0.3, 2.0), m('mesaRota', -9.4, -19.4, 0.9, 0.45, 0.76), m('cajas', -14.2, -16.2, 0.6, 0.7, 1.35),
  m('tuberia', 2.0, -16.3, 1.6, 0.2, 1.1), m('cajas', 7.2, -14.6, 0.8, 0.3, 1.2),
];

// Cameras: where they hang, where they point (centre), half angles in degrees
// `ciega`: no picture, only sound, like the broken one everybody remembers
export const CAMARAS = [
  { id: '1A', nombre: 'ESCENARIO', cuarto: 'comedor', p: [3.4, 3.85, 1.2], mira: [-0.35, 0.7, -6.4], fov: 58, mapa: [0, -6.2] },
  { id: '1B', nombre: 'COMEDOR', cuarto: 'comedor', p: [7.6, 3.8, -3.9], mira: [-3.2, 0.5, 3.6], fov: 76, mapa: [0, 1.4] },
  { id: '2', nombre: 'TALLER', cuarto: 'taller', p: [-8.6, 3.05, -7.6], mira: [-13.0, 0.7, -3.4], fov: 80, mapa: [-12.2, -4.6] },
  { id: '3', nombre: 'JUEGOS', cuarto: 'juegos', p: [-8.6, 3.05, 5.6], mira: [-13.4, 0.7, 1.2], fov: 80, mapa: [-12.2, 2.6] },
  { id: '4', nombre: 'PASILLO OESTE', cuarto: 'oesteB', p: [-3.35, 2.75, 16.6], mira: [-4.7, 0.9, 9.0], fov: 66, mapa: [-4.3, 11.5] },
  { id: '5', nombre: 'COCINA', cuarto: 'cocina', p: [8.6, 2.9, -7.6], mira: [13.4, 0.7, -3.4], fov: 80, ciega: true, mapa: [12.2, -4.6] },
  { id: '6', nombre: 'FIESTAS', cuarto: 'fiestas', p: [8.6, 3.05, 5.6], mira: [13.4, 0.7, 1.2], fov: 80, mapa: [12.2, 2.6] },
  { id: '7', nombre: 'PASILLO ESTE', cuarto: 'esteB', p: [3.35, 2.75, 16.6], mira: [4.7, 0.9, 9.0], fov: 66, mapa: [4.3, 11.5] },
  { id: '8', nombre: 'VESTUARIO', cuarto: 'vestuario', p: [2.45, 2.9, 10.85], mira: [-1.2, 0.7, 7.3], fov: 80, mapa: [0, 8.7] },
  { id: '9', nombre: 'SÓTANO', cuarto: 'sotano', p: [-4.4, -0.65, -14.7], mira: [-10.4, -2.5, -20.4], fov: 78, mapa: [-9.5, -19] },
  { id: '10', nombre: 'ENTRADA OESTE', cuarto: 'oesteA', p: [-3.35, 2.75, 6.5], mira: [-12.0, 0.8, 7.7], fov: 60, mapa: [-10.5, 7.4] },
  { id: '11', nombre: 'ENTRADA ESTE', cuarto: 'esteA', p: [3.35, 2.75, 6.5], mira: [12.0, 0.8, 7.7], fov: 60, mapa: [10.5, 7.4] },
];

// Places where a figure looks at home: standing there with that pose the guard barely doubts.
// pose: 1 show, 2 switched off, 3 sitting, 4 greeting
export const MARCAS = [
  { id: 'escenaB', x: 0, z: -6.55, giro: 0, poses: [1, 2, 4], de: 0, y: 0.55 },
  { id: 'escenaM', x: 2.5, z: -5.75, giro: -0.12, poses: [1, 2, 4], de: 1, y: 0.55 },
  { id: 'escenaL', x: -2.5, z: -5.75, giro: 0.12, poses: [1, 2, 4], de: 2, y: 0.55 },
  { id: 'cartonComedor', x: -7.35, z: 4.2, giro: 1.9, poses: [1, 4] },
  { id: 'cartonComedor2', x: 7.3, z: 3.9, giro: -1.9, poses: [1, 4] },
  { id: 'mesaRedonda', x: -7.2, z: -2.4, giro: 1.57, poses: [3] },
  { id: 'taller1', x: -10.4, z: -7.3, giro: 0.1, poses: [2, 3] },
  { id: 'taller2', x: -15.2, z: -3.55, giro: 1.57, poses: [2, 3] },
  { id: 'garra', x: -10.25, z: 5.5, giro: 3.14, poses: [1, 4] },
  { id: 'fotos', x: -15.3, z: 0.0, giro: 0.9, poses: [1, 4] },
  { id: 'fiestaSilla', x: 10.1, z: 2.5, giro: 1.57, poses: [3, 1] },
  { id: 'fiestaEsquina', x: 15.4, z: 0.0, giro: -0.9, poses: [1, 4] },
  { id: 'cocinaCarton', x: 9.0, z: -2.5, giro: 1.57, poses: [1, 2] },
  { id: 'nichoOeste', x: -14.3, z: 6.6, giro: 0, poses: [1, 2, 4] },
  { id: 'nichoOeste2', x: -5.2, z: 10.2, giro: 1.57, poses: [2, 4] },
  { id: 'nichoEste', x: 14.3, z: 6.6, giro: 0, poses: [1, 2, 4] },
  { id: 'nichoEste2', x: 5.15, z: 12.3, giro: -1.57, poses: [2, 4] },
  { id: 'vitrina', x: -2.35, z: 9.3, giro: 1.57, poses: [2, 1] },
  { id: 'vitrina2', x: 2.35, z: 9.3, giro: -1.57, poses: [2, 1] },
  { id: 'sotano1', x: -12.6, z: -20.6, giro: 1.2, poses: [2, 3] },
  { id: 'sotano2', x: -5.0, z: -17.6, giro: -1.57, poses: [2, 3] },
];

// Things that make a noise a few seconds after you touch them, to send his attention elsewhere
export const RUIDOS = [
  { id: 'maquina', nombre: 'Encender la máquina', cuarto: 'juegos', x: -11.45, z: 3.95, fuerza: 1.0, tarda: 7, dura: 5 },
  { id: 'sartenes', nombre: 'Tirar los sartenes', cuarto: 'cocina', x: 12.2, z: -3.65, fuerza: 1.15, tarda: 6, dura: 2 },
  { id: 'piano', nombre: 'Dar cuerda al piano', cuarto: 'fiestas', x: 12.2, z: 0.3, fuerza: 1.0, tarda: 8, dura: 6 },
  { id: 'compresor', nombre: 'Abrir el compresor', cuarto: 'taller', x: -14.5, z: -2.2, fuerza: 1.0, tarda: 7, dura: 4 },
  { id: 'caja', nombre: 'Abrir la caja registradora', cuarto: 'comedor', x: 0.0, z: 4.9, fuerza: 0.9, tarda: 6, dura: 1.5 },
  { id: 'telefono', nombre: 'Descolgar el teléfono', cuarto: 'esteA', x: 15.2, z: 7.4, fuerza: 0.95, tarda: 8, dura: 5 },
  { id: 'expendedora', nombre: 'Atorar la expendedora', cuarto: 'oesteA', x: -14.7, z: 7.4, fuerza: 0.95, tarda: 8, dura: 4 },
];

// Ducts: corridors over the ceiling, 0.9 wide. y of the duct floor.
export const DUCTO_Y = 4.45, DUCTO_ALTO = 0.95;
export const DUCTOS = [
  { x0: -12.45, x1: 12.45, z0: 1.55, z1: 2.45 }, { x0: -12.45, x1: -11.55, z0: -2.4, z1: 2.45 }, { x0: 11.55, x1: 12.45, z0: -2.4, z1: 2.45 },
  { x0: -0.45, x1: 0.45, z0: 1.55, z1: 12.6 }, { x0: -12.45, x1: -11.55, z0: 1.55, z1: 7.85 }, { x0: 11.55, x1: 12.45, z0: 1.55, z1: 7.85 }, { x0: -12.45, x1: 12.45, z0: 6.95, z1: 7.85 },
];
// Grilles: from the room (x, z) into the duct (dx, dz). `sello`: which gate of the guard closes it
export const REJILLAS = [
  { id: 'taller', cuarto: 'taller', x: -12.0, z: -1.45, dx: -12.0, dz: -1.95, giro: 3.14 },
  { id: 'cocina', cuarto: 'cocina', x: 12.0, z: -1.45, dx: 12.0, dz: -1.95, giro: 3.14 },
  { id: 'comedor', cuarto: 'comedor', x: -7.55, z: 1.0, dx: -7.55, dz: 2.0, giro: 1.57 },
  { id: 'vestuario', cuarto: 'vestuario', x: 0.0, z: 6.65, dx: 0.0, dz: 6.2, giro: 0 },
  { id: 'oficina', cuarto: 'oficina', x: 0.0, z: 11.85, dx: 0.0, dz: 12.2, giro: 0, sello: 2 },
];
export const COMPUERTA = { x0: -0.45, x1: 0.45, z0: 10.2, z1: 10.4 };

export const GUARDIA = { x: 0, z: 14.55, y: 0 };

// ---- derived pieces ----------------------------------------------------------------------------------------------------------------------

// floor height at a point: stage, ramps, basement
export function alturaPiso(x, z) {
  if (x > ESCENARIO.x0 && x < ESCENARIO.x1 && z > ESCENARIO.z0 && z < ESCENARIO.z1) { return ESCENARIO.y; }
  for (const c of CUARTOS) {
    if (x < c.x0 - 0.1 || x > c.x1 + 0.1 || z < c.z0 - 0.21 || z > c.z1 + 0.21) { continue; }
    if (c.rampa) { return -3.2 * Math.min(1, Math.max(0, (-8.9 - z) / 4.4)); }
    if (z >= c.z0 && z <= c.z1) { return c.y; }
  }
  return 0;
}

// wall boxes that block sight, with their holes already cut: [x0, x1, y0, y1, z0, z1]
export function cajasDeMuro() {
  const cajas = [], T = GROSOR, porId = (id) => CUARTOS[indice[id]];
  const huecos = [...PASOS.map((p) => ({ ...p, y0: p.y ?? 0, y1: (p.y ?? 0) + p.alto })), ...VENTANAS];
  for (const c of CUARTOS) {
    const techo = c.y + c.alto, base = c.rampa ? -3.2 : c.y;
    // each side: axis it runs along, fixed coordinate, range
    for (const [eje, fijo, de, a, signo] of [['x', c.z0, c.x0, c.x1, -1], ['x', c.z1, c.x0, c.x1, 1], ['z', c.x0, c.z0, c.z1, -1], ['z', c.x1, c.z0, c.z1, 1]]) {
      const h = huecos.filter((p) => (p.a === c.id || p.b === c.id) && p.eje === eje && toca(p, c, eje, fijo, porId)).sort((p, q) => p.de - q.de);
      const f0 = signo < 0 ? fijo - T / 2 : fijo, f1 = signo < 0 ? fijo : fijo + T / 2;
      const pon = (u0, u1, y0, y1) => { if (u1 - u0 < 0.001 || y1 - y0 < 0.001) { return; } cajas.push(eje === 'x' ? [u0, u1, y0, y1, f0, f1] : [f0, f1, y0, y1, u0, u1]); };
      let u = de;
      for (const p of h) { pon(u, p.de, base, techo); pon(p.de, p.a_, base, p.y0); pon(p.de, p.a_, Math.min(p.y1, techo), techo); u = p.a_; }
      pon(u, a, base, techo);
    }
  }
  return cajas;
}
export function toca(p, c, eje, fijo, porId = (id) => CUARTOS[indice[id]]) {
  const otro = porId(p.a === c.id ? p.b : p.a);
  const lados = eje === 'x' ? [otro.z0, otro.z1] : [otro.x0, otro.x1];
  return lados.some((l) => Math.abs(l - fijo) < GROSOR + 0.01) && !(p.libre && Math.abs(fijo - (eje === 'x' ? c.z0 : c.x0)) > 0.01 && Math.abs(fijo - (eje === 'x' ? c.z1 : c.x1)) > 0.01);
}

// Everything the simulation needs, in one list of numbers (see leerMapa in cpp/nucleo.cpp)
export function mapaEnNumeros(luz = null) {
  const d = [], ejes = { x: 0, z: 1 };
  const lista = (l, f) => { d.push(l.length); for (const e of l) { d.push(...f(e)); } };
  lista(CUARTOS, (c) => [c.x0, c.x1, c.z0, c.z1, c.y, c.alto, c.rampa ? 1 : 0]);
  lista(PASOS, (p) => [indice[p.a], indice[p.b], ejes[p.eje], p.de, p.a_, p.alto, p.y ?? 0, p.puerta ?? -1, p.sotano ? 1 : 0]);
  lista(cajasDeMuro(), (c) => c);
  // the angled furniture is square enough for its box to be used as it is
  lista(MUEBLES, (q) => [q.x - q.hx, q.x + q.hx, q.z - q.hz, q.z + q.hz, alturaPiso(q.x, q.z), alturaPiso(q.x, q.z) + q.alto]);
  lista(CAMARAS, (c) => [indice[c.cuarto], ...c.p, ...c.mira, c.fov, c.ciega ? 1 : 0]);
  lista(MARCAS, (q) => [q.x, q.z, q.giro, q.poses.reduce((s, p) => s | (1 << p), 0), q.de ?? -1]);
  lista(RUIDOS, (r) => [indice[r.cuarto], r.x, r.z, r.fuerza, r.tarda, r.dura]);
  lista(DUCTOS, (q) => [q.x0, q.x1, q.z0, q.z1]);
  lista(REJILLAS, (r) => [indice[r.cuarto], r.x, r.z, r.dx, r.dz, r.sello ?? -1]);
  d.push(ESCENARIO.x0, ESCENARIO.x1, ESCENARIO.z0, ESCENARIO.z1, ESCENARIO.y, DUCTO_Y, DUCTO_ALTO, COMPUERTA.z0, COMPUERTA.z1, GUARDIA.x, GUARDIA.z);
  // light on the floor every half metre, baked: he sees better what is lit
  if (luz) { d.push(luz.x0, luz.z0, luz.paso, luz.nx, luz.nz, ...luz.datos); } else { d.push(0, 0, 1, 0, 0); }
  return new Float32Array(d);
}

// ---- nights ------------------------------------------------------------------------------------------------------------------------------------
const paso = (a, b) => PASOS.findIndex((p) => p.a === a && p.b === b), bits = (...l) => l.reduce((s, i) => s | (1 << i), 0);
const OESTE = bits(paso('comedor', 'oesteA'), paso('juegos', 'oesteA')), ESTE = bits(paso('comedor', 'esteA'), paso('fiestas', 'esteA'));
// quien: bits of the ones who can do it (1 Bombo, 2 Migas, 4 Lira). tipo: 1 opens shutters, 2 task, 3 memory, 4 speaker at the door
const c = (id, tipo, nombre, x, z, quien = 7, extra = {}) => ({ id, tipo, nombre, x, z, quien, radio: 1.2, tarda: 1.3, nivel: 0, dato: 0, ...extra });
const recuerdo = (id, x, z) => c(id, 3, 'Mirar el recuerdo', x, z, 7, { radio: 1.15, tarda: 0.7 });
export const NOCHES = [
  { quien: 1, cual: 0, cerradas: OESTE | ESTE, finales: 0, voz: 0, cosas: [
    c('manivelaO', 1, 'Girar la manivela', -9.0, -5.9, 7, { dato: OESTE, tarda: 2.2 }), c('manivelaE', 1, 'Girar la manivela', 15.3, 1.7, 7, { dato: ESTE, tarda: 2.2 }), recuerdo('r1', 7.2, -5.6), recuerdo('r2', -15.3, 0.9)] },
  { quien: 2, cual: 1, cerradas: OESTE | ESTE, finales: 0, voz: 0, sello: 1, cosas: [
    c('fusibleA', 2, 'Sacar el fusible', 14.2, -7.0, 7), c('fusibleB', 2, 'Sacar el fusible', -14.9, 5.5, 7), recuerdo('r3', 15.4, -3.3), recuerdo('r4', -15.3, -6.9)] },
  { quien: 4, cual: 2, cerradas: 0, finales: 0, voz: 1, cosas: [
    c('voz1', 2, 'Escuchar la contestadora', 13.2, 8.2, 7, { tarda: 2.6 }), c('voz2', 2, 'Escuchar la grabación', -13.9, -6.9, 7, { tarda: 2.6 }), c('bocinaO', 4, 'Imitar la voz del supervisor', -3.45, 12.6, 4, { dato: 0, tarda: 1.4 }), c('bocinaE', 4, 'Imitar la voz del supervisor', 3.45, 12.6, 4, { dato: 1, tarda: 1.4 }), recuerdo('r5', 2.4, 6.7), recuerdo('r6', 8.75, 0.0)] },
  { quien: 7, cual: 0, cerradas: OESTE | ESTE, finales: OESTE | ESTE, voz: 0, sello: 1, cosas: [
    c('palancaB', 2, 'Bajar la palanca pesada', -9.0, -5.9, 1, { tarda: 1.8 }), c('palancaM', 2, 'Morder el cable del ducto', 0, 7.4, 2, { nivel: 1, tarda: 1.8 }), c('palancaL', 2, 'Apagar el interruptor alto', 15.3, 1.7, 4, { tarda: 1.8 }), recuerdo('r7', -7.4, -4.4), recuerdo('r8', 7.4, 2.9)] },
  { quien: 7, cual: 0, cerradas: OESTE | ESTE, finales: OESTE | ESTE, voz: 0, sello: 1, cosas: [
    c('planta', 2, 'Arrancar la planta vieja', 6.6, -15.0, 7, { tarda: 2.4 }),
    c('cajita', 5, 'Tomar la caja de música', -9.4, -18.6, 7, { tarda: 1.6 }), c('regalo', 5, 'Tomar el regalo pendiente', -5.0, -22.6, 7, { tarda: 1.6 }), recuerdo('r9', -13.6, -18.4), recuerdo('r10', 3.0, -15.3)] },
  { quien: 7, cual: 2, cerradas: OESTE | ESTE, finales: OESTE | ESTE, voz: 1, sello: 1, cosas: [
    c('palancaB', 2, 'Bajar la palanca pesada', 15.3, 1.7, 1, { tarda: 1.8 }), c('palancaM', 2, 'Morder el cable del ducto', 0, 7.4, 2, { nivel: 1, tarda: 1.8 }), c('voz1', 2, 'Escuchar la grabación', -13.9, -6.9, 4, { tarda: 2.2 }), c('bocinaO', 4, 'Imitar la voz del supervisor', -3.45, 12.6, 4, { dato: 0, tarda: 1.2 }), c('bocinaE', 4, 'Imitar la voz del supervisor', 3.45, 12.6, 4, { dato: 1, tarda: 1.2 })] },
];
// The night made to measure. v: { quien, ojos, oido, memoria, energia (0-10), lista, pulso, ciega }
export const MEDIDA = 6, FABRICA_MEDIDA = { quien: 7, ojos: 5, oido: 5, memoria: 5, energia: 5, lista: false, pulso: false, ciega: false };
export const puntosDe = (v) => Math.round((v.ojos + v.oido + v.memoria + v.energia) * 1.75) + (v.lista ? 10 : 0) + (v.pulso ? 10 : 0) + (v.ciega ? 10 : 0);
export function nocheAMedida(v) {
  const base = NOCHES[3], cosas = base.cosas.filter((q) => q.tipo === 2 && (q.quien & v.quien)); if (v.quien & 4) { cosas.push(...NOCHES[2].cosas.filter((q) => q.tipo === 4)); }
  NOCHES[MEDIDA] = { quien: v.quien, cual: v.quien & 1 ? 0 : v.quien & 2 ? 1 : 2, cerradas: base.cerradas, finales: base.finales, voz: v.quien & 4 ? 1 : 0, sello: 1, ciega: v.ciega, cosas,
    reglas: [42, 1.0 - 0.045 * v.ojos, 2.8 - 0.1 * v.ojos, 4.4 - 0.11 * v.ojos, 0.55 + 0.075 * v.ojos, 0.6 + 0.07 * v.memoria, 1.9 - 0.09 * v.memoria, 1.4 - 0.08 * v.energia, 1, v.oido > 3 ? 1 : 0, v.lista ? 1 : 0, v.pulso ? 1 : 0, 0, 0.5 + 0.12 * v.oido] };
}


NOCHES[5].ciega = true; nocheAMedida(FABRICA_MEDIDA);

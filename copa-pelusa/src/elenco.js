// The cast: eight toys, each of its own material, and four karts. The numbers are what the simulation uses.
export const PILOTOS = [
  { id: 'tuerca', nombre: 'Tuerca', material: 'Hojalata', dice: 'Le dan cuerda y no hay quien lo pare.', color: '#d9483b', veloz: 0.25, empuje: 0, giro: -0.02, carga: 0, peso: 1.12, agresivo: 0.7, nervio: 0.2, orilla: 0.3, gusto: 0.7 },
  { id: 'nogal', nombre: 'Don Nogal', material: 'Madera', dice: 'Fue adorno de repisa. Ya no.', color: '#2f6fb3', veloz: 0.45, empuje: -1.0, giro: -0.04, carga: -0.03, peso: 1.25, agresivo: 0.45, nervio: 0.1, orilla: -0.4, gusto: 0.55 },
  { id: 'trino', nombre: 'Trino', material: 'Plástico', dice: 'Tres cuernos y ningún freno.', color: '#3fa34d', veloz: 0.15, empuje: 0.3, giro: 0, carga: 0, peso: 1.15, agresivo: 0.95, nervio: 0.55, orilla: 0.8, gusto: 0.75 },
  { id: 'retazo', nombre: 'Retazo', material: 'Tela', dice: 'Cosida a mano, corre a patadas.', color: '#e58fb0', veloz: -0.15, empuje: 1.0, giro: 0.03, carga: 0.05, peso: 0.86, agresivo: 0.3, nervio: 0.4, orilla: -0.6, gusto: 0.85 },
  { id: 'nudo', nombre: 'Nudo', material: 'Cuerda', dice: 'Ocho brazos para un solo volante.', color: '#d8b06a', veloz: 0, empuje: 0.2, giro: 0.02, carga: 0.09, peso: 0.98, agresivo: 0.55, nervio: 0.3, orilla: 0, gusto: 1 },
  { id: 'cuac', nombre: 'Cuac', material: 'Goma', dice: 'Flota, rebota y presume.', color: '#f5c52b', veloz: -0.05, empuje: 0.6, giro: 0.01, carga: 0.02, peso: 0.92, agresivo: 0.65, nervio: 0.65, orilla: 1.1, gusto: 0.8 },
  { id: 'pliegue', nombre: 'Pliegue', material: 'Papel', dice: 'Un zorro doblado en dieciséis pasos.', color: '#ef7a2f', veloz: -0.25, empuje: 1.4, giro: 0.05, carga: 0.06, peso: 0.76, agresivo: 0.25, nervio: 0.25, orilla: -0.9, gusto: 0.95 },
  { id: 'masa', nombre: 'Masa', material: 'Plastilina', dice: 'Si choca, cambia de forma.', color: '#7d5ac7', veloz: 0.3, empuje: -0.4, giro: -0.01, carga: 0.02, peso: 1.2, agresivo: 0.85, nervio: 0.45, orilla: 0.5, gusto: 0.65 },
];
export const KARTS = [
  { id: 'resorte', nombre: 'Resorte', dice: 'De hojalata y con llave en la espalda. Hace todo bien.', veloz: 25.5, empuje: 17, giro: 1.0, derrape: 1.0, carga: 1.0, peso: 1.0, barras: [6, 6, 6, 6] },
  { id: 'tabique', nombre: 'Tabique', dice: 'Bloques de madera sobre ruedas. Tarda en salir y luego nadie lo mueve.', veloz: 26.4, empuje: 14, giro: 0.93, derrape: 0.94, carga: 0.95, peso: 1.28, barras: [9, 3, 4, 5] },
  { id: 'patin', nombre: 'Patín', dice: 'Un patín con volante. Sale como rayo y gira donde quieras.', veloz: 24.8, empuje: 21, giro: 1.1, derrape: 1.05, carga: 0.98, peso: 0.84, barras: [4, 9, 9, 5] },
  { id: 'carrete', nombre: 'Carrete', dice: 'Lápiz, ligas y carretes de hilo. Vive derrapando.', veloz: 25.2, empuje: 16, giro: 0.98, derrape: 1.09, carga: 1.18, peso: 0.92, barras: [5, 5, 6, 9] },
];
export function ficha(piloto, kart) { const p = PILOTOS[piloto], k = KARTS[kart]; return { veloz: k.veloz + p.veloz, empuje: k.empuje + p.empuje, giro: k.giro + p.giro, derrape: k.derrape, carga: k.carga + p.carga, peso: k.peso * p.peso }; }
export const TONO = { facil: { clase: 0, maestria: 0.42, rapidez: 0.95 }, normal: { clase: 1, maestria: 0.7, rapidez: 0.965 }, dificil: { clase: 2, maestria: 0.92, rapidez: 0.98 } };
// what there is to find in each track: [name once found, hint while it is not]
export const HALLAZGOS = { 1: [['El puente de regla', 'De los libros sale una regla angosta.'], ['Por dentro del libro', 'Un libro quedó abierto en el suelo.'], ['Truco sobre la cama', 'Brinca justo al dejar la regla del escritorio.']], 2: [['La cinta colgada', 'Entre dos repisas cuelga una cinta naranja.'], ['El tubo de cartón', 'En el suelo hay un tubo por el que cabes.'], ['Turbo en la espiral', 'Derrapa en la espiral hasta sacar chispa naranja.']], 3: [['El túnel del castillo', 'El castillo no es macizo.'], ['La tabla sobre el charco', 'Hay una forma de cruzar sin mojarse.'], ['Entre las patas del perro', 'El perro es alto. Tú no.']] };

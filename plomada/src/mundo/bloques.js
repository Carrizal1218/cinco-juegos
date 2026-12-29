// Names and rules of every block for the JavaScript side. The physical numbers live in cpp/materiales.h, with the same ids.
export const B = { AIRE: 0, ROCA_MADRE: 1, PIEDRA: 2, TIERRA: 3, PASTO: 4, ARENA: 5, GRAVA: 6, TRONCO_PINO: 7, HOJA_PINO: 8, TRONCO_ROBLE: 9, HOJA_ROBLE: 10, TABLAS: 11, VIEJAS: 12, VIGA: 13, ADOQUIN: 14, LADRILLO: 15, CARBON: 16, HIERRO: 17, CUARZO: 18, NIEVE: 19, PAJA: 20, VIDRIO: 21, MESA: 22, HORNO: 23, TOCON: 24, ANTORCHA: 25, PUERTA: 26, CATRE: 27, LINTERNA: 28, MATA: 29, LAJA: 30, MEDIO_TRONCO: 31, COFRE: 32, LENTE: 33 };
// Things that are carried but not placed
export const I = { PALO: 100, CARBON: 101, MINERAL: 102, LINGOTE: 103, CUARZO: 104, CARNE: 105, ASADO: 106, LANA: 107, BAYAS: 108, HUEVO: 109, CUERO: 110, POLVORA: 111, HACHA_P: 120, PICO_P: 121, PALA_P: 122, ESPADA_P: 123, HACHA_H: 124, PICO_H: 125, PALA_H: 126, ESPADA_H: 127, HACHA_V: 128 };

// tipo: which tool helps · dura: seconds by hand · nivel: 1 needs a pick, 2 needs the iron one · da: what it leaves
const b = (nombre, tipo, dura, da, extra = {}) => ({ nombre, tipo, dura, da, pila: 64, bloque: true, ...extra });
const o = (nombre, extra = {}) => ({ nombre, pila: 64, ...extra });
const h = (nombre, tipo, vel, dano, vida, nivel) => ({ nombre, pila: 1, herramienta: tipo, vel, dano, vida, nivel });
export const COSA = {
  [B.PIEDRA]: b('Piedra', 'pico', 5, B.ADOQUIN, { nivel: 1 }), [B.TIERRA]: b('Tierra', 'pala', 0.75, B.TIERRA), [B.PASTO]: b('Pasto', 'pala', 0.85, B.TIERRA), [B.ARENA]: b('Arena', 'pala', 0.7, B.ARENA), [B.GRAVA]: b('Grava', 'pala', 0.8, B.GRAVA),
  [B.TRONCO_PINO]: b('Tronco de pino', 'hacha', 2.4, B.TRONCO_PINO), [B.TRONCO_ROBLE]: b('Tronco de roble', 'hacha', 2.8, B.TRONCO_ROBLE), [B.HOJA_PINO]: b('Ramas de pino', 'hacha', 0.3, null), [B.HOJA_ROBLE]: b('Hojas de roble', 'hacha', 0.3, null),
  [B.TABLAS]: b('Tablas', 'hacha', 1.6, B.TABLAS), [B.VIEJAS]: b('Tablas viejas', 'hacha', 1.0, B.VIEJAS), [B.VIGA]: b('Viga', 'hacha', 2.6, B.VIGA), [B.PAJA]: b('Paja', 'hacha', 0.6, B.PAJA),
  [B.ADOQUIN]: b('Adoquín', 'pico', 4, B.ADOQUIN, { nivel: 1 }), [B.LADRILLO]: b('Ladrillo de piedra', 'pico', 5, B.LADRILLO, { nivel: 1 }), [B.LAJA]: b('Mampostería', 'pico', 4, B.LAJA, { nivel: 1 }),
  [B.CARBON]: b('Veta de carbón', 'pico', 5, I.CARBON, { nivel: 1 }), [B.HIERRO]: b('Veta de hierro', 'pico', 6, I.MINERAL, { nivel: 1 }), [B.CUARZO]: b('Veta de cuarzo', 'pico', 7, I.CUARZO, { nivel: 1 }), [B.NIEVE]: b('Nieve', 'pala', 0.5, B.NIEVE),
  [B.VIDRIO]: b('Vidrio', null, 0.4, null), [B.MESA]: b('Mesa de trabajo', 'hacha', 2, B.MESA, { usa: 'mesa' }), [B.HORNO]: b('Horno', 'pico', 4, B.HORNO, { usa: 'horno' }), [B.TOCON]: b('Tocón', 'hacha', 1.6, 'tocon'), [B.ANTORCHA]: b('Antorcha', null, 0.05, B.ANTORCHA),
  [B.PUERTA]: b('Puerta', 'hacha', 1.6, B.PUERTA, { usa: 'puerta' }), [B.CATRE]: b('Catre', 'hacha', 0.8, B.CATRE, { usa: 'catre', pila: 1 }), [B.LINTERNA]: b('Base del faro', 'pico', 9999, null), [B.MATA]: b('Mata de bayas', null, 0.2, I.BAYAS, { usa: 'mata' }),
  [B.MEDIO_TRONCO]: b('Medio tronco', 'hacha', 1.4, null), [B.COFRE]: b('Cofre', 'hacha', 1.6, null, { usa: 'cofre' }), [B.LENTE]: b('Lente del faro', 'pico', 1.2, B.LENTE, { pila: 1 }), [B.ROCA_MADRE]: b('Roca madre', 'pico', 9999, null),
  [I.PALO]: o('Palo'), [I.CARBON]: o('Carbón', { quema: 8 }), [I.MINERAL]: o('Mineral de hierro'), [I.LINGOTE]: o('Lingote de hierro'), [I.CUARZO]: o('Cuarzo'), [I.CARNE]: o('Carne cruda', { come: 2 }), [I.ASADO]: o('Carne asada', { come: 7 }), [I.LANA]: o('Lana'), [I.BAYAS]: o('Bayas', { come: 2 }), [I.HUEVO]: o('Huevo', { come: 2 }), [I.CUERO]: o('Cuero'), [I.POLVORA]: o('Pólvora'),
  [I.HACHA_V]: h('Hacha vieja', 'hacha', 3.2, 3, 90, 1), [I.HACHA_P]: h('Hacha de piedra', 'hacha', 4, 4, 180, 1), [I.PICO_P]: h('Pico de piedra', 'pico', 4.5, 3, 180, 1), [I.PALA_P]: h('Pala de piedra', 'pala', 4, 2, 180, 1), [I.ESPADA_P]: h('Espada de piedra', 'espada', 1, 6, 160, 0),
  [I.HACHA_H]: h('Hacha de hierro', 'hacha', 7, 6, 500, 2), [I.PICO_H]: h('Pico de hierro', 'pico', 8.5, 4, 500, 2), [I.PALA_H]: h('Pala de hierro', 'pala', 7, 3, 500, 2), [I.ESPADA_H]: h('Espada de hierro', 'espada', 1, 9, 400, 0),
};
// how it reads after a number
const PLURAL = { [B.TRONCO_PINO]: 'troncos de pino', [B.TRONCO_ROBLE]: 'troncos de roble', [B.TABLAS]: 'tablas', [B.VIEJAS]: 'tablas viejas', [B.ADOQUIN]: 'adoquines', [B.VIGA]: 'vigas', [B.LADRILLO]: 'ladrillos de piedra', [B.PAJA]: 'fardos de paja', [B.ANTORCHA]: 'antorchas', [I.PALO]: 'palos', [I.CARBON]: 'carbones', [I.LINGOTE]: 'lingotes', [I.MINERAL]: 'minerales de hierro', [I.CUARZO]: 'cuarzos', [I.LANA]: 'lanas', [I.CUERO]: 'cueros', [I.POLVORA]: 'medidas de pólvora' };
export const cuantos = (id, n) => `${n} ${n === 1 ? COSA[id].nombre.toLowerCase() : PLURAL[id] ?? COSA[id].nombre.toLowerCase()}`;
export const PESO = { [B.PIEDRA]: 2.4, [B.TIERRA]: 1.5, [B.ARENA]: 1.6, [B.GRAVA]: 1.7, [B.TRONCO_PINO]: 0.6, [B.TRONCO_ROBLE]: 0.7, [B.TABLAS]: 0.5, [B.VIEJAS]: 0.4, [B.VIGA]: 0.8, [B.ADOQUIN]: 2.2, [B.LADRILLO]: 2.4, [B.PAJA]: 0.2, [B.VIDRIO]: 1.2, [B.LAJA]: 2.2, [B.LENTE]: 14, [B.NIEVE]: 0.5, [B.HORNO]: 2.2, [B.MESA]: 0.6 };
export const ALCANCE = { [B.PIEDRA]: 5, [B.TIERRA]: 2, [B.ARENA]: 0, [B.GRAVA]: 0, [B.TRONCO_PINO]: 6, [B.TRONCO_ROBLE]: 6, [B.TABLAS]: 4, [B.VIEJAS]: 4, [B.VIGA]: 9, [B.ADOQUIN]: 3, [B.LADRILLO]: 7, [B.PAJA]: 4, [B.VIDRIO]: 3, [B.LAJA]: 5, [B.NIEVE]: 2 };
export const esSolido = (id) => id !== B.AIRE && id !== B.ANTORCHA && id !== B.MATA;
export const esTronco = (id) => id === B.TRONCO_PINO || id === B.TRONCO_ROBLE;
export const esHoja = (id) => id === B.HOJA_PINO || id === B.HOJA_ROBLE;
// how each block sounds, scatters and leaves dust
export const materia = (id) => { if ([B.TIERRA, B.PASTO].includes(id)) { return 'tierra'; } if ([B.ARENA, B.GRAVA].includes(id)) { return 'arena'; } if (id === B.NIEVE) { return 'nieve'; } if (esHoja(id) || id === B.MATA || id === B.PAJA) { return 'hoja'; } if ([7, 9, 11, 12, 13, 22, 24, 26, 27, 31, 32, 25].includes(id)) { return 'madera'; } if (id === B.VIDRIO || id === B.LENTE) { return 'vidrio'; } if (id === B.LINTERNA) { return 'metal'; } return 'piedra'; };

// The eight places a song can fall into, all of them the inside of something that sounds.
// Each one has colors for calm, rise, climax, bridge and verse, in that order.
import * as THREE from 'three';

const c = (h) => new THREE.Color(h),
  P = (cielo, fondo, acento, segundo, llave = '#fff0dd') => ({
    cielo: c(cielo),
    fondo: c(fondo),
    acento: c(acento),
    segundo: c(segundo),
    llave: c(llave),
  });
export const MUNDOS = [
  {
    id: 'vinilo',
    nombre: 'Vinilo',
    secciones: [
      P('#0b1430', '#27407e', '#5aa2ff', '#ffb45a'),
      P('#1a1030', '#6a2f7c', '#e070ff', '#ffc060'),
      P('#2a0b16', '#a02c3c', '#ff5a4a', '#ffd060'),
      P('#07201f', '#1c6a66', '#38e0c8', '#ff9a6a'),
      P('#15102c', '#4a3a8c', '#ff9a3c', '#6ab0ff'),
    ],
  },
  {
    id: 'piano',
    nombre: 'Piano',
    secciones: [
      P('#101722', '#3a5068', '#8fc4ff', '#ffd9a0'),
      P('#1d1520', '#6c4a5c', '#ffa0b8', '#ffe0a0'),
      P('#24130a', '#94552a', '#ffa53c', '#fff0c0'),
      P('#0c1c1c', '#2f6664', '#6ee0d0', '#ffd9a0'),
      P('#1a140f', '#6a5038', '#ffc478', '#9ad0ff'),
    ],
  },
  {
    id: 'cinta',
    nombre: 'Cinta',
    secciones: [
      P('#14160c', '#565a2c', '#d8d060', '#ff8a50'),
      P('#201408', '#7c4a1c', '#ffa040', '#60d0c0'),
      P('#260e0a', '#98381c', '#ff6a30', '#ffe080'),
      P('#0a1a1c', '#24606a', '#50c8d8', '#ffb060'),
      P('#1c120a', '#6c4424', '#ff9450', '#80d8c8'),
    ],
  },
  {
    id: 'arena',
    nombre: 'Arena',
    secciones: [
      P('#0c1626', '#33567c', '#74b4f0', '#ffd49a'),
      P('#20140f', '#805034', '#ffae6a', '#9ad8ff'),
      P('#280f12', '#a04040', '#ff7a58', '#ffe6a8'),
      P('#0b1d18', '#2c6c58', '#62e0ae', '#ffd49a'),
      P('#1c1520', '#5c4a70', '#d8a0ff', '#ffcf8a'),
    ],
  },
  {
    id: 'cristal',
    nombre: 'Cristal',
    secciones: [
      P('#081826', '#1f6088', '#58d0ff', '#ff90c8'),
      P('#140f30', '#4c3a9c', '#a088ff', '#80f0ff'),
      P('#221204', '#865018', '#ffb04a', '#90f0ff'),
      P('#06201c', '#187262', '#40f0c0', '#ffa8d8'),
      P('#0c1430', '#2f4a9c', '#70a0ff', '#ffa0e0'),
    ],
  },
  {
    id: 'organo',
    nombre: 'Órgano',
    secciones: [
      P('#0c1420', '#2f4666', '#80b0ff', '#ffc870'),
      P('#1c100c', '#70402c', '#ff9a58', '#90b8ff'),
      P('#24100a', '#963c1a', '#ffb030', '#ff6048'),
      P('#0a1a16', '#2a5c4c', '#70d8a8', '#ffd080'),
      P('#18101c', '#523460', '#d080ff', '#ffc060'),
    ],
  },
  {
    id: 'valvulas',
    nombre: 'Válvulas',
    secciones: [
      P('#100c18', '#3c2c5c', '#a07aff', '#ff9a40'),
      P('#1e0c0a', '#74281c', '#ff7038', '#a080ff'),
      P('#280806', '#a42410', '#ff4a24', '#ffd050'),
      P('#0a1620', '#224e70', '#4ab0ff', '#ff9a40'),
      P('#1c0e08', '#6c3414', '#ff8a2c', '#8a90ff'),
    ],
  },
  {
    id: 'modular',
    nombre: 'Modular',
    secciones: [
      P('#08181c', '#1c5a68', '#40d8e8', '#ff70a0'),
      P('#1a1606', '#6e5a14', '#ffcf3a', '#7a90ff'),
      P('#150a2c', '#4c2090', '#a24cff', '#50f0e0'),
      P('#0a1c0e', '#286830', '#70f060', '#ff80c0'),
      P('#0c1420', '#2a4a70', '#50b0ff', '#ffd040'),
    ],
  },
];
export const mundoDe = (id) => MUNDOS.find((m) => m.id === id) ?? MUNDOS[0];
export { mundoPara } from './caracter.js';

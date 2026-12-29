// Flat drawings used by the menus: the sign with the bitten moon, the four poses and a silhouette for each figure. Written by hand as paths.
export const LOGO = `<svg viewBox="0 0 760 210" role="img" aria-label="QUIETO"><g class="tubo-letra"><path d="M62 40h34a40 40 0 0 1 40 40v44a40 40 0 0 1-40 40H62a40 40 0 0 1-40-40V80a40 40 0 0 1 40-40zM104 132l34 44"/><path d="M170 40v86a38 38 0 0 0 38 38h12a38 38 0 0 0 38-38V40"/><path d="M304 40v124"/><path d="M432 40h-78v124h78M354 102h58"/><path d="M466 40h104M518 40v124"/></g>
<g class="tubo-luna"><path d="M668 102V38a64 64 0 1 0 64 64z"/></g><g class="tubo-queso"><circle cx="634" cy="86" r="8"/><circle cx="650" cy="132" r="11"/><circle cx="696" cy="124" r="7"/></g><g class="tubo-parte"><path d="M686 84V34a50 50 0 0 1 50 50z"/></g></svg>`;
const cuerpo = 'fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"';
export const ICONO_POSE = {
  1: `<svg viewBox="0 0 32 32" ${cuerpo}><circle cx="16" cy="8" r="3.6"/><path d="M16 12v9M16 14 7 8M16 14l9-6M16 21l-5 8M16 21l5 8"/></svg>`,
  2: `<svg viewBox="0 0 32 32" ${cuerpo}><circle cx="17.5" cy="9.5" r="3.6"/><path d="M15 12v10M15 14l-3 9M15 14l4 9M15 22l-3 8M15 22l3 8"/></svg>`,
  3: `<svg viewBox="0 0 32 32" ${cuerpo}><circle cx="12" cy="9" r="3.6"/><path d="M12 13v11M12 15l5 7M12 24h12M24 24v5M12 24l8 4"/></svg>`,
  4: `<svg viewBox="0 0 32 32" ${cuerpo}><circle cx="15" cy="8" r="3.6"/><path d="M15 12v10M15 14l9-2 1-8M15 14l-5 8M15 22l-4 8M15 22l4 8"/></svg>`,
};
// the order of the moment has its own shape as well as its colour: an octagon with a hand, a triangle, somebody walking
export const ORDEN = {
  visto: '<svg viewBox="0 0 48 48"><path fill="#fff" d="M15 2h18l13 13v18L33 46H15L2 33V15z"/><path fill="none" stroke="#b3140d" stroke-width="4.4" stroke-linecap="round" d="M17 26V16M22.300 24V12.500M27.600 24V13M32.700 26V17M15.500 28l-4-4.500"/><path fill="#b3140d" d="M14.800 24h20.100v5.500a9.500 9.500 0 0 1-9.500 9.500H24c-4.500 0-7-3-9.200-8z"/></svg>',
  viene: '<svg viewBox="0 0 48 48"><path fill="#1a1205" stroke="#1a1205" stroke-width="4" stroke-linejoin="round" d="M24 5l20 36H4z"/><path stroke="#ffd36b" stroke-width="5" stroke-linecap="round" d="M24 18v11M24 36v.5"/></svg>',
  libre: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4.600" stroke-linecap="round" stroke-linejoin="round"><circle cx="27" cy="7.500" r="4.200" fill="currentColor" stroke="none"/><path d="M25 16l-3 12 7 6 1 10M22 28l-3 8-7 6M25 16l6 6 6 1M25 16l-8 4-2 7"/></svg>',
  trabado: '<svg viewBox="0 0 48 48"><path fill="currentColor" d="M28 3L9 27h12l-3 18 20-25H26z"/></svg>',
  oscuro: '<svg viewBox="0 0 48 48"><path fill="currentColor" d="M31 5a20 20 0 1 0 12 28A17 17 0 0 1 31 5z"/></svg>',
  bien: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M7 26l11 12L41 11"/></svg>',
};
// 24 x 24: horns and mane, big ears and tail, long neck and lyre
export const FIGURA = [
  'M3 5c0 3 2 4.500 4.500 4.500C8 7 10 6 12 6s4 1 4.500 3.500C19 9.500 21 8 21 5c1.500 4 0 7-3 8l2 9H4l2-9C3 12 1.500 9 3 5z',
  'M5 5a3.200 3.200 0 0 1 5 1.500h4A3.200 3.200 0 0 1 19 5c.8 2.500 0 4.500-2 5.500L12 15l-5-4.500C5 9.500 4.200 7.500 5 5zM9 15h6l1 7H8zM16.500 20c3 .5 5-1 4.500-4 2.500 4 0 7-4.500 6.200z',
  'M4 2c-1 6 1 9 4 11l2.500 1V8.500L8 7.500 11 6c.5-2 3.500-2 3.500.5L14 14l2-1c3-2 5-5 4-11 3.500 6 1.500 11-3 13.500L15.500 17l1 5h-1.500l-1.500-5h-2l-1.500 5H8.500l1-5L7 15.500C2.500 13 .5 8 4 2z',
];
export const ICONO = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#0b0a18"/><path d="M34 32V8a24 24 0 1 0 24 24z" transform="translate(-3 1)" fill="#ffd36b"/><circle cx="22" cy="28" r="4" fill="#e39a2d"/><circle cx="30" cy="44" r="5" fill="#e39a2d"/><circle cx="46" cy="16" r="5" fill="#ff3b30"/></svg>`;
// The lettering of the house: one bent tube per stroke, drawn by hand on a 120-high grid. [width, path]
const LETRA = {
  A: [68, 'M6 100V54a28 33 0 0 1 56 0V100M6 74H62'], B: [66, 'M8 20H38a19 19 0 0 1 0 38H8M38 58a21 21 0 0 1 0 42H8V20'], C: [66, 'M60 36A26 26 0 0 0 8 46V74A26 26 0 0 0 60 84'], D: [70, 'M8 20H32a30 30 0 0 1 30 30V70a30 30 0 0 1-30 30H8Z'], E: [62, 'M56 20H8V100H56M8 60H46'], F: [60, 'M56 20H8V100M8 60H46'],
  G: [68, 'M60 36A26 26 0 0 0 8 46V74A26 26 0 0 0 60 74V62H38'], H: [68, 'M8 20V100M60 20V100M8 60H60'], I: [16, 'M8 20V100'], J: [54, 'M46 20V78a20 20 0 0 1-40 2'], L: [58, 'M8 20V100H54'], M: [80, 'M8 100V20L40 66L72 20V100'], N: [68, 'M8 100V20L60 100V20'], O: [68, 'M34 20a26 26 0 0 1 26 26V74a26 26 0 0 1-52 0V46a26 26 0 0 1 26-26Z'],
  P: [66, 'M8 100V20H38a22 22 0 0 1 0 44H8'], Q: [70, 'M34 20a26 26 0 0 1 26 26V74a26 26 0 0 1-52 0V46a26 26 0 0 1 26-26ZM42 78L62 104'], R: [66, 'M8 100V20H38a22 22 0 0 1 0 44H8M34 64L60 100'], S: [66, 'M56 34A22 18 0 0 0 10 39C10 62 58 55 58 80A24 21 0 0 1 8 84'], T: [64, 'M4 20H60M32 20V100'], U: [68, 'M8 20V74a26 26 0 0 0 52 0V20'], V: [68, 'M6 20L34 100L62 20'],
  X: [66, 'M8 20L58 100M58 20L8 100'], Y: [66, 'M6 20L33 58L60 20M33 58V100'], Z: [66, 'M8 20H58L8 100H58'], 0: [68, 'M34 20a26 26 0 0 1 26 26V74a26 26 0 0 1-52 0V46a26 26 0 0 1 26-26Z'], 1: [36, 'M8 38L28 20V100'], 2: [66, 'M10 42A23 22 0 0 1 56 42C56 64 8 74 8 100H58'], 3: [66, 'M10 33A22 19 0 1 1 32 58A23 21 0 1 1 8 85'], 4: [66, 'M44 100V20L8 74H60'], 5: [66, 'M54 20H14L10 56A24 23 0 1 1 8 86'],
  6: [66, 'M50 22C24 30 8 50 8 76A25 24 0 1 0 12 62'], 7: [64, 'M8 20H58L26 100'], 8: [66, 'M33 58A19 19 0 1 1 33.1 58A21 21 0 1 1 33 58'], 9: [66, 'M16 98C42 90 58 70 58 44A25 24 0 1 0 54 58'], ':': [18, 'M9 48V49M9 88V89'], '.': [18, 'M9 99V100'], '¡': [16, 'M8 100V44M8 21V20'], '!': [16, 'M8 20V76M8 99V100'], ' ': [34, ''],
}, TILDE = { Á: 'A', É: 'E', Í: 'I', Ó: 'O', Ú: 'U', Ñ: 'N' };
// a line of text as glass tube. With `tinta` it is ink on paper and does not glow
export function rotulo(texto, tinta = false) {
  let x = 6, d = ''; for (const q of texto.toUpperCase()) { const base = TILDE[q] ?? q, g = LETRA[base]; if (!g) { continue; } if (g[1]) { d += `<path transform="translate(${x} 0)" d="${g[1]}${q === 'Ñ' ? 'M20 4H48' : TILDE[q] ? `M${g[0] / 2 - 5} 8L${g[0] / 2 + 9} -6` : ''}"/>`; } x += g[0] + 15; }
  return `<svg class="rotulo-tubo${tinta ? ' tinta' : ''}" viewBox="0 -14 ${x} 128" style="aspect-ratio:${x}/128" role="img" aria-label="${texto}">${d}</svg>`;
}

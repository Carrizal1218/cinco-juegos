// Quality levels. The automatic mode lowers or raises the inner resolution first and the level only when that is not enough.
export const NIVELES = {
  baja: { nombre: 'Baja', pixeles: 0.92e6, sombras: 1024, cadaSombra: [1, 3, 12], taps: 4, fino: false, bruma: 9, brumaMitad: true, ao: false, luz: 2, detalle: [9, 34], pasto: 20, matas: 18, reflejos: 8, nubes: 7, textura: 512, nitidez: 2, particulas: 0.45 },
  media: { nombre: 'Media', pixeles: 2.1e6, sombras: 2048, cadaSombra: [1, 2, 8], taps: 6, fino: true, bruma: 14, brumaMitad: true, ao: true, luz: 1, detalle: [16, 52], pasto: 40, matas: 46, reflejos: 18, nubes: 14, textura: 1024, nitidez: 8, particulas: 1 },
  alta: { nombre: 'Alta', pixeles: 3.7e6, sombras: 3072, cadaSombra: [1, 1, 5], taps: 10, fino: true, bruma: 20, brumaMitad: false, ao: true, luz: 1, detalle: [24, 72], pasto: 58, matas: 64, reflejos: 26, nubes: 20, textura: 1024, nitidez: 16, particulas: 1.3 },
};
export const ORDEN = ['baja', 'media', 'alta'];

export function nivelInicial(gl) {
  const x = gl.getExtension('WEBGL_debug_renderer_info'), n = String(x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)); if (/swiftshader|llvmpipe|intel|mali|adreno [1-6]/i.test(n) || (navigator.deviceMemory ?? 8) < 6) { return 'baja'; } if (/M[1-9] (Pro|Max|Ultra)|RTX|RX [67]\d{3}/i.test(n)) { return 'media'; } return 'media';
}
// Watches the frame time and moves the inner resolution so that the game stays fluid
export class Regulador {
  constructor() { this.paciencia = 60e3; this.nueva(); }
  nueva() { this.techo = 1; this.desde = 0; this.escala = 1; this.suma = 0; this.n = 0; this.malos = 0; this.buenos = 0; this.calma = 3; }
  mide(ms, auto) { // returns 1 when the scale changed, -1 when even the smallest scale is not enough
    if (ms > 250) { return 0; } this.suma += ms; this.n++; this.desde += ms; if (this.suma < 900) { return 0; } const m = this.suma / this.n; this.suma = this.n = 0; this.media = m; if (this.calma > 0) { this.calma--; return 0; } if (!auto) { return 0; }
    if (m > 18.6) { this.malos++; this.buenos = 0; } else if (m < 17.2) { this.buenos++; this.malos = 0; } else { this.malos = this.buenos = 0; }
    if (this.malos >= 2) { this.malos = 0; this.calma = 2; if (this.escala <= 0.6) { return -1; } this.techo = this.escala * 0.95; if (this.desde < this.paciencia * 1.5) { this.paciencia = Math.min(900e3, this.paciencia * 2); } this.desde = 0; /* a screen that waits for its own beat hides how much room is left, so the only way to know is to try: each failure makes the next try later */ this.escala = Math.max(0.6, this.escala * Math.max(0.82, Math.sqrt(16.4 / m))); return 1; } if (this.buenos >= 9) { this.buenos = 0; const tope = this.desde > this.paciencia ? 1 : this.techo; if (this.escala < tope - 0.01) { this.calma = 2; this.escala = Math.min(tope, this.escala * 1.08); if (tope === 1) { this.techo = this.escala; this.desde = 0; } return 1; } } return 0;
  }
}

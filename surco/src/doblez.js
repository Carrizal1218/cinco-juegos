// The idea of the game in four seconds: the wave of a song bends, becomes the floor, and the cube jumps along it.
const N = 46,
  CICLO = 5.2,
  suave = (v) => {
    const u = Math.min(1, Math.max(0, v));
    return u * u * (3 - 2 * u);
  };
const ALTO = Array.from({ length: N }, (_, i) => {
  const e = i / N;
  return (
    (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, e * 1.25)) ** 0.6) *
    (0.42 + 0.58 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.63)))
  );
});
const COLORES = ['#5aa2ff', '#ffa63d', '#c46bff', '#ff5a4d', '#2fd6a8'];
export function dibujarDoblez(l) {
  const c = l.getContext('2d'),
    dpr = Math.min(2, devicePixelRatio || 1);
  const pinta = () => {
    // it lives as long as its screen
    if (!l.isConnected) {
      return;
    }
    requestAnimationFrame(pinta);
    const w = l.clientWidth,
      a = l.clientHeight;
    if (!w) {
      return;
    }
    if (l.width !== Math.round(w * dpr)) {
      l.width = Math.round(w * dpr);
      l.height = Math.round(a * dpr);
    }
    const t = (performance.now() / 1000) % CICLO,
      u = suave((t - 1.1) / 1.1) * (1 - suave((t - 4.75) / 0.45)),
      paso = w / N,
      piso = a * 0.66;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, w, a);
    for (let i = 0; i < N; i++) {
      // each bar folds a little after the one before, like a sheet that is laid down
      const q = suave(u * 2 - i / N),
        h = ALTO[i] * a * 0.92,
        arriba = (a - h) / 2,
        // standing: centered on its axis; laid down: it hangs from the line of the floor
        y = arriba + (piso - arriba) * q - Math.sin(Math.PI * q) * a * 0.14,
        alto = h + (h * 0.34 - h) * q;
      c.fillStyle = COLORES[Math.floor((i / N) * COLORES.length)];
      c.fillRect(i * paso + 0.5, y, Math.max(1, paso - 1.5), alto);
    }
    if (u > 0.02) {
      const s = Math.max(0, (t - 2.3) / 0.62),
        k = s % 1,
        x = w * (0.1 + 0.8 * Math.min(1, Math.max(0, (t - 1.9) / 2.9))),
        lado = a * 0.2,
        y = piso - lado - (t > 2.3 ? 4 * k * (1 - k) * a * 0.34 : 0);
      c.globalAlpha = suave(u * 1.6 - 0.5);
      c.fillStyle = 'rgb(246 243 234)';
      c.fillRect(0, piso - 2, w * u, 2);
      c.save();
      c.translate(x, y + lado / 2);
      c.rotate(t > 2.3 ? (k * Math.PI) / 2 : 0);
      c.fillStyle = '#ff5fb0';
      c.fillRect(-lado / 2, -lado / 2, lado, lado);
      c.fillStyle = '#101418';
      c.fillRect(-lado * 0.32, -lado * 0.32, lado * 0.64, lado * 0.64);
      c.restore();
      c.globalAlpha = 1;
    }
  };
  pinta();
}

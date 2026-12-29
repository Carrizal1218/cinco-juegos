// Every effect is made here, out of tones that ring and die: strings, wood, glass, metal. There is no noise in any of them.
// They are tuned to the key of the song, so jumping sounds like playing along.
const FS = 44100,
  TAU = Math.PI * 2;
let sem = 1;
const az = () => {
    sem = (sem * 48271) % 2147483647;
    return sem / 2147483647;
  },
  r = (a, b) => a + (b - a) * az();
const nuevo = (s) => new Float32Array(Math.ceil(s * FS));
// a body that was hit: partials [ratio, level, seconds it lasts]
function modos(v, f, ps, { t0 = 0, k = 1, ataque = 0.001, baja = 0, caida = 0.03 } = {}) {
  for (const [q, a, d] of ps) {
    let fase = r(0, 0.6);
    const i0 = Math.floor(t0 * FS),
      n = Math.min(v.length - i0, Math.ceil(d * 5 * FS));
    for (let i = 0; i < n; i++) {
      const t = i / FS,
        w = f * q * (1 + baja * Math.exp(-t / caida));
      if (w > 17000) {
        break;
      }
      fase += (TAU * w) / FS;
      v[i0 + i] += k * a * Math.sin(fase) * Math.exp(-t / d) * Math.min(1, t / ataque);
    }
  }
  return v;
}
// a glide between two notes, with its harmonics
function desliza(
  v,
  f0,
  f1,
  dura,
  { t0 = 0, k = 1, arm = [1, 0.4, 0.2], forma = (u) => u, vol = (u) => Math.sin(Math.PI * u) } = {},
) {
  const i0 = Math.floor(t0 * FS),
    n = Math.min(v.length - i0, Math.floor(dura * FS));
  let fase = 0;
  for (let i = 0; i < n; i++) {
    const u = i / n;
    fase += (TAU * f0 * (f1 / f0) ** forma(u)) / FS;
    let s = 0;
    for (let h = 0; h < arm.length; h++) {
      s += arm[h] * Math.sin(fase * (h + 1));
    }
    v[i0 + i] += k * s * vol(u);
  }
  return v;
}
// a plucked string: the shape of the finger travels back and forth and loses its edges
function cuerda(v, f, dura, { t0 = 0, k = 1, donde = 0.18, apaga = 0.5 } = {}) {
  const L = FS / f,
    n = Math.floor(L),
    b = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const u = i / n;
    b[i] = u < donde ? u / donde : (1 - u) / (1 - donde);
  }
  let m = 0;
  for (const q of b) {
    m += q / n;
  }
  for (let i = 0; i < n; i++) {
    b[i] = (b[i] - m) * 2;
  }
  const i0 = Math.floor(t0 * FS),
    N = Math.min(v.length - i0, Math.floor(dura * FS));
  let p = 0,
    ant = 0;
  const g = 0.001 ** (1 / (f * dura * 0.9));
  for (let i = 0; i < N; i++) {
    const s = b[p];
    b[p] = g * (s * (1 - apaga * 0.5) + ant * apaga * 0.5);
    ant = s;
    p = (p + 1) % n;
    v[i0 + i] += k * s * Math.min(1, i / 40) * Math.min(1, (N - i) / 900);
  }
  return v;
}
const MADERA = [
    [1, 1, 0.05],
    [2.76, 0.45, 0.028],
    [5.4, 0.22, 0.014],
    [8.9, 0.1, 0.007],
  ],
  VIDRIO = [
    [1, 1, 0.28],
    [2.32, 0.6, 0.2],
    [4.25, 0.42, 0.13],
    [6.63, 0.25, 0.08],
    [9.38, 0.14, 0.05],
  ],
  CAMPANA = [
    [0.5, 0.25, 0.9],
    [1, 1, 0.7],
    [2, 0.5, 0.5],
    [2.76, 0.3, 0.32],
    [4.07, 0.22, 0.2],
    [5.4, 0.16, 0.12],
  ],
  METAL = [
    [1, 0.8, 0.5],
    [1.47, 0.6, 0.4],
    [2.09, 0.5, 0.34],
    [2.56, 0.45, 0.3],
    [3.38, 0.35, 0.22],
    [4.6, 0.25, 0.15],
    [6.1, 0.15, 0.1],
  ],
  PIANO = [
    [1, 1, 0.7],
    [2.002, 0.55, 0.5],
    [3.007, 0.32, 0.35],
    [4.016, 0.2, 0.25],
    [5.03, 0.13, 0.18],
    [6.05, 0.08, 0.12],
  ];
const A = 220,
  st = (n) => 2 ** (n / 12); // everything is written over the note la and moved later to the song's
// name: [seconds, variations, volume, function(v, which)]
const RECETAS = {
  salto: [
    0.3,
    5,
    0.5,
    (v, i) => {
      modos(
        v,
        A * 2 * st([0, 3, 7, 10, 12][i]),
        [
          [1, 0.8, 0.045],
          [2.01, 0.3, 0.03],
          [3.9, 0.12, 0.012],
        ],
        { baja: -0.32, caida: 0.018 },
      );
      modos(v, 950 + 60 * i, MADERA, { k: 0.3 });
    },
  ],
  // over the jump, only when it lands on the beat
  clavo: [
    0.8,
    5,
    0.2,
    (v, i) => {
      modos(v, A * 4 * st([0, 3, 7, 10, 12][i]), [
        [1, 1, 0.2],
        [2.003, 0.34, 0.11],
        [3.01, 0.14, 0.06],
      ]);
    },
  ],
  cae: [
    0.35,
    4,
    0.5,
    (v, i) => {
      modos(v, 66 + 3 * i, [[1, 1, 0.075]], { baja: 1.3, caida: 0.02 });
      modos(v, 330 + 25 * i, MADERA, { k: 0.38 });
    },
  ],
  tecla: [
    1.6,
    7,
    0.5,
    (v, i) => {
      modos(v, A * st([0, 3, 5, 7, 10, 12, 15][i]), PIANO, { ataque: 0.002 });
      modos(v, 180, MADERA, { k: 0.12 });
    },
  ],
  trampolin: [
    0.6,
    3,
    0.55,
    (v, i) => {
      desliza(v, 90 + 8 * i, 420 + 30 * i, 0.26, {
        arm: [1, 0.35, 0.22, 0.1],
        forma: (u) => Math.sqrt(u),
        vol: (u) => Math.min(1, u * 40) * (1 - u) ** 1.5,
      });
      modos(v, 58, [[1, 1, 0.09]], { baja: 1, caida: 0.03, k: 0.8 });
      modos(
        v,
        A * 2 * st([0, 7, 12][i]),
        [
          [1, 0.4, 0.12],
          [2, 0.2, 0.08],
        ],
        { t0: 0.03 },
      );
    },
  ],
  orbe: [
    1.1,
    4,
    0.42,
    (v, i) => {
      const n = [0, 7, 12, 15][i];
      modos(v, A * 2 * st(n), CAMPANA);
      modos(
        v,
        A * 4 * st(n + 7),
        [
          [1, 0.35, 0.2],
          [2, 0.12, 0.1],
        ],
        { t0: 0.035 },
      );
    },
  ],
  volteo: [
    0.5,
    2,
    0.4,
    (v, i) => {
      desliza(v, i ? 700 : 180, i ? 180 : 700, 0.24, { arm: [1, 0.18], forma: (u) => u * u * (3 - 2 * u) });
      desliza(v, (i ? 700 : 180) * 1.5, (i ? 180 : 700) * 1.5, 0.24, { k: 0.3, arm: [1], t0: 0.02 });
      modos(v, A * 2, [[1, 0.3, 0.08]], { t0: 0.2 });
    },
  ],
  gira: [
    0.18,
    3,
    0.46,
    (v, i) =>
      modos(
        v,
        620 + 90 * i,
        [
          [1, 1, 0.022],
          [2.4, 0.4, 0.012],
        ],
        { baja: 0.25, caida: 0.01 },
      ),
  ],
  empuje: [
    0.24,
    3,
    0.36,
    (v, i) =>
      desliza(v, 95 + 12 * i, 170 + 14 * i, 0.2, { arm: [1, 0.6, 0.35, 0.18], vol: (u) => Math.min(1, u * 20) * (1 - u) ** 2 }),
  ],
  tensa: [
    0.4,
    2,
    0.34,
    (v, i) =>
      desliza(v, 130 + 14 * i, 250 + 20 * i, 0.3, {
        arm: [1, 0.5, 0.33, 0.25, 0.2],
        forma: (u) => u,
        vol: (u) => 0.5 * Math.min(1, u * 14) * (1 - u) ** 0.7,
      }),
  ],
  suelta: [
    1.4,
    5,
    0.6,
    (v, i) => {
      const f = A * st([0, 3, 7, 10, 12][i]);
      cuerda(v, f, 1.3, { donde: 0.13, apaga: 0.35 });
      cuerda(v, f * 2.003, 0.8, { k: 0.25, donde: 0.3 });
    },
  ],
  portal: [
    1.3,
    3,
    0.5,
    (v, i) => {
      [0, 7, 12, 16 - (i === 1)].forEach((n, k) =>
        desliza(v, A * st(n - 5), A * 2 * st(n), 0.5, {
          t0: 0.03 * k,
          k: 0.3,
          arm: [1, 0.2],
          forma: (u) => u ** 0.6,
          vol: (u) => Math.sin(Math.PI * u ** 0.6),
        }),
      );
      modos(v, A * 4, CAMPANA, { t0: 0.22, k: 0.4 });
    },
  ],
  oro: [
    1.6,
    1,
    0.5,
    (v) => {
      [0, 4, 7, 12].forEach((n, k) => modos(v, A * 4 * st(n), CAMPANA, { t0: 0.06 * k, k: 0.55 }));
    },
  ],
  punto: [
    0.8,
    1,
    0.44,
    (v) => {
      modos(v, A * 2, CAMPANA, { k: 0.6 });
      modos(v, A * 3, CAMPANA, { t0: 0.09, k: 0.6 });
    },
  ],
  borra: [
    0.4,
    1,
    0.35,
    (v) => {
      modos(
        v,
        A * 2,
        CAMPANA.map(([q, a, d]) => [q, a, d * 0.2]),
      );
      modos(
        v,
        A * 1.335,
        CAMPANA.map(([q, a, d]) => [q, a, d * 0.2]),
        { t0: 0.08 },
      );
    },
  ],
  choque: [
    1.5,
    4,
    0.75,
    (v, i) => {
      modos(
        v,
        48 + 2 * i,
        [
          [1, 1.2, 0.16],
          [2.1, 0.3, 0.06],
        ],
        { baja: 2.2, caida: 0.03 },
      );
      for (let k = 0; k < 26; k++) {
        const t = (k / 26) ** 1.6 * 0.5;
        modos(
          v,
          r(900, 3600),
          VIDRIO.map(([q, a, d]) => [q * r(0.97, 1.03), a, d * r(0.15, 0.6)]),
          { t0: t, k: 0.17 * (1 - t) },
        );
      }
      modos(v, 210 + 20 * i, METAL, { k: 0.25 });
      desliza(v, 900, 120, 0.28, { k: 0.18, arm: [1, 0.5, 0.33], vol: (u) => (1 - u) ** 2 });
    },
  ],
  record: [
    1.6,
    1,
    0.42,
    (v) => {
      [0, 7, 12, 16, 19].forEach((n, k) => modos(v, A * 2 * st(n), PIANO, { t0: 0.07 * k, k: 0.5 }));
    },
  ],
  final: [
    4,
    1,
    0.6,
    (v) => {
      [-12, 0, 7, 12, 16, 19, 24].forEach((n, k) => {
        modos(
          v,
          A * st(n),
          PIANO.map(([q, a, d]) => [q, a, d * 2.4]),
          { t0: 0.045 * k, k: 0.36 },
        );
      });
      [24, 28, 31, 36].forEach((n, k) => modos(v, A * st(n), CAMPANA, { t0: 0.4 + 0.11 * k, k: 0.25 }));
      modos(v, 55, [[1, 0.8, 0.5]], { baja: 1, caida: 0.04 });
    },
  ],
  aterriza: [
    1,
    1,
    0.8,
    (v) => {
      modos(v, 44, [[1, 1.2, 0.2]], { baja: 2.4, caida: 0.04 });
      modos(v, 160, METAL, { k: 0.3 });
      modos(v, 280, MADERA, { k: 0.6 });
    },
  ],
  parte: [
    0.12,
    4,
    0.42,
    (v, i) =>
      modos(v, 1300 * st(3 * i), [
        [1, 1, 0.012],
        [2.3, 0.4, 0.007],
      ]),
  ],
  mueve: [
    0.12,
    3,
    0.44,
    (v, i) =>
      modos(v, 1500 + 120 * i, [
        [1, 1, 0.012],
        [2.7, 0.3, 0.006],
      ]),
  ],
  elige: [
    0.5,
    1,
    0.32,
    (v) => {
      modos(v, A * 3, [
        [1, 1, 0.07],
        [2, 0.3, 0.04],
      ]);
      modos(
        v,
        A * 4,
        [
          [1, 1, 0.1],
          [2, 0.3, 0.05],
        ],
        { t0: 0.055 },
      );
      modos(v, 700, MADERA, { k: 0.4 });
    },
  ],
  vuelve: [
    0.4,
    1,
    0.3,
    (v) => {
      modos(v, A * 3, [[1, 1, 0.05]]);
      modos(v, A * 2, [[1, 1, 0.08]], { t0: 0.055 });
      modos(v, 520, MADERA, { k: 0.4 });
    },
  ],
  valor: [
    0.1,
    1,
    0.44,
    (v) =>
      modos(v, 900, [
        [1, 1, 0.014],
        [2.1, 0.4, 0.008],
      ]),
  ],
  pulso: [
    0.2,
    2,
    0.6,
    (v, i) =>
      modos(v, i ? 1320 : 880, [
        [1, 1, 0.03],
        [2, 0.3, 0.015],
      ]),
  ],
  dobla: [
    3.4,
    1,
    0.42,
    (v) => {
      for (let k = 0; k < 6; k++) {
        desliza(v, 55 * 2 ** (k / 2), 55 * 2 ** (k / 2 + 2), 3.1, {
          k: 0.16,
          arm: [1, 0.28, 0.12],
          forma: (u) => u * u,
          vol: (u) => Math.sin(Math.PI * Math.min(1, (k + 1.5) / 7)) * u ** 1.4 * Math.min(1, (1 - u) * 14),
        });
      }
    },
  ],
};
export function crearSonidos(audio) {
  const banco = {};
  let tono = 0,
    listo = false;
  const ult = {};
  return {
    // builds them a few at a time so the page never stops
    async hacer(avisa) {
      const ctx = audio.abrir(),
        k = Object.entries(RECETAS);
      let i = 0;
      for (const [n, [s, v, vol, f]] of k) {
        banco[n] = { vol, b: [] };
        for (let q = 0; q < v; q++) {
          sem = 1 + n.length * 977 + q * 131;
          const d = nuevo(s);
          f(d, q);
          let m = 0;
          for (const x of d) {
            m = Math.max(m, Math.abs(x));
          }
          const fin = Math.min(400, d.length);
          for (let j = 0; j < d.length; j++) {
            d[j] *= (0.9 / m) * Math.min(1, (d.length - j) / fin);
          }
          const b = ctx.createBuffer(1, d.length, FS);
          b.copyToChannel(d, 0);
          banco[n].b.push(b);
        }
        avisa?.(++i / k.length);
        if (i % 3 === 0) {
          await new Promise((ok) => {
            setTimeout(ok);
          });
        }
      }
      listo = true;
    },
    banco,
    tonoDe(t) {
      tono = ((((t - 9 + 18) % 12) + 12) % 12) - 6;
    },
    // `x`: -1 left, 1 right; `cual` fixes the variation; `musical` ones follow the key of the song
    toca(n, { x = 0, vol = 1, cual = null, alto = 0, musical = true, espera = 0 } = {}) {
      if (!listo || !audio.despierto) {
        return null;
      }
      const e = banco[n];
      if (!e) {
        console.warn(`Falta el sonido ${n}`);
        return null;
      }
      const ctx = audio.ctx;
      let i = cual ?? Math.floor(Math.random() * e.b.length);
      if (cual === null && e.b.length > 1 && i === ult[n]) {
        i = (i + 1) % e.b.length;
      }
      ult[n] = i;
      i %= e.b.length;
      const s = ctx.createBufferSource();
      s.buffer = e.b[i];
      s.playbackRate.value = 2 ** (((musical ? tono : 0) + alto) / 12) * (musical ? 1 : 0.98 + 0.04 * Math.random());
      const g = ctx.createGain();
      g.gain.value = e.vol * vol;
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-0.8, Math.min(0.8, x));
      s.connect(g);
      g.connect(p);
      p.connect(audio.efectos);
      s.start(ctx.currentTime + espera);
      return {
        parar() {
          g.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
          s.stop(ctx.currentTime + 0.2);
        },
      };
    },
  };
}

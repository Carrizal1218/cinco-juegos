// Sound of the game, and above all its clock: the position on the level is read from the audio that is being heard.
export function crearAudio() {
  let ctx = null,
    musica,
    efectos,
    filtro,
    salida,
    fuente = null,
    cero = 0,
    ultimo = null,
    corr = null,
    volM = 0.85,
    volE = 0.8,
    compas = null;
  const fuerza = new WeakMap();
  const vivo = { sonando: false, desde: 0, pasa: 0 };
  function abrir() {
    if (ctx) {
      return ctx;
    }
    ctx = new (window.AudioContext ?? window.webkitAudioContext)({ latencyHint: 'interactive', sampleRate: 44100 });
    salida = ctx.createDynamicsCompressor();
    salida.threshold.value = -4;
    salida.ratio.value = 6;
    salida.attack.value = 0.003;
    salida.release.value = 0.12;
    salida.connect(ctx.destination);
    musica = ctx.createGain();
    musica.gain.value = volM;
    efectos = ctx.createGain();
    efectos.gain.value = volE;
    filtro = ctx.createBiquadFilter();
    filtro.type = 'lowpass';
    filtro.frequency.value = 20000;
    filtro.Q.value = 0.6;
    filtro.connect(musica);
    musica.connect(salida);
    efectos.connect(salida);
    // another program or a change of speakers can stop the sound at any time
    ctx.addEventListener('statechange', () => {
      if (ctx.state !== 'running') {
        api.alCortar?.();
      }
    });
    return ctx;
  }
  // The audio clock moves in small jumps; the one of the page is smooth but drifts. This follows the first with the calm of the second.
  function oido() {
    const ahora = performance.now() / 1000,
      lat = ctx.outputLatency || ctx.baseLatency || 0.012,
      q = ctx.currentTime - lat - ahora;
    if (corr === null || Math.abs(q - corr) > 0.05) {
      corr = q;
    } else {
      corr += (q - corr) * 0.03;
    }
    return { corr, ahora };
  }
  const api = {
    alCortar: null,
    abrir,
    get ctx() {
      return ctx;
    },
    vivo,
    get efectos() {
      return efectos;
    },
    get musica() {
      return musica;
    },
    get salida() {
      return salida;
    },
    async despertar() {
      abrir();
      if (ctx.state !== 'running') {
        await ctx.resume();
      }
      corr = null;
    },
    get despierto() {
      return ctx?.state === 'running';
    },
    async decodificar(bytes) {
      const c = new OfflineAudioContext(2, 1, 44100);
      return c.decodeAudioData(bytes);
    }, // always 44100, so the same song gives the same level on every machine
    volumen(m, e) {
      volM = m;
      volE = e;
      if (ctx) {
        musica.gain.setTargetAtTime(m, ctx.currentTime, 0.02);
        efectos.gain.setTargetAtTime(e, ctx.currentTime, 0.02);
      }
    },
    // Songs arrive as loud or as soft as they were made. All of them are brought to the same loudness, so the effects always keep their place.
    // It listens to 32 pieces spread over the song through the curve of the ear and forgets the quiet ones.
    nivelar(buffer, pcm) {
      const N = 32,
        L = Math.min(Math.floor(pcm.length / N), 35280),
        v = [];
      let techo = 0;
      for (let k = 0; k < N; k++) {
        const i0 = Math.floor(((k + 0.5) / N) * (pcm.length - L));
        let a1 = 0,
          a2 = 0,
          b1 = 0,
          b2 = 0,
          c1 = 0,
          c2 = 0,
          s = 0;
        for (let i = i0; i < i0 + L; i++) {
          const x = pcm[i],
            y = 1.53084 * x - 2.65098 * a1 + 1.16907 * a2 + 1.66366 * b1 - 0.7126 * b2,
            z = y - 2 * b1 + b2 + 1.98917 * c1 - 0.9892 * c2;
          a2 = a1;
          a1 = x;
          b2 = b1;
          b1 = y;
          c2 = c1;
          c1 = z;
          s += z * z;
          techo = Math.max(techo, Math.abs(x));
        }
        v.push(s / L);
      }
      const m = Math.max(...v),
        w = v.filter((q) => q > m * 0.03),
        db = 10 * Math.log10(w.reduce((s, q) => s + q, 0) / w.length + 1e-9);
      const g = Math.max(0.25, Math.min(2, 1.1 / Math.max(techo, 0.05), 10 ** ((-16.5 - db) / 20)));
      fuerza.set(buffer, g);
      return { db, g };
    },
    // starts the song at `desde` seconds; the clock counts from the moment it will be heard
    tocar(buffer, desde = 0, { entra = 0.004, espera = 0.03 } = {}) {
      api.parar(0.012);
      const cuando = ctx.currentTime + espera;
      fuente = ctx.createBufferSource();
      fuente.buffer = buffer;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, cuando);
      g.gain.linearRampToValueAtTime(fuerza.get(buffer) ?? 1, cuando + entra);
      fuente.connect(g);
      g.connect(filtro);
      fuente.start(cuando, Math.max(0, desde));
      fuente.g = g;
      cero = cuando - desde;
      vivo.sonando = true;
      vivo.desde = desde;
      ultimo = null;
      compas = null;
    },
    parar(sale = 0.05) {
      if (!fuente) {
        return;
      }
      const f = fuente;
      fuente = null;
      vivo.sonando = false;
      try {
        f.g.gain.cancelScheduledValues(ctx.currentTime);
        f.g.gain.setTargetAtTime(0, ctx.currentTime, sale / 3);
        f.stop(ctx.currentTime + sale * 2 + 0.01);
      } catch (e) {
        console.warn('No se pudo detener la canción:', e.message);
      }
    },
    // the needle lifting from the record: the song slows down and stops
    frenar(seg = 0.35) {
      if (!fuente) {
        return;
      }
      const f = fuente,
        t = ctx.currentTime;
      fuente = null;
      vivo.sonando = false;
      f.playbackRate.setValueAtTime(1, t);
      f.playbackRate.exponentialRampToValueAtTime(0.12, t + seg);
      f.g.gain.setValueAtTime(f.g.gain.value, t);
      f.g.gain.linearRampToValueAtTime(0, t + seg);
      f.stop(t + seg + 0.02);
    },
    apagar(si, seg = 0.25) {
      if (!ctx) {
        return;
      }
      filtro.frequency.cancelScheduledValues(ctx.currentTime);
      filtro.frequency.setTargetAtTime(si ? 420 : 20000, ctx.currentTime, seg / 3);
    },
    // second of the song that is reaching the ear right now, or at the moment of an event
    tiempo(enMs = null) {
      if (!ctx) {
        return 0;
      }
      const { corr: c, ahora } = oido(),
        t = (enMs === null ? ahora : enMs / 1000) + c - cero;
      if (enMs === null) {
        ultimo = ultimo === null ? t : Math.max(ultimo, t);
        return ultimo;
      }
      return t;
    },
    // same clock without a song, for the calibration
    oido(enMs = null) {
      const { corr: c, ahora } = oido();
      return (enMs === null ? ahora : enMs / 1000) + c;
    },
    get latencia() {
      return ctx ? ctx.outputLatency || ctx.baseLatency || 0 : 0;
    },
    analizador() {
      if (!compas) {
        compas = ctx.createAnalyser();
        compas.fftSize = 2048;
        musica.connect(compas);
      }
      return compas;
    },
  };
  return api;
}

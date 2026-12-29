// One run after another over the same level: time, button, attempts, checkpoints. It draws nothing.
import { PASOS, S, CUBO, NAVE, BOLA, ONDA, INVERTIDO, CUERDA, ORBE } from './datos.js';

const GUARDA = 1,
  ESTELA = 8, // practice keeps its checkpoints from slot 1; slots 8 and 9 follow the run one beat behind
  PRUEBA = 7, // here the safety net tries what would happen: the line of the level used it before the run
  TOQUE = 22; // steps that a tap lasts when the net lets go of the button
const SUELTOS = [CUBO, BOLA, INVERTIDO],
  VUELAN = [NAVE, ONDA];
export function crearPartida({ nucleo, audio, avisa }) {
  const p = {
    fase: 'nada',
    cancion: null,
    nivel: null,
    analisis: null,
    t: 0,
    e: null,
    intento: 1,
    auto: false,
    practica: false,
    puntos: [],
    desfase: 0,
    manual: false,
    mudo: false,
    mejor: 0,
    teclas: [],
    choca: 0,
    velocidad: 1,
    saltos: 0,
    marcaT: 0,
    // the first time of each way of moving: the song waits at the exact step { n, modo, pide, libre } until someone does what it asks for.
    // `pide`: 'pulsa' or 'suelta'; `libre`: seconds before `n` in which having done it already counts
    frenos: [],
    // the safety net: ways of moving that are being learned and stretches of the song where this person crashes again and again.
    // Inside them a press that would end in a crash is refused, and flying stops the song just before it is too late
    aprende: new Set(),
    redes: [],
    fisico: false, // the key, as it is in the hand
  };
  let cola = [],
    paso = 0,
    boton = false,
    suya = -1, // step of the last press that nobody asked for
    soltada = false, // the net already let go of the button, or never took the press: the hand can come up without meaning anything
    pendiente = false, // flying in the net: what the hand asks for and is not taken yet
    orbes = [],
    kAuto = 0,
    repite = null,
    sigue = 0,
    ayer = [null, null];
  const reloj = (ms = null) => (p.manual || p.mudo ? p.t : audio.tiempo(ms) - p.desfase);
  function desde(t) {
    paso = Math.round(t * PASOS);
    p.t = t;
    cola = [];
    boton = false;
    p.teclas = [];
    kAuto = 0;
    sigue = 0;
    ayer = [null, null];
    p.frenos = [];
    suya = -1;
    soltada = false;
    pendiente = false;
    const v = repite ?? p.nivel.teclas;
    while (kAuto < v.length && v[kAuto] <= paso) {
      kAuto++;
    }
  }
  // When a press of the net ends: a tap, unless the level chains two jumps with the key held
  const hasta = (n) => {
    const v = p.nivel.teclas;
    for (let i = 0; i < v.length && v[i] < n + 0.2 * PASOS; i += 2) {
      if (v[i] > n - 0.2 * PASOS) {
        return Math.max(n + TOQUE, v[i + 1] ?? 0);
      }
    }
    return n + TOQUE;
  };
  const red = () => p.aprende.has(p.e.modo) || p.redes.some((q) => p.t >= q.a && p.t <= q.b),
    // Would the run still be alive after pressing at `n`? It is played ahead, in silence, with the presses that the level expects from there on.
    // One that finds the player in the air does not count, unless there is a ring to press there. With `si` false, the same without pressing
    segura = (n, si = true) => {
      const v = p.nivel.teclas,
        margen = n + 0.13 * PASOS,
        tope = Math.round(p.nivel.dura * PASOS) - 2;
      nucleo.copiar(0, PRUEBA);
      let l = si ? [...cola, n, 1, hasta(n), 0] : [...cola],
        e = p.e,
        fin = Math.min(tope, n + Math.round(0.9 * PASOS)),
        primera = true;
      // the next press always enters the trial, however far: a ball on the wrong side only finds out there
      for (let i = 0; i < v.length && (v[i] < fin || (primera && v[i] < tope)); i += 2) {
        if (v[i] <= margen) {
          continue;
        }
        primera = false;
        e = nucleo.avanzar(PRUEBA, v[i] - 1, l);
        if (!e.viva) {
          return false;
        }
        l = l.filter((_, k) => l[k - (k % 2)] >= v[i]); // what was already played
        if (e.suelo || orbes.some((q) => Math.abs(q - v[i]) < 12)) {
          l.push(v[i], 1, hasta(v[i]), 0);
          fin = Math.min(tope, Math.max(fin, v[i] + Math.round(0.6 * PASOS)));
          if (v[i] > n + 0.9 * PASOS) {
            break;
          }
        }
      }
      return nucleo.avanzar(PRUEBA, fin, l).viva;
    },
    // Flying: some steps more with the button like this, and then as well as anyone could, following the line of the level
    salva = (si, forzados) => {
      nucleo.copiar(0, PRUEBA);
      const tope = Math.min(paso + Math.round(1.1 * PASOS), Math.round(p.nivel.dura * PASOS) - 2);
      let e = nucleo.avanzar(PRUEBA, Math.min(tope, paso + forzados), [paso + 1, si ? 1 : 0]);
      while (e.viva && e.n < tope && VUELAN.includes(e.modo)) {
        const sube = e.y + e.medio + e.vy * 0.1 < p.nivel.trazo.en(e.n / PASOS + 0.1);
        e = nucleo.avanzar(PRUEBA, e.n + 4, [e.n + 1, sube ? 1 : 0]);
      }
      return e.viva;
    },
    // on the ground at that step, if nothing else is pressed: between two frames there is time to land
    pisa = (n) => {
      if (n <= paso) {
        return p.e.suelo;
      }
      nucleo.copiar(0, PRUEBA);
      return nucleo.avanzar(PRUEBA, n, cola.slice(0, 2 * cola.filter((q, i) => i % 2 === 0 && q <= n).length)).suelo;
    },
    aprieta = (si) => {
      cola.push(paso + 1, si ? 1 : 0);
      p.teclas.push(paso + 1);
    },
    // a tap that ends by itself: whoever is learning holds the key too long, and holding means jumping again on landing
    toca = () => {
      cola.push(hasta(cola[cola.length - 2]), 0);
      p.teclas.push(cola[cola.length - 2]);
      soltada = true;
    };
  const api = {
    p,
    reloj,
    cargar({ cancion, nivel, analisis }) {
      Object.assign(p, { cancion, nivel, analisis, intento: 1, puntos: [], fase: 'lista', t: 0, mejor: 0, saltos: 0 });
      repite = null;
      orbes = nivel.obj.filter((o) => o.tipo === ORBE).map((o) => o.t * PASOS);
      nucleo.cargar(nivel);
      p.e = nucleo.iniciar(0, 0);
    },
    // `ruta`: steps of the button to repeat a run that already happened
    empezar({ t = 0, auto = false, practica = false, ruta = null, sonar = true } = {}) {
      p.auto = auto || !!ruta;
      p.practica = practica;
      repite = ruta;
      if (!practica) {
        p.puntos = [];
      }
      p.saltos = practica ? p.saltos : 0;
      p.mudo = !sonar;
      p.e = nucleo.iniciar(0, 0);
      desde(t);
      p.vista = null;
      // to start in the middle of a known run, the run is played up to there without showing it
      if (t > 0 && p.auto) {
        api.alcanza();
      }
      p.fase = 'corre';
      if (sonar && !p.manual) {
        audio.tocar(p.cancion.buffer, t);
      }
      avisa('empieza', p);
    },
    // the clock went on without the physics (the dressing room does not play the level): the run catches up, in silence
    alcanza() {
      const v = repite ?? p.nivel.teclas,
        l = [];
      p.e = nucleo.iniciar(0, 0);
      desde(p.t);
      for (let i = 0; i < kAuto; i++) {
        l.push(v[i], i % 2 ? 0 : 1);
      }
      p.e = nucleo.avanzar(0, paso, l);
      p.vista = null;
    },
    // the picture was moving in silence and now there is permission to sound
    sonar() {
      if (p.mudo && p.fase === 'corre' && !p.manual) {
        p.mudo = false;
        audio.tocar(p.cancion.buffer, p.t, { entra: 0.8 });
      }
    },
    presiona(ms = null, si = true) {
      p.fisico = si;
      if (p.fase === 'aguarda') {
        const fr = p.frenos[0];
        if (si !== (fr.pide !== 'suelta')) {
          // letting go before pressing again: the net already did it for the level
          soltada = false;
          if (!si && boton) {
            boton = false;
            aprieta(false);
          }
          return;
        }
        p.frenos.shift();
        p.fase = 'corre';
        soltada = false;
        aprieta(si);
        if (si) {
          p.saltos++;
          suya = paso + 1;
          if (red() && SUELTOS.includes(p.e.modo)) {
            toca();
          }
        }
        if (!p.manual && !p.mudo) {
          audio.tocar(p.cancion.buffer, paso / PASOS, { entra: 0.02, espera: 0.02 });
        }
        avisa('sigue', fr);
        return;
      }
      if (p.fase !== 'corre' || p.auto) {
        return;
      }
      if (!si && soltada) {
        soltada = false;
        return;
      }
      const n = Math.max(paso + 1, cola.length ? cola[cola.length - 2] : 0, Math.round(reloj(ms) * PASOS));
      if (red()) {
        if (si && SUELTOS.includes(p.e.modo)) {
          if (!segura(n)) {
            soltada = true;
            avisa('pronto', p);
            return;
          }
        } else if (VUELAN.includes(p.e.modo) && p.nivel.trazo && si !== boton && !salva(si, 14)) {
          pendiente = true; // it is taken as soon as there is room for it
          return;
        } else if (si && p.e.modo === CUERDA && p.frenos[0]?.pide === 'pulsa' && p.frenos[0].n - n > 0.14 * PASOS) {
          soltada = true; // there is no string to hold yet
          avisa('pronto', p);
          return;
        } else if (!si && p.e.modo === CUERDA && p.frenos[0]?.pide === 'suelta' && p.frenos[0].n - n > 0.05 * PASOS) {
          // letting go of the string too soon: it stays tense and flies at its moment
          return;
        }
      }
      cola.push(n, si ? 1 : 0);
      p.teclas.push(n);
      soltada = false;
      pendiente = false;
      if (si) {
        p.saltos++;
        suya = n;
        if (red() && SUELTOS.includes(p.e.modo)) {
          toca();
        }
      }
    },
    get presionado() {
      return boton;
    },
    reintentar() {
      p.intento++;
      const c = p.practica && p.puntos[p.puntos.length - 1];
      if (c) {
        nucleo.copiar(GUARDA + p.puntos.length - 1, 0);
        p.e = nucleo.mirar(0);
        desde(c.t);
        cola.push(paso + 1, 0);
        p.fase = 'corre';
        if (!p.manual) {
          audio.tocar(p.cancion.buffer, c.t, { entra: 0.06 });
        }
        avisa('empieza', p);
      } else {
        api.empezar({ practica: p.practica });
      }
    },
    // practice that begins right before a place: the level is played up to there by the machine, and that is the first checkpoint
    practicarDesde(t) {
      const v = p.nivel.teclas;
      for (let k = 0; k < 24; k++) {
        const q = Math.max(0.1, t - 1.5 - 0.1 * k),
          n = Math.round(q * PASOS),
          l = [];
        for (let i = 0; i < v.length && v[i] <= n; i++) {
          l.push(v[i], i % 2 ? 0 : 1);
        }
        nucleo.iniciar(GUARDA, 0);
        const e = nucleo.avanzar(GUARDA, n, l);
        if (e.viva && !e.boton && (e.suelo || VUELAN.includes(e.modo))) {
          p.practica = true;
          p.puntos = [{ t: n / PASOS, x: e.x, y: e.y, modo: e.modo }];
          p.intento = 0;
          api.reintentar();
          return true;
        }
      }
      return false;
    },
    // practice: remember this place; six at most, the oldest leaves
    guardar() {
      if (!p.practica || p.fase !== 'corre' || !p.e.viva) {
        return false;
      }
      if (p.puntos.length >= 6) {
        for (let i = 1; i < 6; i++) {
          nucleo.copiar(GUARDA + i, GUARDA + i - 1);
        }
        p.puntos.shift();
      }
      // the point is kept a beat or two before the press: coming back right in front of a spike would be a trap
      const v = ayer[sigue % 2] ?? ayer[(sigue + 1) % 2],
        k = v === null ? 0 : ESTELA + (ayer[sigue % 2] !== null ? sigue % 2 : (sigue + 1) % 2),
        e = k ? nucleo.mirar(k) : p.e;
      nucleo.copiar(k, GUARDA + p.puntos.length);
      p.puntos.push({ t: e.n / PASOS, x: e.x, y: e.y, modo: e.modo });
      p.marcaT = p.t;
      avisa('punto', p);
      return true;
    },
    borrarPunto() {
      if (p.puntos.length) {
        p.puntos.pop();
        avisa('punto', p);
      }
    },
    pausar() {
      if (p.fase !== 'corre') {
        return;
      }
      p.fase = 'pausa';
      audio.parar(0.06);
    },
    seguir() {
      if (p.fase !== 'pausa') {
        return;
      }
      p.fase = 'corre';
      p.fisico = false;
      if (!p.manual && !p.mudo) {
        audio.tocar(p.cancion.buffer, paso / PASOS, { entra: 0.08, espera: 0.06 });
      }
      if (boton && !p.auto) {
        cola.push(paso + 1, 0);
        p.teclas.push(paso + 1);
      }
    },
    dejar() {
      p.fase = 'lista';
      audio.parar(0.15);
    },
    avanzar(dt) {
      if (p.fase !== 'corre') {
        return;
      }
      p.t = p.manual || p.mudo ? p.t + dt : Math.max(p.t, reloj());
      let meta = Math.floor(p.t * PASOS);
      const lista = [],
        fr = p.auto ? null : p.frenos[0];
      let frena = false;
      if (fr && meta >= fr.n) {
        const vuela = VUELAN.includes(fr.modo) || fr.modo === CUERDA,
          // holding a key since long ago is not knowing how to jump: only a press of this moment counts
          hecho =
            fr.pide === 'suelta'
              ? !boton
              : vuela
                ? boton
                : suya >= fr.n - (fr.libre ?? 0.14) * PASOS - 1 || (fr.aire !== true && !pisa(fr.n));
        if (hecho || (SUELTOS.includes(p.e.modo) && red() && !segura(fr.n) && segura(fr.n, false))) {
          // done, or not needed any more: a ball that came in upside down is already on the right side
          p.frenos.shift();
        } else if (fr.pide === 'suelta' && !p.fisico) {
          p.frenos.shift();
          aprieta(false);
        } else if (fr.tolera && SUELTOS.includes(p.e.modo) && meta + 12 < fr.n + PASOS && segura(meta + 12)) {
          // there is still time: it only stops for whoever would not make it
          fr.pasa = true;
        } else {
          meta = fr.pasa ? Math.max(paso, Math.min(meta, paso + 1)) : fr.n;
          p.t = meta / PASOS;
          frena = true;
        }
      }
      if (p.auto) {
        const v = repite ?? p.nivel.teclas;
        while (kAuto < v.length && v[kAuto] <= meta) {
          lista.push(v[kAuto], kAuto % 2 ? 0 : 1);
          kAuto++;
        }
      } else {
        while (cola.length && cola[0] <= meta) {
          lista.push(cola[0], cola[1]);
          cola.splice(0, 2);
        }
      }
      if (lista.length) {
        boton = lista[lista.length - 1] > 0;
      }
      if (meta > paso) {
        p.e = nucleo.avanzar(0, meta, lista);
        paso = meta;
        for (const s of p.e.lista) {
          avisa('suceso', s);
          if (s.que & S.MUERE) {
            p.fase = 'choque';
            p.t = s.n / PASOS;
            p.choca = 0;
            avisa('choque', p);
            return;
          }
          if (s.que & S.LLEGA) {
            p.fase = 'final';
            avisa('final', p);
            return;
          }
        }
        if (p.practica) {
          const c = Math.floor(p.t / Math.max(0.45, p.nivel.T));
          if (c !== ayer.c) {
            ayer.c = c;
            nucleo.copiar(0, ESTELA + (sigue % 2));
            ayer[sigue % 2] = p.t;
            sigue++;
          }
        }
      }
      // a key that comes held from flying would jump on every landing: here each jump is a press of its own
      if (boton && !cola.length && !p.auto && SUELTOS.includes(p.e.modo) && red()) {
        aprieta(false);
        soltada = true;
      }
      // Flying has no exact moments: the song stops when it is about to be too late to do the opposite
      if (!frena && !p.auto && p.nivel.trazo && VUELAN.includes(p.e.modo) && p.e.viva && red()) {
        if (pendiente && p.fisico !== boton && salva(p.fisico, 14)) {
          pendiente = false;
          aprieta(p.fisico);
        } else if (!salva(boton, 14) && salva(!boton, 4)) {
          if (pendiente || p.fisico !== boton) {
            // the hand is already doing it
            pendiente = false;
            aprieta(p.fisico);
          } else {
            p.frenos.unshift({ n: paso, modo: p.e.modo, pide: boton ? 'suelta' : 'pulsa', vuelo: true });
            p.t = paso / PASOS;
            frena = true;
          }
        }
      } else {
        pendiente = false;
      }
      // the picture shows the exact moment between two steps
      const resto = p.t - paso / PASOS;
      p.vista = { ...p.e, x: p.nivel.X(p.t), y: p.e.suelo ? p.e.y : p.e.y + p.e.vy * resto };
      if (frena) {
        p.fase = 'aguarda';
        audio.frenar(0.3);
        avisa('aguarda', p.frenos[0]);
      }
    },
    get parte() {
      return p.nivel ? Math.min(1, Math.max(0, p.t / p.nivel.dura)) : 0;
    },
  };
  return api;
}

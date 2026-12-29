// One button, from any device. It passes the exact moment of the press, not the moment of the picture.
export const NOMBRES = {
  Space: 'Espacio',
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
  Enter: 'Intro',
  ShiftLeft: 'Mayús',
  ShiftRight: 'Mayús der.',
  ControlLeft: 'Control',
  AltLeft: 'Alt',
  Tab: 'Tab',
  Backspace: 'Borrar',
};
// always taken: whoever changes the keys cannot lose the way out
const SALEN = ['Escape', 'ArrowUp', 'ArrowDown'];
export const FIJAS = ['Escape', 'KeyP', 'KeyR', 'Enter'];
export const nombreTecla = (c) => NOMBRES[c] ?? c.replace(/^Key|^Digit/, '').replace('Numpad', 'Num ');
export function crearEntrada({ ajustes, lienzo, jugando, presiona, orden, navega }) {
  const e = {
    aparato: 'teclado',
    captura: null,
    abajo: new Set(),
  };
  let antes = [],
    ejes = [0, 0],
    reposo = 0;
  const baja = (id, ms) => {
      const vacio = e.abajo.size === 0;
      e.abajo.add(id);
      if (vacio) {
        presiona(ms, true);
      } else {
        presiona(ms, false);
        presiona(ms, true);
      }
    },
    sube = (id, ms) => {
      if (e.abajo.delete(id) && e.abajo.size === 0) {
        presiona(ms, false);
      }
    };
  addEventListener('keydown', (v) => {
    if (e.captura) {
      v.preventDefault();
      const f = e.captura;
      e.captura = null;
      f(v.code === 'Escape' ? null : v.code);
      return;
    }
    // only a box to write in keeps its keys: a slider must let you leave
    const escribe = v.target.matches?.('input:not([type=range])');
    if (v.metaKey || (v.ctrlKey && v.code !== 'ControlLeft') || (escribe && !SALEN.includes(v.code))) {
      return;
    }
    e.aparato = 'teclado';
    if (jugando()) {
      if (ajustes.teclas.includes(v.code)) {
        v.preventDefault();
        if (!v.repeat) {
          baja(v.code, v.timeStamp);
        }
        return;
      }
      if (v.repeat) {
        return;
      }
      if (v.code === 'Escape' || v.code === 'KeyP') {
        v.preventDefault();
        orden('pausa');
      } else if (v.code === ajustes.punto) {
        orden('punto');
      } else if (v.code === ajustes.borra) {
        orden('borra');
      } else if (v.code === 'KeyR') {
        orden('reinicia');
      } else if (v.code === 'Enter') {
        orden('ofrece');
      }
      return;
    }
    const f = { ArrowUp: 'arriba', ArrowDown: 'abajo', ArrowLeft: 'izquierda', ArrowRight: 'derecha' }[v.code];
    if (f) {
      v.preventDefault();
      navega(f);
    } else if (v.code === 'Escape' || v.code === 'Backspace') {
      v.preventDefault();
      navega('atras');
    } else if (v.code === 'Space' && !v.repeat) {
      v.preventDefault();
      navega('elige');
    }
  });
  addEventListener('keyup', (v) => {
    if (e.abajo.has(v.code)) {
      v.preventDefault();
      sube(v.code, v.timeStamp);
    } else if (v.code === 'Space' && !v.target.matches?.('input')) {
      v.preventDefault();
    }
  });
  lienzo.addEventListener('pointerdown', (v) => {
    e.aparato = 'teclado';
    if (v.button > 0 || !jugando()) {
      return;
    }
    v.preventDefault();
    baja(`p${v.pointerId}`, v.timeStamp);
  });
  for (const k of ['pointerup', 'pointercancel']) {
    addEventListener(k, (v) => {
      sube(`p${v.pointerId}`, v.timeStamp);
    });
  }
  lienzo.addEventListener('contextmenu', (v) => {
    v.preventDefault();
  });
  addEventListener('blur', () => {
    const n = performance.now();
    for (const id of [...e.abajo]) {
      sube(id, n);
    }
  });
  return Object.assign(e, {
    // a knock in the hand of whoever holds a pad: `ms` long, `f` from 0 to 1
    vibra(ms, f) {
      if (f <= 0) {
        return;
      }
      if (e.aparato === 'mando') {
        const v = [...(navigator.getGamepads?.() ?? [])].find((g) => g?.connected)?.vibrationActuator;
        if (v && (v.effects?.includes('dual-rumble') ?? true)) {
          v.playEffect('dual-rumble', { duration: ms, strongMagnitude: f, weakMagnitude: Math.min(1, 0.2 + f) }).catch((x) => {
            console.warn('El mando no pudo vibrar', x);
          });
        }
      }
    },
    soltar() {
      e.abajo.clear();
    },
    // pads have no events: they are read once per picture, before anything else
    leer(ahora) {
      const m = [...(navigator.getGamepads?.() ?? [])].find((g) => g?.connected);
      if (!m) {
        antes = [];
        return;
      }
      const b = m.buttons.map((q) => q.pressed || q.value > 0.4),
        nuevo = (i) => b[i] && !antes[i],
        suelto = (i) => !b[i] && antes[i];
      if (b.some(Boolean)) {
        e.aparato = 'mando';
      }
      if (jugando()) {
        for (const i of [0, 1, 6, 7, 4, 5, 12]) {
          if (nuevo(i)) {
            baja(`m${i}`, ahora);
          } else if (suelto(i)) {
            sube(`m${i}`, ahora);
          }
        }
        if (nuevo(9)) {
          orden('pausa');
        }
        if (nuevo(2)) {
          orden('punto');
        }
        if (nuevo(3)) {
          orden('borra');
        }
        if (nuevo(8)) {
          orden('reinicia');
        }
      } else {
        for (const i of [0, 1, 6, 7, 4, 5, 12]) {
          if (suelto(i)) {
            sube(`m${i}`, ahora);
          }
        }
        const x = m.axes[0] ?? 0,
          y = m.axes[1] ?? 0;
        reposo = Math.max(0, reposo - 1);
        const eje = (v, a, s, t) => {
          if (Math.abs(v) > 0.6 && (Math.abs(a) <= 0.6 || reposo === 0)) {
            navega(v < 0 ? s : t);
            reposo = 14;
          }
        };
        eje(y, ejes[1], 'arriba', 'abajo');
        eje(x, ejes[0], 'izquierda', 'derecha');
        ejes = [x, y];
        if (nuevo(12)) {
          navega('arriba');
        }
        if (nuevo(13)) {
          navega('abajo');
        }
        if (nuevo(14)) {
          navega('izquierda');
        }
        if (nuevo(15)) {
          navega('derecha');
        }
        if (nuevo(0)) {
          navega('elige');
        }
        if (nuevo(1)) {
          navega('atras');
        }
        if (nuevo(9)) {
          navega('atras');
        }
      }
      antes = b;
    },
  });
}

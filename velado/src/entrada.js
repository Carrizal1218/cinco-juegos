// Keyboard, mouse and console pad, all turned into the same few intentions.
export function crearEntrada(lienzo, ajustes) {
  const teclas = new Set(), golpes = new Set(), e = {
    x: 0,
    y: 0,
    miraX: 0,
    miraY: 0,
    apunta: false,
    corre: false,
    modo: 'raton',
    activa: true,
    mandoAntes: []
  };
  const MAPA = {
    KeyE: 'usar',
    KeyR: 'rollo',
    Tab: 'inventario',
    KeyI: 'inventario',
    KeyF: 'fotos',
    KeyM: 'mapa',
    Escape: 'pausa',
    KeyP: 'pausa',
    Enter: 'aceptar',
    Space: 'aceptar',
    Backspace: 'atras',
    ArrowUp: 'arriba',
    ArrowDown: 'abajo',
    ArrowLeft: 'izquierda',
    ArrowRight: 'derecha',
    KeyW: 'arriba',
    KeyS: 'abajo',
    KeyA: 'izquierda',
    KeyD: 'derecha'
  };
  window.addEventListener('keydown', (ev) => {
    if (ev.target instanceof HTMLInputElement) {
      return;
    }
    if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(ev.code)) {
      ev.preventDefault();
    }
    if (ev.repeat) {
      return;
    }
    e.modo = 'raton';
    teclas.add(ev.code);
    if (MAPA[ev.code]) {
      golpes.add(MAPA[ev.code]);
    }
  });
  window.addEventListener('keyup', (ev) => {
    teclas.delete(ev.code);
  });
  window.addEventListener('blur', () => {
    teclas.clear();
    e.ratonApunta = false;
  });
  let salto = true;
  document.addEventListener('mousemove', (ev) => {
    if (document.pointerLockElement !== lienzo && !e.libre) {
      return;
    }
    if (salto) {
      salto = false;
      return;
    }
    const m = 260, x = Math.max(-m, Math.min(m, ev.movementX)), y = Math.max(-m, Math.min(m, ev.movementY));
    e.miraX += x * 0.0021 * ajustes.sensibilidad;
    e.miraY += y * 0.0021 * ajustes.sensibilidad;
    e.modo = 'raton';
  });
  document.addEventListener('pointerlockchange', () => {
    salto = true;
    if (document.pointerLockElement === lienzo) {
      e.libre = false;
    } else {
      e.ratonApunta = false;
      e.soltado?.();
    }
  });
  lienzo.addEventListener('mousedown', (ev) => {
    if (ev.button === 0) {
      golpes.add('disparar');
    }
    if (ev.button === 2) {
      e.ratonApunta = true;
    }
    e.modo = 'raton';
  });
  window.addEventListener('mouseup', (ev) => {
    if (ev.button === 2) {
      e.ratonApunta = false;
    }
  });
  lienzo.addEventListener('contextmenu', (ev) => {
    ev.preventDefault();
  });
  const BOTON = {
    0: 'usar',
    1: 'atras',
    2: 'rollo',
    3: 'inventario',
    7: 'disparar',
    8: 'mapa',
    9: 'pausa',
    12: 'fotos',
    13: 'fotos',
    14: 'izquierda',
    15: 'derecha'
  };
  function mando(dt) {
    const m = [...(navigator.getGamepads?.() ?? [])].find((g) => g?.connected && g.mapping === 'standard');
    if (!m) {
      return null;
    }
    const zona = (v) => (Math.abs(v) < 0.16 ? 0 : (v - Math.sign(v) * 0.16) / 0.84), [a, b, c, d] = m.axes.map(zona);
    if (a || b || c || d || m.buttons.some((q) => q.pressed)) {
      e.modo = 'mando';
    }
    m.buttons.forEach((q, i) => {
      if (q.pressed && !e.mandoAntes[i]) {
        if (BOTON[i]) {
          golpes.add(BOTON[i]);
        }
        if (i === 0) {
          golpes.add('aceptar');
        }
        if (i === 12) {
          golpes.add('arriba');
        }
        if (i === 13) {
          golpes.add('abajo');
        }
      }
      e.mandoAntes[i] = q.pressed;
    });
    const v = 2.7 * ajustes.sensibilidad * dt;
    e.miraX += c * Math.abs(c) * v;
    e.miraY += d * Math.abs(d) * v * 0.7;
    return {x: a, y: b, apunta: m.buttons[6]?.value > 0.3, corre: m.buttons[10]?.pressed || m.buttons[1]?.pressed, m};
  }
  return {
    estado: e,
    golpes,
    teclas,
    ajustes,
    // once per picture: what is held down, already mixed
    leer(dt) {
      const t = (...k) => k.some((c) => teclas.has(c)), g = mando(dt);
      let x = (t('KeyD', 'ArrowRight') ? 1 : 0) - (t('KeyA', 'ArrowLeft') ? 1 : 0),
          y = (t('KeyS', 'ArrowDown') ? 1 : 0) - (t('KeyW', 'ArrowUp') ? 1 : 0);
      if (g && (g.x || g.y)) {
        x = g.x;
        y = g.y;
      }
      const l = Math.hypot(x, y);
      if (l > 1) {
        x /= l;
        y /= l;
      }
      e.x = x;
      e.y = y;
      e.apunta = Boolean(e.ratonApunta || t('KeyQ') || g?.apunta);
      e.corre = Boolean(t('ShiftLeft', 'ShiftRight') || g?.corre);
      e.mando = g?.m ?? null;
      return e;
    },
    tomarMira() {
      const r = {x: e.miraX, y: e.miraY};
      e.miraX = e.miraY = 0;
      return r;
    },
    golpe(n) { return golpes.delete(n); },
    limpiar() {
      golpes.clear();
      e.miraX = e.miraY = 0;
    },
    vibrar(f, ms) {
      if (!ajustes.vibracion || e.sinMotor) {
        return;
      }
      e.mando?.vibrationActuator?.playEffect?.('dual-rumble', {duration: ms, strongMagnitude: f, weakMagnitude: f * 0.6})
          .catch((err) => {
            e.sinMotor = true;  // this pad says it can and it cannot: one notice, not one per shot
            console.info('El mando no pudo vibrar:', err.message);
          });
    },
    capturar() {
      if (document.pointerLockElement === lienzo) {
        return;
      }
      const p = lienzo.requestPointerLock?.();
      p?.catch?.((err) => {
        // Some windows never hand over the mouse. Without this the game could not even fire, so there it works loose.
        // SecurityError is only Chrome's short wait after Esc: the next click captures it.
        if (err.name !== 'SecurityError') {
          e.libre = true;
        }
        console.info('El navegador no dio el ratón:', err.message);
      });
    },
    soltar() {
      if (document.pointerLockElement === lienzo) {
        document.exitPointerLock();
      }
    },
  };
}

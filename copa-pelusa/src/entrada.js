// Keys and gamepad end up as the same six numbers.
const TECLAS = { ArrowLeft: 'izq', KeyA: 'izq', ArrowRight: 'der', KeyD: 'der', ArrowUp: 'acel', KeyW: 'acel', ArrowDown: 'freno', KeyS: 'freno', Space: 'derrape', ShiftLeft: 'objeto', ShiftRight: 'objeto', KeyE: 'objeto', Enter: 'objeto', KeyQ: 'atras', KeyC: 'atras' };
export const vacia = () => ({ gira: 0, acel: 0, freno: 0, derrape: false, objeto: false, atras: false });
const zona = (v, m = 0.14) => (Math.abs(v) < m ? 0 : (v - Math.sign(v) * m) / (1 - m));

export function crearEntrada() {
  const abajo = new Set(), e = { ultimo: 'teclado', mano: null,  prueba: null, cambia: null }; let antes = {}, botones = [];
  const dice = (q) => { if (e.ultimo !== q) { e.ultimo = q; e.cambia?.(q); } };
  window.addEventListener('keydown', (v) => { if (TECLAS[v.code] && !v.metaKey && !v.ctrlKey) { abajo.add(v.code); dice('teclado'); if (v.code.startsWith('Arrow')) { e.mano = 'flechas'; } else if (/^Key[WASD]$/.test(v.code)) { e.mano = 'letras'; } } });
  window.addEventListener('keyup', (v) => { abajo.delete(v.code); }); window.addEventListener('blur', () => { abajo.clear(); });
  const hay = (q) => { for (const c of abajo) { if (TECLAS[c] === q) { return true; } } return false; };
  const mando = () => { for (const g of navigator.getGamepads?.() ?? []) { if (g?.connected && g.buttons.length >= 10) { return g; } } return null; };
  return Object.assign(e, {
    limpiar() { abajo.clear(); }, hayMando: () => mando() !== null,
    leer(ajustes) {
      if (e.prueba) { return { ...vacia(), ...e.prueba }; } const o = vacia(), sen = ajustes.sensibilidad ?? 1; o.gira = (hay('der') ? 1 : 0) - (hay('izq') ? 1 : 0); o.acel = hay('acel') ? 1 : 0; o.freno = hay('freno') ? 1 : 0; o.derrape = hay('derrape'); o.objeto = hay('objeto'); o.atras = hay('atras');
      const g = mando(); if (g) { const b = (i) => g.buttons[i]?.pressed ?? false, x = zona(g.axes[0] ?? 0) + (b(15) ? 1 : 0) - (b(14) ? 1 : 0); if (x || b(0) || b(1) || b(5) || b(7) || g.buttons[7]?.value > 0.1) { dice('control'); } o.gira = Math.max(-1, Math.min(1, o.gira + Math.sign(x) * Math.abs(x) ** 1.25 * sen)); o.acel = Math.max(o.acel, b(0) ? 1 : 0, g.buttons[7]?.value ?? 0); o.freno = Math.max(o.freno, b(1) ? 1 : 0, g.buttons[6]?.value ?? 0); o.derrape ||= b(5) || b(2); o.objeto ||= b(4) || b(3); o.atras ||= b(11) || b(9 + 1); }
      return o;
    },
    // edges for the menus: up, down, left, right, ok, back, pause
    menu() { const g = mando(), s = []; if (!g) { return s; } const y = g.axes[1] ?? 0, x = g.axes[0] ?? 0, b = (i) => g.buttons[i]?.pressed ?? false, hoy = { arriba: y < -0.6 || b(12), abajo: y > 0.6 || b(13), izq: x < -0.6 || b(14), der: x > 0.6 || b(15), ok: b(0), atras: b(1), pausa: b(9) }; for (const k of Object.keys(hoy)) { if (hoy[k] && !antes[k]) { s.push(k); dice('control'); } } antes = hoy; return s; },
    vibrar(f, ms) { try { mando()?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: f, weakMagnitude: f * 0.6 })?.catch?.((x) => { console.warn('El control no vibró:', x.message); }); } catch (x) { console.warn('El control no vibró:', x.message); } }, botones,
  });
}

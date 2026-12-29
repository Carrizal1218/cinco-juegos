// Keyboard, mouse and gamepad end up in the same few words: move, look, lock, use, ability, pose, view, switch.
const TECLAS = { KeyW: 'arriba', ArrowUp: 'arriba', KeyS: 'abajo', ArrowDown: 'abajo', KeyA: 'izq', ArrowLeft: 'izq', KeyD: 'der', ArrowRight: 'der', ShiftLeft: 'corre', ShiftRight: 'corre', ControlLeft: 'lento', KeyC: 'lento', Space: 'traba', KeyE: 'usa', KeyQ: 'habilidad', KeyV: 'vista', Tab: 'cambia', KeyF: 'cambia', Escape: 'pausa', KeyP: 'pausa', Digit1: 'pose1', Digit2: 'pose2', Digit3: 'pose3', Digit4: 'pose4', Enter: 'acepta' };
const MANDO = { 0: 'usa', 1: 'habilidad', 2: 'traba', 3: 'vista', 4: 'cambia', 5: 'corre', 6: 'lento', 7: 'traba', 9: 'pausa', 12: 'pose1', 13: 'pose2', 14: 'pose3', 15: 'pose4' };
const MUERTO = 0.16;

export function crearEntrada(lienzo, ajustes) {
  const teclas = new Set(), mando = new Set(), antes = new Set(), pulsos = new Set(); let mx = 0, my = 0, px = 0, py = 0, inclina = '', activo = false, modo = 'teclado';
  const oyentes = []; const cambiaModo = (m) => { if (modo !== m) { modo = m; document.body.dataset.modo = m; } }; document.body.dataset.modo = modo;
  const pulsa = (q) => { pulsos.add(q); oyentes.forEach((f) => f(q)); };
  addEventListener('keydown', (ev) => { const q = TECLAS[ev.code]; if (!q) { return; } if (activo || q === 'cambia') { ev.preventDefault(); } if (ev.repeat) { return; } cambiaModo('teclado'); teclas.add(q); pulsa(q); });
  addEventListener('keyup', (ev) => { teclas.delete(TECLAS[ev.code]); }); addEventListener('blur', () => { teclas.clear(); });
  document.addEventListener('mousemove', (ev) => { if (activo && document.pointerLockElement === lienzo) { mx += ev.movementX * 0.0022 * ajustes.sensibilidad; my += ev.movementY * 0.0022 * ajustes.sensibilidad; } });
  lienzo.addEventListener('mousedown', (ev) => { if (!activo) { return; } if (document.pointerLockElement !== lienzo) { capturar(); return; } if (ev.button === 0) { teclas.add('usa'); pulsa('usa'); } if (ev.button === 2) { teclas.add('traba'); pulsa('traba'); } });
  addEventListener('mouseup', (ev) => { if (ev.button === 0) { teclas.delete('usa'); } if (ev.button === 2) { teclas.delete('traba'); } }); lienzo.addEventListener('contextmenu', (ev) => { ev.preventDefault(); });
  // losing the pointer is how a person asks for the menu
  document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && activo && modo === 'teclado' && !document.hidden) { pulsa('pausa'); } });
  function capturar() { if (modo !== 'teclado') { return; } try { lienzo.requestPointerLock()?.catch?.((e) => { console.info('Sin captura del ratón:', e.message); }); } catch (e) { console.info('Sin captura del ratón:', e.message); } }

  function leerMando(dt) {
    const g = [...(navigator.getGamepads?.() ?? [])].find((q) => q?.connected && q.mapping === 'standard'); mando.clear(); px = py = 0; if (!g) { antes.clear(); return; }
    const eje = (v) => (Math.abs(v) < MUERTO ? 0 : (v - Math.sign(v) * MUERTO) / (1 - MUERTO)); px = eje(g.axes[0]); py = -eje(g.axes[1]); const rx = eje(g.axes[2]), ry = eje(g.axes[3]);
    // in the menus the stick moves from one button to the next
    const va = Math.abs(py) > 0.55 ? (py > 0 ? 'arriba' : 'abajo') : Math.abs(px) > 0.55 ? (px > 0 ? 'der' : 'izq') : ''; if (va !== inclina) { inclina = va; if (va && !activo) { cambiaModo('mando'); pulsa(va); } }
    if (px || py || rx || ry) { cambiaModo('mando'); } mx += rx * Math.abs(rx) * 3.1 * dt * ajustes.sensibilidad; my += ry * Math.abs(ry) * 2.2 * dt * ajustes.sensibilidad;
    g.buttons.forEach((b, i) => { const q = MANDO[i]; if (!q) { return; } if (b.pressed) { mando.add(q); cambiaModo('mando'); if (!antes.has(i)) { antes.add(i); pulsa(q); if (i === 0) { pulsa('acepta'); } } } else { antes.delete(i); } });
  }
  return {
    get modo() { return modo; }, capturar, alPulsar(f) { oyentes.push(f); },
    activar(si) { activo = si; if (!si) { teclas.clear(); if (document.pointerLockElement) { document.exitPointerLock(); } } mx = my = 0; pulsos.clear(); },
    // one reading per picture; presses are handed over once
    leer(dt) {
      leerMando(dt); const t = (q) => teclas.has(q) || mando.has(q);
      const r = { x: (t('der') ? 1 : 0) - (t('izq') ? 1 : 0) + px, y: (t('arriba') ? 1 : 0) - (t('abajo') ? 1 : 0) + py, mx, my, corre: t('corre'), lento: t('lento'), traba: t('traba'), usa: t('usa'), pulsos: new Set(pulsos) };
      const l = Math.hypot(r.x, r.y); if (l > 1) { r.x /= l; r.y /= l; } mx = my = 0; pulsos.clear(); return r;
    },
    // the gamepad trembles in the hands; a browser may refuse, and that is fine
    vibra(ms, fuerza = 0.5) {
      const k = fuerza * (ajustes.vibracion ?? 1); if (activo && k > 0.02 && modo === 'mando') { const g = [...(navigator.getGamepads?.() ?? [])].find((q) => q?.connected); g?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: Math.min(1, k), weakMagnitude: Math.min(1, k * 0.7) })?.catch((e) => { console.info('El mando no vibra:', e.message); }); }
    },
    finge(q, si) { if (si) { teclas.add(q); pulsa(q); } else { teclas.delete(q); } }, mirarFalso(x, y) { mx += x; my += y; },
  };
}
export const nombreTecla = (q, modo) => ({ teclado: { traba: 'Espacio', usa: 'E', habilidad: 'Q', vista: 'V', cambia: 'Tab', pausa: 'Esc', corre: 'Shift', lento: 'C', mover: 'W A S D', mirar: 'Ratón', poses: '1 2 3 4' }, mando: { traba: 'RT', usa: 'A', habilidad: 'B', vista: 'Y', cambia: 'LB', pausa: 'Start', corre: 'RB', lento: 'LT', mover: 'Palanca izq.', mirar: 'Palanca der.', poses: 'Cruceta' } }[modo][q]);

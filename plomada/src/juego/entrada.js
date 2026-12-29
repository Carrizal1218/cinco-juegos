// Keyboard, mouse and gamepad end up as the same actions, so the game never asks which one is in use.
const TECLAS = { KeyW: 'adelante', ArrowUp: 'adelante', KeyS: 'atras', ArrowDown: 'atras', KeyA: 'izquierda', ArrowLeft: 'izquierda', KeyD: 'derecha', ArrowRight: 'derecha', Space: 'saltar', ShiftLeft: 'correr', ShiftRight: 'correr', KeyC: 'agachar', ControlLeft: 'agachar', KeyE: 'mochila', KeyQ: 'plomada', KeyF: 'comer', KeyG: 'tirar', KeyR: 'girar', Tab: 'metas' };
const BOTON = { 0: 'saltar', 1: 'agachar', 2: 'comer', 3: 'plomada', 4: 'anterior', 5: 'siguiente', 6: 'usar', 7: 'picar', 8: 'mochila', 9: 'pausa', 10: 'correr', 12: 'metas', 13: 'tirar', 14: 'anterior', 15: 'siguiente' };
const NOMBRE = { Space: 'Espacio', ShiftLeft: 'Shift', ShiftRight: 'Shift der.', ControlLeft: 'Ctrl', ControlRight: 'Ctrl der.', AltLeft: 'Alt', AltRight: 'Alt der.', MetaLeft: 'Cmd', MetaRight: 'Cmd der.', Tab: 'Tab', Enter: 'Intro', Backspace: 'Borrar', CapsLock: 'Bloq Mayús', ArrowUp: 'Arriba', ArrowDown: 'Abajo', ArrowLeft: 'Izquierda', ArrowRight: 'Derecha' };
export class Entrada {
  constructor(lienzo) {
    this.teclas = { ...TECLAS }; this.lienzo = lienzo; this.baja = new Set(); this.pulsos = new Set(); this.dx = this.dy = 0; this.rueda = 0; this.numero = -1; this.modo = 'teclado'; this.activa = false; this.pad = new Set(); this.cambio = () => {};
    addEventListener('keydown', (e) => { if (e.target instanceof HTMLInputElement && e.target.type !== 'range') { return; } const a = this.teclas[e.code]; if (e.code === 'Tab' || (this.activa && (a || e.code.startsWith('Digit')))) { e.preventDefault(); } if (e.repeat) { return; } this.usa('teclado'); if (a) { this.baja.add(a); this.pulsos.add(a); } if (/^Digit[1-9]$/.test(e.code)) { this.numero = Number(e.code[5]) - 1; } });
    addEventListener('keyup', (e) => { const a = this.teclas[e.code]; if (a) { this.baja.delete(a); } }); addEventListener('blur', () => { this.suelta(); });
    addEventListener('mousemove', (e) => { if (document.pointerLockElement === lienzo || (this.libre && this.activa)) { this.borde = this.libre ? [e.clientX / innerWidth, e.clientY / innerHeight] : null; if (Math.abs(e.movementX) < 400 && Math.abs(e.movementY) < 400) { this.dx += e.movementX; this.dy += e.movementY; } } });
    addEventListener('mousedown', (e) => { if (document.pointerLockElement !== lienzo && !(this.libre && this.activa)) { return; } this.usa('teclado'); const a = e.button === 0 ? 'picar' : e.button === 2 ? 'usar' : e.button === 1 ? 'copiar' : null; if (a) { this.baja.add(a); this.pulsos.add(a); e.preventDefault(); } });
    addEventListener('mouseup', (e) => { this.baja.delete(e.button === 0 ? 'picar' : e.button === 2 ? 'usar' : 'copiar'); }); addEventListener('wheel', (e) => { if (this.activa) { this.rueda += Math.sign(e.deltaY); } }, { passive: true }); addEventListener('contextmenu', (e) => { e.preventDefault(); });
  }
  // `propias` holds only what the player changed: action -> key. The new key leaves whatever it did before
  remapa(propias = {}) {
    const t = { ...TECLAS }; for (const a of Object.keys(propias)) { for (const c of Object.keys(t)) { if (t[c] === a) { delete t[c]; } } } for (const [a, c] of Object.entries(propias)) { t[c] = a; } this.teclas = t; this.suelta();
  }
  tecla(accion) { const c = Object.keys(this.teclas).find((k) => this.teclas[k] === accion); return !c ? 'sin tecla' : NOMBRE[c] ?? c.replace(/^(Key|Digit|Numpad)/, ''); }
  usa(m) { if (this.modo !== m) { this.modo = m; this.cambio(m); } }
  suelta() { this.baja.clear(); this.pulsos.clear(); this.dx = this.dy = 0; }
  // Some pages (a frame inside another site, a preview) never lend the mouse. A browser also refuses for a second after Esc, so it asks twice before playing with a loose mouse
  async captura(otra) {
    if (document.pointerLockElement === this.lienzo) { return; } const pide = async (o) => { await this.lienzo.requestPointerLock(o); };
    try { await pide({ unadjustedMovement: true }); this.libre = false; } catch (e1) { try { await pide(); this.libre = false; } catch (e2) { if (!otra) { setTimeout(() => { if (this.activa) { this.captura(true); } }, 1300); } else { this.libre = true; console.info(`ratón suelto: ${e2.message}`); } } }
  }
  gira(dt) { // with a loose mouse, staying near the edge of the window keeps turning
    if (!this.libre || !this.activa || !this.borde || this.modo !== 'teclado') { return; } const f = (v) => (v < 0.06 ? (v / 0.06 - 1) : v > 0.94 ? (v - 0.94) / 0.06 : 0); this.dx += f(this.borde[0]) * dt * 900; this.dy += f(this.borde[1]) * dt * 500;
  }
  libera() { if (document.pointerLockElement) { document.exitPointerLock(); } }
  mando(dt) {
    this.gira(dt);
    const l = navigator.getGamepads?.() ?? []; let g = null; for (const q of l) { if (q?.connected && q.mapping === 'standard') { g = q; break; } } if (!g) { if (this.pad.size) { this.pad.clear(); } this.ejes = null; return; }
    const z = (x, y) => { const m = Math.hypot(x, y); if (m < 0.16) { return [0, 0]; } const k = Math.min(1, (m - 0.16) / 0.8) / m; return [x * k, y * k]; }, [mx, my] = z(g.axes[0], g.axes[1]), [lx, ly] = z(g.axes[2], g.axes[3]); if (mx || my || lx || ly) { this.usa('mando'); } this.ejes = { mx, my }; const c = (v) => v * (0.35 + 0.65 * Math.abs(v)); this.dx += c(lx) * dt * 1250; this.dy += c(ly) * dt * 900; const ahora = new Set(); for (const [i, a] of Object.entries(BOTON)) { const b = g.buttons[i]; if (b && (b.pressed || b.value > 0.4)) { ahora.add(a); if (!this.pad.has(a)) { this.pulsos.add(a); this.usa('mando'); } } } this.pad = ahora; this.vibra = (f, ms) => { g.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: f, weakMagnitude: f * 0.6 }).catch(() => { this.vibra = null; }); };
  }
  tiene(a) { return this.baja.has(a) || this.pad.has(a); }
  toma(a) { const t = this.pulsos.has(a); this.pulsos.delete(a); return t; }
  // Movement and look of this frame; the look is consumed
  lee() { let x = (this.tiene('derecha') ? 1 : 0) - (this.tiene('izquierda') ? 1 : 0), y = (this.tiene('adelante') ? 1 : 0) - (this.tiene('atras') ? 1 : 0); if (this.ejes) { x += this.ejes.mx; y -= this.ejes.my; } const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } const r = { x, y, dx: this.dx, dy: this.dy }; this.dx = this.dy = 0; return r; }
}

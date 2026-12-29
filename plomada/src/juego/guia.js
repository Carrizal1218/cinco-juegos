// The one instruction on screen: which key now, for what, and where. It stays until it is done, never until some seconds have passed.
// Each stage of the mission answers with a single step; whatever the player needs first (jump, turn around, pick the right thing) goes before the rest.
import { B, I, esTronco, esSolido } from '../mundo/bloques.js';
import { LUGAR, NX, NZ, P, idx, dentro } from '../mundo/nucleo.js';

const BLOQUES = [B.TABLAS, B.VIGA, B.ADOQUIN, B.LADRILLO, B.VIEJAS, B.TRONCO_PINO, B.TRONCO_ROBLE, B.TIERRA, B.PAJA, B.LAJA], TRONCOS = [B.TRONCO_PINO, B.TRONCO_ROBLE];
const AMIGOS = { escombro: '¡Un Escombro! Pégale: arranca bloques de tus paredes.', mecha: '¡Una Mecha! Aléjate: explota cuando está junto a ti.', plomo: '¡Un Plomo! Hazte a un lado: se deja caer del techo.' };
const CAVERNA = { x: [14, 76], z: [12, 74], y: 36, r: 3, h: 3 }, TORRE = { x: [168, 184], z: [84, 106], y: 84, r: 5, h: 2.2 }, CIMA = { ...TORRE, r: 3 }, LOMA = { x: [130, 206], z: [70, 128], y: 84, r: 1.6, h: 2 };
const CLAVE = 'plomada.aprendido';

export class Guia {
  constructor(j) {
    this.j = j; this.reinicia(); this.sabe = new Set();
    try { this.sabe = new Set(JSON.parse(localStorage.getItem(CLAVE) ?? '[]')); } catch (e) { console.warn('ayudas:', e.message); }
  }
  reinicia() { this.paso_ = null; this.fase = null; this.t = 0; this.quieta = 0; this.reloj = 0; this.trabado = 0; this.saltos = 0; this.huella = ''; this.vistos = {}; this.plomadas = 0; this.empieza = false; this.obj = null; this.fantasma = null; this.plan = null; this.puestos = 0; this.ajeno = 0; this.evita = []; this.cerca = null; }
  // A target that cannot be reached is left aside for a while: pointing at it again and again helps nobody
  vetado(x, y, z) { return this.evita.some((v) => v.t > 0 && Math.hypot(v.p[0] - x, v.p[1] - y, v.p[2] - z) < 1.6); }
  vigila() {
    for (const v of this.evita) { v.t -= 0.2; } this.evita = this.evita.filter((v) => v.t > 0); const o = this.obj; if (!o || !/Tronco|Árbol|Carbón|Hierro|Cuarzo|Tu refugio/.test(o.n) || (o.n === 'Tu refugio' && !this.plan)) { this.cerca = null; return; }
    const d = Math.hypot(o.p[0] - this.j.jug.pos.x, o.p[1] - this.j.jug.pos.y - 1, o.p[2] - this.j.jug.pos.z), c = this.cerca; if (!c || Math.hypot(c.p[0] - o.p[0], c.p[1] - o.p[1], c.p[2] - o.p[2]) > 1.6) { this.cerca = { p: o.p, d, t: 0 }; return; }
    if (d < c.d - 0.4 || this.j.pico || !(this.j.ent.tiene('adelante') || this.j.ent.ejes)) { c.d = Math.min(c.d, d); c.t = 0; } else { c.t += 0.2; if (c.t > 8) { this.evita.push({ p: o.p, t: 40 }); this.cerca = null; if (o.n === 'Tu refugio') { this.plan = null; } } }
  }
  // Known things are not taught again in the next game, unless the player gets stuck
  aprende(k) { if (this.sabe.has(k)) { return; } this.sabe.add(k); try { localStorage.setItem(CLAVE, JSON.stringify([...this.sabe])); } catch (e) { console.warn('ayudas:', e.message); } }
  olvida() { this.sabe.clear(); try { localStorage.removeItem(CLAVE); } catch (e) { console.warn('ayudas:', e.message); } }
  get activa() { return this.j.ajustes?.ayudas !== false; }

  // ---- where things are ----
  angulo(p) { const c = this.j.jug, a = Math.atan2(-(p[0] - c.pos.x), -(p[2] - c.pos.z)) - c.yaw; return Math.atan2(Math.sin(a), Math.cos(a)); }
  lejosDe(p) { const c = this.j.jug.pos; return Math.hypot(p[0] - c.x, p[2] - c.z); }
  // The nearest cell that `f` accepts, looked for around the player
  busca(r, alto, f) {
    const { nu, jug } = this.j, x0 = Math.floor(jug.pos.x), y0 = Math.floor(jug.pos.y), z0 = Math.floor(jug.pos.z), b = nu.mapa(P.B); let m = null, dm = 1e9;
    for (let y = y0 - alto; y <= y0 + alto; y++) { for (let z = z0 - r; z <= z0 + r; z++) { for (let x = x0 - r; x <= x0 + r; x++) { if (!dentro(x, y, z)) { continue; } const id = b[x + NX * (z + NZ * y)]; if (!id || !f(id, x, y, z) || (this.evita.length && this.vetado(x + 0.5, y + 0.5, z + 0.5))) { continue; } const d = (x - x0) ** 2 + (z - z0) ** 2 + ((y - y0) * 1.6) ** 2; if (d < dm) { dm = d; m = [x + 0.5, y + 0.5, z + 0.5]; } } } }
    return m;
  }
  cara(x, y, z) { const n = this.j.nu; return [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].some(([a, b, c]) => !esSolido(n.bloque(x + a, y + b, z + c))); }
  suelto(ids) { let m = null, dm = 24; for (const o of this.j.objetos.l) { if (ids.includes(o.id) && !this.vetado(o.x, o.y, o.z)) { const d = this.lejosDe([o.x, 0, o.z]) + Math.abs(o.y - this.j.jug.pos.y) * 2; if (d < dm) { dm = d; m = [o.x, o.y, o.z]; } } } return m; }
  // A trunk that already came down: a piece still loose, or one that settled among the blocks
  caido() { const { nu, jug } = this.j, p = jug.pos; if (nu.e.troncoCerca?.(p.x, p.y + 0.8, p.z, 26)) { const v = nu.vista(Float32Array, P.PARAM, 3); if (!this.vetado(v[0], v[1], v[2])) { return [v[0], v[1], v[2]]; } } return this.busca(16, 4, (id, x, y, z) => esTronco(id) && !nu.meta(x, y, z) && this.cara(x, y, z)); }
  cosa(id, x, z, y0) { const n = this.j.nu; for (let y = y0 - 3; y < y0 + 6; y++) { if (n.bloque(x, y, z) === id) { return [x + 0.5, y + 0.5, z + 0.5]; } } return null; }

  // The way on foot through the tunnels. Pointing in a straight line sent people against the rock; this answers a spot some steps ahead that can really be walked to
  ruta(q, zona = CAVERNA, baja = 2) {
    const { nu, jug } = this.j, p = jug.pos, r = this.via; if (r?.p && !jug.suelo && r.q.join() === q.join() && this.t2 - r.t < 4) { return r.p; } // in the air there is no floor to start from, and the answer sent people back down the hill
    if (r && r.q.join() === q.join() && this.t2 - r.t < 1.5 && Math.hypot(r.x - p.x, r.y - p.y, r.z - p.z) < 1.5) { return r.p; }
    const b = nu.mapa(P.B), S = (x, y, z) => !dentro(x, y, z) || esSolido(b[x + NX * (z + NZ * y)]), cabe = (x, y, z) => !S(x, y, z) && !S(x, y + 1, z) && S(x, y - 1, z), K = NX * NZ, x0 = Math.floor(p.x), z0 = Math.floor(p.z); let y0 = Math.floor(p.y + 0.3); for (let k = 0; k < 4 && !cabe(x0, y0, z0); k++) { y0--; } const de = new Map([[idx(x0, y0, z0), -1]]), cola = [[x0, y0, z0]]; let fin = -1;
    for (let k = 0; k < cola.length && k < 9000; k++) {
      const [x, y, z] = cola[k], i = x + NX * (z + NZ * y); if (Math.abs(x + 0.5 - q[0]) + Math.abs(z + 0.5 - q[2]) < zona.r && Math.abs(y - q[1]) < zona.h) { fin = i; break; }
      for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const u = x + a, w = z + c; if (u < zona.x[0] || u > zona.x[1] || w < zona.z[0] || w > zona.z[1] || y > zona.y) { continue; } let v = y; if (S(u, v, w)) { v++; if (S(x, y + 2, z)) { continue; } } else { while (v > y - baja && !S(u, v - 1, w)) { v--; } if (S(u, y + 1, w)) { continue; } } if (!cabe(u, v, w) || (a && c && (S(u, y + 1, z) || S(u, v + 1, z)) && (S(x, y + 1, w) || S(x, v + 1, w)))) { continue; } const n = u + NX * (w + NZ * v); if (!de.has(n)) { de.set(n, i); cola.push([u, v, w]); } }
    }
    let sal = null; if (fin >= 0) { const l = []; for (let i = fin; i >= 0; i = de.get(i)) { l.push(i); } const celda = (n) => { const y = Math.floor(n / K), s = n - y * K, z = Math.floor(s / NX); return [s - z * NX, y, z]; };
      // The farthest step that can be reached walking straight: in a spiral stair, six steps ahead is on the other side of a wall
      const recto = ([u, v, w]) => { const dx = u + 0.5 - p.x, dz = w + 0.5 - p.z, m = Math.ceil(Math.hypot(dx, dz) / 0.2); let y = y0; const de = {}; for (let h = 1; h <= m; h++) { let alto = -1; for (const o of [-0.1, 0.1]) { const f = Math.hypot(dx, dz) || 1, a = Math.floor(p.x + dx * h / m - dz / f * o), c = Math.floor(p.z + dz * h / m + dx / f * o); let t = y; if (S(a, t, c)) { t++; if (de[o] && S(de[o][0], y + 2, de[o][1])) { return false; } } else { while (t > y - 2 && !S(a, t - 1, c)) { t--; } } if (!cabe(a, t, c)) { return false; } de[o] = [a, c]; alto = Math.max(alto, t); } y = alto; } return y === v; };
      let i = Math.max(0, l.length - 7); while (i < l.length - 2 && !recto(celda(l[i]))) { i++; } const [x, y, z] = celda(l[i]); sal = { p: [x + 0.5, y + 0.8, z + 0.5], n: l.length }; } if (!sal && baja < 9) { return this.ruta(q, zona, baja === 2 ? 4 : 9); } this.via = { q, t: this.t2, x: p.x, y: p.y, z: p.z, p: sal }; return sal;
  }

  // ---- steps shared by the stages ----
  bloque(p, nombre) { return { p, n: nombre, medio: [0.62, 0.62, 0.62] }; }
  // First turn, then walk: null when it is already at hand
  ve(o, hasta, r = 3.8) {
    const d = this.lejosDe(o.p); if (d < r) { return null; } this.obj = o;
    if (this.minimo?.n !== o.n || d < this.minimo.d) { this.minimo = { n: o.n, d }; } const lejos = d > this.minimo.d + 8; // walking away: say it, the growing number alone was not understood
    if (Math.abs(this.angulo(o.p)) > 0.85) { return { id: `gira ${o.n}${lejos}`, k: ['mirar', 'mover'], t: lejos ? `Te alejas. Gira hacia la flecha y vuelve hasta ${hasta.split(':')[0]}.` : `Gira hacia la flecha y camina hasta ${hasta.split(':')[0]}.` }; }
    return { id: `ve ${o.n}`, k: d > 30 ? ['mover', 'correr'] : ['mover'], t: `Camina hasta ${hasta}.` };
  }
  toma(ids, t) { // the right thing in the hand
    const inv = this.j.inv, l = [ids].flat(); if (l.includes(inv.mano?.id)) { return null; } let i = -1; for (const id of l) { const q = inv.h.findIndex((o) => o?.id === id); if (q >= 0 && (i < 0 || (i > 8 && q < 9))) { i = q; } if (i >= 0 && i < 9) { break; } } if (i < 0) { return null; }
    if (i > 8) { this.baja = inv.h[i].id; return { id: `baja ${t}`, k: ['mochila'], t: `Abre tu mochila y pasa ${t} a la fila de abajo.` }; } this.ranura = i; return { id: `toma ${t}`, k: ['rueda'], t: `Elige ${t}: gira la rueda del ratón o presiona ${i + 1}.` };
  }
  // A loose thing: walk over it, or dig if it stayed under the rubble
  recoge(o, el) {
    const v = this.ve(o, el, 1.2); if (v) { return v; } this.obj = o; const dy = o.p[1] - this.j.jug.pos.y; if (dy > -1.1 && dy < 2) { return { id: 'recoge', k: ['mover'], t: `Pasa por encima ${el.replace(/^el /, 'del ')} para guardarlo.` }; }
    return { id: 'escarba', k: ['picar'], t: `${el[0].toUpperCase()}${el.slice(1)} quedó ${dy < 0 ? 'abajo' : 'arriba'}. Mantén el clic izquierdo para quitar lo que lo tapa.` };
  }
  junta() { // more wood, wherever it is closest
    const s = this.suelto(TRONCOS); if (s) { return this.recoge(this.bloque(s, 'Tronco suelto'), 'el tronco'); }
    const c = this.caido(); if (c) { this.obj = this.bloque(c, 'Tronco caído'); return this.ve(this.obj, 'el tronco caído') ?? { id: 'pica', k: ['picar'], t: 'Mantén el clic izquierdo en el tronco caído para guardarlo.' }; }
    const v = this.busca(40, 3, (id, x, y, z) => esTronco(id) && this.j.nu.meta(x, y, z) && esSolido(this.j.nu.bloque(x, y - 1, z)) && !esTronco(this.j.nu.bloque(x, y - 1, z))); if (!v) { return null; }
    const o = { p: [v[0], v[1] + 1, v[2]], n: 'Árbol', medio: [0.7, 2.5, 0.7] }; this.obj = o; return this.ve(o, 'otro árbol') ?? { id: 'tala otro', k: ['picar'], t: 'Mantén el clic izquierdo para talar otro árbol.' };
  }
  peligro() {
    const c = this.j.criaturas.l.find((c) => c.q.malo && c.muere < 0 && c.modo !== 'cuelga' && Math.hypot(c.x - this.j.jug.pos.x, c.y - this.j.jug.pos.y, c.z - this.j.jug.pos.z) < 8); if (!c) { return null; }
    this.vistos[c.t] = (this.vistos[c.t] ?? 0) + 0.2; return this.vistos[c.t] > 25 ? null : { id: c.t, k: [c.t === 'escombro' ? 'picar' : 'correr'], t: AMIGOS[c.t], urge: true };
  }
  estorbo(p) {
    if (this.muro > 7) { this.muro = 0; } if (!(this.muro > 1) || !p?.k.includes('mover') || p.id.startsWith('gira') || (this.trabado > 0 && this.trabado < 4.5)) { return null; }
    const e = this.j.jug, x = e.pos.x - Math.sin(e.yaw) * 0.8, z = e.pos.z - Math.cos(e.yaw) * 0.8, y = e.pos.y + 1.4; if (this.muro < 4 && !esSolido(this.j.nu.bloque(Math.floor(x), Math.floor(y), Math.floor(z))) && !this.j.nu.e.hayPieza(x, y, z, 0.35)) { return { id: 'salta', k: ['saltar'], t: 'Salta para pasar por encima.', urge: true }; }
    return { id: 'estorba', k: ['picar'], t: 'Algo te tapa el paso. Quítalo con el clic izquierdo o rodéalo.', urge: true };
  }
  salto() { return this.trabado > 0.7 && this.trabado < 4.5 && !(this.obj && Math.abs(this.angulo(this.obj.p)) > 1.1) ? { id: 'salta', k: ['saltar'], t: 'Salta para subir el escalón.', urge: true } : null; }
  plomada(cuando) {
    if (this.j.quierePlomada) { return { id: 'lee', k: ['plomada'], t: 'Verde aguanta y rojo está por caerse. Presiona otra vez para guardarla.' }; }
    return cuando ? { id: 'plomada', k: ['plomada'], t: 'Saca la plomada: es una pesa con hilo que te enseña qué sostiene a qué.' } : null;
  }

  // ---- one answer per stage ----
  arbol() {
    const p = this.j.nu.lugares[LUGAR.PINO], o = { p: [p[0], p[1] + 1.6, p[2]], n: 'Pino seco', medio: [0.75, 8, 0.75] }; this.obj = o; const v = this.j.ver;
    return this.ve(o, 'el pino que brilla', 4.3) ?? (v && !v.tipo && esTronco(v.id) ? { id: 'tala', k: ['picar'], t: 'Mantén el clic izquierdo para talar el pino.', mas: 'No sueltes el clic izquierdo hasta que el pino caiga.' } : { id: 'apunta', k: ['mirar'], t: 'Pon la cruz del centro sobre el pino que brilla.' });
  }
  madera() { return this.j.mision.t < 4.5 ? null : this.junta(); }
  tablas() {
    const { inv, nu, cofres } = this.j, tiene = (id) => inv.cuenta(id) > 0; if (!tiene(B.TABLAS)) { return tiene(TRONCOS) ? { id: 'haz tablas', k: ['mochila'], t: 'Abre tu mochila para convertir los troncos en tablas.' } : this.junta(); }
    if (tiene(B.ANTORCHA)) { return null; } if (tiene(I.CARBON)) { return { id: 'haz antorchas', k: ['mochila'], t: 'Abre tu mochila y haz antorchas con carbón y un palo.' }; }
    const s = this.suelto([I.CARBON]); if (s) { return this.recoge(this.bloque(s, 'Carbón'), 'el carbón'); }
    const c = this.cosa(B.COFRE, 59, 109, 33); if (!c || cofres.get(idx(59, Math.floor(c[1]), 109))?.h.every((o) => o?.id !== I.CARBON)) { // no chest: coal also grows in the walls of the cave
      const v = this.busca(9, 5, (q, x, y, z) => q === B.CARBON && this.cara(x, y, z)); if (v) { this.obj = this.bloque(v, 'Carbón'); return this.ve(this.obj, 'la piedra con carbón') ?? { id: 'saca', k: ['picar'], t: 'Mantén el clic izquierdo para sacar el carbón.' }; }
      this.obj = { p: nu.lugares[LUGAR.CUEVA], n: 'Cueva con carbón' }; return this.ve(this.obj, 'la cueva del carbón', 3);
    } this.obj = this.bloque(c, 'Cofre con carbón');
    return this.ve(this.obj, 'el cofre de la cabaña', 3.4) ?? { id: 'cofre', k: ['usar'], t: 'Haz clic derecho en el cofre: adentro hay carbón.', mas: 'El cofre está entre lo que quedó de la cabaña. Pica lo que lo tape.' };
  }
  refugio() {
    const { inv, mision: m } = this.j, f = m.mios < 8 || !m.arriba || !m.cerrado, hay = BLOQUES.reduce((s, id) => s + inv.cuenta(id), 0); if (this.j.quierePlomada || (this.puestos > 8 && !f && m.luz === false && !this.plomadas)) { const p = this.plomada(!this.plomadas); if (p) { return p; } }
    const falta = f, traza = falta && hay ? this.cuarto() : null; if (traza) { return traza; } if (falta && !hay) { return inv.cuenta(TRONCOS) ? null : this.junta(); }
    if (falta) { return this.toma(BLOQUES, 'las tablas') ?? { id: `muro${m.mios < 8 ? 0 : m.arriba ? 2 : 1}`, k: ['usar'], t: m.mios < 8 ? 'Haz clic derecho para poner tablas a tu alrededor.' : !m.arriba ? 'Pon tablas sobre tu cabeza: falta el techo.' : 'Queda un hueco en la pared. Búscalo y tápalo.' }; }
    return !m.luz ? this.toma(B.ANTORCHA, 'la antorcha') ?? { id: 'luz', k: ['usar'], t: 'Haz clic derecho en una pared para poner la antorcha.' } : null;
  }
  // The smallest shelter there is, block by block: four walls of two around the player, one more on top to hold on to, and the lid.
  // It is only a proposal: whoever builds something else is followed by the general advice
  trazo() {
    const { nu, jug } = this.j, x0 = Math.floor(jug.pos.x), y0 = Math.floor(jug.pos.y + 0.3), z0 = Math.floor(jug.pos.z), s = (x, y, z) => esSolido(nu.bloque(x, y, z)), L = [[1, 0], [0, 1], [-1, 0], [0, -1]]; let m = null, mejor = 1e9;
    for (let z = z0 - 9; z <= z0 + 9; z++) { for (let x = x0 - 9; x <= x0 + 9; x++) { for (let y = y0 - 2; y <= y0 + 1; y++) {
      if (!s(x, y - 1, z) || nu.bloque(x, y, z) === B.ANTORCHA || s(x, y, z) || s(x, y + 1, z) || s(x, y + 2, z) || nu.agua(x, y, z) || this.vetado(x + 0.5, y + 0.1, z + 0.5)) { continue; } if (!L.every(([a, c]) => s(x + a, y - 1, z + c) || s(x + a, y, z + c)) || nu.e.hayPieza(x + 0.5, y + 1, z + 0.5, 2.4)) { continue; }
      const falta = L.reduce((n, [a, c]) => n + !s(x + a, y, z + c) + !s(x + a, y + 1, z + c), 0); if (falta < 7) { continue; } const lx = x + 0.5 - jug.pos.x, lz = z + 0.5 - jug.pos.z, l = Math.hypot(lx, lz); let d = l + Math.abs(y - y0) * 2; if (d >= mejor) { continue; } for (let k = 3; k < 12; k++) { if (s(x, y + k, z)) { d += 6; break; } } for (let q = 0.6; q < l; q += 0.6) { const a = Math.floor(jug.pos.x + lx / l * q), b = Math.floor(jug.pos.z + lz / l * q); if (s(a, y0 + 1, b) || nu.e.hayPieza(a + 0.5, y0 + 0.6, b + 0.5, 0.5) || nu.e.hayPieza(a + 0.5, y0 + 1.4, b + 0.5, 0.5)) { d += 14; break; } } if (d < mejor) { mejor = d; m = [x, y, z]; }
    } } } if (!m) { return null; }
    const f = this.j.cam.getWorldDirection(this.dir ??= this.j.cam.position.clone()), g = [...L].sort((a, b) => (b[0] * f.x + b[1] * f.z) - (a[0] * f.x + a[1] * f.z)), giro = [g[0], g[1], g[3], g[2]], [x, y, z] = m; return { c: m, l: [...giro.map(([a, c]) => [x + a, y, z + c]), ...giro.map(([a, c]) => [x + a, y + 1, z + c]), [x + g[0][0], y + 2, z + g[0][1]], [x, y + 2, z]] };
  }
  cuarto() {
    const { nu, jug, mision: m } = this.j; if (!this.plan || (m.mios === 0 && !this.puestos)) { if (!this.plan || this.lejosDe([this.plan.c[0] + 0.5, 0, this.plan.c[2] + 0.5]) > 12) { this.plan = this.trazo(); } } const p = this.plan; if (!p || this.ajeno > 5) { return null; }
    const [x, y, z] = p.c, falta = p.l.filter((q) => !esSolido(nu.bloque(...q))); if (!falta.length) { return this.quieta < 1.2 ? { id: 'mira', k: [], t: '¡Ya tienes paredes y techo!' } : null; } this.puestos = p.l.length - falta.length; if (Math.floor(jug.pos.x) !== x || Math.floor(jug.pos.z) !== z || Math.abs(jug.pos.y - y) > 0.9) { this.obj = { p: [x + 0.5, y + 0.1, z + 0.5], n: 'Tu refugio', medio: [0.5, 0.3, 0.5] }; return this.ve(this.obj, 'el cuadro que brilla', 0.3) ?? { id: 'entra', k: ['mover'], t: 'Párate en el cuadro que brilla.' }; }
    const q = falta[0], toma = this.toma(BLOQUES, 'las tablas'); if (toma) { return toma; } this.fantasma = q; this.obj = { p: [q[0] + 0.5, q[1] + 0.5, q[2] + 0.5], n: `Pon aquí ${this.puestos + 1} de ${p.l.length}` };
    return { id: 'pon', k: ['usar'], t: q[1] === y ? 'Mira el cuadro dorado y haz clic derecho.' : q[1] === y + 1 ? 'Ahora más arriba: clic derecho en el cuadro dorado.' : 'Mira hacia el cielo: pon el techo con clic derecho.' };
  }
  encerrado() { const { nu, jug } = this.j, x = Math.floor(jug.pos.x), y = Math.floor(jug.pos.y + 0.3), z = Math.floor(jug.pos.z), s = (a, b, c) => esSolido(nu.bloque(a, b, c)); return s(x, y + 2, z) && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, c]) => s(x + a, y + 1, z + c)); }
  sale() { return this.encerrado() ? { id: 'sal', k: ['picar'], t: 'Quita dos tablas con el clic izquierdo para salir.' } : null; }
  noche() {
    const r = this.j.mision.casa, noche = this.j.hora > 0.60, o = r && { p: [r[0], r[1] + 1, r[2]], n: 'Tu refugio' }; if (o) { this.obj = this.lejosDe(o.p) > 5 ? o : null; }
    if (!noche) { if (this.encerrado()) { return { id: 'sal', k: ['picar'], t: 'Aún es de día: quita dos tablas para salir y vuelve al anochecer.' }; } return { id: 'tarde', k: [], t: 'Junta comida y madera. Vuelve a tu refugio antes de que oscurezca.' }; }
    return (o && this.ve(o, 'tu refugio', 5)) ?? { id: 'espera', k: [], t: 'Quédate adentro, cerca de la luz, hasta que amanezca.' };
  }
  pico() {
    const fuera = this.sale(); if (fuera) { return fuera; }
    const s = this.suelto([I.PICO_P, I.PICO_H]); if (s) { return this.recoge(this.bloque(s, 'Pico'), 'el pico'); } const c = this.cosa(B.COFRE, 82, 70, 33); if (!c) { return null; }
    const d = this.lejosDe(c); this.obj = this.bloque(c, d > 24 ? 'Pueblo abandonado' : 'Cofre con un pico'); return this.ve(this.obj, d > 24 ? 'el pueblo abandonado' : 'el cofre que brilla', 3.6) ?? { id: 'cofre', k: ['usar'], t: 'Haz clic derecho en el cofre: adentro hay un pico.' };
  }
  // The nearest ore that can be walked to. It is chosen once and kept until it is mined
  veta(id) {
    const { nu, jug } = this.j, v = this.mineral; if (v && v.id === id && nu.bloque(...v.c) === id && !this.vetado(...v.p)) { return v.p; } if (jug.pos.x > 78 || this.t2 - (v?.t ?? -9) < 1.5) { return null; } this.mineral = { id, t: this.t2, c: [0, 0, 0], p: [0, 0, 0] };
    const l = [], x0 = Math.floor(jug.pos.x), y0 = Math.floor(jug.pos.y), z0 = Math.floor(jug.pos.z), b = nu.mapa(P.B); for (let y = Math.max(4, y0 - 9); y < y0 + 7; y++) { for (let z = Math.max(1, z0 - 26); z < z0 + 27; z++) { for (let x = Math.max(1, x0 - 26); x < x0 + 27; x++) { if (b[x + NX * (z + NZ * y)] === id && this.cara(x, y, z) && !this.vetado(x + 0.5, y + 0.5, z + 0.5)) { l.push([Math.hypot(x - x0, (y - y0) * 1.5, z - z0), x, y, z]); } } } } l.sort((p, q) => p[0] - q[0]);
    for (const [, x, y, z] of l.slice(0, 5)) { this.via = null; const p = [x + 0.5, y + 0.5, z + 0.5], q = this.ruta(p); if (q) { this.mineral = { id, t: this.t2, c: [x, y, z], p }; return p; } } return null;
  }
  sigue(q, n) { const via = this.ruta(q); if (!via || via.n < 4) { return null; } this.obj = { p: via.p, n, medio: [0.5, 0.5, 0.5] }; const a = this.j.jug.pos.y < 32 && this.j.inv.cuenta(B.ANTORCHA) ? this.toma(B.ANTORCHA, 'la antorcha para ver el camino') : null; return a ?? (Math.abs(this.angulo(via.p)) > 1 ? { id: 'gira tunel', k: ['mirar', 'mover'], t: 'Gira hacia la flecha: por ahí sigue el túnel.' } : { id: 'tunel', k: ['mover'], t: 'Sigue la marca por el túnel.' }); }
  mina() {
    const { inv, nu, mision } = this.j, hierro = inv.cuenta([I.MINERAL, I.LINGOTE]) < 4, id = hierro ? B.HIERRO : B.CUARZO, c = this.j.jug.pos.y < 40 && this.j.jug.pos.x < 84 ? this.busca(9, 5, (q, x, y, z) => q === id && this.cara(x, y, z) && !this.tapado(x, y, z)) : null;
    const nom = hierro ? 'Hierro' : 'Cuarzo', cual = hierro ? 'la piedra con manchas cafés: es hierro' : 'los cristales claros: son cuarzo', ma = c ?? this.veta(id); if (ma) {
      this.obj = this.bloque(ma, nom); const lejos = Math.hypot(ma[0] - this.j.jug.pos.x, ma[1] - this.j.jug.pos.y - 1.4, ma[2] - this.j.jug.pos.z); if (!c && lejos > 4) { const s = this.sigue(ma, `${nom} por aquí`); if (s) { return s; } this.obj = this.bloque(ma, nom); } return (lejos > 4.2 ? this.ve(this.obj, cual, 2.2) : null) ?? this.toma([I.PICO_P, I.PICO_H], 'el pico') ?? { id: 'saca', k: ['picar'], t: `Mantén el clic izquierdo para sacar el ${hierro ? 'hierro' : 'cuarzo'}.`, mas: 'Pica lo que tape la marca hasta que caiga en tu mochila.' }; }
    const boca = nu.lugares[LUGAR.CUEVA], sala = nu.lugares[hierro ? LUGAR.SALA_A : LUGAR.SALA_B]; this.dentro = this.lejosDe(boca) < (this.dentro ? 40 : 9) || this.j.jug.pos.y < 32; const s = this.dentro ? this.sigue(sala, hierro ? 'Al hierro' : 'Al cuarzo') : null; if (s) { return s; }
    const l = mision.lugar(), dentroYa = this.j.jug.pos.x < 80 && (this.j.jug.pos.y < 32 || l === nu.lugares[LUGAR.SALA_A] || l === nu.lugares[LUGAR.SALA_B]); this.obj = { p: l, n: dentroYa ? (hierro ? 'Sala del hierro' : 'Sala del cuarzo') : 'Cueva' }; if (dentroYa && this.lejosDe(l) > 6 && inv.cuenta(B.ANTORCHA)) { const a = this.toma(B.ANTORCHA, 'la antorcha para ver el camino'); if (a) { return a; } } return this.ve(this.obj, dentroYa ? 'la sala marcada: sigue el túnel' : 'la cueva', 4) ?? { id: 'busca', k: ['mirar'], t: `Busca en las paredes ${hierro ? 'piedra con manchas cafés: es hierro' : 'cristales claros: son cuarzo'}.` };
  }
  tapado(x, y, z) { const p = this.j.cam.position, d = { x: x + 0.5 - p.x, y: y + 0.5 - p.y, z: z + 0.5 - p.z }, l = Math.hypot(d.x, d.y, d.z), r = this.j.nu.rayo(p, { x: d.x / l, y: d.y / l, z: d.z / l }, l + 1, 0); return !r || r.x !== x || r.y !== y || r.z !== z; }
  lente() {
    const { inv } = this.j, funde = inv.cuenta(I.LINGOTE) < 4, c = funde ? this.cosa(B.HORNO, 86, 70, 33) : this.cosa(B.MESA, 100, 88, 33); if (!c) { return null; } this.obj = this.bloque(c, funde ? 'Horno' : 'Mesa de trabajo');
    return this.ve(this.obj, funde ? 'el horno del pueblo' : 'la mesa de trabajo', 3.6) ?? { id: funde ? 'funde' : 'arma', k: ['usar'], t: funde ? 'Haz clic derecho en el horno para fundir el hierro.' : 'Haz clic derecho en la mesa para armar el lente.' };
  }
  // A golden square to fill, or null if what is in the hand would not hold there
  marcaHueco(q, n) { this.fantasma = q; this.obj = { p: [q[0] + 0.5, q[1] + 0.5, q[2] + 0.5], n }; }
  puente() {
    const { nu, jug, inv, cofres } = this.j, L = nu.lugares, x = jug.pos.x, a = L[LUGAR.PUENTE_O], b = L[LUGAR.PUENTE_E], z = Math.floor(a[2]) - 1, y = Math.floor(a[1]) - 1, falta = []; for (let i = Math.floor(a[0]); i < b[0]; i++) { if (!esSolido(nu.bloque(i, y, z))) { falta.push(i); } }
    if (falta.length > 2 && inv.cuenta(B.VIGA) < falta.length - 2 && x < 112) { const c = this.cosa(B.COFRE, 90, 59, 33), k = c && cofres.get(idx(90, Math.floor(c[1]), 59)); if (c && (!k || k.h.some((o) => o?.id === B.VIGA))) { this.obj = this.bloque(c, 'Cofre con vigas'); return this.ve(this.obj, 'el cofre con vigas para el puente', 3.4) ?? { id: 'cofre', k: ['usar'], t: 'Haz clic derecho en el cofre: adentro hay vigas.' }; } }
    if (x < 116) { this.obj = { p: a, n: 'Puente roto' }; return this.ve(this.obj, 'el puente roto', 4); } if (falta.length <= 2 || x > b[0] - 5) { this.obj = { p: [b[0], b[1], z + 0.5], n: 'El otro lado' }; return falta.length && x < falta[0] ? { id: 'brinca', k: ['correr', 'mover', 'saltar'], t: 'Corre por las vigas y salta el hueco al llegar a la orilla.' } : this.ve(this.obj, 'el otro lado', 0.5); }
    const t = this.toma([B.VIGA, ...BLOQUES], 'las vigas'); if (t) { return t; } const id = inv.mano?.id, i = falta[0], ok = id && nu.e.probar(i, y, z, id) > 0.01; if (!id) { return this.junta(); }
    if (!ok) { this.obj = { p: b, n: 'El otro lado' }; return { id: 'largo', k: ['usar'], t: id === B.VIGA ? 'Más allá se caería. Levanta una columna desde el fondo para sostenerlo.' : 'Esto no aguanta tan lejos. Usa vigas: se hacen con tres troncos en la mesa de trabajo.' }; }
    const o = [i + 0.5, y + 1, z + 0.5]; if (this.lejosDe(o) > 3.2 || Math.abs(jug.pos.z - z - 0.5) > 1.2) { this.obj = { p: [i - 1.5, y + 1, z + 0.5], n: 'Orilla del puente' }; const v = this.ve(this.obj, 'la orilla del puente', 0.8); if (v) { return v; } }
    this.marcaHueco([i, y, z], `Faltan ${falta.length - 2}`); return { id: 'puente', k: ['usar'], t: 'Pon una viga en el cuadro dorado con clic derecho.' };
  }
  sube(q, n, el, zona) { const v = this.ruta(q, zona); if (!v || v.n < 3) { return null; } this.obj = { p: v.p, n, medio: [0.5, 0.5, 0.5] }; return Math.abs(this.angulo(v.p)) > 1 ? { id: 'gira torre', k: ['mirar'], t: `Gira hacia la flecha: por ahí se sube ${el}.` /* no walking keys here: people stepped off the stair while turning */ } : { id: 'escala', k: ['mover'], t: `Sigue la marca y sube ${el}.` }; }
  subir() {
    const { nu, jug, mision: m, inv } = this.j, L = nu.lugares, l = L[LUGAR.LINTERNA], x = Math.floor(l[0]), z = Math.floor(l[2]), f = { p: L[LUGAR.FARO], n: 'Entrada del faro' }; if (this.lejosDe(l) > 9 || jug.pos.y < L[LUGAR.FARO][1] - 1.5) { const v = jug.pos.x > 134 && this.lejosDe(f.p) > 5 ? this.ruta(f.p, LOMA) : null; if (v && v.n > 5) { this.obj = { p: v.p, n: 'Vereda al faro', medio: [0.5, 0.5, 0.5] }; return Math.abs(this.angulo(v.p)) > 1 ? { id: 'gira loma', k: ['mirar', 'mover'], t: 'Gira hacia la flecha: por ahí sube la vereda.' } : { id: 'vereda', k: ['mover', 'correr'], t: 'Sigue la vereda que sube al faro.' }; }
      this.obj = f; return this.ve(f, 'la entrada del faro', 1.5) ?? { id: 'entra', k: ['mover'], t: 'Entra al faro.' }; }
    const p = this.plomada(!this.mirada); if (p) { this.mirada ||= this.j.quierePlomada; this.obj = { p: l, n: 'Aquí va el lente' }; return p; }
    if (!m.torreOk) { // a column under the middle of the floor, from the ground up
      const y1 = Math.floor(l[1]) - 2; let y = Math.floor(L[LUGAR.FARO][1]); while (y < y1 && esSolido(nu.bloque(x, y, z))) { y++; } const t = this.toma([B.ADOQUIN, B.LADRILLO, B.LAJA, ...BLOQUES], 'la piedra'); if (t) { return t; } if (!inv.cuenta(BLOQUES)) { return { id: 'piedra', k: ['picar'], t: `Necesitas ${y1 - y} bloques para una columna. Pica piedra afuera del faro.` }; }
      if (jug.suelo) { this.piso = jug.pos.y; } const ojo = (this.piso ?? jug.pos.y) + 1.6; if (Math.hypot(jug.pos.x - l[0], ojo - y - 0.5, jug.pos.z - l[2]) > (this.paso_?.id === 'columna' ? 4.5 : 4)) { const s = this.sube([x + 0.5, y, z + 0.5], 'Sube por aquí', 'la escalera', TORRE); if (s) { return s; } } if (Math.hypot(jug.pos.x - l[0], jug.pos.z - l[2]) < 0.9) { this.obj = f; return { id: 'quita', k: ['mover'], t: 'Hazte a un lado: aquí va una columna que sostenga el lente.' }; }
      this.marcaHueco([x, y, z], `Columna: faltan ${y1 - y}`); return { id: 'columna', k: ['usar'], t: 'El piso de arriba no aguanta el lente. Pon la columna con clic derecho.' };
    }
    const t = this.toma(B.LENTE, 'el lente'), s = jug.pos.y < l[1] - 2.2 ? this.sube([l[0], Math.floor(l[1]) - 1, l[2]], 'Hasta arriba', 'hasta arriba', CIMA) : null; if (s) { return s; } this.obj = { p: [l[0], l[1] - 0.5, l[2]], n: 'Base del lente', medio: [0.8, 0.8, 0.8] }; return t ?? { id: 'lente', k: ['usar'], t: 'Pon el lente sobre la base de bronce con clic derecho.' };
  }
  encender() { const l = this.j.nu.lugares[LUGAR.LINTERNA], o = { p: [l[0], l[1] + 0.2, l[2]], n: 'Lente', medio: [0.8, 0.9, 0.8] }; this.obj = o; return this.toma(B.ANTORCHA, 'la antorcha') ?? this.ve(o, 'el lente', 4) ?? { id: 'enciende', k: ['usar'], t: 'Haz clic derecho en el lente para encender el faro.' }; }
  libre() { return null; }
  derrumbe() { const r = this.j.reto; if (r.fin) { return null; } if (this.j.quierePlomada) { return { id: 'lee', k: ['plomada'], t: 'Rojo es lo que más carga: ahí conviene picar.' }; } return !r.n ? { id: 'pica', k: ['picar'], t: 'Mantén el clic izquierdo para quitar un bloque de abajo.' } : !this.plomadas ? { id: 'plomada', k: ['plomada'], t: 'Saca la plomada: te enseña por dónde baja el peso.' } : null; }

  // ---- every step of the game ----
  paso(dt) {
    const j = this.j; if (j.estado !== 'jugando' || !j.vivo) { return; } this.t += dt; this.t2 = (this.t2 ?? 0) + dt; const e = j.jug, corre = j.ent.tiene('adelante') || (j.ent.ejes?.my ?? 0) < -0.5;
    if (corre && (e.andado ?? 0) < 0.8 && !e.suelo && this.trabado > 0) { this.trabado += dt; } else if (corre && (e.andado ?? 0) < 0.8 && e.suelo) { const x = Math.floor(e.pos.x - Math.sin(e.yaw) * 0.75), y = Math.floor(e.pos.y + 0.1), z = Math.floor(e.pos.z - Math.cos(e.yaw) * 0.75); this.trabado = esSolido(j.nu.bloque(x, y, z)) && !esSolido(j.nu.bloque(x, y + 1, z)) && !esSolido(j.nu.bloque(x, y + 2, z)) ? this.trabado + dt : 0; } else if (!corre || (e.andado ?? 0) > 1.6) { this.trabado = 0; }
    if (corre && (e.andado ?? 0) < 0.5) { this.muro = (this.muro ?? 0) + dt; } else if ((e.andado ?? 0) > 1.6 || !corre) { this.muro = Math.max(0, (this.muro ?? 0) - dt * ((e.andado ?? 0) > 1.6 ? 3 : 0.25)); }
    if (j.quierePlomada && !this.antesP) { this.plomadas++; } this.antesP = j.quierePlomada; this.reloj -= dt; if (this.reloj > 0) { return; } this.reloj = 0.2;
    const f = j.reto ? 'derrumbe' : j.mision.fase.id; if (f !== this.fase) { if (this.fase && this.fase !== 'derrumbe') { this.aprende(this.fase); } this.fase = f; this.quieta = 0; this.mirada = false; }
    this.obj = null; this.fantasma = null; this.baja = null; this.ranura = -1; const normal = j.mision.escena ? null : this[f]?.() ?? null, r = j.reto ? null : j.mision.resumen(), h = `${normal?.id}${r?.hay ?? ''}`; if (h !== this.huella) { this.huella = h; this.quieta = 0; } else { this.quieta += 0.2; }
    this.vigila(); let p = this.peligro() ?? this.salto() ?? this.estorbo(normal) ?? normal; if (!p?.urge && this.sabe.has(f) && this.quieta < 30) { p = null; this.ranura = -1; } // what was done in another game only comes back if the player gets stuck
    const v = this.paso_, T = ['salta', 'estorba']; if (v && T.includes(v.id) && this.t < 1.4 && v.id !== p?.id && (!p?.urge || T.includes(p.id))) { p = v; } // long enough to be read: the two notices about obstacles used to swap several times a second
    if (!this.activa) { p = null; } if (!p || p.urge) { this.ranura = -1; this.fantasma = null; } if (p?.id !== this.paso_?.id) { this.t = 0; } this.paso_ = p; if (p) { p.insiste = this.t > 9; }
  }
  // What the hands should be making right now, for the hints inside the backpack
  quiere() {
    if (!this.activa || this.j.reto) { return null; } const inv = this.j.inv, f = this.j.mision.fase.id; if (this.sabe.has(f) && this.quieta < 30) { return null; }
    if (f === 'tablas') { return !inv.cuenta(B.TABLAS) ? B.TABLAS : !inv.cuenta(B.ANTORCHA) && inv.cuenta(I.CARBON) ? (inv.cuenta(I.PALO) ? B.ANTORCHA : I.PALO) : null; } if (f === 'refugio') { return BLOQUES.reduce((s, id) => s + inv.cuenta(id), 0) - inv.cuenta(TRONCOS) < 1 && inv.cuenta(TRONCOS) ? B.TABLAS : null; } if (f === 'lente' && inv.cuenta(I.LINGOTE) >= 4) { return B.LENTE; } return null;
  }
  get dice() { return this.paso_; }
}

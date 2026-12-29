// Teaches while the race goes on: one order at a time, with its key drawn, that stays until it has been done.
// Order: pedal, steering, capsules, item in hand and, only when a long bend comes, the drift. Whoever switches the tips off in Options never sees it.
import { K } from './simula.js';
const { abs, hypot, max } = Math, tecla = (t) => `<kbd>${t}</kbd>`;
// what each item does and the verb that goes with its key: said the first time each one appears
export const OBJETOS = [null, ['Canica', 'persigue al de adelante', 'Lánzala'], ['Trompo', 'tira al que se cruce', 'Lánzalo'], ['Plastilina', 'pega a quien la pise', 'Suéltala'], ['Burbuja', 'te salva de un golpe', 'Póntela'], ['Cuerda', 'te da un turbo', 'Dale'], ['Resorte', 'te hace saltar', 'Salta'], ['Imán', 'te jala hacia los demás', 'Úsalo'], ['Avión', 'vuela solo y rebasa', 'Úsalo']];
// every bend long enough to drift in: [first point, last point, 1 right or -1 left]
export function curvasLargas(t) {
  const c = t.camino, n = t.nMain, giro = (i) => { const p = (k) => [c[((i + k + n) % n) * 10], c[((i + k + n) % n) * 10 + 2]], [a, b, d] = [p(-3), p(0), p(3)], x = b[0] - a[0], z = b[1] - a[1], u = d[0] - b[0], v = d[1] - b[1]; return Math.atan2(x * v - z * u, x * u + z * v) / 3; }, l = [];
  for (let i = 0; i < n;) { const g = giro(i), lado = Math.sign(g); if (abs(g) < 0.02) { i++; continue; } let j = i, suma = 0, flojo = 0; while (j < n && flojo < 5) { const h = giro(j); suma += h; flojo = h * lado < 0.012 ? flojo + 1 : 0; j++; } if (abs(suma) > 1.05 && j - flojo - i > 9) { l.push([i, j - flojo, lado]); } i = max(i + 1, j); } return l;
}
export function crearGuia({ marcador, entrada, datos, guarda, sonido, carrera }) {
  const e = { curvas: [], cajas: null, n: 1, cual: null, t: 0, bien: 0, nueva: false, vio: 0, dijo: '' };
  // the drawn keys are the ones of the hand that is playing: arrows, letters or gamepad; both are shown before the first one is pressed
  function teclas() {
    if (entrada.ultimo === 'control') { return { acel: tecla('A'), izq: `palanca ${tecla('←')}`, der: `palanca ${tecla('→')}`, giro: 'la palanca', derrape: tecla('RB'), objeto: tecla('LB') }; } const m = entrada.mano, par = (l, f) => (m === 'letras' ? tecla(l) : m === 'flechas' ? tecla(f) : `${tecla(l)} o ${tecla(f)}`);
    return { acel: par('W', '↑'), izq: par('A', '←'), der: par('D', '→'), giro: m === 'letras' ? tecla('A') + tecla('D') : m === 'flechas' ? tecla('←') + tecla('→') : `${tecla('A')}${tecla('D')} o ${tecla('←')}${tecla('→')}`, derrape: tecla('Espacio'), objeto: tecla('E') };
  }
  const sabe = (q) => datos.sabe[q] === true, puede = () => datos.opciones.consejos !== false;
  function aprende(q, dice = '¡Eso!') { datos.sabe[q] = true; guarda(); e.bien = 1.5; e.dijo = dice; e.cual = null; marcador.leccion(dice, true); sonido.toca('acierto', { mio: true, vol: 0.7 }); }
  const curva = (pt) => e.curvas.find(([a, b]) => pt >= a - 9 && pt <= b - 5);
  function orden(k, m, dt) { // the only thing to say right now, or nothing; the grid stands where the last bend ends, so bends count from the line on
    const N = teclas(), pt = k[K.punto], C = pt < e.n && k[K.total] > 6 ? curva(pt) : null, lado = C ? (C[2] > 0 ? N.der : N.izq) : '';
    if (!sabe('acel')) { if (k[K.vel] > 14) { e.va = (e.va ?? 0) + dt; if (e.va > 0.5) { datos.sabe.acel = true; } return null; } return `Mantén ${N.acel} para acelerar`; }
    const o = k[K.objeto]; if (o && !datos.usados[o]) { e.con = o; const [n, hace, verbo] = OBJETOS[o]; return `<b>${n}</b>: ${hace}. ${verbo} con ${N.objeto}`; }
    if (!sabe('gira')) { e.gira = (e.gira ?? 0) + (abs(m?.gira ?? 0) > 0.3 ? dt : 0); if (e.gira > 0.45) { aprende('gira', '¡Eso! Ya sabes manejar'); return null; } return C ? `Curva: gira con ${lado}` : `Gira con ${N.giro}`; }
    if (!sabe('derrapa')) {
      if (k[K.derrapa]) { e.dn = k[K.nivel] > 0; e.vio = max(e.vio, 1); return e.dn ? `¡Ya hay turbo! Suelta ${N.derrape}` : 'Aguanta hasta que cambien las chispas'; } if (e.dn && k[K.turbo] > 0) { e.dn = false; aprende('derrapa', '¡Turbo! Más chispas, más turbo'); return null; } e.dn = false;
      if (C && k[K.vel] > 12) { if (e.enCurva !== C) { e.enCurva = C; e.vio++; } return e.vio > 2 ? `Derrapa y gana turbo: ${N.derrape} y ${lado} a la vez` : `Curva larga: mantén ${N.derrape} y ${lado}`; } e.enCurva = null;
    }
    return !sabe('caja') && !o && e.cerca < 75 ? 'Atraviesa una cápsula: trae un objeto' : null;
  }
  return {
    e, teclas, get consejos() { return puede(); }, get ocupa() { return puede() && (e.bien > 0 || e.cual !== null); }, get primera() { return puede() && !sabe('acel'); },
    pista(t) { e.curvas = curvasLargas(t); e.cajas = t.cajas; e.n = t.nMain; }, empieza() { Object.assign(e, { cual: null, bien: 0, gira: 0, va: 0, dn: false, enCurva: null, vio: 0, cerca: 1e9, con: 0 }); marcador.leccion(null); },
    // red light: what to do when it turns green, so nobody has to guess it
    cuenta() { if (puede() && datos.carreras < 2) { marcador.leccion(`Cuando se ponga verde, mantén ${teclas().acel}`); } },
    carrera(dt, k, m) {
      if (!puede()) { return; } if (e.bien > 0) { e.bien -= dt; if (e.bien > 0) { return; } marcador.leccion(null); } e.cerca = 1e9; if (e.cajas && !sabe('caja')) { for (let i = 0; i < e.cajas.length; i += 3) { e.cerca = Math.min(e.cerca, hypot(e.cajas[i] - k[0], (e.cajas[i + 1] - k[1]) * 3, e.cajas[i + 2] - k[2])); } }
      const h = orden(k, m, dt); if (e.bien > 0) { return; } e.cual = h; marcador.leccion(h);
    },
    objeto() { if (!sabe('caja')) { datos.sabe.caja = true; guarda(); } },
    usa(o) { if (!puede() || datos.usados[o]) { return; } datos.usados[o] = true; guarda(); aprende('objeto', { 1: '¡Va la canica!', 2: '¡Va el trompo!', 5: '¡Turbo!', 8: '¡A volar!' }[o] ?? '¡Bien usado!'); },
  };
}

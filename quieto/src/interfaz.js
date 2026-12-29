// What is written and drawn over the picture: the guard's numbers, his little monitor with the map of what he believes, hints and menus.
import { CUARTOS, CAMARAS, PASOS } from './mapa.js';
import { BANDA, POSES } from './historia.js';
import { nombreTecla } from './entrada.js';
import { LOGO, ICONO_POSE, FIGURA, ORDEN } from './dibujos.js';
const nada = { width: 0 };

const $ = (id) => document.getElementById(id), COLOR = ['#ff9b54', '#7fe0ff', '#ff7ad9'];
// the picture goes a little inside its frame, so its square corners stay under the round border
const dentro = (el) => { const r = el.getBoundingClientRect(), m = r.width > 2 ? el.clientLeft * 0.8 : 0; return { left: r.left + m, top: r.top + m, right: r.right - m, bottom: r.bottom - m, width: r.width - 2 * m, height: r.height - 2 * m }; };
// a balanced text leaves its box wider than its words: the box closes around the longest line
const cenir = (el) => {
  el.style.width = ''; const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), g = document.createRange(); let a = Infinity, b = -Infinity; const suma = (q) => { if (q.width > 0) { a = Math.min(a, q.left); b = Math.max(b, q.right); } };
  for (let n = w.nextNode(); n; n = w.nextNode()) { g.selectNodeContents(n); for (const q of g.getClientRects()) { suma(q); } } for (const q of el.querySelectorAll('svg, kbd')) { suma(q.getBoundingClientRect()); }
  if (b > a) { const s = getComputedStyle(el); el.style.width = `${Math.ceil(b - a + parseFloat(s.paddingLeft) + parseFloat(s.paddingRight) + parseFloat(s.borderLeftWidth) + parseFloat(s.borderRightWidth)) + 1}px`; }
};
export function crearInterfaz() {
  for (const l of document.querySelectorAll('.logo')) { l.innerHTML = LOGO; }
  $('poses').innerHTML = POSES.map((p) => `<button data-pose="${p.id}" aria-label="${p.nombre}">${ICONO_POSE[p.id]}<kbd>${p.id}</kbd><span>${p.nombre}</span></button>`).join('');
  const poses = [...$('poses').children], usos = [...$('uso').querySelectorAll('i')], tic = $('tic-aro'), g = $('plano').getContext('2d'), ultimo = {}; let fijo = null, fijoVe = false, hasta = 0, avisoHasta = 0, avisoDe = 0, cola = [], motivoHasta = 0, modo = '';
  const pon = (id, v) => { if (ultimo[id] !== v) { ultimo[id] = v; $(id).textContent = v; } }, clase = (el, c, si) => { el.classList.toggle(c, si); };
  const teclas = (m) => { if (m === modo) { return; } modo = m; for (const k of document.querySelectorAll('kbd[data-t]')) { k.textContent = nombreTecla(k.dataset.t, m); } };

  // the guard's plan of the building, with a silhouette wherever he believes each figure is
  const E = 7.9, X = (x) => 150 + x * E, Z = (z) => 74 + z * E * 0.98;
  function plano(e, t, sotano, yo) {
    g.clearRect(0, 0, 300, 250); g.lineWidth = 1.5; const cam = CAMARAS[e.cam], ojo = e.conecta <= 0 && e.cam >= 0, luz = cam?.cuarto ?? (e.cam === 20 ? 'oesteB' : e.cam === 21 ? 'esteB' : '');
    const dibuja = (c) => {
      const b = c.y < 0 || c.rampa; if (b) { return; } const suyo = c.id === luz && e.cam >= 0;
      g.fillStyle = suyo ? (ojo ? 'rgba(255,59,48,0.42)' : `rgba(255,170,60,${0.18 + 0.2 * Math.abs(Math.sin(t * 12))})`) : 'rgba(150,190,255,0.09)'; g.strokeStyle = suyo ? '#ff6a5c' : 'rgba(190,215,255,0.5)'; g.fillRect(X(c.x0), Z(c.z0), (c.x1 - c.x0) * E, (c.z1 - c.z0) * E * 0.98); g.strokeRect(X(c.x0), Z(c.z0), (c.x1 - c.x0) * E, (c.z1 - c.z0) * E * 0.98);
    };
    CUARTOS.forEach(dibuja); g.fillStyle = 'rgba(12,16,34,1)'; for (const p of PASOS) { if (p.y || p.sotano) { continue; } const a = CUARTOS.find((c) => c.id === p.a), b = CUARTOS.find((c) => c.id === p.b); if (p.eje === 'x') { const z = Math.abs(a.z1 - b.z0) < 0.3 ? a.z1 : a.z0; g.fillRect(X(p.de), Z(z) - 3, (p.a_ - p.de) * E, 6); } else { const x = Math.abs(a.x1 - b.x0) < 0.3 ? a.x1 : a.x0; g.fillRect(X(x) - 3, Z(p.de), 6, (p.a_ - p.de) * E); } }
    g.fillStyle = '#ffd65c'; g.font = '21px Tecla'; g.textAlign = 'center'; g.fillText('OFICINA', X(0), 236); g.textAlign = 'left'; /* where the night ends */
    if (sotano) { const suyo = luz === 'sotano'; g.fillStyle = suyo ? 'rgba(255,59,48,0.42)' : 'rgba(150,190,255,0.09)'; g.strokeStyle = suyo ? '#ff6a5c' : 'rgba(190,215,255,0.35)'; g.setLineDash([3, 3]); g.fillRect(6, 214, 78, 30); g.strokeRect(6, 214, 78, 30); g.setLineDash([]); g.fillStyle = 'rgba(210,225,255,0.7)'; g.font = '19px Tecla'; g.fillText('SÓTANO', 12, 236); }
    CAMARAS.forEach((c, i) => { if (c.cuarto === 'sotano') { return; } const on = i === e.cam; g.fillStyle = e.tapada(i) > 0 ? '#5b6072' : on ? '#ff3b30' : 'rgba(200,220,255,0.75)'; g.beginPath(); g.arc(X(c.p[0]), Z(c.p[2]), on ? 4.6 : 2.6, 0, 7); g.fill(); });
    for (const m of yo.metas ?? []) { if (m.z < -8.2) { if (sotano) { g.fillStyle = `rgba(255,214,92,${0.6 + 0.4 * Math.sin(t * 5)})`; g.beginPath(); g.arc(76, 222, 4, 0, 7); g.fill(); } continue; } const r = 6.4 + 1.6 * Math.sin(t * 5); g.save(); g.translate(X(m.x), Z(m.z)); g.rotate(Math.PI / 4); g.fillStyle = '#ffd65c'; g.strokeStyle = 'rgba(8,10,22,0.95)'; g.lineWidth = 2; g.fillRect(-r / 2, -r / 2, r, r); g.strokeRect(-r / 2, -r / 2, r, r); g.restore(); }
    if (yo.sinCreencias) { return; }
    for (let i = 0; i < 3; i++) { const c = e.creencia(i); if (!e.figura[i].viva && !c.sabe) { continue; } if (c.sabe && c.z > -8.2) { g.save(); g.translate(X(c.x), Z(c.z)); g.globalAlpha = 0.6; g.fillStyle = COLOR[i]; g.strokeStyle = 'rgba(8,10,22,0.9)'; g.lineWidth = 2.4; const f = new Path2D(FIGURA[i]); g.scale(0.72, 0.72); g.translate(-12, -21); g.stroke(f); g.fill(f); g.restore(); } }
    // the silhouettes are where the guard remembers each one; the arrow is where you really are
    if (yo.z > -8.2) { g.save(); g.translate(X(yo.x), Z(yo.z)); g.save(); g.rotate(-yo.giro); g.strokeStyle = 'rgba(8,10,22,0.95)'; g.fillStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 11); g.lineTo(7, -6.5); g.lineTo(0, -2.6); g.lineTo(-7, -6.5); g.closePath(); g.stroke(); g.fill(); g.restore(); g.font = '20px Tecla'; g.lineWidth = 4; g.strokeStyle = 'rgba(8,10,22,0.95)'; const tx = yo.x > 11 ? -33 : 13; g.strokeText('TÚ', tx, 9); g.fillStyle = '#fff'; g.fillText('TÚ', tx, 9); g.restore(); }
  }

  let ahora = 1; // messages live in the time of the game: they wait during a pause and never outlast it
  function muestra(texto, seg, peligro = false) { fijoVe = false; $('aviso').innerHTML = texto; $('aviso').classList.toggle('peligro', peligro); $('aviso').classList.add('ve'); avisoDe = ahora; avisoHasta = avisoDe + seg * 1000; const m = modo; modo = ''; teclas(m || 'teclado'); cenir($('aviso')); }
  // every measure taken in pixels is taken again when the window changes size
  addEventListener('resize', () => { for (const q of ['aviso', 'subtitulo', 'tarea']) { cenir($(q)); } ultimo.meta = ultimo.monitor = ultimo.nombres = null; ultimo.metaVez = 0; });
  return {
    teclas, plano,
    hud(si) { clase($('hud'), 'fuera', !si); $('aviso').style.visibility = si ? '' : 'hidden'; },
    quien(i, vivos, habil = false) { ultimo.metaVez = 0; $('quien').innerHTML = BANDA.map((b, k) => (vivos & (1 << k) ? `<div class="${k === i ? 'yo' : ''}" style="--c:${COLOR[k]}"><svg viewBox="0 0 24 24"><path d="${FIGURA[k]}"/></svg><span>${k === i ? 'Eres ' : ''}${b.nombre}</span></div>` : '')).join('') + ([1, 2, 4].includes(vivos) ? '' : '<p><kbd data-t="cambia">Tab</kbd> cambiar</p>') + (habil ? `<p><kbd data-t="habilidad">Q</kbd> ${BANDA[i].habilidad}</p>` : ''); const m = modo; modo = ''; teclas(m || 'teclado'); },
    actualizar(e, t, n, yo, o = {}) {
      const h = Math.floor(e.hora); pon('hora', `${h === 0 ? 12 : h} AM`); pon('noche', `${n > 5 ? 'A tu medida' : `Noche ${n + 1}`}, hasta las 6 AM`); pon('cam-que', e.cam < 0 ? 'Sin señal' : e.conecta > 0 ? 'Cambiando de cámara' : 'Lo que ve el guardia'); pon('ene', String(Math.ceil(e.energia))); const uso = Math.min(4, 1 + (e.puerta(0) > 0.5) + (e.puerta(1) > 0.5) + (e.luz(0) > 0 || e.luz(1) > 0) + (e.sello > 0.5) + (e.panico > 0)); usos.forEach((u, i) => clase(u, 'on', i < uso && !e.apagado));
      $('sos').style.transform = `scaleX(${(e.sospecha / 100).toFixed(3)})`; clase($('sospecha'), 'alta', e.sospecha > 62); if (motivoHasta && t > motivoHasta) { $('motivo').classList.remove('ve'); motivoHasta = 0; }
      const f = e.figura[e.cual], mirando = e.cam >= 0 && e.meVe > 0.1, est = e.apagado ? 'oscuro' : f.trabada > 0 ? 'trabado' : mirando && e.conecta > 0 ? 'viene' : mirando && f.visto > 0.02 ? 'visto' : mirando ? 'visto' : 'libre'; const cara = o.bien ? 'bien' : est; /* one order, always in the same place: what to do in one word, and why in one line */
      if (ultimo.est !== cara) { ultimo.est = cara; const q = $('estado'); q.dataset.e = cara; $('estado-icono').innerHTML = ORDEN[cara]; $('estado-voz').textContent = { oscuro: 'SIN LUZ', trabado: 'TRABADO', viene: 'DETENTE', visto: 'QUIETO', libre: 'CAMINA', bien: '¡ESO ES!' }[cara]; q.classList.remove('nueva'); void q.offsetWidth; q.classList.add('nueva'); }
      const linea = o.linea?.(est) ?? ''; if (ultimo.linea !== linea) { ultimo.linea = linea; $('estado-que').innerHTML = linea; } clase($('estado'), 'centro', o.centro === true); clase($('estado'), 'grita', o.grita === true); const ba = o.barra ?? 0; if (ultimo.barra !== ba) { ultimo.barra = ba; $('estado-barra').style.transform = `scaleX(${ba.toFixed(3)})`; }
      const avisa = f.tension > 0.62 && f.visto > 0.02; clase($('tic'), 've', avisa); if (avisa) { const k = Math.max(0, (1 - f.tension) / 0.38); tic.setAttribute('r', String(30 + 24 * k)); clase($('tic'), 'bien', f.traba); }
      $('cuerda').firstElementChild.style.transform = `scaleX(${f.cuerda.toFixed(3)})`; clase($('cuerda'), 've', f.cuerda < 0.98); clase($('pantalla'), 'ahi', mirando && est !== 'visto'); clase($('pantalla'), 've', est === 'visto');
      const enDucto = f.nivel === 1; poses.forEach((b, i) => { clase(b, 'puesta', f.pose === i + 1); clase(b, 'encaja', e.encaja(i + 1) > 0.9); clase(b, 'fuera', o.poses !== undefined && !(o.poses >> i & 1)); }); clase($('poses'), 'no', enDucto || e.cual < 0);
    },
    toca(texto, hecho, tecla) { const el = $('toca'); clase(el, 've', !!texto); if (!texto) { return; } if (ultimo.toca !== texto) { ultimo.toca = texto; el.querySelector('span').textContent = texto; } el.lastElementChild.style.transform = `scaleX(${hecho.toFixed(3)})`; void tecla; },
    // how far right something may sit at this height without going under the guard's monitors
    tope(y) { const r = ultimo.monitor; return r?.width && y + 48 > r.top ? r.left - 20 : Infinity; },
    meta(x, y, texto, borde, giro = 0) {
      const el = $('meta'), hay = texto !== null && !$('tic').classList.contains('ve'); clase(el, 've', hay); if (!hay) { return; } /* the ring of the spring needs the centre of the screen for itself */
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; clase(el, 'borde', borde); if (borde) { el.firstElementChild.style.transform = `rotate(${giro.toFixed(2)}rad) translateX(2.375rem)`; } const s = el.lastElementChild; if (ultimo.meta !== texto) { ultimo.meta = texto; s.textContent = texto; ultimo.rotulo = { ancho: s.offsetWidth, abajo: s.offsetTop + s.offsetHeight, aire: s.offsetHeight * 0.5 }; }
      // the words step aside from the guard's monitors on the right and from the names on the left; the dot stays on the thing
      if ((ultimo.metaVez = ((ultimo.metaVez ?? 0) + 1) % 30) === 1) { ultimo.monitor = $('monitor').getBoundingClientRect(); ultimo.nombres = $('quien').getBoundingClientRect(); } const q = ultimo.rotulo, baja = (r) => r?.width && y + q.abajo + q.aire > r.top, pasa = baja(ultimo.monitor) ? Math.max(0, x + q.ancho / 2 + q.aire - ultimo.monitor.left) : 0, entra = baja(ultimo.nombres) ? Math.max(0, ultimo.nombres.right + q.aire - (x - q.ancho / 2)) : 0; s.style.marginLeft = `${(entra - pasa).toFixed(0)}px`;
    },
    aun(id, si) { clase($(id), 'aun', si); },
    camara(nombre) { pon('cam-nombre', nombre); }, tarea(t) { if (ultimo.tarea !== t) { ultimo.tarea = t; $('tarea-ahora').textContent = t; cenir($('tarea')); clase($('tarea'), 'nueva', false); void $('tarea').offsetWidth; clase($('tarea'), 'nueva', true); } },
    motivo(texto, t) { $('motivo').textContent = texto; $('motivo').classList.add('ve'); motivoHasta = t + 3.4; },
    subtitulo(texto, seg = 3, quien = '') { const s = $('subtitulo'); s.innerHTML = ''; if (quien) { const b = document.createElement('b'); b.textContent = `${quien} `; s.append(b); } s.append(texto); s.classList.add('ve'); cenir(s); hasta = ahora + seg * 1000; },
    // one notice at a time: a new one waits until the one on screen could be read, and only the last two wait
    aviso(texto, seg = 3, peligro = false) { const a = ahora; if (peligro) { cola = []; muestra(texto, seg, true); return; } if (avisoHasta && a - avisoDe < Math.min(1900, (avisoHasta - avisoDe) * 0.75)) { cola.push([texto, seg]); cola = cola.slice(-2); return; } muestra(texto, seg); }, quitaAviso() { avisoHasta = 1; cola = []; },
    // an instruction that stays until it is done. It gives way to a passing notice and comes back after it
    fija(texto) { if (fijo === texto) { return; } fijo = texto; if (fijoVe) { fijoVe = false; $('aviso').classList.remove('ve', 'guia'); } }, get leyendo() { return avisoHasta > 0; },
    grande(html) { const el = $('grande'); clase(el, 'fuera', !html); if (html) { el.innerHTML = html; } },
    velo(op, seg = 0.4, color = '#000') { const x = $('velo'); x.style.transition = `opacity ${seg}s linear`; x.style.background = color; x.style.opacity = String(op); },
    reloj(dt) { ahora += dt * 1000; const a = ahora; if (hasta && a > hasta) { hasta = 0; $('subtitulo').classList.remove('ve'); } if (avisoHasta && (a > avisoHasta || (cola.length && a - avisoDe > 1900))) { avisoHasta = 0; $('aviso').classList.remove('ve'); if (cola.length) { muestra(...cola.shift()); } } if (fijo && !avisoHasta && !fijoVe) { muestra(fijo, 0); avisoHasta = 0; fijoVe = true; } clase($('aviso'), 'guia', fijoVe); },
    carga(k, que) { $('avance').style.transform = `scaleX(${k})`; if (que) { pon('carga-que', que); } }, finCarga() { $('carga').classList.add('ida'); setTimeout(() => { $('carga').remove(); }, 900); },
    pantalla: () => dentro($('pantalla')), cara: () => ($('hud').classList.contains('fuera') ? nada : dentro($('cara'))), get hablando() { return hasta > 0; }, get tocando() { return $('toca').classList.contains('ve'); }, cinta(texto) { clase($('cinta'), 'fuera', texto === null); if (texto) { $('cinta').lastElementChild.textContent = texto; } }, poses, limpia() { $('subtitulo').classList.remove('ve'); $('aviso').classList.remove('ve'); $('motivo').classList.remove('ve'); $('tic').classList.remove('ve'); $('toca').classList.remove('ve'); hasta = avisoHasta = motivoHasta = 0; cola = []; fijo = null; fijoVe = false; },
  };
}

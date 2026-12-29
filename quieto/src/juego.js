// The night as the player lives it: turns keys into orders for the core, and what the core says into picture, sound and words.
import { Vector3 } from 'three';
import { EV, TOCA, CAUSA, OJO_O, PASO_FIJO } from './nucleo.js';
import { CAMARAS, REJILLAS, NOCHES, RUIDOS, PASOS, indice, CUARTOS, alturaPiso } from './mapa.js';
import { BANDA, POSES, NOCHE_TEXTO, PISTA_TEXTO, MURMURA, RECUERDOS, LIMITE } from './historia.js';
import { ajustes, avance, guardarAvance } from './ajustes.js';
import { nombreTecla } from './entrada.js';
import { rotulo } from './dibujos.js';
import { ruta } from './rutas.js';

const al = (l) => l[Math.floor(Math.random() * l.length)], mezcla = (a, b, k) => a + (b - a) * k;
const OJOS = [CAMARAS.findIndex((c) => c.id === '1A'), CAMARAS.findIndex((c) => c.id === '3')]; // the camera of the stage and one that looks at another room
export function crearJuego({ nucleo, camara, entrada, ui, sonido, munecos, mundo, imagen, senales }) {
  const e = nucleo.estado, J = { activo: false, noche: 0, resto: 0, antes: [0, 1, 2].map(() => ({ x: 0, y: 0, z: 0, giro: 0 })), ahora: [0, 1, 2].map(() => ({ x: 0, y: 0, z: 0, giro: 0 })), pistas: [], t: 0, bamboleo: 0, llamada: null, intro: 0, intento: 0, caja: false, regalo: false, dicho: {}, alTerminar: null, alRecuerdo: null, alSusto: null };
  const copia = (d) => { for (let i = 0; i < 3; i++) { const f = e.figura[i]; Object.assign(d[i], { x: f.x, y: f.y, z: f.z, giro: f.giro }); } };
  const nombreCam = (c) => (c >= OJO_O ? 'MIRANDO LA PUERTA' : c < 0 ? 'SIN MONITOR' : `CAM ${CAMARAS[c].id}  ${CAMARAS[c].nombre}`), voz = () => entrada.modo;

  function empezar(noche, semilla = (Math.random() * 1e9) | 0) {
    Object.assign(J, { activo: true, noche, semilla, resto: 0, pistas: [], t: 0, caja: false, regalo: false, dicho: {}, registro: [], marcaR: 0, camHecho: 0, movio: 0, zoom: null, movido: false, maxSos: 0 }); ui.limpia(); ui.aun('energia', noche === 0); /* before anything is measured, or it is seen fading out */ J.lec = noche === 0 && ajustes.ayudas && !avance.sabe.leccion ? { paso: 0, aguanta: 0, insiste: 0, x: 0, z: 0, t: 0 } : null; J.bien = 0; J.quieto = 0; nucleo.empezar(noche, semilla); copia(J.antes); copia(J.ahora);
    const n = NOCHES[noche]; camara.e.giro = e.figura[n.cual].giro; camara.e.cabeceo = -0.05; camara.vista(true, true); camara.e.dist = 1; camara.e.y = e.figura[n.cual].y; ui.quien(n.cual, n.quien, noche > 0); ui.camara(nombreCam(e.cam)); senales.noche(NOCHE_TEXTO[noche].placa); mundo.rejas.forEach((q, i) => { if (q) { q.userData.abre = e.cerradas >> i & 1 ? 0 : 1; } }); /* the shutters are already where they belong */ tarea(NOCHE_TEXTO[noche].tarea.replace('Tab', nombreTecla('cambia', entrada.modo))); document.getElementById('monitor').classList.toggle('ciego', n.ciega === true);
    mundo.noche(noche, n); munecos.noche(n.quien); sonido.noche(noche); J.llamada = { i: 0, espera: noche === 0 ? 14 : 7 }; J.ojosHasta = 1e9;
  }
  const mirada = () => { const c = camara.cam; return { x: c.position.x, y: c.position.y, z: c.position.z }; };

  function tarea(t) { J.ahoraToca = t; ui.tarea(t); }
  // the keys that matter in this moment, for the pause
  function teclasDeAhora() { const S = avance.sabe, varios = ![1, 2, 4].includes(NOCHES[J.noche].quien), l = [['mover', 'Caminar, solo en verde'], ['mirar', 'Mirar'], ['usa', 'Mantener para usar'], ['corre', 'Correr, pero se oye']]; if (S.tic || J.noche > 0) { l.push(['traba', 'Sujetar el resorte']); } if (S.pose1 || S.pose2 || S.pose3 || S.pose4 || !ajustes.ayudas) { l.push(['poses', 'Fingir una pose']); } if (varios) { l.push(['cambia', 'Cambiar de muñeco']); } if (J.noche > 0) { l.push(['habilidad', BANDA[e.cual].habilidad]); } return l; }
  function sucesos(l) {
    for (const s of l) {
      const { tipo: t, a, b, c, d } = s; if (J.lec && (t === EV.PISTA || t === EV.MURMURA)) { continue; } munecos.suceso(s); mundo.suceso(s); sonido.suceso(s);
      if (t === EV.PISTA && c > 3 || t === EV.SUSTO_CHICO) { munecos.nico.golpe = 1; } if (t === EV.CONECTA) { if (CAMARAS[a]?.cuarto === CUARTOS[e.cuarto]?.id || a >= OJO_O) { entrada.vibra(140, 0.7); } ui.camara(nombreCam(a)); imagen.cctv(a); }
      else if (t === EV.VE) { imagen.nitida(); }
      else if (t === EV.PASO && a === e.cual) { J.bamboleo = 1; camara.sacudir(a === 0 ? 0.45 * b : 0.12 * b); if (a === 0) { entrada.vibra(28, 0.22 * b); } }
      else if (t === EV.PISTA) {
        const mia = b === e.cual || b < 0; if (a === CAUSA.MOVER || a === CAUSA.TIC) { J.movido = true; } if (d < 0) { J.ultimoRuido = J.t; continue; }
        const txt = PISTA_TEXTO[a][0]; ui.motivo(`${txt} +${Math.round(c)}`, J.t); const cam = d >= OJO_O ? 'la puerta' : CAMARAS[d]?.nombre.toLowerCase() ?? 'el pasillo';
        J.pistas.push({ causa: a, quien: b, cuanto: c, hora: e.hora, cam, mia, foto: a === CAUSA.RUIDO ? null : imagen.foto() }); if (J.pistas.length > 40) { J.pistas.splice(J.pistas.reduce((m, p, i, q) => (p.cuanto < q[m].cuanto ? i : m), 0), 1); }
        if (J.noche === 0 && a === CAUSA.FALTA && !J.dicho.falta) { J.dicho.falta = true; ui.aviso('El guardia notó que ya no estás en el escenario.<small>Ahora sospecha un poco más.</small>', 4); }
      } else if (t === EV.MURMURA) { if (MURMURA[a] && J.t - (J.murmuro ?? -9) > 5) { J.murmuro = J.t; const m = al(MURMURA[a]); sonido.murmullo(m); if (!J.llamada?.habla) { ui.subtitulo(m, 2.6, 'GUARDIA:'); } } }
      else if (t === EV.TIC_BIEN) { aprende('tic'); }
      else if (t === EV.TIC) { camara.sacudir(0.8); entrada.vibra(320, 0.9); } else if (t === EV.TRABA && a === e.cual) { ui.aviso('El pulso te apagó un momento', 2); camara.sacudir(1.2); } else if (t === EV.PULSO_AVISA) { ui.aviso(`El guardia va a mandar un pulso: ${CUARTOS[a]?.nombre ?? 'tu cuarto'}<small>Sal de ahí.</small>`, 1.8, true); }
      else if (t === EV.HORA) { ui.motivo(`${a === 0 ? 12 : a} AM`, J.t); if (a === 5) { ui.aviso('Falta una hora para que amanezca', 3); } } else if (t === EV.LISTA) { ui.aviso('Pase de lista<small>El guardia cuenta a los tres donde los dejó.</small>', 3); }
      else if (t === EV.APAGON) { ui.aviso('El guardia se quedó sin energía<small>Ya no te ve. Entra a la oficina.</small>', 5); camara.sacudir(0.6); } else if (t === EV.SUSTO_CHICO) { ui.motivo('Se asustó: gasta más energía', J.t); }
      else if (t === EV.REJA) { if (J.noche === 0) { sonido.efecto('ticBien'); ui.aviso('¡Bien! Abriste la reja del pasillo.<small>Sigue la señal amarilla hasta la oficina.</small>', 4.5); } else { ui.aviso('Se abrió una reja', 2.4); } } else if (t === EV.SELLO && a) { if (e.cual === 1) { ui.aviso('El guardia cerró la rejilla de la oficina', 2); } }
      else if (t === EV.HECHO) { hecho(b, c, d); }
      else if (t === EV.GANA) { terminar('gana', a); } else if (t === EV.PIERDE) { terminar(a === 3 ? 'descubre' : 'amanece'); }
    }
  }
  function hecho(tipo, i, clase) {
    if (tipo === TOCA.COSA) {
      const c = NOCHES[J.noche].cosas[i]; if (clase === 3) { if (!avance.recuerdos.includes(c.id)) { avance.recuerdos.push(c.id); guardarAvance(); } J.alRecuerdo?.(c.id); }
      if (clase === 2) { ui.aviso(e.faltan > 0 ? `Falta${e.faltan > 1 ? 'n' : ''} ${e.faltan}` : J.noche === 1 ? 'Se abrió la compuerta del ducto' : NOCHES[J.noche].voz ? 'Ya tienes la voz. Ve a su puerta y pídele que abra' : 'Se abrieron las rejas', 3.2); if (e.faltan <= 0) { tarea('Llega a la oficina'); } }
      if (clase === 1) { tarea('Llega a la oficina'); } if (clase === 4) { ui.aviso('«Soy el supervisor. Abra, por favor.»', 2.6); }
      if (clase === 5) { J[c.id === 'cajita' ? 'caja' : 'regalo'] = true; tarea(J.caja && J.regalo ? 'Lleva la caja de música y el regalo a la oficina' : J.caja ? 'Falta el regalo. También está en el sótano' : 'Falta la caja de música. También está en el sótano'); ui.aviso(c.id === 'cajita' ? 'La caja de música todavía tiene cuerda' : 'El regalo dice: «Para Nico, de Los Desvelados»', 3.2); }
    } else if (tipo === TOCA.TAPAR) { ui.aviso('Cámara tapada', 1.6); } else if (tipo === TOCA.RUIDO) { ui.aviso('Sonará en unos segundos. Aléjate', 2); } else if (tipo === TOCA.REJILLA) { camara.e.y = e.figura[1].y; }
  }
  function terminar(como, quien) { J.activo = false; J.fin = { como, quien, noche: J.noche, hora: e.hora, energia: e.energia, pistas: J.pistas, retos: como === 'gana' ? [!J.movido, J.maxSos < 60, e.hora < LIMITE[J.noche]] : null, especial: J.noche === 4 && J.caja && J.regalo }; J.alTerminar?.(J.fin); }

  const TOCAR = () => { const i = e.tocaDato; switch (e.toca) { case TOCA.RUIDO: return RUIDOS[i].nombre; case TOCA.TAPAR: return 'Tapar la cámara'; case TOCA.REJILLA: return e.figura[1].nivel ? 'Bajar por la rejilla' : 'Entrar al ducto'; case TOCA.CARTON: return `Cargar el cartón de ${BANDA[e.carton(i).de].nombre}`; case TOCA.PONER: return 'Dejar el cartón'; case TOCA.PUERTA: return 'Empujar la puerta'; case TOCA.COSA: return NOCHES[J.noche].cosas[i].nombre; default: return ''; } };

  // where the ability is thrown: the room the camera points at, as far as the walls let
  function apuntaVoz() { const c = camara.cam.position, f = camara.ejes(); let mejor = null, m = -1; for (const r of CUARTOS) { if (r.y < 0 || r.rampa || r.id === 'oficina' || indice[r.id] === e.cuarto) { continue; } const x = (r.x0 + r.x1) / 2, z = (r.z0 + r.z1) / 2, dx = x - c.x, dz = z - c.z, l = Math.hypot(dx, dz), k = (dx * f.fx + dz * f.fz) / l - l * 0.012; if (k > m) { m = k; mejor = { x, z, nombre: r.nombre }; } } return mejor; }

  function avanzar(dt) {
    const o = entrada.leer(dt), M = nucleo.mando; if (!J.activo) { return; } J.t += dt; J.intro += dt; if (J.t >= J.marcaR) { J.marcaR = J.t + 0.8; J.registro.push({ h: e.hora, cual: e.cual, cuarto: e.cuarto, nivel: e.figura[e.cual].nivel, visto: e.cam >= 0 && e.meVe > 0.1, f: [0, 1, 2].map((i) => { const f = e.figura[i]; return f.viva ? [f.x, f.y, f.z, f.giro, f.pose] : null; }) }); } J.maxSos = Math.max(J.maxSos, e.sospecha);
    camara.mirar(o.mx, o.my); const f = camara.paso(o.x, o.y), F = e.figura[e.cual], enDucto = F.nivel === 1;
    let wx = f.fx * o.y + f.dx * o.x, wz = f.fz * o.y + f.dz * o.x; const l = Math.hypot(wx, wz);
    const pide = l > 0.05 || o.usa || o.pulsos.has('pose1') || o.pulsos.has('pose2') || o.pulsos.has('pose3') || o.pulsos.has('pose4'); if (J.lec && leccion(dt, pide)) { wx = wz = 0; o.usa = false; o.pulsos.clear(); }
    M[0] = wx; M[1] = wz; J.pide = pide; if (l > 0.05) { M[2] = Math.atan2(wx, wz); } M[3] = o.corre ? 1 : 0; M[4] = o.lento || (l > 0.05 && l < 0.55) ? 1 : 0; M[5] = o.traba ? 1 : 0; M[6] = o.usa ? 1 : 0; M[7] = 0; M[8] = 0; M[9] = 0;
    if (l > 0.05 && J.ojosHasta > J.t && (J.noche > 0 || e.cam !== 0 || J.movio > 0.8)) { J.ojosHasta = 0; camara.vista(false); } if (l > 0.05 && !J.lec) { J.movio += dt; }
    for (const q of o.pulsos) {
      if (q === 'vista') { J.ojosHasta = 0; camara.vista(camara.e.meta < 0.5); } else if (q.startsWith('pose')) { M[9] = Number(q[4]); aprende(q); }
      else if (q === 'habilidad') { if (e.cual === 2) { const v = apuntaVoz(); if (v && e.vozEspera <= 0) { M[8] = 1; M[11] = v.x; M[12] = v.z; ui.aviso(`Tu voz sale en: ${v.nombre}`, 1.8); } else { ui.aviso(`La garganta necesita ${Math.ceil(e.vozEspera)} s`, 1.2); } } else if (e.golpeEspera <= 0) { M[7] = 1; } else { ui.aviso(`Espera ${Math.ceil(e.golpeEspera)} s`, 1); } }
      else if (q === 'cambia') { cambiar(); }
    }
    // the core walks in fixed steps; the picture is drawn between the last two
    J.resto = Math.min(J.resto + dt, 0.12); const n = Math.floor(J.resto / PASO_FIJO); if (n > 0) { J.resto -= n * PASO_FIJO; for (let i = 0; i < n; i++) { copia(J.antes); const l2 = nucleo.paso(1); copia(J.ahora); M[7] = M[8] = M[9] = 0; if (l2.length) { sucesos(l2); } if (!J.activo) { return; } } }
    guion(dt); interfaz(enDucto);
  }
  function cambiar(a = -1) { const n = NOCHES[J.noche]; let k = a; if (k < 0) { k = e.cual; do { k = (k + 1) % 3; } while (!(n.quien >> k & 1)); } if (k === e.cual) { return; } nucleo.mando[10] = k; ui.quien(k, n.quien, J.noche > 0); aprende('cambia'); ui.aviso(`${BANDA[k].nombre}<small>${BANDA[k].ayuda}</small>`, 2.6); const g = e.figura[k].giro; camara.e.giro = g; camara.e.dist = 0.3; imagen.salto(); sonido.cambia(k); }

  // voices and hints that follow the clock
  function guion(dt) {
    const T = NOCHE_TEXTO[J.noche], L = J.lec ? null : J.llamada; if (L) { L.espera -= dt; if (L.espera <= 0 && !ui.leyendo) { if (L.i < T.llamada.length) { if (L.i === 0) { sonido.timbre(); } const d = sonido.voz(`n${J.noche + 1}_${L.i}`, T.llamada[L.i]); ui.subtitulo(T.llamada[L.i], d + 0.3, 'TELÉFONO:'); L.i++; L.espera = d + 0.55; L.habla = true; } else { J.llamada = null; } } }
    guia(T); 
  }
  const kb = (q) => nombreTecla(q, voz()).split(' ').map((x) => (voz() === 'mando' && !['traba', 'usa', 'cambia', 'habilidad'].includes(q) ? `${x} ` : `<kbd>${x}</kbd>`)).join('');
  function aprende(que) { if (!avance.sabe[que]) { avance.sabe[que] = true; guardarAvance(); } }
  // The first night teaches before it punishes: a red to stay still, a green to walk, and a red that arrives while walking. Meanwhile somebody holds
  // the guard by the hand: his suspicion, his eyes and the clock do not move by themselves. Every step waits for the player, not for the time.
  // Returns true while the legs are held: with the sign in red the figure does not obey, so nobody gets lost before knowing the rule.
  function leccion(dt, pide) {
    const L = J.lec, F = e.figura[0], fz = nucleo.forzar; L.t += dt; fz(0, 0); fz(1, 100); fz(2, 0); fz(4, 9); fz(5, 20); fz(9, 9); const otra = () => { L.aguanta = L.insiste = L.t = 0; };
    if (L.paso === 1) { if (L.t < dt * 1.5) { L.x = F.x; L.z = F.z; } if (Math.hypot(F.x - L.x, F.z - L.z) > 1.9) { L.paso = 2; otra(); fz(3, OJOS[0]); } return false; }
    if (L.paso === 2 && e.conecta > 0) { return L.t > 0.55; } // the click of the camera: half a second to let go
    if (L.paso === 3) { if (L.t > 2.4) { J.lec = null; fz(4, 5); aprende('leccion'); } return false; }
    if (pide) { L.aguanta = 0; L.insiste += dt; } else { L.aguanta += dt; L.insiste = Math.max(0, L.insiste - dt * 2); }
    // a key that is stuck cannot leave anybody here for ever
    if (L.aguanta >= (L.paso ? 1.7 : 2.8) || L.insiste > 8) { L.paso++; otra(); fz(3, OJOS[1]); sonido.efecto(L.paso === 3 ? 'gana' : 'ticBien'); } return true;
  }
  // the line under the order: why, and the key of this moment
  function porque(est) {
    if (!ajustes.ayudas) { return ''; } const L = J.lec; if (L?.paso === 3) { return 'Así engañas al guardia. Ahora sigue la señal amarilla.'; }
    if (est === 'visto') { return J.pide ? (L && L.insiste > 2.5 ? 'Suelta la tecla y espera el verde' : 'Suelta las teclas: te está viendo') : L ? (L.paso ? 'Te ve por la cámara. Quieto hasta que salga el verde.' : `Eres ${BANDA[0].nombre}, un muñeco. El guardia te mira: no toques nada.`) : 'Te está viendo. No toques nada.'; } if (est === 'viene') { return 'Suelta las teclas: ya te va a ver'; }
    if (est === 'trabado') { return 'El pulso te apagó un momento. Espera.'; } if (est === 'oscuro') { return 'Ya no puede verte. Entra a la oficina.'; } if (L) { return `Ya no te ve. Mantén ${voz() === 'mando' ? kb('mover') : '<kbd>W</kbd>'} para avanzar.`; }
    if (ui.tocando) { return 'No te ve: aprovecha'; } if (J.noche === 0 && J.fuera && !J.dicho.falta) { return `No te ve. Mira con ${voz() === 'mando' ? 'la palanca derecha' : 'el ratón'} hacia la flecha amarilla`; }
    return J.noche === 0 && J.movio < 9 ? `No te ve. Ve a la señal amarilla con ${kb('mover')}` : 'No te ve';
  }
  // Instructions that stay until they are done, one at a time, when the night asks for them
  function guia(T) {
    const F = e.figura[e.cual], S = avance.sabe, quieto = F.mov < 0.05 && !J.pide; J.quieto = quieto ? J.quieto + 1 / 60 : 0; if (!ajustes.ayudas || J.lec) { ui.fija(null); return; } if (J.noche > 0 && (J.movio < 1.5 || J.t < 4)) { ui.fija(`${rotulo(T.titulo)}<small>${T.regla}</small>`); return; }
    if (!S.tic && F.tension > 0.2 && F.visto > 0.02) { ui.fija(`Un resorte tuyo se va a zafar.<small>Mantén ${kb('traba')} cuando el aro llegue al centro.</small>`); return; }
    const sola = !e.apagado && F.nivel === 0 && J.quieto > 0.35 && (J.noche > 0 || J.dicho.falta) ? POSES.find((p) => !S[`pose${p.id}`] && F.pose !== p.id && e.encaja(p.id) > 0.9) : null; if (sola) { J.pose = sola; } else if (J.pose && (S[`pose${J.pose.id}`] || J.movio !== J.poseM)) { J.pose = null; } J.poseM = J.movio;
    if (J.pose) { ui.fija(`Finge que siempre estuviste aquí.<small>Pulsa <kbd>${voz() === 'mando' ? 'Cruceta' : J.pose.id}</kbd> para la pose «${J.pose.nombre}». Así el guardia duda menos.</small>`); return; }
    if (J.espera) { ui.fija(`Esta parte le toca a ${J.espera}.<small>Pulsa ${kb('cambia')} para cambiar de muñeco.</small>`); return; } ui.fija(null);
  }
  // what is still to be done tonight, nearest first; with everything done, the two doors of the office (or the grille of the small one)
  function metas() {
    const n = NOCHES[J.noche], F = e.figura[e.cual], l = []; const falta = n.cosas.map((c, i) => [c, i]).filter(([c, i]) => e.cosa(i) && (c.tipo === 1 || c.tipo === 2 || (c.tipo === 5 && (J.caja || J.regalo || F.y < -1))) && (c.quien >> e.cual & 1));
    const abierto = J.noche === 0 ? !n.cosas.some((c, i) => c.tipo === 1 && !e.cosa(i)) : e.faltan > 0; if (abierto) { for (const [c, i] of falta) { l.push({ x: c.x, y: (c.nivel ? 3.5 : alturaPiso(c.x, c.z) + 1.35), z: c.z, texto: c.nombre, cosa: c.nivel ? undefined : i }); } } else { for (const [c, i] of falta) { if (c.tipo === 5) { l.push({ x: c.x, y: alturaPiso(c.x, c.z) + 0.9, z: c.z, texto: c.nombre, cosa: i }); } } if (n.voz && e.puerta(0) < 0.5 && e.puerta(1) < 0.5) { for (const [c, i] of n.cosas.map((q, k) => [q, k])) { if (c.tipo === 4 && e.cosa(i)) { l.push({ x: c.x, y: 1.4, z: c.z, texto: 'Pedir que abra', cosa: i }); } } } else { l.push({ x: -3.0, y: 1.5, z: 13.75, texto: 'Oficina', cuartoI: indice.oesteB }, { x: 3.0, y: 1.5, z: 13.75, texto: 'Oficina', cuartoI: indice.esteB }); } }
    return encamina(l, falta, n);
  }
  // Each goal gets its next step: the doorway of this room that leads there, with the distance that is really walked. The small one looks for a grille
  // when the floor has no way; and when nothing here is for this figure, J.espera says whose turn it is
  function encamina(l, falta, n) {
    const F = e.figura[e.cual], arriba = F.nivel === 1, sot = J.noche >= 4; J.espera = null; let r = [];
    if (arriba) { r = l.filter((m) => m.y > 3).map((m) => ({ ...m, via: null, d: Math.hypot(m.x - F.x, m.z - F.z) })); if (!r.length && !(e.faltan > 0 && !falta.length)) { const oficina = !falta.length, g = REJILLAS.filter((q) => (q.cuarto === 'oficina') === oficina && q.cuarto !== 'sotano'); r = g.map((q) => ({ x: q.dx, y: 3.0, z: q.dz, texto: oficina ? 'Bajar a la oficina' : 'Bajar por la rejilla', via: null, d: Math.hypot(q.dx - F.x, q.dz - F.z) })); } }
    else { for (const m of l) { if (m.y > 3) { continue; } const q = ruta(F, m, e.cerradas, sot); if (q) { r.push({ ...m, via: q.via, d: q.d }); } } if (!r.length && e.cual === 1 && l.length) { for (const q of REJILLAS) { if (q.cuarto === 'oficina') { continue; } const p = ruta(F, q, e.cerradas, sot); if (p) { r.push({ x: q.x, y: alturaPiso(q.x, q.z) + 0.75, z: q.z, texto: 'Entrar al ducto', via: p.via, d: p.d }); } } } }
    if (!r.length && !e.apagado) { const otro = [0, 1, 2].find((k) => k !== e.cual && (n.quien >> k & 1) && n.cosas.some((c, i) => c.tipo === 2 && e.cosa(i) && (c.quien >> k & 1))); if (otro !== undefined) { J.espera = BANDA[otro].nombre; } }
    return r.sort((a, b) => a.d - b.d);
  }
  const pm = new Vector3(); function senal(l) {
    if (!l.length || ajustes.guia === false || J.lec && J.lec.paso < 3) { J.fuera = false; ui.meta(0, 0, null); return; } const m = l[0], F = e.figura[e.cual], v = m.via, cerca = Math.hypot(m.x - F.x, m.z - F.z), d = v ? m.d : cerca; if (cerca < 1.5 || ui.tocando) { J.fuera = false; ui.meta(0, 0, null); return; }
    pm.set(v ? v.x : m.x, v ? alturaPiso(v.x, v.z) + 1.7 : m.y, v ? v.z : m.z).project(camara.cam); const atras = pm.z > 1, W = innerWidth, H = innerHeight; let x = pm.x, y = pm.y; if (atras) { x = -x; y = -0.55; x = x >= 0 ? 2 : -2; } const bx = 0.6, bd = Math.min(y < -0.24 ? 0.34 : y < 0.26 ? 0.36 : 0.6, ui.tope((1 - y) * H / 2) * 2 / W - 1), abajo = ui.hablando ? -0.2 : -0.36, fuera = x < -bx || x > bd || y < -0.5 || y > 0.36; x = Math.max(-bx, Math.min(bd, x)); /* the monitor covers the lower right */ y = Math.max(abajo, Math.min(0.36, y)); /* above that are the goal and the notices */ J.fuera = fuera && l.length > 0; const gx = atras ? pm.x * -1 : pm.x, gy = atras ? -0.2 : pm.y; ui.meta((x + 1) * W / 2, (1 - y) * H / 2, `${m.texto} · ${Math.round(d)} m`, fuera, Math.atan2(-(gy - y) * H, ((atras ? Math.sign(gx || 1) * 3 : gx) - x) * W));
  }
  // the body does what the bar says: it turns the crank, hangs from the lever, leans to listen. h: how much is done, k: how much of the gesture shows
  const s1 = Math.sin, c1 = Math.cos, GESTO = {
    gira: (h, t) => ({ 'brazoD.x': -1.12 - 0.34 * s1(t * 8.4), 'brazoD.z': 0.12 * c1(t * 8.4), 'antebrazoD.x': -0.55 + 0.38 * c1(t * 8.4), 'dedosD.z': 0.5, 'torso.x': 0.16 + 0.05 * s1(t * 8.4), 'torso.y': 0.10 * c1(t * 8.4), 'cabeza.x': 0.12, 'brazoI.x': -1.32, 'antebrazoI.x': -0.25, 'dedosI.z': 0.4 }),
    jala: (h, t) => ({ 'brazoD.x': -2.15 + 1.25 * h, 'brazoI.x': -2.05 + 1.2 * h, 'brazoD.z': -0.10, 'brazoI.z': -0.10, 'antebrazoD.x': -0.35, 'antebrazoI.x': -0.35, 'dedosD.z': 0.5, 'dedosI.z': 0.5, 'torso.x': -0.05 + 0.38 * h, 'cabeza.x': 0.18 * h - 0.10, 'torso.z': 0.02 * s1(t * 27) }),
    alto: (h, t) => ({ 'brazoD.x': -2.55 + 0.12 * s1(t * 6), 'brazoI.x': -2.35, 'antebrazoD.x': -0.18, 'antebrazoI.x': -0.3, 'torso.x': -0.10, 'cabeza.x': -0.38, 'dedosD.z': 0.4 }),
    saca: (h, t) => ({ 'brazoD.x': -1.38 + 0.25 * h, 'brazoI.x': -1.10, 'antebrazoD.x': -0.45 - 0.3 * h, 'antebrazoI.x': -0.6, 'torso.x': 0.20 - 0.12 * h, 'manoD.z': 0.4 * s1(t * 17), 'cabeza.x': 0.08, 'cabeza.z': 0.10 * s1(t * 5) }),
    oye: (h, t) => ({ 'brazoD.x': -1.0, 'antebrazoD.x': -0.7, 'torso.x': 0.30, 'cabeza.z': 0.30 + 0.03 * s1(t * 3), 'cabeza.y': 0.22, 'cuelloA.x': 0.25 }),
    muerde: (h, t) => ({ 'cabeza.x': 0.25 + 0.16 * s1(t * 14), 'cabeza.z': 0.22 * s1(t * 9), 'quijada.x': 0.28 + 0.26 * s1(t * 14), 'brazoD.x': -1.2, 'brazoI.x': -1.2 }),
    mira: () => ({ 'brazoD.x': -0.95, 'antebrazoD.x': -0.75, 'cabeza.x': 0.16, 'cabeza.z': 0.14, 'torso.x': 0.14 }),
    habla: (h, t) => ({ 'torso.x': 0.22, 'cabeza.y': 0.18, 'quijada.x': 0.22 + 0.2 * s1(t * 15), 'cuelloA.x': 0.2 }),
    toma: (h) => ({ 'brazoD.x': -1.05, 'brazoI.x': -1.05, 'antebrazoD.x': -0.35 - 0.4 * h, 'antebrazoI.x': -0.35 - 0.4 * h, 'torso.x': 0.42 - 0.3 * h, 'cabeza.x': 0.22 }),
  };
  const queGesto = () => { if (e.toca === TOCA.TAPAR) { return 'alto'; } if (e.toca === TOCA.CARTON || e.toca === TOCA.PONER) { return 'toma'; } if (e.toca !== TOCA.COSA) { return 'saca'; } const q = NOCHES[J.noche].cosas[e.tocaDato]; if (!q) { return 'saca'; } return q.tipo === 3 ? 'mira' : q.tipo === 4 ? 'habla' : q.tipo === 5 ? 'toma' : q.id.startsWith('manivela') || q.id === 'planta' ? 'gira' : q.id === 'palancaM' ? 'muerde' : q.id === 'palancaL' ? 'alto' : q.id.startsWith('palanca') ? 'jala' : q.id.startsWith('voz') ? 'oye' : 'saca'; };
  const queToco = () => (e.toca === TOCA.RUIDO ? RUIDOS[e.tocaDato] : e.toca === TOCA.COSA ? mundo.cosas()[e.tocaDato]?.h.position : e.toca === TOCA.TAPAR ? { x: CAMARAS[e.tocaDato].p[0], z: CAMARAS[e.tocaDato].p[2] } : e.toca === TOCA.REJILLA ? REJILLAS[e.tocaDato] : null);
  function gesto() {
    const G = J.gesto ??= { k: 0, que: 'saca', h: 0, t: J.t, de: e.cual }, dt = Math.max(0, Math.min(0.1, J.t - G.t)), usa = e.hecho > 0.01 && e.toca > 0; G.t = J.t; if (usa) { G.que = queGesto(); G.h = e.hecho; } else if (G.k > 0.5) { G.h = Math.min(1, G.h + dt * 2); }
    if (G.de !== e.cual) { munecos.extra[G.de].extra = null; G.de = e.cual; G.k = 0; } G.k += ((usa ? 1 : 0) - G.k) * (1 - Math.exp(-dt * (usa ? 9 : 6))); const x = munecos.extra[e.cual]; if (usa) { const o = queToco(), F = e.figura[e.cual]; if (o) { G.meta = Math.atan2(o.x - F.x, o.z - F.z); G.gira = true; } else { G.gira = false; } } if (G.k < 0.01) { x.extra = null; return; } const g = GESTO[G.que](G.h, J.t), r = {}; for (const n in g) { r[n] = g[n] * G.k; } if (camara.enOjos) { for (const l of 'ID') { const n = `brazo${l}.x`; if (r[n] < -0.4) { r[n] -= 0.30 * G.k; r[`brazo${l}.z`] = (r[`brazo${l}.z`] ?? 0) - 0.42 * G.k; r[`brazo${l}.y`] = -0.35 * G.k; } } } /* a little higher, where the eyes of the mask can see it */ x.extra = r;
  }
  let lento = 0, listaMetas = [];
  function interfaz(enDucto) {
    // the numbers of the guard's energy wait until they start to mean something
    if (J.camV !== e.cam) { J.camV = e.cam; ui.camara(nombreCam(e.cam)); } ui.aun('energia', J.noche === 0 && e.hora < 0.75); const L = J.lec, S = avance.sabe; let poses = 15; if (ajustes.ayudas) { poses = 0; for (const p of POSES) { if (S[`pose${p.id}`] || J.pose === p) { poses |= 1 << (p.id - 1); } } }
    ui.actualizar(e, J.t, J.noche, e.figura[e.cual], { linea: porque, centro: !!L, bien: L?.paso === 3, grita: !!J.pide && e.cam >= 0 && e.meVe > 0.1, barra: L && L.paso !== 1 && L.paso < 3 && !(e.conecta > 0) ? Math.min(1, L.aguanta / (L.paso ? 1.7 : 2.8)) : 0, poses }); const que = e.cam >= 0 && e.meVe > 0.1 && e.hecho < 0.01 || J.lec ? '' : TOCAR(); /* while he looks there is only one order */ ui.toca(que, e.hecho); gesto(); if ((lento = (lento + 1) % 5) === 0) { ui.plano(e, J.t, J.noche >= 4, { x: e.figura[e.cual].x, z: e.figura[e.cual].z, giro: e.figura[e.cual].giro, sinCreencias: NOCHES[J.noche].ciega === true, metas: ajustes.guia === false ? [] : listaMetas }); } if (lento === 0 || !listaMetas.length) { listaMetas = metas(); } senal(listaMetas); faro(listaMetas[0]); void enDucto;
  }
  // the lamp over the thing of the night that is in this room
  function faro(m) { const c = m && ajustes.guia !== false && m.cosa !== undefined && !J.lec ? mundo.cosas()[m.cosa] : null; J.faro = c && c.h.visible ? { x: c.h.position.x, y: c.h.position.y, z: c.h.position.z, giro: c.h.rotation.y, px: c.c.x, pz: c.c.z, piso: alturaPiso(c.c.x, c.c.z), aqui: !m.via } : null; }
  const inter = [0, 1, 2].map(() => ({ x: 0, y: 0, z: 0, giro: 0 }));
  function dibujar(dt) {
    const k = J.resto / PASO_FIJO; for (let i = 0; i < 3; i++) { const a = J.antes[i], b = J.ahora[i], o = inter[i]; let g = b.giro - a.giro; if (g > Math.PI) { g -= 2 * Math.PI; } if (g < -Math.PI) { g += 2 * Math.PI; } const lejos = Math.hypot(b.x - a.x, b.z - a.z) > 0.6 || Math.abs(b.y - a.y) > 1; o.x = lejos ? b.x : mezcla(a.x, b.x, k); o.y = lejos ? b.y : mezcla(a.y, b.y, k); o.z = lejos ? b.z : mezcla(a.z, b.z, k); o.giro = a.giro + g * k; const G = J.gesto; if (G?.gira && G.de === i && G.k > 0.01) { let v = G.meta - o.giro; v = Math.atan2(Math.sin(v), Math.cos(v)); o.giro += v * Math.min(1, G.k); } /* it faces what it is touching; only for the eye, the guard knows nothing about it */ }
    if (J.activo) { const F = e.figura[e.cual], quieto = e.cam >= 0 && e.meVe > 0.1 && F.mov < 0.1 ? 1 : 0; J.bamboleo *= Math.exp(-dt * 9); camara.seguir(inter[e.cual], e.cual, dt, { enDucto: F.nivel === 1, quieto, bamboleo: -J.bamboleo }); }
    return inter;
  }
  return { J, objetivo: () => ({ ahora: J.ahoraToca ?? '', teclas: teclasDeAhora() }), empezar, avanzar, dibujar, cambiar, mirada, inter, refrescar() { copia(J.antes); copia(J.ahora); } };
}

// The three days: what is asked, how it is checked and how it ends. Each stage teaches one rule of weight.
import * as THREE from 'three';
import { B, I, COSA, esSolido, esTronco } from '../mundo/bloques.js';
import { LUGAR, idx } from '../mundo/nucleo.js';
const lim = THREE.MathUtils.clamp, suave = (t) => t * t * (3 - 2 * t);
// What happened, and what to do differently next time
export const CAUSA = {
  explosion: ['Una Mecha explotó junto a ti.', 'Cuando oigas que chisporrotea, corre diez pasos: solo daña de cerca.'], caida: ['Caíste desde muy alto.', 'Camina agachado en las orillas: así no te caes.'], derrumbe: ['Algo pesado te cayó encima.', 'Cuando algo cruje y suelta polvo, hazte a un lado.'], agua: ['Te quedaste sin aire.', 'Sube a respirar antes de que se acaben las burbujas.'],
  hambre: ['Te venció el hambre.', 'Come carne o bayas antes de que se vacíe la fila de comida.'], escombro: ['Un Escombro te golpeó.', 'Pelea junto a una antorcha y retrocede después de cada golpe.'], plomo: ['Un Plomo te cayó encima.', 'En la cueva mira hacia el techo antes de avanzar.'],
};
// titulo: what to do · porque: what it is for · hecho: how it is celebrated. The key to press comes from guia.js
const FASES = [
  { id: 'arbol', titulo: 'Tala el pino seco', porque: () => 'Necesitas madera para pasar la noche.', hecho: '¡Pino derribado!', marca: (L) => [L[LUGAR.PINO][0], L[LUGAR.PINO][1] + 1.2, L[LUGAR.PINO][2]] },
  { id: 'madera', titulo: 'Junta 6 troncos', porque: () => 'De cada tronco salen cuatro tablas.', hecho: '¡Ya tienes madera!', hay: (j) => [Math.min(6, j.inv.cuenta([B.TRONCO_PINO, B.TRONCO_ROBLE]) + Math.floor(j.inv.cuenta(B.TABLAS) / 4)), 6] },
  { id: 'tablas', titulo: 'Haz tablas y una antorcha', porque: () => 'Con tablas haces paredes. La luz aleja a las criaturas.', hecho: '¡Listo para construir!', lista: (j) => [['Tablas', j.inv.cuenta(B.TABLAS) > 0], ['Antorcha', j.inv.cuenta(B.ANTORCHA) > 0]], hay: (j) => [Math.min(1, j.inv.cuenta(B.TABLAS)) + Math.min(1, j.inv.cuenta(B.ANTORCHA)), 2], marca: (L) => [59.5, L[LUGAR.CABANA][1] + 0.6, 109.5] },
  { id: 'refugio', titulo: 'Haz un refugio', porque: () => 'De noche salen criaturas que arrancan bloques.', hecho: '¡Tienes refugio!', lista: (j) => [['Paredes', j.mision.mios >= 8 && j.mision.cerrado], ['Techo', j.mision.mios >= 8 && j.mision.arriba], ['Antorcha', Boolean(j.mision.luz)]], hay: (j) => [j.mision.refugio ?? 0, 3] },
  { id: 'noche', titulo: 'Aguanta la noche', porque: (m) => m.j.hora < 0.62 ? 'Al amanecer se guarda tu partida.' : 'Los Escombros, montones de cascajo que caminan, arrancan bloques.', hecho: '¡Sobreviviste!' },
  { id: 'pico', titulo: 'Consigue un pico', porque: () => 'Con un pico se puede sacar piedra y hierro.', hecho: '¡Ya puedes minar!', marca: (L) => L[LUGAR.PUEBLO] },
  { id: 'mina', titulo: 'Saca hierro y cuarzo', porque: () => 'Son las piezas del lente que necesita el faro.', hecho: '¡Tienes las piezas!', lista: (j) => [[`Hierro ${Math.min(4, j.inv.cuenta([I.MINERAL, I.LINGOTE]))} de 4`, j.inv.cuenta([I.MINERAL, I.LINGOTE]) >= 4], [`Cuarzo ${Math.min(5, j.inv.cuenta(I.CUARZO))} de 5`, j.inv.cuenta(I.CUARZO) >= 5]], hay: (j) => [Math.min(4, j.inv.cuenta([I.MINERAL, I.LINGOTE])) + Math.min(5, j.inv.cuenta(I.CUARZO)), 9], marca: (L, j) => j.jug.pos.x > 80 || (j.jug.pos.y > 32 && Math.hypot(j.jug.pos.x - L[LUGAR.CUEVA][0], j.jug.pos.z - L[LUGAR.CUEVA][2]) > 6) ? L[LUGAR.CUEVA] : j.inv.cuenta([I.MINERAL, I.LINGOTE]) < 4 ? L[LUGAR.SALA_A] : L[LUGAR.SALA_B] },
  { id: 'lente', titulo: 'Arma el lente del faro', porque: () => 'El lente es la pieza que hace brillar al faro.', hecho: '¡Lente armado!', lista: (j) => [[`Hierro fundido ${Math.min(4, j.inv.cuenta(I.LINGOTE))} de 4`, j.inv.cuenta(I.LINGOTE) >= 4], ['Lente armado', j.inv.cuenta(B.LENTE) > 0]], hay: (j) => [j.inv.cuenta(B.LENTE) ? 5 : Math.min(4, j.inv.cuenta(I.LINGOTE)), 5], marca: (L) => [86.5, L[LUGAR.PUEBLO][1] + 1, 70.5] },
  { id: 'puente', titulo: 'Cruza el cañón', porque: () => 'El faro está del otro lado y el puente se rompió.', hecho: '¡Cruzaste!', marca: (L, j) => j.jug.pos.x < 122 ? L[LUGAR.PUENTE_O] : L[LUGAR.PUENTE_E] },
  { id: 'subir', titulo: 'Sube el lente al faro', porque: () => 'Pesa 14 toneladas y la torre está rajada: revísala antes.', hecho: '¡El lente está en su lugar!', marca: (L) => L[LUGAR.LINTERNA] },
  { id: 'encender', titulo: 'Enciende el faro', porque: () => 'Con el faro encendido, el dirigible podrá verte.', hecho: '¡Faro encendido!', marca: (L) => [L[LUGAR.LINTERNA][0], L[LUGAR.LINTERNA][1] + 0.6, L[LUGAR.LINTERNA][2]] },
  { id: 'libre', titulo: 'Modo libre', porque: () => 'El valle es tuyo. Construye, derrumba y vuelve a levantar.', hecho: '' },
];
export const NFASES = FASES.length;

export class Mision {
  constructor(j) { this.j = j; this.i = 0; this.escena = null; }
  nueva() { this.i = 0; this.mios = 0; this.arriba = this.cerrado = this.luz = false; this.casa = null; this.torreOk = false; this.j.guia?.reinicia(); this.refugio = 0; this.propios = new Set(); this.t = 0; this.reloj = 0; this.dichos = new Set(); this.escena = null; this.salva = 60; this.perdio = false; this.noches = 0; this.nave?.ver(false); this.j.camFija = null; }
  get fase() { return FASES[this.i]; }
  lugar() { const m = this.fase.marca; return m ? m(this.j.nu.lugares, this.j) : null; }
  resumen() { if (this.j.reto) { return this.j.reto.resumen(); } const f = this.fase; return { id: f.id, titulo: f.titulo, texto: f.porque(this), hay: f.hay ? f.hay(this.j) : null, lista: f.lista?.(this.j) ?? null, marca: this.escena ? null : this.lugar(), i: this.i, de: NFASES - 1 }; }
  avanza() { if (this.i >= NFASES - 1) { return; } const f = this.fase, j = this.j; this.i++; this.t = 0; const di = () => { j.son.ui('logro'); j.ui.logro(f.hecho, FASES[this.i].titulo); }; if (f.id === 'arbol') { setTimeout(di, 5200); } else { di(); } this.salva = Math.min(this.salva, 3); }
  una(k, t, i) { if (this.j.reto || (i === 'plomada' && this.i < 5 && this.j.guia.dice)) { return; } /* one voice at a time: these can wait while the first steps are being taught */ if (!this.dichos.has(k)) { this.dichos.add(k); this.j.ui.aviso(t, i, 6.5); } }
  // ---- what the game tells ----
  dice(t, d) {
    if (this.j.reto) { return; }
    const f = this.fase.id; if (t === 'tala') { if (f === 'arbol') { this.avanza(); } } if (this.i <= 1 && this.t < 9) { return; } if (t === 'cae' && d.a > 1 && f !== 'arbol') { this.una('cae', 'Nada flota: lo que pierde su camino al suelo se cae.', 'plomada'); } if (t === 'grieta' && !esTronco(d.mat)) { this.una('grieta', 'Ese bloque carga de más. Pon un apoyo debajo antes de que se rompa.', 'plomada'); }
    if (t === 'pone') { this.propios.add(idx(d.x, d.y, d.z)); if (d.id === B.LENTE && f === 'subir') { this.avanza(); } } if (t === 'arranca') { this.una('arranca', 'Un Escombro está arrancando bloques. El ladrillo de piedra le cuesta más.', 'escombro'); } if (t === 'asedio') { this.una('asedio', 'Una Mecha va a explotar al otro lado del muro. Aléjate de esa pared.', 'plomada'); } if (t === 'aviso' && d.extra > 6) { this.una('aviso', 'Si cruje y suelta polvo, todavía puedes salvarlo con un apoyo.', 'plomada'); }
  }
  tesoro(m) { return { 1: [[I.CARBON, 6], [I.PALO, 6], [I.BAYAS, 5], [B.VIGA, 2]], 2: [[I.PICO_P, 1], [I.ASADO, 3], [I.CARBON, 5], [B.ANTORCHA, 6]], 3: [[B.TABLAS, 16], [I.LINGOTE, 1], [I.ASADO, 2]], 4: [[B.LADRILLO, 20], [B.VIGA, 6], [I.LANA, 2]] }[m] ?? []; }
  dejaLente(x, y, z) { if (this.j.nu.bloque(x, y - 1, z) !== B.LINTERNA) { this.j.ui.aviso('El lente va sobre la base de bronce, en lo alto del faro.', 'lente'); return false; } return true; }
  enciende(r, m) { const j = this.j; if (j.faro > 0) { return false; } if (j.nu.bloque(r.x, r.y - 1, r.z) !== B.LINTERNA) { j.ui.aviso('El lente tiene que estar sobre la base de la torre.', 'lente'); return true; } if (m?.id !== B.ANTORCHA) { j.ui.aviso('Necesitas una antorcha en la mano.', 'antorcha'); return true; } j.faro = 0.001; j.inv.gastaMano(); j.fuegoSucio = true; j.son.en('enciende', new THREE.Vector3(r.x + 0.5, r.y + 0.5, r.z + 0.5), 1); while (this.i < NFASES - 2) { this.i++; } this.final(); return true; }
  duerme(r) { const j = this.j; if (j.hora < 0.60 || j.hora > 0.97) { j.ui.aviso('Solo puedes dormir de noche.'); return; } if (j.criaturas.l.some((c) => c.q.malo && Math.hypot(c.x - r.x, c.y - r.y, c.z - r.z) < 12)) { j.ui.aviso('No puedes dormir: hay algo cerca.'); return; } if (j.dia >= 3 && !j.modoLibre) { j.ui.aviso('Esta es la noche del dirigible. No es momento de dormir.'); return; } j.ui.funde(() => { j.hora = 0.995; j.lluvia *= 0.3; j.hambre = Math.max(4, j.hambre - 3); j.vida = Math.min(20, j.vida + 6); j.manos.reinicia(); }); }
  amanece() { const j = this.j; this.noches++; j.lluviaQ = 0; if (j.estado === 'titulo') { return; } j.ui.dia(j.dia); if (this.fase.id === 'noche' || (this.i < 4 && this.i > 0)) { while (this.i < 4) { this.i++; } this.avanza(); } if (j.vivo) { j.guardado.guarda('amanecer', 'actual').then((ok) => { if (ok) { j.ui.guardo(); } }); } }
  muere(causa) { const j = this.j; j.son.ui('muere'); j.ent.libera(); j.manos.t = -1; setTimeout(() => { if (!j.vivo) { j.ui.muerte(...(CAUSA[causa] ?? ['Se acabaron tus corazones.', 'Come y descansa: tus corazones vuelven solos.'])); } }, 1100); }
  // ---- checks ----
  revisaRefugio() { // walks the air around the player: a room is one that does not leak
    const j = this.j, n = j.nu, p = j.jug.pos, ini = [Math.floor(p.x), Math.floor(p.y + 0.6), Math.floor(p.z)], visto = new Set([idx(...ini)]), cola = [ini]; let fuga = false, arriba = false, luz = false, mios = 0; const borde = new Set();
    for (let k = 0; k < cola.length; k++) { const [x, y, z] = cola[k]; if (cola.length > 340) { fuga = true; break; } for (const [a, b, c] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const q = [x + a, y + b, z + c], i = idx(...q); if (visto.has(i)) { continue; } const id = n.bloque(...q); if (esSolido(id)) { if (!borde.has(i)) { borde.add(i); if (this.propios.has(i)) { mios++; } } continue; } if (id === B.ANTORCHA) { luz = true; } visto.add(i); cola.push(q); } }
    for (let y = ini[1] + 1; y < ini[1] + 9; y++) { if (esSolido(n.bloque(ini[0], y, ini[2]))) { arriba = true; break; } } const cerrado = !fuga, propio = mios >= 8; Object.assign(this, { mios, arriba, cerrado, luz: cerrado && luz }); this.refugio = (arriba && propio ? 1 : 0) + (cerrado && propio ? 1 : 0) + (cerrado && luz && propio ? 1 : 0);
    if (this.refugio === 3) { this.casa = [p.x, p.y, p.z]; } return this.refugio === 3;
  }
  revisaTorre() { // how loaded the weakest joint of the tower would be with the lens on top
    const n = this.j.nu, f = n.lugares[LUGAR.LINTERNA], x = Math.floor(f[0]), y = Math.floor(f[1]) - 1, z = Math.floor(f[2]), s = n.bloque(x, y + 1, z) ? 1 : n.e.probar(x, y + 1, z, B.LENTE); this.torreOk = s > 0;
  }
  paso(dt) {
    const j = this.j, f = this.fase; this.t += dt; this.reloj -= dt; if (this.escena) { this.escena.t += dt; this.escena.paso(dt, this.escena.t); return; } if (j.estado !== 'jugando' || !j.vivo) { return; } 
    if (this.reloj < 0) {
      this.reloj = 0.5; if (f.id === 'refugio') { if (this.revisaRefugio()) { this.avanza(); } } else if (f.id === 'subir') { this.revisaTorre(); } else if (f.id === 'puente') { if (j.jug.pos.x > j.nu.lugares[LUGAR.PUENTE_E][0] - 1) { this.avanza(); } } else if (f.id === 'lente') { if (j.inv.cuenta(B.LENTE)) { this.avanza(); } } else if (f.hay && f.id !== 'refugio') { const [a, b] = f.hay(j); if (a >= b) { this.avanza(); } }
      if (f.id === 'noche' && j.dia > 1 && j.hora < 0.5) { this.avanza(); } if (j.hora > 0.56 && j.hora < 0.62) { this.una(`tarde${j.dia}`, j.dia === 1 ? 'Está por anochecer. Vuelve a tu refugio.' : j.dia === 2 ? 'Se acerca una tormenta. El viento empuja lo mal apoyado.' : 'El dirigible pasa esta noche. Enciende el faro antes de que llegue.', 'luna'); } if (j.dia === 2 && j.hora > 0.60) { j.lluviaQ = 1; } if (j.dia >= 3 && j.hora > 0.66 && !j.modoLibre && !j.faro) { this.pasaDeLargo(); }
    }
    this.salva -= dt; if (this.salva < 0) { this.salva = 45; if (j.t - (j.ultimoDano ?? -99) > 6) { j.guardado.guarda('actual'); } }
  }
  // ---- the airship ----
  traeNave() { this.nave ??= this.j.modelos.crear('dirigible', { det: 1 }).en(this.j.mundo.escena, this.j.mundo.sombra); this.nave.ver(true); return this.nave; }
  vuela(p, rumbo, t) { const n = this.nave; n.parte('heliceI').z = t * 21; n.parte('heliceD').z = -t * 21; n.u.uBrillo.value = 1; n.mundo.makeRotationY(rumbo).setPosition(p.x, p.y + Math.sin(t * 0.7) * 0.35, p.z); n.aplicar(); }
  pasaDeLargo() { // far away, without stopping: the lighthouse is dark
    const j = this.j, a = new THREE.Vector3(260, 104, -30), b = new THREE.Vector3(-70, 104, -30), p = new THREE.Vector3(); this.traeNave(); this.una('pasa', 'El dirigible está pasando y el faro sigue apagado.', 'lente'); this.escena = { t: 0, paso: (dt, t) => { const k = t / 34; p.lerpVectors(a, b, k); this.vuela(p, Math.PI / 2, t); if (j.faro > 0) { return; } if (k >= 1) { this.escena = null; this.nave.ver(false); this.perdio = true; if (j.vivo && !j.modoLibre) { j.ent.libera(); j.estado = 'perdida'; j.son.ui('muere'); j.ui.perdida(); } } } };
  }
  final() {
    const j = this.j, L = j.nu.lugares[LUGAR.LINTERNA], c = new THREE.Vector3(L[0], L[1], L[2]), p = new THREE.Vector3(), mira = new THREE.Vector3(), h0 = j.hora, dia0 = j.dia, meta = h0 < 0.67 || h0 > 0.93 ? 0.70 : h0, salto = meta < h0 ? meta + 1 : meta; j.estado = 'final'; j.ent.libera(); j.quierePlomada = false; j.lluviaQ = 0; j.paraReloj = true; j.ui.cine(true); this.traeNave().ver(false); j.faroGiro = -2.2; j.son.tema?.('final'); const lejos = new THREE.Vector3(c.x - 190, c.y + 42, c.z + 70), junto = new THREE.Vector3(c.x - 13, c.y + 1.5, c.z + 6), rumbo = Math.atan2(-(junto.x - lejos.x), -(junto.z - lejos.z)); let fin = false;
    this.escena = { t: 0, paso: (dt, t) => {
      j.faro = Math.min(1, j.faro + dt * 0.45); j.faroGiro += dt * 0.55; if (t < 7) { const k = suave(lim(t / 6.5, 0, 1)); j.hora = (h0 + (salto - h0) * k) % 1; j.dia = dia0; } if (t > 5.5) { this.nave.ver(true); const k = lim((t - 5.5) / 15, 0, 1), s = 1 - (1 - k) ** 2.6; p.lerpVectors(lejos, junto, s); this.vuela(p, rumbo, t); } if (t > 23 && !fin) { fin = true; j.ui.victoria(j.est); }
      this.nav = p; } };
    j.camFija = (cam) => { const t = this.escena?.t ?? 0; if (t < 6.5) { const a = 2.2 + t * 0.10, r = 7.5 + t * 1.9; cam.position.set(c.x + Math.cos(a) * r, c.y + 1.2 + t * 0.75, c.z + Math.sin(a) * r); mira.copy(c).add({ x: 0, y: 0.6, z: 0 }); } else if (t < 14) { const u = (t - 6.5) / 7.5; cam.position.set(c.x + 25 - u * 3, c.y + 3.2 + u * 1.2, c.z + 7 - u * 2); mira.set(c.x - 40, c.y + 2.6 + Math.max(0, p.y - c.y) * 0.16, c.z + 5); } else { const a = 0.75 + (t - 14) * 0.035, r = 32; cam.position.set(c.x - 5 + Math.cos(a) * r, c.y + 3 + Math.min(6, (t - 14) * 0.5), c.z + 2 + Math.sin(a) * r); mira.set(c.x - 6, c.y + 2.5, c.z + 3); } cam.lookAt(mira); cam.fov = t < 6.5 ? 46 : t < 14 ? 36 : 42; cam.updateProjectionMatrix(); const s = Math.floor(t < 6.5 ? 0 : t < 14 ? 1 : 2); if (s !== this.toma) { this.toma = s; j.img.corte = true; } };
  }
  sigue() { const j = this.j; j.camFija = null; this.escena = null; this.nave?.ver(false); j.paraReloj = false; j.modoLibre = true; this.i = NFASES - 1; j.estado = 'jugando'; j.ui.cine(false); j.img.corte = true; j.dia = Math.max(4, j.dia); j.hora = 0.05; j.son.tema?.('dia'); }
  guarda() { return { i: this.i, casa: this.casa, propios: [...this.propios], dichos: [...this.dichos], noches: this.noches }; }
  carga(d) { this.nueva(); this.i = d.i; this.propios = new Set(d.propios); this.dichos = new Set(d.dichos); this.noches = d.noches ?? 0; this.casa = d.casa ?? null; }
}
void COSA;

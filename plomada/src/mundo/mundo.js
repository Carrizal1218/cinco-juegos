// Keeps the picture of the valley in step with the C++ core: sections, falling pieces, grass, water and the light volume.
import * as THREE from 'three';
import { P, NX, NY, NZ, LADO, SX, SY, SZ } from './nucleo.js';
import { crearMateriales } from '../imagen/materiales.js';
import { crearEfectos, matas } from '../imagen/efectos.js';

const esfera = (x, y, z) => new THREE.Sphere(new THREE.Vector3(8, 8, 8), 15.5);
const geo = (m) => { const g = new THREE.BufferGeometry(), a = new THREE.BufferAttribute(m.v, 4); a.gpuType = THREE.IntType; g.setAttribute('aV', a); g.setIndex(new THREE.BufferAttribute(m.v.length / 4 < 65536 ? Uint16Array.from(m.i) : m.i, 1)); g.boundingSphere = esfera(); for (const k of [a, g.index]) { k.onUpload(function () { this.array = null; }); } return g; };

// All the falling pieces live in one buffer, so a thousand of them cost one draw call
class Lote {
  constructor(maxV, maxI) { this.maxV = maxV; this.maxI = maxI; this.v = new Uint32Array(maxV * 4); this.c = new Uint32Array(maxV); /* four bytes on purpose: Metal cannot read two-byte strides, and the browser would convert the whole buffer after every change */ this.i = new Uint32Array(maxI); this.nv = this.ni = this.lv = this.li = 0; this.de = new Map(); this.todo = false; const g = this.g = new THREE.BufferGeometry(), a = this.aV = new THREE.BufferAttribute(this.v, 4), b = this.aC = new THREE.BufferAttribute(this.c, 1), i = this.aI = new THREE.BufferAttribute(this.i, 1); a.gpuType = b.gpuType = THREE.IntType; for (const k of [a, b, i]) { k.setUsage(THREE.DynamicDrawUsage); } g.setAttribute('aV', a); g.setAttribute('aC', b); g.setIndex(i); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(104, 40, 104), 400); g.setDrawRange(0, maxI); }
  // A change of place moves everything, so everything has to be sent. A piece born later in the same frame used to add its own range, only that
  // range went to the graphics card and the rest stayed as it was before: buildings went back up or lost a wall in the middle of the fall.
  marca(a, de, n) { if (!this.todo) { a.addUpdateRange(de, n); } a.needsUpdate = true; }
  entero() { this.todo = true; for (const a of [this.aV, this.aC, this.aI]) { a.clearUpdateRanges(); a.needsUpdate = true; } }
  enviado() { this.todo = false; for (const a of [this.aV, this.aC, this.aI]) { a.clearUpdateRanges(); } }
  // The draw range never changes: the browser checks the whole index buffer again whenever the count does, and that froze the card for
  // 40 ms every time a piece was born. The unused tail is zeros, triangles without area that cost next to nothing.
  quita(c) { const d = this.de.get(c); if (!d) { return; } this.i.fill(0, d.i0, d.i0 + d.ni); this.marca(this.aI, d.i0, d.ni); this.de.delete(c); this.lv -= d.nv; this.li -= d.ni; if (!this.de.size) { this.nv = this.ni = 0; } }
  pon(c, v, i) { // v, i: views over the module's memory
    this.quita(c); const nv = v.length / 4, ni = i.length; if (!ni) { return true; } if (this.lv + nv > this.maxV || this.li + ni > this.maxI) { return false; } // squeezing would not help: never try it piece after piece
    if (this.nv + nv > this.maxV || this.ni + ni > this.maxI) { this.junta(); }
    const d = { v0: this.nv, nv, i0: this.ni, ni }; this.v.set(v, d.v0 * 4); this.c.fill(c, d.v0, d.v0 + nv); for (let k = 0; k < ni; k++) { this.i[d.i0 + k] = i[k] + d.v0; } this.nv += nv; this.ni += ni; this.lv += nv; this.li += ni; this.de.set(c, d); this.marca(this.aV, d.v0 * 4, nv * 4); this.marca(this.aC, d.v0, nv); this.marca(this.aI, d.i0, ni); return true;
  }
  junta() { // squeeze out the gaps left by pieces that are gone
    let nv = 0, ni = 0; for (const [, d] of [...this.de].sort((a, b) => a[1].v0 - b[1].v0)) { this.v.copyWithin(nv * 4, d.v0 * 4, (d.v0 + d.nv) * 4); this.c.copyWithin(nv, d.v0, d.v0 + d.nv); const r = nv - d.v0; for (let k = 0; k < d.ni; k++) { this.i[ni + k] = this.i[d.i0 + k] + r; } d.v0 = nv; d.i0 = ni; nv += d.nv; ni += d.ni; } this.i.fill(0, ni, this.ni); this.nv = nv; this.ni = ni; this.entero();
  }
}

export class Mundo {
  constructor(nucleo, comun, moduloBytes) {
    this.nu = nucleo; this.comun = comun; this.modulo = moduloBytes; this.escena = new THREE.Scene(); this.sombra = new THREE.Scene(); this.agua = new THREE.Scene(); this.sec = []; this.t = 0; this.cuentaLuz = 0; this.lodCuerpo = new Uint8Array(1000);
    for (const s of [this.escena, this.sombra, this.agua]) { s.matrixWorldAutoUpdate = false; }
    for (let y = 0; y < SY; y++) { for (let z = 0; z < SZ; z++) { for (let x = 0; x < SX; x++) { this.sec.push({ x, y, z, i: x + SX * (z + SZ * y), lod: -1, quiere: 2, d: 0, partes: {}, pasto: null }); } } }
    const pose = () => { const t = new THREE.DataTexture(new Float32Array(1000 * 12), 3, 1000, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; }; comun.uPoses.value = this.pA = pose(); comun.uPosesA.value = this.pB = pose();
    this.lote = new Lote(700000, 1500000); this.nivel = new Map(); /* detail each piece is drawn with */ this.loteH = new Lote(120000, 180000);
  }
  calidad(c) {
    this.c = c; const viejos = [this.m, this.f]; this.m = crearMateriales(this.comun, c); this.f = crearEfectos(this.comun, c); for (const v of viejos) { if (v) { for (const k of Object.values(v)) { k.dispose(); } } }
    this.gCerca = matas(c.matas); this.gLejos = matas(Math.max(5, Math.round(c.matas * 0.26))); for (const s of this.sec) { for (const [n, p] of Object.entries(s.partes)) { p.a.material = this.matDe(n); if (p.s) { p.s.material = this.somDe(n); } } if (s.pasto) { this.escena.remove(s.pasto); s.pasto.geometry.dispose(); s.pasto = null; } }
    if (!this.piezas) { const h = (g, m, esc) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; esc.add(o); return o; }; this.piezas = { a: h(this.lote.g, this.m.pieza, this.escena), b: h(this.loteH.g, this.m.hojaPieza, this.escena), c: h(this.lote.g, this.m.somPieza, this.sombra), d: h(this.loteH.g, this.m.somHojaPieza, this.sombra) }; }
    this.piezas.a.material = this.m.pieza; this.piezas.b.material = this.m.hojaPieza; this.piezas.c.material = this.m.somPieza; this.piezas.d.material = this.m.somHojaPieza; if (this.lejos) { this.lejos.material = this.m.lejos; } if (this.abetos) { this.abetos.material = this.f.abeto; }
    if (this.luzEsc !== c.luz) { this.arrancaLuz(c.luz); }
  }
  matDe(n) { return { bloque: this.m.bloque, hoja: this.m.hoja, agua: this.f.agua, vidrio: this.f.vidrio }[n]; }
  somDe(n) { return { bloque: this.m.somBloque, hoja: this.m.somHoja }[n]; }

  // ---- indirect light ----
  arrancaLuz(esc) {
    this.obrero?.terminate(); this.luzEsc = esc; this.luzLista = false; const w = NX / esc, h = NZ / esc, d = NY / esc; for (const k of ['uLuzA', 'uLuzD']) { this.comun[k].value?.dispose(); const t = new THREE.Data3DTexture(new Uint8Array(w * h * d * 4), w, h, d); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 4; t.needsUpdate = true; this.comun[k].value = t; }
    const o = this.obrero = new Worker(new URL('./luz.worker.js', import.meta.url), { type: 'module' }); this.subida = null; this.espera = null; o.onmessage = ({ data: m }) => { if (o !== this.obrero) { return; /* a volume already on its way when the quality changed: it is of the old size */ } if (m.tipo === 'error') { console.error('hilo de luz:', m.texto); } if (m.tipo === 'calma') { this.calma = true; } if (m.tipo === 'luz') { this.espera = this.ultima = m; this.vueltas = (this.vueltas ?? 0) + 1; } }; o.onerror = (e) => { console.error('hilo de luz:', e.message); };
    o.postMessage({ tipo: 'inicia', modulo: this.modulo, esc, bloques: this.nu.mapa(P.B).slice() }); if (this.amb) { o.postMessage({ tipo: 'ambiente', amb: this.amb }); } if (this.fuegosL) { o.postMessage({ tipo: 'fuegos', lista: this.fuegosL }); }
  }
  mundoNuevo() { this.nu.e.olvida(16); this.calma = false; this.obrero?.postMessage({ tipo: 'mundo', bloques: this.nu.mapa(P.B).slice() }); for (const s of this.sec) { s.lod = -1; } this.lote.de.clear(); this.loteH.de.clear(); this.nivel.clear(); for (const l of [this.lote, this.loteH]) { l.nv = l.ni = l.lv = l.li = 0; l.i.fill(0); l.entero(); } }
  ambiente(sol, solCol, cenit, horizonte) { // the light thread gets the sun and the sky; the ground bounce outside is estimated
    const k = Math.max(sol.y, 0) / 3.14, p = [0.11, 0.13, 0.05].map((a, i) => a * (solCol[i] * k + (cenit[i] + horizonte[i]) * 0.5)), a = new Float32Array([sol.x, sol.y, sol.z, ...solCol, ...cenit, ...horizonte, ...p]), v = this.amb; let dif = v ? 0 : 1; if (v) { for (let i = 0; i < 15; i++) { dif = Math.max(dif, Math.abs(a[i] - v[i]) / (i < 3 ? 1 : 1 + Math.abs(v[i]))); } }
    if (dif > 0.018) { this.amb = a; this.calma = false; this.obrero.postMessage({ tipo: 'ambiente', amb: a }); }
  }
  fuegos(lista) { this.fuegosL = lista; this.calma = false; this.obrero.postMessage({ tipo: 'fuegos', lista }); }
  // Light at a point, read from the last finished volume: sets the exposure and tells the creatures how dark it is
  luzEn(x, y, z) { const m = this.ultima; if (!m) { return null; } const e = this.luzEsc, a = Math.min(NX / e - 1, Math.max(0, Math.floor(x / e))), b = Math.min(NY / e - 1, Math.max(0, Math.floor(y / e))), c = Math.min(NZ / e - 1, Math.max(0, Math.floor(z / e))), o = (a + NX / e * (c + NZ / e * b)) * 4, v = (q) => (q / 255) ** 2 * 2; return { r: v(m.a[o]), g: v(m.a[o + 1]), b: v(m.a[o + 2]), aire: m.a[o + 3] > 0, fuego: (m.d[o + 3] / 255) ** 2 * 2.5 }; }
  subeLuz(renderer, todo) { // a few slices per frame, so the volume never stalls the picture
    if (!this.subida && this.espera) { this.subida = { m: this.espera, y: 0 }; this.espera = null; } const s = this.subida; if (!s) { return; }
    const gl = renderer.getContext(), esc = this.luzEsc, w = NX / esc, h = NZ / esc, d = NY / esc, n = todo ? d : Math.min(d - s.y, Math.ceil(10 / esc)), z = w * h * 4;
    for (const [k, b] of [['uLuzA', s.m.a], ['uLuzD', s.m.d]]) { const t = this.comun[k].value; renderer.initTexture(t); const p = renderer.properties.get(t); renderer.state.bindTexture(gl.TEXTURE_3D, p.__webglTexture); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, s.y, w, h, n, gl.RGBA, gl.UNSIGNED_BYTE, b, s.y * z); renderer.state.unbindTexture(); }
    s.y += n; if (s.y >= d) { this.subida = null; this.luzLista = true; }
  }

  // ---- sections ----
  pon(s, n, m) {
    let p = s.partes[n]; if (!m) { if (p) { p.a.geometry.dispose(); p.a.removeFromParent(); p.s?.removeFromParent(); delete s.partes[n]; } return; }
    const g = geo(m); if (p) { p.a.geometry.dispose(); p.a.geometry = g; if (p.s) { p.s.geometry = g; } return; }
    const cre = (mat, esc) => { const o = new THREE.Mesh(g, mat); o.position.set(s.x * LADO, s.y * LADO, s.z * LADO); o.updateMatrix(); o.matrixWorld.copy(o.matrix); o.matrixAutoUpdate = false; esc.add(o); return o; };
    p = s.partes[n] = { a: cre(this.matDe(n), n === 'agua' || n === 'vidrio' ? this.agua : this.escena), s: n === 'bloque' || n === 'hoja' ? cre(this.somDe(n), this.sombra) : null }; if (n === 'vidrio') { p.a.renderOrder = 10; } if (n === 'hoja') { p.a.renderOrder = 2; }
  }
  mallar(s, lod) {
    const nu = this.nu; nu.e.hacerSeccion(s.x, s.y, s.z, lod); s.lod = lod; this.pon(s, 'bloque', nu.malla(P.MV, P.MI)); this.pon(s, 'hoja', nu.malla(P.HV, P.HI)); this.pon(s, 'vidrio', nu.malla(P.TV, P.TI)); const n = nu.e.cuantos(26); s.celdas = n ? nu.vista(Uint8Array, P.PV, n).slice() : null; s.pastoViejo = true;
  }
  ponPasto(s, cerca) {
    if (s.pasto && !s.pastoViejo && s.pastoCerca === cerca) { return; } s.pastoViejo = false; s.pastoCerca = cerca; if (s.pasto) { this.escena.remove(s.pasto); s.pasto.geometry.dispose(); s.pasto = null; } if (cerca === null || !s.celdas) { return; }
    const g = new THREE.InstancedBufferGeometry(), a = new THREE.InstancedBufferAttribute(s.celdas, 4); a.gpuType = THREE.IntType; g.setIndex(cerca ? this.gCerca : this.gLejos); g.setAttribute('aT', a); g.instanceCount = s.celdas.length / 4; g.boundingSphere = esfera(); const o = s.pasto = new THREE.Mesh(g, cerca ? this.f.pastoCerca : this.f.pastoLejos); o.position.set(s.x * LADO, s.y * LADO, s.z * LADO); o.updateMatrix(); o.matrixWorld.copy(o.matrix); o.matrixAutoUpdate = false; o.renderOrder = 3; this.escena.add(o);
  }
  // All sections at once, for the loading screen. Yields so that the progress bar can move
  async mallarTodo(cam, avanza) { this.distancias(cam); const o = [...this.sec].sort((a, b) => a.d - b.d); let t = performance.now(), n = 0; for (const s of o) { this.mallar(s, s.quiere); this.nu.mapa(P.SUCIO)[s.i] = 0; this.mallaAgua(s); n++; if (performance.now() - t > 24) { avanza(n / o.length); await new Promise((ok) => { setTimeout(ok, 0); }); t = performance.now(); } } avanza(1); }
  mallaAgua(s) { this.nu.e.hacerAgua(s.x, s.y, s.z); this.pon(s, 'agua', this.nu.malla(P.AV, P.AI)); this.nu.mapa(P.AGUA_SUCIA)[s.i] = 0; }
  distancias(cam) {
    const [a, b] = this.c.detalle; for (const s of this.sec) { const dx = Math.max(Math.abs(cam.x - s.x * LADO - 8) - 8, 0), dy = Math.max(Math.abs(cam.y - s.y * LADO - 8) - 8, 0), dz = Math.max(Math.abs(cam.z - s.z * LADO - 8) - 8, 0), d = s.d = Math.hypot(dx, dy, dz), h = s.lod < 0 ? 0 : 3; s.quiere = d < a + (s.lod === 0 ? h : 0) ? 0 : d < b + (s.lod === 1 ? h : 0) ? 1 : 2; }
  }
  actualizar(cam, ms = 3) {
    this.distancias(cam); const suc = this.nu.mapa(P.SUCIO), asu = this.nu.mapa(P.AGUA_SUCIA), l = []; this.pendientes = 0; for (const s of this.sec) { if (suc[s.i] || s.lod !== s.quiere) { l.push(s); } } l.sort((a, b) => (suc[b.i] ? 100 : 0) - (suc[a.i] ? 100 : 0) + a.d - b.d); const t0 = performance.now(); let hechas = 0;
    for (const s of l) { if (hechas && performance.now() - t0 > ms) { break; } this.mallar(s, suc[s.i] && l.length > 6 ? Math.max(1, s.quiere) : s.quiere); suc[s.i] = 0; hechas++; } this.pendientes = l.length - hechas;
    let aguas = 0; for (const s of this.sec) { if (asu[s.i] && aguas < 3) { this.mallaAgua(s); aguas++; } const r = this.c.pasto; if (s.celdas || s.pasto) { this.ponPasto(s, s.d > r ? null : s.d < r * 0.34); } }
  }
  // One loose block with its own matrix: in the hand, on the ground or in an icon
  bloqueSuelto(id, mano = false) {
    this.sueltos ??= {}; const g = this.sueltos[id] ??= (() => { const e = this.nu.e; e.hacerBloque(id, id === 26 ? 0 : 0, 0); const b = this.nu.malla(P.MV, P.MI) ?? this.nu.malla(P.TV, P.TI), h = this.nu.malla(P.HV, P.HI); const k = geo(b ?? h); k.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.1); return k; })();
    const u = { uAntes: { value: new THREE.Matrix4() }, uMano: { value: mano ? 1 : 0 } }, o = new THREE.Mesh(g, this.m.suelto(u)); o.frustumCulled = !mano; o.matrixAutoUpdate = o.matrixWorldAutoUpdate = false; o.uAntes = u.uAntes.value; return o;
  }
  // ---- pieces ----
  ponPieza(c, lod) { const nu = this.nu, e = nu.e, v = (p, k) => nu.vista(Uint32Array, p, k); e.hacerCuerpo(c, lod); const a = this.lote.pon(c, v(P.MV, e.cuantos(20) * 4), v(P.MI, e.cuantos(21))), h = this.loteH.pon(c, v(P.HV, e.cuantos(22) * 4), v(P.HI, e.cuantos(23))); if (a && h) { this.nivel.set(c, lod); return true; } return false; }
  // The buffer is full: the pieces already there are drawn simpler until a third of it is free. A piece without room was invisible, and in a big fall that was a quarter of the building
  haceLugar() { const ls = [this.lote, this.loteH], lleno = () => ls.some((q) => q.lv > q.maxV * 0.66 || q.li > q.maxI * 0.66); for (const [c, n] of [...this.nivel]) { if (!lleno()) { break; } if (n < 2 && this.nu.e.cuerpoVivo(c)) { this.ponPieza(c, 2); } } }
  cuerpos(alfa, cam) {
    const nu = this.nu, e = nu.e; let bloques = 0, i = 0; const l = []; while ((i = e.cuerpoSucio(i)) >= 0) { const n = e.cuerpoVivo(i); l.push(i); bloques += n; i++; }
    const base = bloques > 6000 ? 2 : bloques > 260 ? 1 : 0;
    for (const c of l) {
      if (!e.cuerpoVivo(c)) { this.lote.quita(c); this.loteH.quita(c); this.nivel.delete(c); continue; }
      const lleno = Math.max(this.lote.lv / this.lote.maxV, this.lote.li / this.lote.maxI, this.loteH.lv / this.loteH.maxV, this.loteH.li / this.loteH.maxI); let lod = Math.max(base, lleno > 0.7 ? 2 : lleno > 0.2 ? 1 : 0); while (lod < 3 && !this.ponPieza(c, lod)) { lod++; }
      if (lod === 3) { this.haceLugar(); if (!this.ponPieza(c, 2)) { console.warn('pieza sin dibujar:', c); } }
    }
    e.poses(alfa); const t = this.pA; this.pA = this.pB; this.pB = t; const n = e.cuantos(11); this.pA.image.data.set(nu.vista(Float32Array, P.POSES, 1000 * 12)); this.pA.needsUpdate = true; this.comun.uPoses.value = this.pA; this.comun.uPosesA.value = this.pB; for (const o of Object.values(this.piezas)) { o.visible = n > 0 || this.templa; }
  }
  // Draws one hidden piece of each kind while loading, so the first real fall does not wait for the graphics card to build its programs
  templar(si) {
    this.templa = si; if (!si) { this.lote.quita(999); this.loteH.quita(999); return; } const nu = this.nu, e = nu.e, v = (p, k) => nu.vista(Uint32Array, p, k);
    e.hacerBloque(11, 0, 0); this.lote.pon(999, v(P.MV, e.cuantos(20) * 4), v(P.MI, e.cuantos(21))); e.hacerBloque(8, 0, 0); this.loteH.pon(999, v(P.HV, e.cuantos(22) * 4), v(P.HI, e.cuantos(23)));
  }
  tras() { this.lote.enviado(); this.loteH.enviado(); } // three has already sent them
  cambios() { const c = this.nu.cambios(); if (c) { this.calma = false; this.obrero.postMessage({ tipo: 'cambios', lista: c }); } return c; } // copied, not handed over: the game also reads it

  // The forest on the far slopes: one simple fir repeated thousands of times, only where the slope is green
  bosque(h, n, A, P4) {
    const l = []; let s = 77; const az = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }, alt = (x, z) => { const i = (x - A) / P4, j = (z - A) / P4, a = Math.floor(i), b = Math.floor(j), u = i - a, v = j - b, q = (c, d) => h[Math.min(n, d) * (n + 1) + Math.min(n, c)]; return (q(a, b) * (1 - u) + q(a + 1, b) * u) * (1 - v) + (q(a, b + 1) * (1 - u) + q(a + 1, b + 1) * u) * v; };
    for (let z = A + 8; z < 560; z += 5.4) { for (let x = A + 8; x < 560; x += 5.4) { const X = x + (az() - 0.5) * 5, Z = z + (az() - 0.5) * 5, r = az(), t = az(), q = az(); if (X > -9 && X < NX + 9 && Z > -9 && Z < NZ + 9) { continue; } const y = alt(X, Z), g = Math.hypot(alt(X + 3, Z) - y, alt(X, Z + 3) - y) / 3; if (y < 32 || y > 80 - r * 14 || g > 1.05) { continue; } const cl = Math.sin(X * 0.031 + Math.sin(Z * 0.021) * 2) + Math.sin(Z * 0.037 + X * 0.013) + Math.sin((X + Z) * 0.083) * 0.6; if (cl < -0.5 + r * 0.9) { continue; } l.push(X, y - 0.6, Z, (5.5 + 6 * t * t) * (y > 64 ? 0.72 : 1), q * 6.28, t, r, 0); } }
    const v = [], N = [], ix = []; for (let p = 0; p < 4; p++) { const y0 = 0.10 + p * 0.21, y1 = y0 + 0.36 - p * 0.02, R = 0.25 - p * 0.052, k = v.length / 3, L = 9; v.push(0, Math.min(1, y1), 0); N.push(0, 1, 0); for (let a = 0; a < L; a++) { const an = a / L * 6.2832 + p * 0.7, rr = R * (a % 2 ? 0.66 : 1.12); v.push(Math.cos(an) * rr, y0 + (a % 2 ? 0.035 : -0.02), Math.sin(an) * rr); N.push(Math.cos(an) * 0.86, 0.5, Math.sin(an) * 0.86); ix.push(k, k + 1 + (a + 1) % L, k + 1 + a); } }
    const g = new THREE.InstancedBufferGeometry(), d = new Float32Array(l), m = l.length / 8, a = new Float32Array(m * 4), b = new Float32Array(m * 4); for (let i = 0; i < m; i++) { a.set(d.subarray(i * 8, i * 8 + 4), i * 4); b.set(d.subarray(i * 8 + 4, i * 8 + 8), i * 4); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('iA', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('iB', new THREE.InstancedBufferAttribute(b, 4)); g.setIndex(ix); g.instanceCount = m; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(104, 40, 104), 700);
    if (this.abetos) { this.abetos.geometry.dispose(); this.abetos.geometry = g; } else { this.abetos = new THREE.Mesh(g, this.f.abeto); this.abetos.matrixAutoUpdate = false; this.escena.add(this.abetos); }
  }
  // The mountains around the valley: the same height rule, in coarse steps, so the horizon matches the ground one walks on
  horizonte() {
    const v = [], ix = [], e = this.nu.e, P4 = 4, A = -360, Z = 568, n = (Z - A) / P4, h = new Float32Array((n + 1) * (n + 1)); for (let j = 0; j <= n; j++) { for (let i = 0; i <= n; i++) { h[j * (n + 1) + i] = e.alturaDe(A + i * P4, A + j * P4, 0); } }
    const f = new Float32Array(1), pack = (x, y, z, m, nx, ny, nz, cara) => { const q = (a) => Math.round(a * 32) & 0xffff; v.push(q(x) | q(y) << 16, q(z) | m << 16, (Math.round(nx * 127) & 255) | (Math.round(ny * 127) & 255) << 8 | (Math.round(nz * 127) & 255) << 16 | cara << 24, 255 | 0 << 8 | 128 << 16); }; void f;
    const nor = (i, j) => { const q = (a, b) => h[Math.min(n, Math.max(0, b)) * (n + 1) + Math.min(n, Math.max(0, a))], x = q(i - 1, j) - q(i + 1, j), z = q(i, j - 1) - q(i, j + 1), l = Math.hypot(x, 2 * P4, z); return [x / l, 2 * P4 / l, z / l]; }; // round slopes, without the edge of each quad
    for (let j = 0; j < n; j++) { for (let i = 0; i < n; i++) { const x = A + i * P4, z = A + j * P4; if (x >= 0 && x + P4 <= NX && z >= 0 && z + P4 <= NZ) { continue; } const a = h[j * (n + 1) + i], b = h[j * (n + 1) + i + 1], c = h[(j + 1) * (n + 1) + i + 1], d = h[(j + 1) * (n + 1) + i], nx = (a + d - b - c) / 2, nz = (a + b - c - d) / 2, l = Math.hypot(nx, P4, nz), y = P4 / l, N1 = nor(i, j), N2 = nor(i + 1, j), N3 = nor(i + 1, j + 1), N4 = nor(i, j + 1), al = (a + b + c + d) / 4, m = al > 82 + 6 * Math.sin(x * 0.07) ? 19 : y < 0.72 ? 2 : 4, k = v.length / 4; pack(x, a, z, m, ...N1, 3); pack(x + P4, b, z, m, ...N2, 3); pack(x + P4, c, z + P4, m, ...N3, 3); pack(x, d, z + P4, m, ...N4, 3); if (Math.abs(a - c) < Math.abs(b - d)) { ix.push(k, k + 3, k + 2, k, k + 2, k + 1); } else { ix.push(k, k + 3, k + 1, k + 1, k + 3, k + 2); } } }
    // The slope is smooth and the valley is made of blocks, so where they meet the slope can start higher than the last block: a curtain closes that slit, or the sky shows through it
    const borde = (x0, z0, x1, z1, nx, nz) => { const de = (x, z) => h[Math.round((z - A) / P4) * (n + 1) + Math.round((x - A) / P4)], a = de(x0, z0), b = de(x1, z1), k = v.length / 4; for (const [x, y, z] of [[x0, a, z0], [x1, b, z1], [x1, b - 7, z1], [x0, a - 7, z0]]) { pack(x, y, z, 4, nx * 0.6, 0.8, nz * 0.6, 3); } ix.push(k, k + 1, k + 2, k, k + 2, k + 3, k, k + 2, k + 1, k, k + 3, k + 2); };
    for (let t = 0; t < NX; t += P4) { borde(t, 0, t + P4, 0, 0, 1); borde(t, NZ, t + P4, NZ, 0, -1); } for (let t = 0; t < NZ; t += P4) { borde(0, t, 0, t + P4, 1, 0); borde(NX, t, NX, t + P4, -1, 0); }
    const g = geo({ v: Uint32Array.from(v, (q) => q >>> 0), i: Uint32Array.from(ix) }); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(104, 40, 104), 700); if (this.lejos) { this.lejos.geometry.dispose(); this.lejos.geometry = g; } else { this.lejos = new THREE.Mesh(g, this.m.lejos); this.lejos.matrixAutoUpdate = false; this.escena.add(this.lejos); }
    this.bosque(h, n, A, P4);
  }
}

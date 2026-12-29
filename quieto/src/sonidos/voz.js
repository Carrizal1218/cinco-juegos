// From Spanish words to sounds, with their length and their tune. The wave is made by cpp/voz.cpp.
const ID = { a: 0, e: 1, i: 2, o: 3, u: 4, y: 5, w: 6, b: 7, d: 8, g: 9, m: 10, n: 11, N: 12, l: 13, r: 14, f: 15, s: 16, j: 17, C: 18, p: 19, t: 20, k: 21, P: 22, T: 23, K: 24, _: 25, V: 26 }, VOCAL = 'aeiou';
const DURA = { y: 62, w: 58, b: 58, d: 52, g: 58, m: 78, n: 74, N: 88, l: 62, r: 27, f: 88, s: 100, j: 88, C: 62, p: 66, t: 62, k: 60, P: 13, T: 15, K: 26, V: 48 };
const ATONA = new Set('el la los las un una de del al en y o u e a que se le les lo me te su sus mi tu con por para sin si no es son fue como cuando ni pero nos'.split(' '));
const SIN = { á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u' };

// letters of one word to sounds; the stressed vowel comes in capitals
export function sonidosDe(palabra) {
  let p = palabra.toLowerCase().normalize('NFC').replace(/[^a-záéíóúüñ]/g, ''); if (!p) { return []; } const s = []; let acento = -1;
  for (let i = 0; i < p.length; i++) {
    const c = p[i], d = p[i + 1] ?? '', e = SIN[d] ?? d, suave = e === 'e' || e === 'i'; if (SIN[c]) { acento = s.length; s.push(SIN[c]); continue; }
    if (c === 'h') { continue; } if (c === 'c') { if (d === 'h') { s.push('C'); i++; } else { s.push(suave ? 's' : 'k'); } } else if (c === 'q') { s.push('k'); if (d === 'u') { i++; } } else if (c === 'g') { if (d === 'u' && 'eiéí'.includes(p[i + 2] ?? '-')) { s.push('g'); i++; } else { s.push(suave ? 'j' : 'g'); } } else if (c === 'l' && d === 'l') { s.push('y'); i++; } else if (c === 'r') { if (d === 'r') { s.push('R'); i++; } else { s.push(i === 0 || 'nls'.includes(p[i - 1]) ? 'R' : 'r'); } } else if (c === 'z') { s.push('s'); } else if (c === 'v') { s.push('b'); } else if (c === 'ñ') { s.push('N'); } else if (c === 'x') { s.push('k', 's'); } else if (c === 'ü') { s.push('u'); } else if (c === 'y') { s.push(VOCAL.includes(e) && e ? 'y' : 'i'); } else { s.push(c); }
  }
  // syllables: weak vowels next to a strong one lean on it
  const nuc = []; for (let i = 0; i < s.length; i++) { if (!VOCAL.includes(s[i])) { continue; } const ant = nuc.at(-1), junto = ant !== undefined && ant.at(-1) === i - 1, debil = (k) => 'iu'.includes(s[k]) && k !== acento; if (junto && (debil(i) || debil(i - 1))) { ant.push(i); } else { nuc.push([i]); } }
  if (acento < 0 && nuc.length) { const fin = p.at(-1), n = 'aeiouns'.includes(fin) && nuc.length > 1 ? nuc.length - 2 : nuc.length - 1, g = nuc[n]; acento = g.find((k) => 'aeo'.includes(s[k])) ?? g.at(-1); } for (const g of nuc) { if (g.length > 1) { for (const k of g) { if ('iu'.includes(s[k]) && k !== acento && g.some((q) => 'aeo'.includes(s[q]))) { s[k] = s[k] === 'i' ? 'Y' : 'W'; } } } }
  return s.map((c, i) => ({ c, tonica: i === acento && !(ATONA.has(palabra.toLowerCase()) && nuc.length < 2) }));
}
// whole text: { f0, rango, prisa } -> list of [sound, seconds, pitch from, pitch to, strength]
export function partitura(texto, { f0 = 120, rango = 1, prisa = 1 } = {}) {
  const l = []; const frases = texto.replace(/[«»"]/g, '').split(/(?<=[.!?…;:,])\s+/).filter(Boolean);
  for (const fr of frases) {
    const pregunta = /\?/.test(fr), grita = /!/.test(fr), coma = /[,;:]$/.test(fr), pal = fr.split(/\s+/).map(sonidosDe).filter((x) => x.length), todo = []; pal.forEach((w, k) => { w.forEach((x, i) => { todo.push({ ...x, w: k, ini: i === 0, ult: k === pal.length - 1 }); }); }); const n = todo.length; if (!n) { continue; } let antes = '_', T = 0; const nota = (k, ton) => { const baja = 1.10 - 0.20 * k, fin = k > 0.82 ? (k - 0.82) / 0.18 : 0; let q = baja + (ton ? 0.13 : 0); if (pregunta) { q += 0.42 * fin; } else if (coma) { q += 0.10 * fin; } else { q -= 0.17 * fin; } if (grita) { q += 0.24; } return f0 * (1 + (q - 1) * rango); };
    todo.forEach((x, i) => {
      const k = i / n, ult = i >= n - 3, f = nota(k, x.tonica), g = nota((i + 1) / n, x.tonica), pon = (c, ms, v = 1) => { l.push([ID[c], ms * prisa / 1000, f, g, v * (grita ? 1.12 : 1)]); }; const sig = todo[i + 1]?.c, v = x.c;
      if (VOCAL.includes(v)) { let ms = x.tonica ? 114 : 82; if (pal.length < 4 || x.w === 0) { ms *= 1.12; } if (ult) { ms *= 1.38; } else if (x.ult && x.tonica) { ms *= 1.2; } if (antes === v && x.ini) { ms *= 0.6; } pon(v, ms, x.tonica ? 1.08 : 0.86); }
      else if (v === 'Y' || v === 'W') { pon(v === 'Y' ? 'y' : 'w', 44, 1.05); } else if (v === 'R') { for (let q = 0; q < 3; q++) { pon('r', 24, 0.7); pon('e', 17, 0.55); } } else if (v === 'r') { pon('r', DURA.r); if (sig && !VOCAL.includes(sig) && sig !== 'Y' && sig !== 'W') { pon('e', 16, 0.5); } }
      else if (v === 'p' || v === 't' || v === 'k') { const c = 1 / Math.max(1, prisa); pon(v, DURA[v] * c); pon(v.toUpperCase(), DURA[v.toUpperCase()] * c, 0.8); } else if ('bdg'.includes(v) && ('_mnN'.includes(antes) || (v === 'd' && antes === 'l'))) { pon('V', DURA.V); pon(v, 20, 1.1); } else if (v === 'C') { pon('t', 46); pon('C', 88); } else if (v === 'N') { pon('N', 84); if (sig && sig !== 'i') { pon('y', 34, 1); } } else { pon(v, (DURA[v] ?? 60) * (v === 's' && !sig ? 1.15 : 1)); }
      antes = v; T++;
    }); void T; l.push([ID._, coma ? 0.16 : 0.34, f0, f0, 0]); antes = '_';
  } l.unshift([ID._, 0.04, f0, f0, 0]); return l;
}
// size of throat, breath, roughness, growl, telephone, drive
export const TIMBRE = {
  linea: { f0: 176, rango: 0.75, prisa: 1.16, t: [1.10, 0.07, 0.02, 0, 1, 0.12] }, guardia: { f0: 118, rango: 1.15, prisa: 0.92, t: [1.0, 0.30, 0.08, 0, 0, 0] }, supervisor: { f0: 98, rango: 0.7, prisa: 1.08, t: [0.96, 0.08, 0.05, 0, 0.8, 0.35] }, nino: { f0: 292, rango: 1.1, prisa: 1.12, t: [1.30, 0.24, 0.02, 0, 0.7, 0.05] },
  bombo: { f0: 74, rango: 1.5, prisa: 1.35, t: [0.82, 0.25, 0.45, 0.55, 0, 0.7] }, migas: { f0: 192, rango: 1.3, prisa: 1.12, t: [1.15, 0.10, 0.06, 0, 0, 0.12] }, lira: { f0: 150, rango: 1.3, prisa: 1.10, t: [1.04, 0.10, 0.02, 0, 0, 0.10] },
};
// the guard as the night goes: calm, uneasy, scared. Higher, faster, with more air and bigger jumps
export const MIEDO = [null, { f0: 131, rango: 1.45, prisa: 1.02, t: [1.0, 0.36, 0.10, 0, 0, 0] }, { f0: 152, rango: 1.8, prisa: 1.15, t: [1.01, 0.44, 0.14, 0, 0, 0] }];
export function crearVoz(x) { // x: exports of voz.wasm
  x._initialize?.(); const en = new Float32Array(x.memory.buffer, x.dir_entra(), 420 * 5), ti = new Float32Array(x.memory.buffer, x.dir_timbre(), 8); return { ritmo: x.ritmo(), decir(texto, quien = 'guardia', semilla = 7, otro = null) { const q = otro ? { ...TIMBRE[quien], ...otro } : TIMBRE[quien], l = partitura(texto, q).slice(0, 420); l.forEach((f, i) => { en.set(f, i * 5); }); ti.fill(0); ti.set(q.t); const n = x.hablar(l.length, semilla), s = new Float32Array(x.memory.buffer, x.dir_sale(), n).slice(); let m = 0; for (const v of s) { m = Math.max(m, Math.abs(v)); } for (let i = 0; i < n; i++) { s[i] *= 0.8 / (m || 1); } return s; } };
}

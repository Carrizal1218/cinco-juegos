// Every download goes through here. A weak network drops one now and then: it is asked for again before giving up.
const ESPERAS = [400, 1500];
export async function baja(url) {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(url);
      if (!r.ok) { const e = new Error(`No se pudo cargar ${url} (${r.status})`); e.definitivo = r.status < 500; throw e; }
      return await r.blob(); // the body is read here too: a cut half way also counts as a failure
    } catch (e) {
      if (e.definitivo) { throw e; }
      if (i >= ESPERAS.length) { throw new Error('se cortó la conexión. Revisa tu red y vuelve a intentar.', { cause: e }); }
      console.warn(`Se cortó ${url}, otro intento: ${e.message}`); await new Promise((f) => { setTimeout(f, ESPERAS[i]); });
    }
  }
}

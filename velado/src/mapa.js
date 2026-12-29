// The plan of the house as Nora would draw it: only what she has walked, and the way to the next thing.
const PISO = [['Sótano', -3.2], ['Planta baja', 0], ['Planta alta', 4.2]], NS = 'http://www.w3.org/2000/svg';
export function dibujarMapa({casa, vistos, aqui, yaw, meta, puertas, sala}) {
  const caja = document.createElement('div');
  caja.className = 'planos';
  const n = (t, a) => {
    const x = document.createElementNS(NS, t);
    for (const [k, v] of Object.entries(a)) {
      x.setAttribute(k, v);
    }
    return x;
  };
  for (const [nombre, y] of [...PISO].reverse()) {
    const ids = Object.entries(casa.CUARTOS).filter(([, q]) => !q.escena && Math.abs(q.y - y) < 0.1), alto = y === 4.2;
    if (alto) {
      ids.push(['vestibulo', casa.CUARTOS.vestibulo]);
    }
    const f = document.createElement('figure'), s = n('svg', {viewBox: '-21 -8.2 36.6 16.6'});
    for (const [id, q] of ids) {
      const visto = vistos.includes(id), [x0, z0, x1, z1] = q.r, es = id === meta && !(alto && id === 'vestibulo');
      if (!visto && !es) {
        continue;
      }
      s.append(n('rect', {
        x: x0,
        y: z0,
        width: x1 - x0,
        height: z1 - z0,
        class: `c${visto ? ' visto' : ''}${es ? ' meta' : ''}${id === sala && Math.abs(aqui.y - y) < 2.4 ? ' aqui' : ''}`
      }));
      if (alto && id === 'vestibulo') {
        s.append(n('rect', {x: -4.1, y: -4.95, width: 8.2, height: 10.05, class: 'hueco'}));
      }
      const t = n('text', {x: (x0 + x1) / 2, y: (z0 + z1) / 2 + 0.28, class: 'n'}),
            P = q.nombre.replace('Cuarto de ', '').replace(' del negativo', '').split(' ');
      P.forEach((w, i) => {
        const u = n('tspan', {x: (x0 + x1) / 2, dy: i ? 1 : -(P.length - 1) * 0.5});
        u.textContent = w;
        t.append(u);
      });
      s.append(t);
    }
    for (const q of Object.values(puertas)) {
      const p = q.p;
      if (Math.abs(p.y - y) > 0.1 || (!vistos.includes(p.a) && !vistos.includes(p.b))) {
        continue;
      }
      const w = p.w / 2, z = p.n === 'z';
      s.append(n('line', {
        x1: p.x - (z ? w : 0),
        y1: p.z - (z ? 0 : w),
        x2: p.x + (z ? w : 0),
        y2: p.z + (z ? 0 : w),
        class: q.cerrada ? 'p cerrada' : 'p'
      }));
    }
    if (Math.abs(aqui.y - y) < 2.1) {
      s.append(n('path', {
        d: 'M0 -0.85 L0.55 0.6 L0 0.3 L-0.55 0.6 Z',
        transform: `translate(${aqui.x} ${aqui.z}) rotate(${180 - yaw * 180 / Math.PI})`,
        class: 'yo'
      }));
    }
    const c = document.createElement('figcaption');
    c.textContent = nombre;
    f.append(s, c);
    if (s.childNodes.length) {
      caja.append(f);
    }
  }
  return caja;
}

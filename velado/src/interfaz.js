// Everything flat: the viewfinder, the texts, the notebook and the menus. It knows nothing about the rules: it is told what to show.
import {CAUSAS, COSAS, DOCUMENTOS, HUECOS} from './datos.js';
const crea = (t, c = '', h = '') => {
  const e = document.createElement(t);
  if (c) {
    e.className = c;
  }
  if (h) {
    e.innerHTML = h;
  }
  return e;
};
export const minutos = (s) => `${Math.floor(s / 60)} min ${String(Math.floor(s % 60)).padStart(2, '0')} s`;

export function crearInterfaz(raiz, {entrada, ajustes, suena}) {
  const capa = crea('div', 'capa'), menu = crea('div', 'menu');
  raiz.append(capa, menu);
  const
      visor = crea(
          'div', 'visor',
          '<i class="e1"></i><i class="e2"></i><i class="e3"></i><i class="e4"></i><b class="punto"></b><span class="carga"><u></u></span>'),
      pel = crea('button', 'pelicula'), usar = crea('div', 'usar'), sub = crea('div', 'sub'), obj = crea('div', 'objetivo'),
      con = crea('div', 'consejo'), copia = crea('div', 'copia'), aviso = crea('div', 'aviso'),
      saltar = crea('div', 'saltar', '<i></i><span></span>'), barras = crea('div', 'barras'), cerca = crea('div', 'cerca'),
      pulso = crea('div', 'pulso'), lam = crea('div', 'lamina'),
      senal = crea('div', 'rumbo', '<i></i><b></b>');
  capa.append(barras, senal, visor, pel, usar, sub, obj, con, copia, aviso, saltar, cerca, pulso, lam);
  const e =
      {panel: null, botones: [], foco: 0, consejo: null, paso: null, tSub: 0, tAviso: 0, tObj: 0, tCopia: 0, tPel: 0, colaCopia: []};
  const modo = () => entrada.estado.modo, ver = (n, v) => {
    n.classList.toggle('ver', Boolean(v));
  };
  const tecla = () => (modo() === 'mando' ? 'A' : 'E');

  // ---- during the game
  const api = {
    e,
    raiz,
    capa,
    visible(v) { capa.classList.toggle('oculta', !v); },
    negativo(v) { capa.classList.toggle('negativo', v); },
    subtitulo(t, seg = 3.5, quien = '') {
      if (!ajustes.subtitulos && quien !== 'nora' && quien !== 'texto') {
        return;
      }
      sub.innerHTML = t ? `<span class="${quien}">${t}</span>` : '';
      ver(sub, t);
      e.tSub = seg;
    },
    aviso(t, seg = 2.8) {
      aviso.innerHTML = t;
      ver(aviso, true);
      e.tAviso = seg;
    },
    // whole for a while when it changes; afterwards only the next step stays, small, until it is done
    objetivo(t, seg = 6) {
      if (!t) {
        e.tObj = 0;
        e.enObj = null;
        ver(obj, false);
        return;
      }
      obj.innerHTML = `<small>Tu objetivo</small>${t}`;
      e.enObj = t;
      obj.classList.remove('breve');
      ver(obj, true);
      e.tObj = seg;
    },
    paso(t) {
      e.paso = t;
      if (e.tObj > 0) {
        return;
      }
      if (e.enObj !== t) {
        e.enObj = t;
        if (t) {
          obj.innerHTML = `<small>Ahora</small>${t}`;
          obj.classList.add('breve');
        }
      }
      ver(obj, t);
    },
    // it never leaves on its own: whoever asked for it knows when it was obeyed
    consejo(t, clase = '') {
      const k = t ? `${clase}|${t}` : null;
      if (e.consejo === k) {
        return;
      }
      e.consejo = k;
      if (t) {
        con.innerHTML = `<span>${t}</span>`;
      }
      con.className = `consejo ${clase}${t ? ' ver' : ''}`;
    },
    // over the place where the next thing is done, with its distance; out of sight it waits at the edge and points
    marca(m) {
      ver(senal, m);
      if (!m) {
        return;
      }
      // one small layer that only slides. An endless css animation here kept every text above it in a layer of its own: 40 MB and 5 % of the pictures.
      // In percentages: the whole interface is zoomed on big screens, and vw would be zoomed with it
      senal.style.left = `${m.x.toFixed(2)}%`;
      senal.style.top = `${m.y.toFixed(2)}%`;
      senal.classList.toggle('orilla', m.gira !== null);
      senal.classList.toggle('tenue', m.tenue);
      const forma = m.gira !== null ? `rotate(${m.gira.toFixed(2)}rad)` : `scale(${(1.08 + 0.08 * Math.sin(performance.now() / 255)).toFixed(2)})`;
      if (e.forma !== forma) {
        e.forma = forma;
        senal.firstChild.style.transform = forma;
      }
      if (e.dMarca !== m.d) {
        e.dMarca = m.d;
        senal.lastChild.textContent = `${m.d} m`;
      }
    },
    modo,
    usar(t) {
      if (e.usar === t) {
        return;
      }
      e.usar = t;
      const k = tecla();
      usar.innerHTML = t ? `${k ? `<kbd>${k}</kbd>` : ''}<span>${t}</span>` : '';
      ver(usar, t);
    },
    visor(a, carga, encuadre) {
      visor.style.setProperty('--a', a.toFixed(3));
      visor.style.setProperty('--n', encuadre.toFixed(3));
      visor.classList.toggle('listo', carga >= 1);
      capa.classList.toggle('apunta', a > 0.5);
      visor.classList.toggle('caza', encuadre > 0.55);
      visor.style.setProperty('--c', carga.toFixed(3));
      ver(visor, a > 0.05);
    },
    pelicula(n, rollos, total = 12, urge = false) {
      const k = `${n}/${rollos}`;
      if (k !== e.pel) {
        e.pel = k;
        pel.innerHTML = `<span class="tira">${
            Array.from({length: total}, (_, i) => `<i class="${i < n ? '' : 'gasto'}"></i>`).join('')}</span><b>${n}</b><small>${
            n === 1 ? 'foto' : 'fotos'}<br>${rollos ? `+ ${rollos} ${rollos === 1 ? 'rollo' : 'rollos'}` : rollos === 0 ? 'sin rollos' : ''}</small>`;
        e.tPel = 3.5;
      }
      pel.classList.toggle('poco', n <= 2);
      if (urge) {
        e.tPel = Math.max(e.tPel, 0.3);
      }
    },
    sinPelicula(v) { pel.classList.toggle('nada', v); },
    // a print held in front of the eyes, during a scene
    lamina(lienzo, pie = '', seg = 0) {
      clearTimeout(e.tLam);
      if (!lienzo) {
        ver(lam, false);
        return;
      }
      const m = crea('div', 'marco');
      m.append(lienzo);
      lam.className = 'lamina';
      lam.replaceChildren(m, crea('p', '', pie ? `<span>${pie}</span>` : ''));
      void lam.offsetWidth;
      ver(lam, true);
      if (seg) {
        e.tLam = setTimeout(() => ver(lam, false), seg * 1000);
      }
    },
    reverso(t) {
      if (!t) {
        ver(lam, false);
        return;
      }
      lam.className = 'lamina dorso';
      lam.replaceChildren(crea('div', 'marco', `<p>${t}</p>`));
      void lam.offsetWidth;
      ver(lam, true);
    },
    cargaUso(k) { usar.style.setProperty('--k', Math.max(0, Math.min(1, k))); },
    copia(lienzo, pie) {
      e.colaCopia = [{lienzo, pie}];
      e.tCopia = 0;
    },
    dolor(k) { pulso.style.opacity = k; },
    barras(v) {
      ver(barras, v);
      capa.classList.toggle('cine', v);
    },
    // `anuncia`: at the start of a scene it shows by itself, so nobody has to guess that it can be skipped
    saltar(k, anuncia = false) {
      ver(saltar, k > 0 || anuncia);
      saltar.classList.toggle('tenue', k <= 0);
      saltar.style.setProperty('--k', k);
      const boton = modo() === 'mando' ? 'B' : 'Espacio';
      if (e.botonSalta !== boton) {
        e.botonSalta = boton;
        saltar.lastChild.innerHTML = `Mantén <b>${boton}</b> para saltar`;
      }
    },
    // the strip under a close-up: what can be done, as buttons that also work with the mouse
    cerca(o) {
      cerca.innerHTML = '';
      ver(cerca, o);
      capa.classList.toggle('junto', Boolean(o));
      if (!o) {
        e.cerca = null;
        return;
      }
      e.cerca = o;
      if (o.titulo) {
        cerca.append(crea('p', '', o.titulo));
      }
      const f = crea('div', 'fila');
      for (const b of o.botones) {
        const n = crea('button', b.clase ?? '', `${b.tecla ? `<kbd>${b.tecla}</kbd>` : ''}${b.texto}`);
        n.onpointerdown = (ev) => {
          ev.stopPropagation();
          ev.preventDefault();
          b.hacer();
        };
        f.append(n);
      }
      cerca.append(f);
    },
    cercaTitulo(t) {
      const p = cerca.querySelector('p');
      if (p) {
        p.innerHTML = t;
      }
    },
    avanzar(dt) {
      if (e.tSub > 0 && (e.tSub -= dt) <= 0) {
        ver(sub, false);
      }
      if (e.tAviso > 0 && (e.tAviso -= dt) <= 0) {
        ver(aviso, false);
      }
      if (e.tObj > 0 && (e.tObj -= dt) <= 0) {
        api.paso(e.paso);
      }
      if (e.tPel > 0) {
        e.tPel -= dt;
      }
      ver(pel, e.tPel > 0);
      if (e.colaCopia.length && e.tCopia <= 0) {
        const {lienzo, pie} = e.colaCopia.shift();
        copia.innerHTML = '';
        const m = crea('div', 'marco');
        m.append(lienzo);
        copia.append(m);
        if (pie) {
          copia.append(crea('p', '', pie));
        }
        copia.classList.remove('ver');
        void copia.offsetWidth;
        ver(copia, true);
        e.tCopia = pie ? 5.2 : 2.6;
      } else if (e.tCopia > 0 && (e.tCopia -= dt) <= 0) {
        ver(copia, false);
      }
    },
  };

  // ---- panels: a list of buttons that keys, pad and mouse share
  function abrir(clase, nodos, {atras = null, foco = 0} = {}) {
    menu.className = `menu ver ${clase}`;
    capa.classList.add('tapada');
    menu.replaceChildren(...nodos);
    e.panel = clase;
    e.atras = atras;
    e.botones = [...menu.querySelectorAll('button:not(:disabled), input, [data-foco]')];
    e.foco = Math.min(foco, e.botones.length - 1);
    marca(false);
    menu.scrollTop = 0;
  }
  function cerrar() {
    menu.className = 'menu';
    capa.classList.remove('tapada');
    menu.replaceChildren();
    e.panel = null;
    e.botones = [];
    e.atras = null;
  }
  function marca(son = true) {
    e.botones.forEach((b, i) => {
      b.classList.toggle('foco', i === e.foco);
    });
    const b = e.botones[e.foco];
    if (b) {
      b.scrollIntoView({block: 'nearest'});
      if (son) {
        b.onmarca?.();
        suena('roza');
      }
    }
  }
  const boton = (t, f, c = '', extra = '') => {
    const b = crea('button', c, `<span>${t}</span>${extra}`);
    b.onclick = () => {
      suena('clic');
      f(b);
    };
    b.onpointerenter = () => {
      const i = e.botones.indexOf(b);
      if (i >= 0 && i !== e.foco) {
        e.foco = i;
        marca();
      }
    };
    return b;
  };
  function mover(dx, dy) {  // nearest button in that direction
    const a = e.botones[e.foco]?.getBoundingClientRect();
    if (!a) {
      return;
    }
    let m = -1, md = 1e9;
    e.botones.forEach((b, i) => {
      if (i === e.foco) {
        return;
      }
      const r = b.getBoundingClientRect(), x = r.x + r.width / 2 - a.x - a.width / 2, y = r.y + r.height / 2 - a.y - a.height / 2,
            av = x * dx + y * dy, lat = Math.abs(x * dy) + Math.abs(y * dx);
      if (av < 4) {
        return;
      }
      const d = av + lat * 2.2;
      if (d < md) {
        md = d;
        m = i;
      }
    });
    if (m >= 0) {
      e.foco = m;
      marca();
    }
  }
  Object.assign(api, {
    cerrar,
    boton,
    crea,
    abrirHoja(nodos, atras) { abrir('hoja', nodos, {atras}); },
    // called by the game with the actions of this picture
    mandos(golpe, eje) {
      if (!e.panel) {
        return;
      }
      const b = e.botones[e.foco];
      for (const [n, x, y] of [['arriba', 0, -1], ['abajo', 0, 1], ['izquierda', -1, 0], ['derecha', 1, 0]]) {
        if (golpe(n)) {
          if (b?.type === 'range' && x) {
            b.value = Number(b.value) + x * Number(b.step) * 2;
            b.oninput();
          } else {
            mover(x, y);
          }
        }
      }
      if (eje) {
        const k = Math.abs(eje.y) > 0.6 ? [0, Math.sign(eje.y)] : Math.abs(eje.x) > 0.6 ? [Math.sign(eje.x), 0] : null;
        if (k && !e.eje) {
          mover(...k);
        }
        e.eje = Boolean(k);
      }
      if (golpe('aceptar') && b) {
        if (b.type !== 'range') {
          b.click();
        }
      }
      if (golpe('atras') || golpe('pausa')) {
        if (e.atras) {
          suena('clic');
          e.atras();
        }
      }
    },
    titulo({hay, finales, jugar, continuar, opciones, controles, creditos}) {
      const h = crea('header', 'marca', '<h1>VELADO</h1><p>Eres Nora. En una mansión a oscuras hay una mujer con tu misma cara: encuéntrala.<br>El flash de tu cámara es lo único que te deja ver, y lo único que te defiende.</p>'), n = crea('nav');
      if (hay) {
        n.append(boton('Continuar', continuar, 'fuerte principal', `<small>${hay}</small>`));
      }
      n.append(
          boton(hay ? 'Partida nueva' : 'Jugar', jugar, hay ? '' : 'fuerte principal'), boton('Opciones', opciones),
          boton('Controles', controles), boton('Créditos', creditos));
      const F = crea('div', 'finales');
      if (Object.keys(finales).length) {
        for (const k of ['Luz', 'Fijador']) {
          const q = finales[k];
          F.append(crea(
              'div', q ? 'visto' : '',
              q ? `<b>${k}</b><small>${Math.max(1, Math.floor(q.tiempo / 60))} min<br>${q.devueltos} de 6 devueltos<br>${
                      q.adelas} de 9 en fotos</small>` :
                  '<b>?</b><small>Otro final</small>'));
        }
      }
      abrir('titulo', [h, n, F, crea('footer', '', 'Se juega mejor con audífonos y poca luz')]);
    },
    dificultad(elige, atras, primera = false) {
      const n = crea('nav', 'dos');
      n.append(
          boton(
              'Historia', () => elige('historia'), '',
              `<small>Más fotos, menos daño y pistas pronto.${primera ? ' Recomendada si es tu primera vez.' : ''}</small>`),
          boton('Normal', () => elige('normal'), '', '<small>Las fotos alcanzan si las cuidas, y cada golpe pesa. Como fue pensado.</small>'));
      abrir('hoja clara', [crea('h2', '', '¿Cómo quieres jugar?'), n, boton('Volver', atras, 'volver')], {atras, foco: primera ? 0 : 1});
    },
    // what was being done and with which keys: whoever comes back after a while starts from here
    pausa({seguir, opciones, controles, guardado, titulo, objetivo, teclas = []}) {
      const n = crea('nav'), a = crea('div', 'ahora');
      n.append(
          boton('Seguir', seguir, 'fuerte principal'), boton('Opciones', opciones), boton('Todos los controles', controles),
          boton('Volver al último guardado', guardado), boton('Salir al inicio', titulo));
      if (objetivo) {
        a.append(crea('p', '', `<small>Tu objetivo</small>${objetivo}`));
      }
      a.append(crea('ul', '', teclas.map(([k, t]) => `<li><span>${k.split(' ').map((q) => `<kbd>${q.replace('_', ' ')}</kbd>`).join('')}</span>${t}</li>`).join('')));
      abrir('hoja pausa', [crea('h2', '', 'Pausa'), n, a], {atras: seguir});
    },
    opciones(cambia, atras, terminado = false) {
      const f = crea('div', 'opciones'), barra = (t, k, max = 1, min = 0) => {
        const r = crea('label', '', `<span>${t}</span>`), i = crea('input'), v = crea('em');
        i.type = 'range';
        i.min = min;
        i.max = max;
        i.step = 0.05;
        i.value = ajustes[k];
        const pon = () => {
          v.textContent = `${Math.round((k === 'sensibilidad' || k === 'brillo' ? i.value : i.value / max) * 100)}%`;
        };
        i.oninput = () => {
          ajustes[k] = Number(i.value);
          pon();
          cambia(k);
        };
        pon();
        r.append(i, v);
        f.append(r);
      }, elige = (t, k, ops) => {
        const r = crea('label', '', `<span>${t}</span>`), b = crea('button', 'opcion'), pon = () => {
          b.textContent = ops.find(([x]) => x === ajustes[k])?.[1] ?? ops[0][1];
        };
        b.onclick = () => {
          ajustes[k] = ops[(ops.findIndex(([x]) => x === ajustes[k]) + 1) % ops.length][0];
          pon();
          suena('clic');
          cambia(k);
        };
        pon();
        r.append(b);
        f.append(r);
      };
      f.append(crea('h3', '', 'Sonido'));
      barra('Volumen general', 'general');
      barra('Música', 'musica');
      barra('Efectos y casa', 'efectos');
      f.append(crea('h3', '', 'Imagen'));
      barra('Brillo', 'brillo', 1.6, 0.7);
      f.append(crea(
          'div', 'prueba', '<i></i><i></i><i></i><p>Sube el brillo hasta que apenas distingas el cuadro de la izquierda.</p>'));
      elige('Calidad', 'calidad', [['auto', 'Automática'], ['alta', 'Alta'], ['media', 'Media'], ['baja', 'Baja']]);
      if (terminado) {
        elige('Aspecto de la imagen', 'pelicula', [['color', 'Color'], ['plata', 'Blanco y negro'], ['negativo', 'Negativo']]);
      }
      barra('Sacudida de cámara', 'sacudida');
      elige('Subtítulos', 'subtitulos', [[1, 'Todos'], [0, 'Solo lo que piensa Nora']]);
      elige('Ayudas', 'ayudas', [[true, 'Sí: marca, objetivo y teclas'], [false, 'No']]);
      f.append(crea('h3', '', 'Control'));
      barra('Sensibilidad', 'sensibilidad', 2.5, 0.2);
      elige('Eje vertical', 'invertir', [[false, 'Normal'], [true, 'Invertido']]);
      elige('Vibración', 'vibracion', [[true, 'Sí'], [false, 'No']]);
      abrir('hoja', [crea('h2', '', 'Opciones'), f, boton('Volver', atras, 'volver')], {atras});
    },
    controles(atras) {
      const F = [
        ['Caminar', 'W A S D', 'Palanca izquierda'], ['Mirar', 'Ratón', 'Palanca derecha'],
        ['Apuntar la cámara', 'Clic derecho o Q', 'LT'], ['Disparar el flash', 'Clic izquierdo', 'RT'],
        ['Usar, abrir, leer', 'E', 'A'], ['Cambiar rollo', 'R', 'X'], ['Correr', 'Shift', 'B'],
        ['Cosas, fotos y mapa', 'Tab, F, M', 'Y'], ['Pausa', 'Esc o P', 'Start']
      ];
      const t = crea(
          'table', '',
          [['', 'Teclado y ratón', 'Control'], ...F]
              .map((f, n) => `<tr>${f.map((x, i) => (i && n ? `<td>${x}</td>` : `<th>${x}</th>`)).join('')}</tr>`)
              .join(''));
      abrir('hoja ancha', [crea('h2', '', 'Controles'), t, boton('Volver', atras, 'volver')], {atras});
    },
    creditos(atras) {
      abrir(
          'hoja',
          [
            crea('h2', '', 'Créditos'),
            crea(
                'div', 'texto',
                '<p>Una demo de terror hecha para jugarse en el navegador.</p><p><b>Casa, muebles, ropa, luz, música y sonidos</b> hechos con código para este juego.</p><p><b>Fotografías de superficies</b> de Poly Haven y golpes sueltos de Kenney, dominio público (CC0).</p><p><b>Rostros, manos y capturas de movimiento</b> de Microsoft Rocketbox, licencia MIT.</p><p><b>Three.js</b>, licencia MIT.</p><p>Toda la historia, los nombres y la casa son inventados.</p>'),
            boton('Volver', atras, 'volver')
          ],
          {atras});
    },
    documento(id, fin) {
      const d = DOCUMENTOS[id];
      let p = 0;
      const pinta = () => {
        const h = crea(
                  'article', `papel ${d.letra}`,
                  `<h2>${d.titulo}</h2><small>${d.donde}</small><p>${d.texto[p]}</p>${
                      d.texto.length > 1 ? `<em>${p + 1} de ${d.texto.length}</em>` : ''}`),
              ult = p === d.texto.length - 1;
        abrir(
            'lectura',
            [
              h,
              boton(
                  ult ? 'Guardar en el cuaderno' : 'Seguir leyendo',
                  () => {
                    if (ult) {
                      cerrar();
                      fin?.();
                    } else {
                      p++;
                      suena('papel');
                      pinta();
                    }
                  },
                  'volver')
            ],
            {
              atras: () => {
                cerrar();
                fin?.();
              }
            });
      };
      suena('papel');
      pinta();
    },
    // the picture the house has just taken of her comes up on the paper while the player reads
    muerte(frase, {otra, titulo, foto, pie, causa}) {
      const n = crea('nav'), texto = crea('div', 'dicho');
      n.append(boton('Volver al último guardado', otra, 'fuerte principal'), boton('Salir al inicio', titulo));
      const [porque, luego] = CAUSAS[causa] ?? CAUSAS.velado;
      texto.append(crea('h2', '', frase), crea('p', 'causa', `<b>${porque}</b>${luego}`), n);
      if (!foto) {
        abrir('fin blanco', [texto]);
        return;
      }
      const f = crea('figure', 'revelandose'), im = crea('img');
      im.src = foto;
      im.alt = 'Retrato de Nora';
      f.append(im, crea('figcaption', '', pie));
      abrir('fin blanco con_foto', [f, texto]);
    },
    final(d, {titulo, claro}) {
      const n = crea('nav'), tira = crea('div', 'tira');
      n.append(boton('Volver al inicio', titulo, 'fuerte'));
      for (const f of d.fotos) {
        const i = crea('img');
        i.src = f.src;
        i.alt = f.pie || f.donde;
        tira.append(i);
      }
      abrir(claro ? 'fin blanco' : 'fin', [
        crea('h2', '', d.nombre), crea('p', 'cita', d.cita), ...(d.fotos.length ? [tira] : []),
        crea('ul', '', d.filas.map(([a, b]) => `<li><span>${a}</span><b>${b}</b></li>`).join('')), n, crea('p', 'nota', d.nota)
      ]);
    },
    // ---- the notebook: things, pictures, papers and map
    cuaderno(pest, d) {
      const barra = crea('div', 'pestanas');
      for (const [k, t] of [['cosas', 'Cosas'], ['fotos', 'Fotos'], ['papeles', 'Papeles'], ['mapa', 'Mapa']]) {
        barra.append(boton(t, () => api.cuaderno(k, d), k === pest ? 'aqui' : ''));
      }
      const c = crea('div', `contenido ${pest}`);
      if (pest === 'cosas') {
        const g = crea('div', 'rejilla'), info = crea('div', 'info'), di = (x) => {
          if (!x) {
            info.innerHTML = '<p>Vacío.</p>';
            return;
          }
          const q = COSAS[x.cosa];
          info.replaceChildren(crea('h3', '', q.nombre), crea('p', '', q.texto));
          if (q.usar) {
            info.append(boton('Usar', () => {
              d.usar(x.cosa);
              api.cuaderno('cosas', d);
            }));
          }
        };
        for (let i = 0; i < HUECOS; i++) {
          const x = d.cosas[i], b = crea('button', `hueco${x ? '' : ' vacio'}`);
          if (x) {
            b.append(d.icono(x.cosa));
            if (x.n > 1) {
              b.append(crea('b', '', String(x.n)));
            }
          }
          b.onclick = () => {
            suena('clic');
            di(x);
            e.botones = [...menu.querySelectorAll('button:not(:disabled)')];
          };
          b.onpointerenter = b.onmarca = () => di(x);
          g.append(b);
        }
        di(d.cosas[0]);
        const s = crea(
            'div', 'salud',
            `<div class="retrato" style="--s:${d.salud}"><img src="${d.carnet}" alt=""><i></i></div><p>${
                d.salud > 0.75    ? 'Nítida' :
                    d.salud > 0.4 ? 'Un poco clara' :
                                    'Casi velada'}</p>`);
        c.append(s, g, info);
      }
      if (pest === 'fotos') {
        if (!d.fotos.length) {
          c.append(crea('p', 'nada', 'Todavía no hay fotos que guardar.'));
        }
        for (const f of [...d.fotos].reverse()) {
          const b = crea('button', `foto${f.pie ? ' clave' : ''}`), i = crea('img');
          i.src = f.src;
          i.alt = f.pie || f.donde;
          b.append(i, crea('span', '', f.pie || f.donde));
          b.onclick = () => {
            const g = crea('div', 'grande'), j = i.cloneNode();
            g.append(j, crea('p', '', `${f.pie ? `${f.pie}<br>` : ''}<small>${f.donde}</small>`));
            abrir(
                'lectura', [g, boton('Volver', () => api.cuaderno('fotos', d), 'volver')],
                {atras: () => api.cuaderno('fotos', d)});
          };
          c.append(b);
        }
      }
      if (pest === 'papeles') {
        if (!d.docs.length) {
          c.append(crea('p', 'nada', 'Aún no has leído nada.'));
        }
        for (const k of d.docs) {
          c.append(boton(
              DOCUMENTOS[k].titulo, () => api.documento(k, () => api.cuaderno('papeles', d)), '',
              `<small>${DOCUMENTOS[k].donde}</small>`));
        }
      }
      if (pest === 'mapa') {
        const planos = d.mapa();
        // with the basement known there are three plans and a free corner: the goal goes there instead of below the edge of the page
        (planos.children.length === 3 ? planos : c).append(crea('p', 'meta', d.objetivo ? `<small>Ahora</small>${d.objetivo}` : ''));
        c.prepend(planos);
      }
      abrir(
          `libreta`, [barra, c, boton('Cerrar', d.cerrar, 'volver')],
          {atras: d.cerrar, foco: ['cosas', 'fotos', 'papeles', 'mapa'].indexOf(pest)});
      e.pest = pest;
    },
    baul(d) {
      const pinta = () => {
        const col = (t, xs, f, tope) => {
          const k = crea('div', 'col', `<h3>${t}</h3>`);
          const g = crea('div', 'rejilla');
          for (let i = 0; i < Math.max(tope, xs.length); i++) {
            const x = xs[i], b = crea('button', `hueco${x ? '' : ' vacio'}`);
            if (x) {
              b.append(d.icono(x.cosa));
              if (x.n > 1) {
                b.append(crea('b', '', String(x.n)));
              }
              b.title = COSAS[x.cosa].nombre;
              b.onclick = () => {
                suena('clic');
                f(i);
                pinta();
              };
            } else {
              b.disabled = true;
            }
            g.append(b);
          }
          k.append(g);
          return k;
        };
        const w = crea('div', 'baul');
        w.append(col('Llevas', d.cosas, d.meter, HUECOS), col('Baúl', d.baul, d.sacar, 12));
        abrir(
            'libreta',
            [
              crea('h2', '', 'Baúl'), crea('p', 'nada', 'Lo que dejes aquí también estará en el otro baúl.'), w,
              boton('Cerrar', d.cerrar, 'volver')
            ],
            {atras: d.cerrar});
      };
      pinta();
    },
  });
  return api;
}

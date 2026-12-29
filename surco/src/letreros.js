// Words that live in the level, like the number of the attempt. They stand behind the track and pass by.
import * as THREE from 'three';

const LISTO = document.fonts?.load
  ? Promise.all([document.fonts.load('800 40px Surco'), document.fonts.load('500 40px Surco')]).catch((e) => {
      console.warn('La tipografía no cargó:', e.message);
    })
  : Promise.resolve();
export function crearLetreros(escena) {
  const g = new THREE.Group();
  escena.add(g);
  const vivos = [],
    q = new THREE.Vector3();
  let ver = 1;
  function hacer(partes, alto) {
    const L = document.createElement('canvas'),
      c = L.getContext('2d'),
      T = 96,
      O = 60, // room for the halo to fade out before the edge of the canvas
      fu = '800 96px Surco, sans-serif',
      mide = (p) => {
        c.font = fu;
        const w = c.measureText(p.t).width;
        return p.tecla ? Math.max(w + 70, 150) : w;
      };
    const W = partes.reduce((s, p) => s + mide(p) + 34, 2 * O);
    L.width = Math.ceil(W);
    L.height = 170 + 2 * O;
    // opaque black first: on a transparent canvas a faint blue is stored as full blue with low alpha, and the halo gets a hard edge
    c.fillStyle = '#000';
    c.fillRect(0, 0, L.width, L.height);
    c.font = fu;
    c.textBaseline = 'middle';
    let x = O;
    // blue carries a dark halo behind the words, so they read on any background; red carries the words
    {
      let q = O;
      c.shadowColor = '#00f';
      c.shadowBlur = 54;
      c.fillStyle = '#00f';
      for (const p of partes) {
        const w = mide(p);
        for (let k = 0; k < 2; k++) {
          if (p.tecla) {
            c.beginPath();
            c.roundRect(q, O + 18, w, 134, 26);
            c.fill();
          } else {
            c.fillText(p.t, q, O + 86);
          }
        }
        q += w + 34;
      }
      c.shadowBlur = 0;
      c.shadowColor = 'transparent';
    }
    for (const p of partes) {
      const w = mide(p);
      if (p.tecla) {
        c.fillStyle = '#fff';
        c.beginPath();
        c.roundRect(x, O + 18, w, 134, 26);
        c.fill();
        c.fillStyle = '#00f';
        c.beginPath();
        c.roundRect(x + 7, O + 25, w - 14, 108, 20);
        c.fill();
        c.fillStyle = '#fff';
        c.font = `800 ${T * 0.78}px Surco, sans-serif`;
        c.textAlign = 'center';
        c.fillText(p.t, x + w / 2, O + 80);
        c.textAlign = 'left';
        c.font = fu;
      } else {
        c.fillStyle = '#fff';
        c.fillText(p.t, x, O + 86);
      }
      x += w + 34;
    }
    const t = new THREE.CanvasTexture(L);
    t.anisotropy = 8;
    t.colorSpace = THREE.NoColorSpace;
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry((alto * L.width) / 170, (alto * L.height) / 170),
      new THREE.ShaderMaterial({
        uniforms: { t: { value: t }, a: { value: 0 }, c: { value: new THREE.Color(1, 1, 1) } },
        transparent: true,
        depthWrite: false,
        vertexShader:
          'varying vec2 q; void main() { q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `
            varying vec2 q;
            uniform sampler2D t;
            uniform float a;
            uniform vec3 c;
            void main() {
              vec4 k = texture2D(t, q);
              float s = k.r, h = k.b * 0.6, f = max(s, h);
              gl_FragColor = vec4(c * s / max(f, 0.001), f * a);
            }
          `,
      }),
    );
    m.renderOrder = 4;
    m.layers.enable(1);
    return m;
  }
  const api = {
    listo: LISTO,
    vivos,
    limpiar() {
      for (const v of vivos.splice(0)) {
        g.remove(v.m);
        v.m.geometry.dispose();
        v.m.material.uniforms.t.value.dispose();
        v.m.material.dispose();
      }
    },
    pon(partes, x, y, { alto = 1, z = -1.4, fuerza = 0.9 } = {}) {
      const m = hacer(typeof partes === 'string' ? [{ t: partes }] : partes, alto);
      m.position.set(x, y, z);
      g.add(m);
      const v = { m, x, w: m.geometry.parameters.width, fuerza };
      vivos.push(v);
      return v;
    },
    mover(camara, seVen = true) {
      // they fade in when the twist hands over the level, and leave when a menu covers them
      ver += ((seVen ? 1 : 0) - ver) * 0.14;
      g.visible = ver > 0.01;
      for (const v of vivos) {
        // only whole words: they appear when they are completely inside the picture, and are gone before its edge cuts them
        const y = v.m.position.y,
          a = q.set(v.x - v.w * 0.4, y, v.m.position.z).project(camara).x,
          b = q.set(v.x + v.w * 0.4, y, v.m.position.z).project(camara).x,
          s = Math.min(1, Math.max(0, Math.min(a + 1, 1 - b) / 0.14));
        v.m.material.uniforms.a.value = ver * v.fuerza * s * s * (3 - 2 * s);
        v.m.visible = s > 0;
      }
    },
  };
  return api;
}

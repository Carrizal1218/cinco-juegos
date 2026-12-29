// Light that is born from the objects: each one paints a soft stain on a small side view of the level, and every
// surface looks itself up there. Hundreds of lamps cost the same as one texture.
import * as THREE from 'three';
import { U } from './materia.js';

const MAX = 420;
export function crearLuz() {
  const t = new THREE.WebGLRenderTarget(192, 112, {
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
    }),
    g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage),
    c = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('aSitio', a);
  g.setAttribute('aColor', c);
  g.instanceCount = 0;
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: {},
      depthTest: false,
      depthWrite: false,
      transparent: true,
      blending: THREE.AdditiveBlending,
      vertexShader: `
          attribute vec4 aSitio;
          attribute vec3 aColor;
          varying vec2 q;
          varying vec3 k;
          void main() {
            q = position.xy;
            k = aColor;
            gl_Position = projectionMatrix * viewMatrix * vec4(aSitio.xy + position.xy * aSitio.zw, 0.0, 1.0);
          }
        `,
      fragmentShader: `
          varying vec2 q;
          varying vec3 k;
          void main() {
            float d = dot(q, q);
            if (d > 1.0) { discard; }
            float f = 1.0 - d;
            gl_FragColor = vec4(k * f * f * (0.35 + 0.65 * f), 1.0);
          }
        `,
    }),
  );
  m.frustumCulled = false;
  const e = new THREE.Scene();
  e.add(m);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -5, 5);
  let n = 0;
  U.uLuzT.value = t.texture;
  return {
    empezar(x0, x1, y0, y1) {
      n = 0;
      cam.left = x0;
      cam.right = x1;
      cam.bottom = y0;
      cam.top = y1;
      cam.updateProjectionMatrix();
      U.uLuzC.value.set(x0, y0, 1 / (x1 - x0), 1 / (y1 - y0));
    },
    // color already multiplied by its strength; `rx`, `ry`: reach
    pon(x, y, rx, ry, r_, g_, b_) {
      if (n >= MAX) {
        return;
      }
      a.setXYZW(n, x, y, rx, ry);
      c.setXYZ(n++, r_, g_, b_);
    },
    pintar(r) {
      g.instanceCount = n;
      a.clearUpdateRanges();
      a.addUpdateRange(0, n * 4);
      a.needsUpdate = true;
      c.clearUpdateRanges();
      c.addUpdateRange(0, n * 3);
      c.needsUpdate = true;
      const antes = r.shadowMap.needsUpdate;
      r.shadowMap.needsUpdate = false;
      r.setRenderTarget(t);
      r.setClearColor(0, 1);
      r.clear();
      r.render(e, cam);
      r.shadowMap.needsUpdate = antes;
    },
  };
}

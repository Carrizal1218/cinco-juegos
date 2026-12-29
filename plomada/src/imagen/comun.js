// The one list of uniforms every shader reads. Changing a value here changes it everywhere.
import * as THREE from 'three';
export const crearComun = () => {
  const v = (value) => ({ value }), V3 = () => new THREE.Vector3(), M4 = () => new THREE.Matrix4();
  return {
    uCam: v(V3()), uSolDir: v(new THREE.Vector3(0, 1, 0)), uSolCol: v(V3()), uFuegoCol: v(new THREE.Vector3(3.15, 1.62, 0.66)), uEscGI: v(1.9), uPiso: v(new THREE.Vector3(0.0016, 0.0018, 0.0022)), uCuadro: v(0), uNoche: v(0), uLuzA: v(null), uLuzD: v(null), uLuzDim: v(new THREE.Vector3(208, 96, 208)),
    uSom0: v(null), uSom1: v(null), uSom2: v(null), uSomM: v([M4(), M4(), M4()]), uSomT: v(V3()), uFuegos: v(Array.from({ length: 6 }, () => new THREE.Vector4())), uDestello: v(new THREE.Vector4()), uFarol: v(new THREE.Vector4()), uMojado: v(0), uTiempo: v(0), uViento: v(new THREE.Vector3(1, 0.4, 0.3)), uRuido: v(null),
    uVPant: v(M4()), uVP: v(M4()), uInvVP: v(M4()), uJit: v(new THREE.Vector2()), uTabla: v(null), uColor: v(null), uNormal: v(null), uGrieta: v(null), uHojas: v(null), uHojasN: v(null), uPico: v(new THREE.Vector4()), uPlomada: v(0), uMarca: v(new THREE.Vector4()), uObjA: v(V3()), uObjB: v(new THREE.Vector4()), uPoses: v(null), uPosesA: v(null),
    uPie: v(V3()), uLut: v(null), uLluvia: v(0), tFondo: v(null), tFondoProf: v(null), uProyM: v(M4()),
  };
};

// A number that identifies a file by its content: same file, same song, same level, on any machine.
export function huellaDe(bytes) {
  let h = 2166136261 >>> 0;
  const v = new Uint8Array(bytes),
    paso = Math.max(1, Math.floor(v.length / 200000));
  for (let i = 0; i < v.length; i += paso) {
    h = Math.imul(h ^ v[i], 16777619) >>> 0;
  }
  return Math.imul(h ^ v.length, 16777619) >>> 0;
}

import * as THREE from "three";

/* An analytic photographic studio, baked to linear equirectangular maps.
   No downloaded HDRIs: every strip light is generated in this file. */
const LIGHTS = [
  { color: "#fff4df", power: 19, w: 18, h: 4.5, pos: [0, 15, -3], up: [0, 0, 1], edge: .35 },
  { color: "#ffebd2", power: 22, w: 4.2, h: 19, pos: [-13, 4, 8], edge: .32 },
  { color: "#d6efff", power: 19, w: 4.8, h: 21, pos: [15, 5, 5], edge: .28 },
  { color: "#ffce9f", power: 11, w: 4.6, h: 13, pos: [9, 3, -14], edge: .45 },
  { color: "#a2d6ee", power: 8, w: 3.3, h: 13, pos: [-9, 4, -13], edge: .45 },
  { color: "#ffdfb0", power: 9, w: 12, h: 1.4, pos: [0, 2, 12], edge: .3 },
  { color: "#ffffff", power: 40, w: 2.2, h: 2.2, pos: [6, 8, 10], edge: .6 },
  { color: "#ffffff", power: 28, w: 1.2, h: 4.0, pos: [-7, 7, 12], edge: .45 },
  { color: "#e7f7ff", power: 18, w: 1, h: 1, pos: [11, 1, 6], edge: .5 },
  { color: "#ffc389", power: 12, w: 1.2, h: 1.2, pos: [-6, -1, 9], edge: .5 },
  { color: "#ffdfa8", power: 16, w: 1.4, h: 1.4, pos: [0, 11, 5], edge: .55 },
  { color: "#a4e2d4", power: 7, w: 8, h: .7, pos: [3, 2, -10], edge: .35 },
];
const UP = new THREE.Vector3(0, 1, 0);
const prepared = LIGHTS.map(light => {
  const color = new THREE.Color(light.color);
  const center = new THREE.Vector3().fromArray(light.pos).normalize();
  const hint = light.up ? new THREE.Vector3().fromArray(light.up) : UP;
  const right = new THREE.Vector3().crossVectors(hint, center).normalize();
  const up = new THREE.Vector3().crossVectors(center, right).normalize();
  // Radiance is scaled to a physical-looking studio range (softboxes ~1–2, ambient <<1).
  const gain = .10;
  return { c: [color.r * light.power * gain, color.g * light.power * gain, color.b * light.power * gain], center, right, up, hw: light.w * .5, hh: light.h * .5, edge: light.edge };
});
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function radiance(d) {
  const up = d.y * .5 + .5;
  let r = .052 + .205 * smooth(.05, .62, up);
  let g = .064 + .235 * smooth(.05, .62, up);
  let b = .073 + .27 * smooth(.05, .62, up);
  const horizon = Math.exp(-Math.abs(d.y - .02) * 14);
  r += .15 * horizon * .44; g += .095 * horizon * .44; b += .055 * horizon * .44;
  for (const l of prepared) {
    const facing = d.dot(l.center);
    if (facing <= .01) continue;
    const x = Math.abs(d.dot(l.right) / facing) / l.hw;
    const y = Math.abs(d.dot(l.up) / facing) / l.hh;
    if (x >= 1 || y >= 1) continue;
    const ex = 1 - smooth(1 - l.edge, 1, x);
    const ey = 1 - smooth(1 - l.edge, 1, y);
    const k = ex * ey;
    r += l.c[0] * k; g += l.c[1] * k; b += l.c[2] * k;
  }
  return [r, g, b];
}
function equirect(width, height) {
  const data = new Float32Array(width * height * 4);
  let i = 0;
  for (let y = 0; y < height; y++) {
    const theta = ((y + .5) / height - .5) * Math.PI;
    const ct = Math.cos(theta); const sy = Math.sin(theta);
    for (let x = 0; x < width; x++) {
      const phi = ((x + .5) / width - .5) * Math.PI * 2;
      const rgb = radiance(new THREE.Vector3(ct * Math.cos(phi), sy, ct * Math.sin(phi)));
      data[i++] = rgb[0]; data[i++] = rgb[1]; data[i++] = rgb[2]; data[i++] = 1;
    }
  }
  const map = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.FloatType);
  map.minFilter = map.magFilter = THREE.LinearFilter;
  map.wrapS = THREE.RepeatWrapping; map.wrapT = THREE.ClampToEdgeWrapping;
  map.generateMipmaps = false; map.colorSpace = THREE.LinearSRGBColorSpace; map.needsUpdate = true;
  return map;
}
export function createStudio() {
  return { sharp: equirect(1024, 512), soft: equirect(256, 128) };
}
export function disposeStudio(studio) { studio.sharp.dispose(); studio.soft.dispose(); }
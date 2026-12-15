import * as THREE from "three";
import { V, TAU, mesh, torus, seededRandom } from "./geometry.js";

export function buildDisplay(baseMaterial, trimMaterial) {
  const display = new THREE.Group(); display.name = "Obsidian display plinth";
  // Turned stone plinth with two bevelled steps.
  const profile = [[0,-.118],[1.49,-.118],[1.56,-.104],[1.60,-.076],[1.60,-.037],[1.575,-.012],[1.552,-.001],[1.508,.013],[1.48,.013],[1.47,.002],[0,.002]];
  const g = new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(p[0], p[1])), 160);
  const plinth = mesh(g, baseMaterial, display); plinth.receiveShadow = true;
  torus(display, [0, -.048, 0], 1.603, .006, trimMaterial, { rotX: Math.PI / 2, seg: 160, tubeSeg: 8 });
  torus(display, [0, .012, 0], 1.475, .005, trimMaterial, { rotX: Math.PI / 2, seg: 160, tubeSeg: 8 });
  torus(display, [0, .011, 0], 1.265, .0022, baseMaterial, { rotX: Math.PI / 2, seg: 160, tubeSeg: 6 });
  // Fine engraved ticks inlaid on the top surface.
  const ticks = new THREE.InstancedMesh(new THREE.BoxGeometry(.0016, .0012, .034), trimMaterial, 120);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 120; i++) {
    const a = (i / 120) * TAU; const r = i % 5 === 0 ? 1.499 : 1.503;
    dummy.position.set(Math.sin(a) * r, .0138, Math.cos(a) * r); dummy.rotation.set(0, a, 0);
    dummy.scale.set(1, 1, i % 5 === 0 ? 1.6 : .85); dummy.updateMatrix(); ticks.setMatrixAt(i, dummy.matrix);
  }
  display.add(ticks);
  // A tiny engraved plaque curves around the front of the base.
  const c = document.createElement("canvas"); c.width = 1024; c.height = 128; const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, c.width, c.height); ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = "#e5c28c"; ctx.font = "500 27px Georgia, serif";
  ctx.fillText("G I L D E D   V E L O C I T Y     ·     T H E   G I L D E D   P E D A L     ·     N° 01", 512, 66);
  const texture = new THREE.CanvasTexture(c); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4;
  const plaqueMat = new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false, opacity: .88 });
  const plaque = mesh(new THREE.PlaneGeometry(.94, .118), plaqueMat, display); plaque.position.set(0, -.057, 1.593); plaque.rotation.x = -.105;
  return { group: display, materials: [baseMaterial, trimMaterial, plaqueMat] };
}

export function buildStarfield() {
  const count = 175; const rng = seededRandom(2841); const positions = new Float32Array(count * 3); const attrs = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const angle = rng() * TAU; const radius = .95 + Math.pow(rng(), .73) * 3.4; const y = -.08 + Math.pow(rng(), 1.3) * 3.4;
    positions[i * 3] = Math.cos(angle) * radius; positions[i * 3 + 1] = y; positions[i * 3 + 2] = Math.sin(angle) * radius;
    attrs[i * 3] = .55 + rng() * 1.15; attrs[i * 3 + 1] = rng() * TAU; attrs[i * 3 + 2] = .28 + rng() * .72;
  }
  const geometry = new THREE.BufferGeometry(); geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3)); geometry.setAttribute("aDust", new THREE.BufferAttribute(attrs, 3));
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uPixelRatio: { value: 1 }, uFlare: { value: 0 }, uTint: { value: new THREE.Color("#ffd8a1") } },
    vertexShader: [
      "attribute vec3 aDust;",
      "uniform float uTime; uniform float uPixelRatio; uniform float uFlare;",
      "varying float vTwinkle; varying float vSize;",
      "void main() {",
      "  vec3 p = position;",
      "  float drift = uTime * (.025 + aDust.x * .038);",
      "  float a = drift + aDust.y;",
      "  float c = cos(a), s = sin(a);",
      "  p.xz = mat2(c, -s, s, c) * p.xz;",
      "  p.y += sin(uTime * .43 + aDust.y) * .055;",
      "  vec4 mv = modelViewMatrix * vec4(p, 1.0);",
      "  gl_Position = projectionMatrix * mv;",
      "  vTwinkle = .26 + .74 * pow(.5 + .5 * sin(uTime * (1.1 + aDust.x * 1.4) + aDust.y * 5.0 + uFlare * 4.0), 2.2);",
      "  vSize = aDust.x;",
      "  gl_PointSize = aDust.z * (12.0 + aDust.x * 20.0) * (1.0 + uFlare * .85) * uPixelRatio * (4.5 / max(1.2, -mv.z));",
      "}"
    ].join("\n"),
    fragmentShader: [
      "precision highp float; uniform vec3 uTint; uniform float uFlare; varying float vTwinkle; varying float vSize;",
      "void main() {",
      "  vec2 p = gl_PointCoord * 2.0 - 1.0;",
      "  float r = length(p);",
      "  float core = smoothstep(.19, 0.0, r);",
      "  float cross = max(0.0, 1.0 - abs(p.x) * 15.0) * max(0.0, 1.0 - abs(p.y)) + max(0.0, 1.0 - abs(p.y) * 15.0) * max(0.0, 1.0 - abs(p.x));",
      "  float halo = smoothstep(.95, 0.0, r) * .09;",
      "  float a = (core * .85 + cross * .74 + halo) * vTwinkle;",
      "  if (a < .002) discard;",
      "  vec3 col = mix(uTint, vec3(.85, .95, 1.0), smoothstep(.65, 1.0, vSize) * .35);",
      "  gl_FragColor = vec4(col * a * (1.0 + uFlare * 1.35), a);",
      "}"
    ].join("\n")
  });
  const points = new THREE.Points(geometry, material); points.frustumCulled = false; points.name = "Floating light dust";
  return { points, material, geometry };
}
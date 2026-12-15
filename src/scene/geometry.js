import * as THREE from "three";
export const TAU = Math.PI * 2;
export const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
export const clamp01 = t => Math.min(1, Math.max(0, t));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothProfile = (u, power = .7) => Math.pow(Math.max(0, Math.sin(Math.PI * clamp01(u))), power);

export function mesh(geometry, material, parent) {
  const m = new THREE.Mesh(geometry, material);
  if (parent) parent.add(m);
  return m;
}

export function ellipsoid(parent, center, radii, material, opts = {}) {
  const g = new THREE.SphereGeometry(1, opts.seg ?? 32, opts.seg ? Math.max(12, Math.round(opts.seg * .7)) : 22);
  g.scale(radii[0], radii[1], radii[2]);
  if (opts.rotX) g.rotateX(opts.rotX); if (opts.rotY) g.rotateY(opts.rotY); if (opts.rotZ) g.rotateZ(opts.rotZ);
  g.translate(center[0], center[1], center[2]);
  return mesh(g, material, parent);
}

export function cylinder(parent, a, b, r, material, radial = 20, r2 = r) {
  const A = Array.isArray(a) ? V(...a) : a; const B = Array.isArray(b) ? V(...b) : b;
  const dir = B.clone().sub(A); const len = dir.length();
  const g = new THREE.CylinderGeometry(r2, r, len, radial, 1, false);
  const m = mesh(g, material, parent);
  m.position.copy(A).addScaledVector(dir, .5);
  m.quaternion.setFromUnitVectors(V(0, 1, 0), dir.normalize());
  return m;
}

export function tube(parent, points, r, material, opts = {}) {
  const curve = points.length === 2 ? new THREE.LineCurve3(points[0], points[1]) : new THREE.CatmullRomCurve3(points, false, "centripetal", .5);
  const g = new THREE.TubeGeometry(curve, opts.steps ?? Math.max(12, points.length * 8), r, opts.radial ?? 10, false);
  return mesh(g, material, parent);
}

export function torus(parent, center, R, r, material, opts = {}) {
  const g = new THREE.TorusGeometry(R, r, opts.tubeSeg ?? 12, opts.seg ?? 72);
  if (opts.rotX) g.rotateX(opts.rotX); if (opts.rotY) g.rotateY(opts.rotY); if (opts.rotZ) g.rotateZ(opts.rotZ);
  g.translate(center[0], center[1], center[2]);
  return mesh(g, material, parent);
}

/** Elliptical loft along a spline. Width lies along cross(hint,tangent); thickness along tangent×width. */
export function sweepGeometry(points, opts = {}) {
  const curve = points.length === 2 ? new THREE.LineCurve3(points[0], points[1]) : new THREE.CatmullRomCurve3(points, false, "centripetal", .5);
  const steps = opts.steps ?? 40; const radial = opts.radial ?? 16;
  const sample = (spec, fallback) => {
    if (typeof spec === "function") return spec;
    if (typeof spec === "number") return () => spec;
    if (spec && spec.samples) { const arr = spec.samples; return t => { const x = clamp01(t) * (arr.length - 1); const i = Math.min(arr.length - 2, Math.floor(x)); const f = x - i; const p0 = arr[Math.max(0, i - 1)], p1 = arr[i], p2 = arr[i + 1], p3 = arr[Math.min(arr.length - 1, i + 2)]; return .5 * ((2 * p1) + (-p0 + p2) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (-p0 + 3 * p1 - 3 * p2 + p3) * f * f * f); }; }
    return () => fallback;
  };
  const rx = sample(opts.rx ?? opts.radius, .05); const ry = sample(opts.ry ?? opts.radius, .05);
  const hint = opts.hint ? V(...opts.hint).normalize() : V(0, 0, 1);
  const pos = []; const uv = []; const idx = [];
  const useArc = opts.arcLength !== false;
  const getPoint = t => useArc ? curve.getPointAt(clamp01(t)) : curve.getPoint(clamp01(t));
  const getTangent = t => useArc ? curve.getTangentAt(clamp01(t)) : curve.getTangent(clamp01(t));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps; const p = getPoint(t); const T = getTangent(t).normalize();
    let W = new THREE.Vector3().crossVectors(hint, T);
    if (W.lengthSq() < 1e-6) W.crossVectors(V(1, 0, 0), T);
    W.normalize(); const F = new THREE.Vector3().crossVectors(T, W).normalize();
    const a = Math.max(.0004, rx(t)); const b = Math.max(.0004, ry(t));
    for (let j = 0; j < radial; j++) {
      const theta = j / radial * TAU; const c = Math.cos(theta) * a; const s = Math.sin(theta) * b;
      pos.push(p.x + W.x * c + F.x * s, p.y + W.y * c + F.y * s, p.z + W.z * c + F.z * s);
      uv.push(j / radial, t);
    }
  }
  for (let i = 0; i < steps; i++) {
    for (let j = 0; j < radial; j++) {
      const j2 = (j + 1) % radial; const a = i * radial + j; const b = (i + 1) * radial + j; const c = i * radial + j2; const d = (i + 1) * radial + j2;
      idx.push(a, c, b, b, c, d);
    }
  }
  const start = pos.length / 3; const p0 = getPoint(0), p1 = getPoint(1); pos.push(p0.x, p0.y, p0.z); uv.push(.5, 0);
  const end = pos.length / 3; pos.push(p1.x, p1.y, p1.z); uv.push(.5, 1);
  for (let j = 0; j < radial; j++) { const j2 = (j + 1) % radial; idx.push(start, j2, j); idx.push(end, steps * radial + j, steps * radial + j2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

export function loftSections(sections, opts = {}) {
  const points = sections.map(s => V(s.x, s.y, s.z || 0));
  return sweepGeometry(points, { arcLength: false, steps: opts.steps ?? Math.max(32, sections.length * 5), radial: opts.radial ?? 28, hint: opts.hint ?? [0, 1, 0], rx: { samples: sections.map(s => s.rz ?? s.rx ?? .1) }, ry: { samples: sections.map(s => s.ry ?? .1) } });
}

/** A single polished crystal rod: low sides, short bevels, flat normals. */
export function facetedRodGeometry(a, b, r, sides = 8, opts = {}) {
  const dir = b.clone().sub(a); const len = dir.length();
  const bevel = opts.bevel ?? .12;
  const pts = [[0, .68], [bevel, 1], [1 - bevel, 1], [1, .68]];
  const pos = []; const rings = [];
  for (const [t, rad] of pts) {
    const ring = [];
    for (let j = 0; j < sides; j++) { const a2 = j / sides * TAU + Math.PI / sides; ring.push(V(Math.cos(a2) * r * rad, (t - .5) * len, Math.sin(a2) * r * rad)); }
    rings.push(ring);
  }
  const pushTri = (p, q, s) => { pos.push(p.x, p.y, p.z, q.x, q.y, q.z, s.x, s.y, s.z); };
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < sides; j++) {
    const j2 = (j + 1) % sides; const a0 = rings[i][j], b0 = rings[i + 1][j], c0 = rings[i][j2], d0 = rings[i + 1][j2];
    pushTri(a0, b0, c0); pushTri(c0, b0, d0);
  }
  for (let j = 0; j < sides; j++) { const j2 = (j + 1) % sides; const c = V(0, -len / 2, 0), d = V(0, len / 2, 0); pushTri(c, rings[0][j2], rings[0][j]); pushTri(d, rings[rings.length - 1][j], rings[rings.length - 1][j2]); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  const m = mesh(g, null);
  m.position.copy(a).addScaledVector(dir, .5); m.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().normalize());
  return m;
}

/** A tapered, curved feather with a raised rachis on its outward face. */
export function feather(parent, points, opts = {}) {
  const { width = .11, thick = .035, material, veinMaterial, steps = 30, radial = 12, face = 1, vein = true } = opts;
  const group = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3(points, false, "centripetal", .5);
  const profile = u => { const s = Math.sin(Math.PI * clamp01(u)); return Math.pow(Math.max(0, s), .68) * (.89 + .11 * s); };
  const rx = u => Math.max(.0012, width * profile(u));
  const ry = u => Math.max(.001, thick * (.28 + .72 * profile(u)));
  const g = sweepGeometry(points, { steps, radial, rx, ry, hint: [0, 0, 1] });
  const blade = mesh(g, material, group);
  if (vein && veinMaterial) {
    const hint = V(0, 0, 1); const pts = [];
    for (let i = 0; i <= 9; i++) {
      const t = lerp(.045, .93, i / 9); const p = curve.getPointAt(t); const T = curve.getTangentAt(t).normalize();
      let W = new THREE.Vector3().crossVectors(hint, T); if (W.lengthSq() < 1e-6) W.crossVectors(V(1, 0, 0), T); W.normalize();
      const F = new THREE.Vector3().crossVectors(T, W).normalize();
      pts.push(p.addScaledVector(F, face * ry(t) * .90));
    }
    const veinCurve = new THREE.CatmullRomCurve3(pts, false, "centripetal", .5);
    const vg = new THREE.TubeGeometry(veinCurve, 22, .008, 6, false);
    // Radius tapers toward the tip using per-ring scaling around each ring centre.
    const p = vg.attributes.position; const rings = 23; const radialV = 7;
    for (let i = 0; i < rings; i++) { const center = veinCurve.getPointAt(i / (rings - 1)); const scale = .28 + .72 * Math.pow(Math.sin(Math.PI * (i / (rings - 1))), .58);
      for (let j = 0; j < radialV; j++) { const k = i * radialV + j; p.setXYZ(k, center.x + (p.getX(k) - center.x) * scale, center.y + (p.getY(k) - center.y) * scale, center.z + (p.getZ(k) - center.z) * scale); }
    }
    vg.computeVertexNormals(); mesh(vg, veinMaterial, group);
  }
  group.add(blade); if (parent) parent.add(group); return group;
}

export function gearGeometry(teeth, rootR, tipR, thickness, boreR = .03, holes = []) {
  const shape = new THREE.Shape(); const steps = teeth * 4;
  for (let i = 0; i < steps; i++) {
    const a = i / steps * TAU; const phase = i % 4; const r = phase < 2 ? tipR : rootR; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
  }
  shape.closePath();
  const bore = new THREE.Path(); bore.absarc(0, 0, boreR, 0, TAU, true); shape.holes.push(bore);
  for (const h of holes) { const hole = new THREE.Path(); hole.absarc(h.x, h.y, h.r, 0, TAU, true); shape.holes.push(hole); }
  const g = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: true, bevelThickness: .004, bevelSize: .0035, bevelSegments: 2, curveSegments: 8, steps: 1 });
  g.translate(0, 0, -thickness / 2); g.computeVertexNormals(); return g;
}

/** A transparent, crystalline assembly with a handful of seeded sparkle points. */
export function seededRandom(seed = 1) { let s = seed >>> 0; return () => { s += 0x6D2B79F5; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
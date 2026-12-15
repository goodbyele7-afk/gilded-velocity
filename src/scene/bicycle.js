import * as THREE from "three";
import { V, TAU, mesh, ellipsoid, cylinder, tube, torus, lerp, sweepGeometry, loftSections, facetedRodGeometry, gearGeometry } from "./geometry.js";

export function buildBicycle(m) {
  const bike = new THREE.Group(); bike.name = "Diamond bicycle";
  const wheels = [];
  const WHEEL_R = .491;
  const rear = V(-.72, WHEEL_R, 0); const front = V(.775, WHEEL_R, 0);
  const bb = V(-.10, .435, 0); const seatTop = V(-.255, 1.045, 0); const seatCluster = V(-.235, 1.00, 0);
  const headTop = V(.475, 1.045, 0); const headBottom = V(.556, .842, 0); const crown = V(.560, .842, 0);

  function facetedRing(parent, R, tubeR, material, segments = 42, sides = 6) {
    const g = new THREE.TorusGeometry(R, tubeR, sides, segments);
    const f = g.toNonIndexed(); f.computeVertexNormals(); g.dispose();
    return mesh(f, material, parent);
  }
  function jewel(parent, p, size, material) {
    const g = new THREE.OctahedronGeometry(size, 0); g.scale(.82, 1.12, .78);
    const j = mesh(g, material, parent); j.position.copy(p); return j;
  }

  function makeWheel(center, isRear) {
    const wheel = new THREE.Group(); wheel.position.copy(center); bike.add(wheel);
    torus(wheel, [0, 0, 0], .451, .039, m.rubber, { tubeSeg: 18, seg: 110 });
    torus(wheel, [0, 0, 0], .482, .0045, m.dark, { tubeSeg: 6, seg: 110 });
    torus(wheel, [0, 0, .029], .458, .004, m.champagne, { tubeSeg: 6, seg: 100 });
    torus(wheel, [0, 0, -.029], .458, .004, m.champagne, { tubeSeg: 6, seg: 100 });
    // The jewel-cut rim: broad shoulders, six flat cut faces, polished inner lip.
    facetedRing(wheel, .405, .033, m.diamond, 42, 6);
    torus(wheel, [0, 0, .022], .373, .006, m.champagne, { tubeSeg: 8, seg: 90 });
    torus(wheel, [0, 0, -.022], .373, .006, m.champagne, { tubeSeg: 8, seg: 90 });
    facetedRing(wheel, .359, .009, m.gold, 42, 4);
    // 14 bladed crystal spokes with crossed lacing and polished brass nipples.
    const spokes = 14;
    for (let i = 0; i < spokes; i++) {
      const a = i / spokes * TAU; const side = i % 2 === 0 ? 1 : -1;
      const start = V(Math.cos(a + side * .31) * .038, Math.sin(a + side * .31) * .038, side * .039);
      const end = V(Math.cos(a) * .366, Math.sin(a) * .366, side * .009);
      const rod = facetedRodGeometry(start, end, .0068, 4, { bevel: .1 }); wheel.add(rod); rod.material = m.diamond;
      const tipDir = end.clone().sub(start).normalize();
      cylinder(wheel, end.clone().addScaledVector(tipDir, -.012), end.clone().addScaledVector(tipDir, .022), .009, m.gold, 8);
    }
    // Flanges and machined hub barrel.
    cylinder(wheel, [0, 0, -.058], [0, 0, .058], .029, m.champagne, 24);
    cylinder(wheel, [0, 0, -.055], [0, 0, -.036], .046, m.gold, 28);
    cylinder(wheel, [0, 0, .036], [0, 0, .055], .046, m.gold, 28);
    torus(wheel, [0, 0, .058], .026, .006, m.rose, { tubeSeg: 8, seg: 28 });
    cylinder(wheel, [0, 0, .06], [0, 0, .073], .023, m.gold, 24);
    torus(wheel, [0, 0, -.060], .026, .006, m.rose, { tubeSeg: 8, seg: 28 });
    // A small valve stem gives the wheel a readable, real-world orientation.
    cylinder(wheel, [Math.cos(.9) * .352, Math.sin(.9) * .352, 0], [Math.cos(.9) * .32, Math.sin(.9) * .32, 0], .007, m.gold, 10);
    wheels.push(wheel);
    return wheel;
  }
  makeWheel(rear, true); makeWheel(front, false);

  /* THE DIAMOND FRAME: three faceted crystal spars and slender rear triangles. */
  const main = new THREE.Group(); main.name = "Faceted crystal frame"; bike.add(main);
  function spar(a, b, r, sides = 6, material = m.diamond, bevel = .12) { const s = facetedRodGeometry(a, b, r, sides, { bevel }); s.material = material; main.add(s); return s; }
  // Top, down and seat tubes — oversized like a piece of cut jewellery.
  spar(V(-.235, .998, 0), V(.458, 1.027, 0), .047, 6);
  spar(V(-.085, .445, 0), V(.545, .866, 0), .053, 6);
  spar(V(-.118, .461, 0), V(-.251, 1.012, 0), .041, 6);
  // Head tube is a shorter, thicker hexagonal prism.
  spar(V(.493, 1.028, 0), V(.549, .858, 0), .059, 6, m.diamond, .075);
  // Twin thin chain stays, twin faceted seat stays.
  for (const side of [-1, 1]) {
    spar(V(-.105, .438, side * .053), V(-.72, .491, side * .069), .019, 6, m.champagne, .17);
    spar(V(-.238, .989, side * .031), V(-.72, .497, side * .065), .014, 6, m.diamond, .16);
    // Slim bridge stays with a warm gold fill.
    const t = .62;
    const sa = V(-.238, .989, side * .031).lerp(V(-.72, .497, side * .065), t);
    cylinder(main, sa.clone().setZ(side * .062), V(-.426, .707, side * .064), .011, m.gold, 12);
  }
  // Dropouts: sculpted gold plates with jewel hubs.
  for (const side of [-1, 1]) {
    ellipsoid(main, [rear.x, rear.y, side * .074], [.049, .052, .012], m.gold, { seg: 22 });
    ellipsoid(main, [front.x, front.y, side * .057], [.037, .046, .012], m.champagne, { seg: 20 });
  }
  // Bottom bracket and frame junctions.
  cylinder(main, [bb.x, bb.y, -.086], [bb.x, bb.y, .086], .062, m.gold, 32);
  torus(main, [bb.x, bb.y, .084], .044, .008, m.rose, { tubeSeg: 10, seg: 32 });
  ellipsoid(main, [seatCluster.x, seatCluster.y, 0], [.06, .057, .052], m.champagne, { seg: 26 });
  cylinder(main, [headTop.x + .002, headTop.y + .018, 0], [headTop.x - .002, headTop.y - .012, 0], .063, m.gold, 24);
  cylinder(main, [headBottom.x + .004, headBottom.y + .012, 0], [headBottom.x - .002, headBottom.y - .019, 0], .065, m.gold, 24);
  // Three inset jewels on the head tube, visible from the front three-quarter view.
  jewel(main, V(.524, .955, .054), .034, m.aqua);
  torus(main, [.524, .955, .051], .035, .006, m.gold, { tubeSeg: 8, seg: 24 });
  for (const s of [-1, 1]) {
    jewel(main, V(-.258, 1.008, s * .035), .022, m.rose);
    jewel(main, V(.523, .952, s * .036), .016, m.amber);
  }
  // Seatpost and warm leather saddle with riveted rails.
  spar(V(-.252, 1.015, 0), V(-.283, 1.115, 0), .024, 10, m.champagne, .09);
  for (const side of [-1, 1]) {
    tube(bike, [V(-.37, 1.076, side * .075), V(-.30, 1.061, side * .07), V(-.12, 1.066, side * .024), V(-.063, 1.087, 0)], .009, m.gold, { steps: 28, radial: 8 });
  }
  const saddle = loftSections([
    { x: -.431, y: 1.108, z: 0, rz: .016, ry: .009 }, { x: -.418, y: 1.113, z: 0, rz: .094, ry: .024 }, { x: -.36, y: 1.120, z: 0, rz: .129, ry: .036 },
    { x: -.275, y: 1.123, z: 0, rz: .109, ry: .036 }, { x: -.19, y: 1.116, z: 0, rz: .062, ry: .030 }, { x: -.105, y: 1.105, z: 0, rz: .034, ry: .024 }, { x: -.048, y: 1.091, z: 0, rz: .012, ry: .014 }
  ], { steps: 40, radial: 22, hint: [0, 1, 0] });
  mesh(saddle, m.leather, bike);
  for (const s of [-1, 1]) {
    tube(bike, [V(-.407, 1.107, s * .085), V(-.377, 1.088, s * .11), V(-.30, 1.087, s * .09)], .0045, m.champagne, { steps: 15, radial: 6 });
    for (let i = 0; i < 3; i++) ellipsoid(bike, [-.405 + i * .017, 1.124 - i * .002, s * (.089 + i * .015)], [.008, .005, .008], m.gold, { seg: 10 });
  }

  /* CRYSTAL FORK and a champagne cockpit. */
  const forkCrown = V(crown.x, crown.y - .017, 0);
  ellipsoid(bike, [forkCrown.x, forkCrown.y, 0], [.066, .032, .105], m.champagne, { seg: 24 });
  for (const side of [-1, 1]) {
    const pts = [V(forkCrown.x, forkCrown.y - .006, side * .077), V(forkCrown.x + .015, .75, side * .081), V(front.x + .004, .62, side * .076), V(front.x, front.y, side * .064)];
    const blade = sweepGeometry(pts, { steps: 28, radial: 6, hint: [0, 0, 1], rx: { samples: [.029, .027, .022, .016] }, ry: { samples: [.023, .023, .019, .014] } });
    mesh(blade, m.champagne, bike);
    cylinder(bike, [forkCrown.x + .001, forkCrown.y - .012, side * .078], [forkCrown.x + .008, .755, side * .080], .011, m.gold, 12);
    ellipsoid(bike, [front.x, front.y, side * .061], [.028, .034, .014], m.gold, { seg: 18 });
  }
  // Stem, headset spacers and flowing riser bar.
  cylinder(bike, [.475, 1.045, 0], [.464, 1.145, 0], .022, m.dark, 22);
  for (let i = 0; i < 3; i++) cylinder(bike, [.474 - i * .003, 1.056 + i * .018, 0], [.472 - i * .003, 1.063 + i * .018, 0], .031, i === 1 ? m.gold : m.champagne, 24);
  cylinder(bike, [.467, 1.143, 0], [.56, 1.197, 0], .026, m.gold, 26);
  const barPts = [V(.724, 1.100, -.246), V(.673, 1.123, -.263), V(.610, 1.168, -.254), V(.568, 1.201, -.19), V(.561, 1.208, 0), V(.568, 1.201, .19), V(.610, 1.168, .254), V(.673, 1.123, .263), V(.724, 1.100, .246)];
  const bar = sweepGeometry(barPts, { steps: 72, radial: 18, hint: [0, 1, 0], rx: u => .019 + .005 * Math.sin(u * Math.PI), ry: .021 });
  mesh(bar, m.champagne, bike);
  const barCurve = new THREE.CatmullRomCurve3(barPts, false, "centripetal", .5);
  for (const side of [-1, 1]) {
    // Leather-wrapped grips on the curled ends of the bar.
    const a = side > 0 ? V(.678, 1.121, .262) : V(.610, 1.168, -.254);
    const b = side > 0 ? V(.738, 1.094, .243) : V(.724, 1.100, -.246);
    tube(bike, [a, a.clone().lerp(b, .5).add(V(0, .004, 0)), b], .027, m.leather, { steps: 18, radial: 16 });
    torus(bike, [b.x, b.y, b.z], .022, .006, m.gold, { tubeSeg: 8, seg: 20 });
    // Brake levers sweep forward like small polished blades.
    const pivot = V(.64, 1.151, side * .235);
    tube(bike, [pivot, V(.688, 1.139, side * .27), V(.763, 1.084, side * .275), V(.776, 1.062, side * .27)], .010, m.gold, { steps: 22, radial: 9 });
  }
  // A crystal bell, tiny bell clapper and a gilded brake cable.
  ellipsoid(bike, [.594, 1.232, .104], [.042, .027, .042], m.gold, { seg: 28 });
  cylinder(bike, [.59, 1.207, .104], [.59, 1.232, .104], .010, m.champagne, 14);
  jewel(bike, V(.594, 1.254, .104), .016, m.diamond);
  tube(bike, [V(.647, 1.139, .247), V(.721, 1.171, .209), V(.656, 1.125, .14), V(.589, .978, .085), V(.554, .877, .086), V(.565, .817, .065)], .008, m.dark, { steps: 54, radial: 8 });

  /* CRANKSET, GEARED CHAINRING, CASSETTE AND DERAILLEUR. */
  const drivetrain = new THREE.Group(); drivetrain.name = "Drivetrain"; bike.add(drivetrain);
  const crankAngle = -42 * Math.PI / 180; const crankLen = .176;
  const pedalR = V(bb.x + Math.cos(crankAngle) * crankLen, bb.y + Math.sin(crankAngle) * crankLen, .17);
  const pedalL = V(bb.x - Math.cos(crankAngle) * crankLen, bb.y - Math.sin(crankAngle) * crankLen, -.17);
  // Chainring: 36 teeth, seven elegant swept holes, polished outer chainguard.
  const holes = Array.from({ length: 6 }, (_, i) => { const a = i / 6 * TAU; return { x: Math.cos(a) * .097, y: Math.sin(a) * .097, r: .027 }; });
  const ring = mesh(gearGeometry(38, .153, .17, .013, .043, holes), m.gold, drivetrain); ring.position.set(bb.x, bb.y, .111);
  torus(drivetrain, [bb.x, bb.y, .111], .141, .008, m.champagne, { tubeSeg: 9, seg: 64 });
  cylinder(drivetrain, [bb.x, bb.y, -.135], [bb.x, bb.y, .135], .023, m.steel, 24);
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + .3; cylinder(drivetrain, [bb.x + Math.cos(a) * .037, bb.y + Math.sin(a) * .037, .12], [bb.x + Math.cos(a) * .144, bb.y + Math.sin(a) * .144, .12], .009, m.gold, 10); ellipsoid(drivetrain, [bb.x + Math.cos(a) * .06, bb.y + Math.sin(a) * .06, .123], [.011, .011, .007], m.rose, { seg: 12 }); }
  // Forged crank arms, each with a sculpted raised spine.
  const armR = sweepGeometry([V(bb.x, bb.y, .137), V(bb.x + .06, bb.y - .06, .146), V(pedalR.x, pedalR.y, .145)], { steps: 20, radial: 10, hint: [0, 0, 1], rx: { samples: [.033, .027, .022] }, ry: { samples: [.018, .016, .013] } }); mesh(armR, m.champagne, drivetrain);
  const armL = sweepGeometry([V(bb.x, bb.y, -.137), V(bb.x - .06, bb.y + .06, -.146), V(pedalL.x, pedalL.y, -.145)], { steps: 20, radial: 10, hint: [0, 0, 1], rx: { samples: [.033, .027, .022] }, ry: { samples: [.018, .016, .013] } }); mesh(armL, m.champagne, drivetrain);
  ellipsoid(drivetrain, [bb.x, bb.y, .145], [.039, .039, .016], m.gold, { seg: 26 });
  ellipsoid(drivetrain, [bb.x, bb.y, -.145], [.039, .039, .016], m.gold, { seg: 26 });
  jewel(drivetrain, V(bb.x, bb.y, .164), .024, m.diamond);
  for (const p of [pedalR, pedalL]) {
    const pedal = mesh(new THREE.BoxGeometry(.135, .028, .109), m.dark, drivetrain); pedal.position.copy(p);
    const rim = mesh(new THREE.BoxGeometry(.126, .013, .10), m.gold, drivetrain); rim.position.set(p.x, p.y + .012, p.z);
    for (const s of [-1, 1]) { const pin = cylinder(drivetrain, [p.x + s * .047, p.y + .011, p.z - .038], [p.x + s * .047, p.y + .021, p.z - .038], .005, m.champagne, 8); }
    cylinder(drivetrain, [p.x, p.y, p.z - Math.sign(p.z) * .036], [p.x, p.y, p.z + Math.sign(p.z) * .07], .012, m.steel, 14);
    ellipsoid(drivetrain, [p.x, p.y, p.z + Math.sign(p.z) * .07], [.019, .019, .008], m.gold, { seg: 16 });
  }
  // A close-ratio cassette with stepped metallic cogs on the drive side.
  const cogDefs = [[.086, .077], [.076, .084], [.066, .091], [.056, .098], [.047, .105], [.038, .112]];
  for (const [r, z] of cogDefs) {
    const holesCog = Array.from({ length: 5 }, (_, i) => { const a = i / 5 * TAU; return { x: Math.cos(a) * r * .57, y: Math.sin(a) * r * .57, r: r * .19 }; });
    const c = mesh(gearGeometry(24, r * .87, r, .007, .029, holesCog), m.steel, drivetrain); c.position.set(rear.x, rear.y, z);
  }
  torus(drivetrain, [rear.x, rear.y, .083], .071, .0045, m.gold, { tubeSeg: 7, seg: 48 });
  // Chain path, wrapped around the chainring and top of cassette.
  const chainZ = .113; const chainPts = [];
  const c1 = V(bb.x, bb.y, chainZ); const c2 = V(rear.x, rear.y, chainZ);
  for (let i = 0; i <= 17; i++) { const a = lerp(-.22, Math.PI + .25, i / 17); chainPts.push(V(c1.x + Math.cos(a) * .168, c1.y + Math.sin(a) * .168, chainZ)); }
  for (let i = 0; i <= 10; i++) { const a = lerp(Math.PI + .25, TAU - .16, i / 10); chainPts.push(V(c2.x + Math.cos(a) * .083, c2.y + Math.sin(a) * .083, chainZ)); }
  const chainCurve = new THREE.CatmullRomCurve3(chainPts, true, "centripetal", .15);
  mesh(new THREE.TubeGeometry(chainCurve, 220, .0075, 7, true), m.dark, drivetrain);
  const linkCount = 86; const links = new THREE.InstancedMesh(new THREE.BoxGeometry(.020, .014, .018), m.gold, linkCount);
  const dummy = new THREE.Object3D(); const X = V(1, 0, 0);
  for (let i = 0; i < linkCount; i++) { const t = i / linkCount; dummy.position.copy(chainCurve.getPointAt(t)); dummy.quaternion.setFromUnitVectors(X, chainCurve.getTangentAt(t)); dummy.scale.set(i % 2 ? .68 : 1, 1, 1); dummy.updateMatrix(); links.setMatrixAt(i, dummy.matrix); }
  drivetrain.add(links);
  // Rear derailleur cage and two little jockey wheels underneath the cassette.
  const jockeyA = V(rear.x + .006, .371, .112), jockeyB = V(rear.x + .063, .335, .112);
  for (const p of [jockeyA, jockeyB]) { const j = mesh(gearGeometry(12, .023, .033, .014, .006, []), m.champagne, drivetrain); j.position.copy(p); ellipsoid(drivetrain, [p.x, p.y, .129], [.009, .009, .005], m.gold, { seg: 12 }); }
  tube(drivetrain, [V(rear.x, rear.y - .02, .124), jockeyA.clone().setZ(.129), jockeyB.clone().setZ(.129)], .015, m.gold, { steps: 20, radial: 10 });
  cylinder(drivetrain, [rear.x, rear.y, .067], [rear.x, rear.y, .132], .018, m.dark, 16);
  ellipsoid(drivetrain, [rear.x - .01, rear.y - .05, .127], [.025, .034, .017], m.steel, { seg: 20 });

  return { group: bike, wheels, frame: main, drivetrain, rear, front, bb, crown, saddleTop: V(-.275, 1.16, 0), grips: { left: V(.672, 1.133, -.263), right: V(.672, 1.133, .263) }, pedals: { left: pedalL, right: pedalR }, crankAngle };
}
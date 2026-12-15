import * as THREE from "three";
import { V, TAU, lerp, clamp01, mesh, ellipsoid, cylinder, tube, sweepGeometry, loftSections, feather } from "./geometry.js";

export function buildPelican(m, rig) {
  const bird = new THREE.Group(); bird.name = "The Gilded Pelican";

  /* ── BODY: a long champagne-metal teardrop resting on the saddle. ── */
  const body = new THREE.Group(); body.name = "Pelican body"; bird.add(body);
  const bodyGeo = loftSections([
    { x: -.635, y: 1.432, rz: .026, ry: .030 },
    { x: -.585, y: 1.425, rz: .094, ry: .108 },
    { x: -.49, y: 1.41, rz: .176, ry: .196 },
    { x: -.36, y: 1.405, rz: .232, ry: .253 },
    { x: -.235, y: 1.412, rz: .253, ry: .274 },
    { x: -.10, y: 1.445, rz: .251, ry: .283 },
    { x: .035, y: 1.495, rz: .227, ry: .270 },
    { x: .13, y: 1.548, rz: .187, ry: .222 },
    { x: .195, y: 1.595, rz: .139, ry: .162 },
    { x: .223, y: 1.635, rz: .107, ry: .106 },
    { x: .218, y: 1.67, rz: .094, ry: .080 }
  ], { steps: 54, radial: 40, hint: [0, 1, 0] });
  mesh(bodyGeo, m.champagne, body);
  // Breast bib: overlapping pearl-like feathers on the chest, fanning down toward the frame.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x0 = .172 - i * .050; const yy = 1.557 - i * .022; const zz = s * (.152 + i * .026);
      feather(body, [V(x0 + .025, yy + .02, zz * .88), V(x0 - .022, yy - .022, zz * 1.03), V(x0 - .073, yy - .073, zz * 1.015)], { width: .039, thick: .012, material: i % 2 ? m.pearl : m.rose, veinMaterial: m.champagne, face: s, steps: 18, radial: 10 });
    }
  }

  /* ── TAIL: a fan of layered gilded blades, swept back like a stylized plume. ── */
  const tail = new THREE.Group(); tail.name = "Tail fan"; bird.add(tail);
  const tailDefs = [
    { tip: [-.96, 1.36, -.19], mat: m.rose, w: .066 }, { tip: [-.995, 1.43, -.105], mat: m.blush, w: .073 },
    { tip: [-1.025, 1.475, 0], mat: m.champagne, w: .079 }, { tip: [-.995, 1.52, .105], mat: m.rose, w: .073 },
    { tip: [-.955, 1.56, .19], mat: m.pearl, w: .066 }, { tip: [-.86, 1.33, .07], mat: m.champagne, w: .050 },
    { tip: [-.87, 1.58, -.07], mat: m.pearl, w: .050 }
  ];
  tailDefs.forEach((d, i) => {
    const b = V(-.565, 1.425 + (i - 3) * .006, d.tip[2] * .22);
    const tip = V(...d.tip); const mid = b.clone().lerp(tip, .52).add(V(0, .022 + Math.abs(d.tip[2]) * .06, 0));
    feather(tail, [b, mid, tip], { width: d.w, thick: .025, material: d.mat, veinMaterial: m.gold, face: 1, steps: 26, radial: 12 });
  });

  /* ── NECK: a long calligraphic S-curve in warm pearl. ── */
  const neckPts = [
    { x: .172, y: 1.565, rz: .155, ry: .155 }, { x: .208, y: 1.65, rz: .134, ry: .124 },
    { x: .213, y: 1.74, rz: .108, ry: .098 }, { x: .191, y: 1.82, rz: .087, ry: .083 },
    { x: .187, y: 1.885, rz: .080, ry: .077 }, { x: .21, y: 1.946, rz: .082, ry: .080 },
    { x: .257, y: 1.993, rz: .086, ry: .087 }, { x: .318, y: 2.026, rz: .089, ry: .089 },
    { x: .378, y: 2.036, rz: .085, ry: .084 }
  ];
  const neckGeo = loftSections(neckPts, { steps: 50, radial: 32, hint: [0, 0, 1] });
  mesh(neckGeo, m.champagne, body);
  // A pair of slim raised ribbons follow the throat, reading as a necklace of light.
  for (const s of [-1, 1]) {
    const pts = neckPts.slice(1, 8).map((p, i) => V(p.x - (i === 0 ? .042 : i === 6 ? .025 : 0), p.y, s * (p.rz + .003)));
    const g = sweepGeometry(pts, { steps: 32, radial: 7, hint: [0, 1, 0], rx: u => .003 + .007 * Math.pow(Math.sin(Math.PI * u), .75), ry: .004 });
    mesh(g, m.pearl, body);
  }

  /* ── HEAD, EYES, CREST. ── */
  const head = new THREE.Group(); head.name = "Head"; bird.add(head);
  ellipsoid(head, [.403, 2.043, 0], [.126, .107, .100], m.champagne, { seg: 40, rotZ: -.14 });
  // Swept-back crest plumes.
  const crest = [
    { pts: [[.352, 2.085, .018], [.279, 2.143, .035], [.17, 2.137, .052]], mat: m.pearl, w: .029 },
    { pts: [[.35, 2.07, -.012], [.264, 2.101, -.039], [.145, 2.058, -.053]], mat: m.rose, w: .031 },
    { pts: [[.348, 2.073, .032], [.252, 2.094, .064], [.133, 2.061, .082]], mat: m.champagne, w: .031 },
    { pts: [[.36, 2.055, .042], [.264, 2.061, .073], [.159, 2.004, .084]], mat: m.rose, w: .027 },
    { pts: [[.356, 2.04, -.026], [.285, 2.04, -.059], [.194, 1.983, -.066]], mat: m.blush, w: .025 }
  ];
  crest.forEach(c => feather(head, c.pts.map(p => V(...p)), { width: c.w, thick: .014, material: c.mat, veinMaterial: m.gold, face: 1, steps: 22, radial: 10 }));
  // Each eye is a garnet-lidded obsidian cabochon with a gold rim and a crisp catchlight.
  for (const s of [-1, 1]) {
    const eye = new THREE.Group(); eye.position.set(.450, 2.067, s * .079); head.add(eye);
    const rim = new THREE.TorusGeometry(.027, .0075, 10, 36); rim.scale(.98, 1.03, 1); eye.add(mesh(rim, m.gold));
    ellipsoid(eye, [0, 0, s * .001], [.022, .022, .013], m.ink, { seg: 24 });
    ellipsoid(eye, [-.006, .008, s * .012], [.0048, .0048, .003], m.pearl, { seg: 12 });
    // A sculpted brow sweeps back from the eye like a fine gold eyeliner.
    tube(head, [V(.468, 2.082, s * .088), V(.452, 2.098, s * .090), V(.423, 2.099, s * .084)], .0052, m.gold, { steps: 14, radial: 7 });
    ellipsoid(head, [.436, 2.05, s * .087], [.02, .012, .007], m.rose, { seg: 16 });
  }

  /* ── BILL: a long sculpted gold blade with a jewel-like nail at its tip. ── */
  const upper = sweepGeometry([
    V(.463, 2.060, 0), V(.54, 2.048, 0), V(.64, 2.019, 0), V(.76, 1.967, 0), V(.88, 1.902, 0), V(.98, 1.836, 0), V(1.036, 1.77, 0), V(1.036, 1.737, 0)
  ], { steps: 56, radial: 22, hint: [0, 1, 0], rx: { samples: [.071, .067, .060, .050, .036, .023, .010, .004] }, ry: { samples: [.044, .038, .031, .025, .019, .014, .010, .004] } });
  mesh(upper, m.gold, head);
  // A polished pearl ridge runs the length of the bill; the dark nostrils sit near its root.
  const ridgeCurve = new THREE.CatmullRomCurve3([V(.485, 2.097, 0), V(.56, 2.083, 0), V(.66, 2.048, 0), V(.78, 1.989, 0), V(.90, 1.917, 0), V(.995, 1.843, 0), V(1.025, 1.806, 0)]);
  const ridgeGeo = new THREE.TubeGeometry(ridgeCurve, 42, .0065, 8, false); mesh(ridgeGeo, m.pearl, head);
  for (const s of [-1, 1]) {
    ellipsoid(head, [.548, 2.055, s * .056], [.021, .006, .006], m.dark, { seg: 16, rotY: s * .24 });
    tube(head, [V(.463, 2.027, s * .066), V(.55, 2.016, s * .062), V(.66, 1.984, s * .052), V(.78, 1.93, s * .041), V(.89, 1.862, s * .025), V(1.008, 1.772, s * .005)], .0085, m.champagne, { steps: 48, radial: 9 });
  }
  // Hooked "nail" in warm amber, like a little polished talon.
  ellipsoid(head, [1.033, 1.759, 0], [.021, .030, .014], m.amber, { seg: 24, rotZ: -.22 });

  /* ── GULAR POUCH: custom lofted membrane, faceted ribs and a rolled gold hem. ── */
  const pouch = new THREE.Group(); pouch.name = "Gular pouch"; head.add(pouch);
  const topCurve = new THREE.CatmullRomCurve3([V(.46, 2.008, 0), V(.56, 1.99, 0), V(.68, 1.955, 0), V(.80, 1.905, 0), V(.91, 1.85, 0), V(1.012, 1.772, 0)], false, "centripetal", .5);
  const depthCurve = new THREE.CatmullRomCurve3([V(0, .218, 0), V(.18, .307, 0), V(.37, .373, 0), V(.54, .32, 0), V(.70, .229, 0), V(.86, .12, 0), V(1, .006, 0)], false, "centripetal", .5);
  const widthCurve = new THREE.CatmullRomCurve3([V(0, .066, 0), V(.18, .079, 0), V(.4, .076, 0), V(.6, .062, 0), V(.8, .041, 0), V(1, .008, 0)], false, "centripetal", .5);
  const pouchPoint = (u, t, s) => {
    const top = topCurve.getPointAt(clamp01(u)); const depth = depthCurve.getPointAt(clamp01(u)).y; const width = widthCurve.getPointAt(clamp01(u)).y;
    const a = clamp01(t) * Math.PI * .5;
    return V(top.x, top.y - depth * Math.pow(Math.sin(a), .89), s * width * Math.pow(Math.cos(a), .86));
  };
  const U = 56, T = 20; const positions = []; const uvs = []; const indices = [];
  for (const s of [1, -1]) {
    const offset = positions.length / 3;
    for (let i = 0; i <= U; i++) for (let j = 0; j <= T; j++) { const p = pouchPoint(i / U, j / T, s); positions.push(p.x, p.y, p.z); uvs.push(i / U, j / T); }
    for (let i = 0; i < U; i++) for (let j = 0; j < T; j++) {
      const a = offset + i * (T + 1) + j; const b = a + 1; const c = a + T + 1; const d = c + 1;
      if (s > 0) indices.push(a, b, c, c, b, d); else indices.push(a, c, b, c, d, b);
    }
  }
  const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3)); pg.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2)); pg.setIndex(indices); pg.computeVertexNormals();
  mesh(pg, m.rose, pouch);
  // Fine gold ribs flow down the pouch like pleats in liquid satin.
  for (let i = 1; i <= 11; i++) {
    const u = i / 12.6; const pts = [];
    for (let j = 0; j <= 8; j++) { const p = pouchPoint(u, lerp(.03, .986, j / 8), 1); p.z += .0028; pts.push(p); }
    tube(pouch, pts, .0037 + .0014 * Math.sin(u * Math.PI), m.champagne, { steps: 26, radial: 6 });
  }
  // Rolled seam where the two mirrored halves meet, and the lower mandible rails.
  const hem = []; for (let i = 0; i <= 24; i++) { const p = pouchPoint(i / 24, .997, 1); p.z = 0; p.y -= .002; hem.push(p); }
  tube(pouch, hem, .0065, m.gold, { steps: 58, radial: 8 });
  for (const s of [-1, 1]) {
    const edge = []; for (let i = 0; i <= 20; i++) { const p = pouchPoint(i / 20, 0, s); edge.push(p); }
    tube(pouch, edge, .010, m.champagne, { steps: 52, radial: 10 });
  }
  // A little amber gemstone catches light at the pouch hinge.
  ellipsoid(head, [.486, 2.009, .07], [.022, .019, .012], m.amber, { seg: 18 });
  ellipsoid(head, [.486, 2.009, -.07], [.022, .019, .012], m.amber, { seg: 18 });

  /* ── WINGS: articulated leading edge, long flight feathers and overlapping coverts. ── */
  const wings = [];
  for (const s of [-1, 1]) {
    const wing = new THREE.Group(); wing.name = s > 0 ? "Right wing" : "Left wing"; bird.add(wing); wings.push(wing);
    const side = s;
    const armPts = [V(.035, 1.595, side * .188), V(.10, 1.55, side * .235), V(.18, 1.465, side * .285), V(.25, 1.383, side * .306), V(.335, 1.326, side * .318), V(.445, 1.267, side * .308), V(.548, 1.214, side * .287), V(.634, 1.166, side * .271), V(.672, 1.14, side * .262)];
    const arm = sweepGeometry(armPts, { steps: 62, radial: 20, hint: [0, 1, 0], rx: { samples: [.114, .112, .104, .092, .080, .067, .058, .051, .046] }, ry: { samples: [.094, .093, .087, .079, .070, .061, .053, .048, .045] } });
    mesh(arm, m.champagne, wing);
    // A smooth shoulder plate hides the join into the body.
    ellipsoid(wing, [.065, 1.565, side * .238], [.128, .102, .078], m.pearl, { seg: 30, rotZ: -.55 });
    // The "hand": sculpted mitt wrapping the leather grip.
    ellipsoid(wing, [.66, 1.148, side * .266], [.056, .043, .049], m.champagne, { seg: 28, rotZ: .25 });
    for (let i = 0; i < 3; i++) {
      const gx = .64 + i * .026;
      ellipsoid(wing, [gx, 1.121 - i * .005, side * .276], [.019, .032, .024], m.rose, { seg: 18, rotZ: .32 });
    }
    // Flight feathers: longest at the outer wrist, sweeping backward in an overlapping fan.
    const longRow = [
      { base: [.604, 1.20], tip: [.252, 1.015], bend: [.475, 1.06], z: .323, w: .047, mat: m.blush },
      { base: [.565, 1.22], tip: [.142, 1.045], bend: [.402, 1.095], z: .336, w: .056, mat: m.rose },
      { base: [.522, 1.242], tip: [.035, 1.085], bend: [.333, 1.132], z: .344, w: .063, mat: m.blush },
      { base: [.476, 1.264], tip: [-.056, 1.132], bend: [.274, 1.173], z: .351, w: .067, mat: m.rose },
      { base: [.43, 1.286], tip: [-.132, 1.176], bend: [.212, 1.214], z: .353, w: .069, mat: m.blush },
      { base: [.384, 1.308], tip: [-.192, 1.218], bend: [.154, 1.248], z: .349, w: .069, mat: m.rose },
      { base: [.34, 1.33], tip: [-.239, 1.257], bend: [.10, 1.282], z: .343, w: .069, mat: m.blush },
      { base: [.297, 1.352], tip: [-.273, 1.292], bend: [.055, 1.314], z: .333, w: .067, mat: m.rose },
      { base: [.254, 1.376], tip: [-.295, 1.326], bend: [.014, 1.347], z: .319, w: .063, mat: m.blush }
    ];
    longRow.forEach((f, i) => {
      const b = V(f.base[0], f.base[1], side * (f.z - .009)); const tip = V(f.tip[0], f.tip[1], side * (f.z + (i - 4) * .001)); const mid = V(f.bend[0], f.bend[1], side * f.z);
      feather(wing, [b, mid, tip], { width: f.w, thick: .024, material: f.mat, veinMaterial: m.gold, face: side, steps: 30, radial: 12 });
    });
    // A second row of copper-rose secondaries peeks out beneath the coverts.
    const secondRow = [
      { base: [.505, 1.258], tip: [.264, 1.16], bend: [.397, 1.187], z: .361, w: .044, mat: m.champagne },
      { base: [.446, 1.283], tip: [.173, 1.195], bend: [.32, 1.22], z: .37, w: .05, mat: m.rose },
      { base: [.38, 1.313], tip: [.074, 1.23], bend: [.235, 1.257], z: .372, w: .055, mat: m.champagne },
      { base: [.315, 1.345], tip: [-.011, 1.263], bend: [.156, 1.287], z: .368, w: .059, mat: m.rose },
      { base: [.252, 1.378], tip: [-.094, 1.295], bend: [.078, 1.321], z: .357, w: .061, mat: m.champagne },
      { base: [.193, 1.415], tip: [-.155, 1.331], bend: [.017, 1.357], z: .34, w: .061, mat: m.rose }
    ];
    secondRow.forEach((f, i) => {
      const b = V(f.base[0], f.base[1], side * (f.z - .01)); const tip = V(f.tip[0], f.tip[1], side * (f.z + .012)); const mid = V(f.bend[0], f.bend[1], side * f.z);
      feather(wing, [b, mid, tip], { width: f.w, thick: .024, material: f.mat, veinMaterial: m.pearl, face: side, steps: 26, radial: 12 });
    });
    // Upper coverts: short polished pearl plates in three staggered tiers.
    const covertRow = [
      { base: [.557, 1.243], tip: [.376, 1.186], bend: [.471, 1.195], z: .368, w: .041 },
      { base: [.506, 1.265], tip: [.297, 1.211], bend: [.405, 1.22], z: .379, w: .047 },
      { base: [.451, 1.29], tip: [.215, 1.239], bend: [.338, 1.245], z: .385, w: .052 },
      { base: [.397, 1.315], tip: [.139, 1.267], bend: [.273, 1.272], z: .386, w: .056 },
      { base: [.343, 1.343], tip: [.068, 1.295], bend: [.211, 1.299], z: .382, w: .059 },
      { base: [.291, 1.372], tip: [.003, 1.322], bend: [.152, 1.325], z: .372, w: .061 },
      { base: [.24, 1.403], tip: [-.054, 1.346], bend: [.098, 1.351], z: .358, w: .061 },
      { base: [.192, 1.434], tip: [-.105, 1.37], bend: [.05, 1.378], z: .34, w: .060 }
    ];
    covertRow.forEach((f, i) => {
      const b = V(f.base[0], f.base[1], side * (f.z - .006)); const tip = V(f.tip[0], f.tip[1], side * (f.z + .013)); const mid = V(f.bend[0], f.bend[1], side * (f.z + .005));
      feather(wing, [b, mid, tip], { width: f.w, thick: .027, material: i % 3 === 0 ? m.champagne : m.pearl, veinMaterial: m.rose, face: side, steps: 24, radial: 12 });
    });
    // Shoulder scales tie the plumage into the neck.
    const shoulderRow = [
      { base: [.155, 1.521], tip: [.02, 1.427], bend: [.09, 1.462], z: .311, w: .052 },
      { base: [.127, 1.55], tip: [-.022, 1.459], bend: [.056, 1.494], z: .294, w: .054 },
      { base: [.093, 1.575], tip: [-.064, 1.49], bend: [.019, 1.524], z: .272, w: .052 }
    ];
    shoulderRow.forEach((f, i) => {
      feather(wing, [V(f.base[0], f.base[1], side * (f.z - .005)), V(f.bend[0], f.bend[1], side * f.z), V(f.tip[0], f.tip[1], side * (f.z - .015))], { width: f.w, thick: .028, material: m.rose, veinMaterial: m.gold, face: side, steps: 20, radial: 12 });
    });
    // A slender wrist accent like a cuff bracelet.
    const cuff = new THREE.TorusGeometry(.052, .010, 10, 28); cuff.rotateY(Math.PI / 2); cuff.rotateZ(-.48);
    const cuffMesh = mesh(cuff, m.gold, wing); cuffMesh.position.set(.614, 1.178, side * .278); cuffMesh.scale.set(1, 1, 1);
  }

  /* ── LEGS & WEBBED FEET, posed on the actual pedal platforms. ── */
  const legs = [];
  for (const s of [-1, 1]) {
    const pedal = s > 0 ? rig.pedals.right : rig.pedals.left;
    const hip = V(-.17, 1.255, s * .118);
    const knee = s > 0 ? V(.108, .956, s * .176) : V(.086, .985, s * .184);
    const ankle = V(pedal.x + .014, pedal.y + .079, pedal.z * .975);
    const leg = new THREE.Group(); leg.name = s > 0 ? "Right leg" : "Left leg"; bird.add(leg); legs.push(leg);
    // Feathered drumstick at the hip.
    ellipsoid(leg, [-.126, 1.252, s * .133], [.099, .143, .084], m.champagne, { seg: 28, rotZ: .38 });
    for (let i = 0; i < 3; i++) feather(leg, [V(-.11 - i * .022, 1.27 - i * .014, s * .174), V(-.175 - i * .022, 1.205 - i * .012, s * .18), V(-.206 - i * .02, 1.156 - i * .01, s * .175)], { width: .042, thick: .018, material: i % 2 ? m.rose : m.pearl, veinMaterial: m.gold, face: s, steps: 18, radial: 10 });
    const upperLeg = sweepGeometry([hip, hip.clone().lerp(knee, .48).add(V(.012, 0, s * .012)), knee], { steps: 24, radial: 16, hint: [0, 0, 1], rx: { samples: [.064, .052, .042] }, ry: { samples: [.061, .05, .041] } }); mesh(upperLeg, m.champagne, leg);
    ellipsoid(leg, [knee.x, knee.y, knee.z], [.051, .052, .05], m.gold, { seg: 24 });
    const shin = sweepGeometry([knee, knee.clone().lerp(ankle, .3).add(V(.012, 0, 0)), knee.clone().lerp(ankle, .68), ankle], { steps: 28, radial: 16, hint: [0, 0, 1], rx: { samples: [.038, .033, .027, .031] }, ry: { samples: [.036, .033, .028, .032] } }); mesh(shin, m.gold, leg);
    ellipsoid(leg, [ankle.x, ankle.y, ankle.z], [.034, .036, .035], m.champagne, { seg: 22 });
    // Webbed foot: a thin fan-shaped gold membrane with three splayed, sculpted toes.
    const top = pedal.y + .023; const fx = pedal.x - .012; const fz = pedal.z * .975;
    const web = new THREE.Group(); web.position.set(fx, top + .002, fz); leg.add(web);
    const webShape = new THREE.Shape(); webShape.moveTo(-.012, -.024); webShape.quadraticCurveTo(.04, -.064, .105, -.061); webShape.quadraticCurveTo(.131, -.035, .151, 0); webShape.quadraticCurveTo(.131, .035, .105, .061); webShape.quadraticCurveTo(.04, .064, -.012, .024); webShape.closePath();
    const wg = new THREE.ExtrudeGeometry(webShape, { depth: .014, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 3, curveSegments: 12 }); wg.rotateX(-Math.PI / 2);
    const webMesh = mesh(wg, m.rose, web); webMesh.position.y = -.006;
    for (const [tx, tz, r] of [[.142, 0, .019], [.109, .054, .016], [.109, -.054, .016]]) {
      tube(web, [V(-.008, .012, 0), V(tx * .5, .016, tz * .42), V(tx, .012, tz)], r, m.gold, { steps: 18, radial: 10 });
      ellipsoid(web, [tx + .006, .009, tz], [.018, .011, .012], m.champagne, { seg: 14 });
    }
    tube(leg, [V(ankle.x, ankle.y - .022, ankle.z), V(ankle.x + .012, top + .021, fz), V(fx + .018, top + .017, fz)], .028, m.gold, { steps: 12, radial: 12 });
  }

  return { group: bird, body, head, pouch, tail, wings, legs, neck: mesh(neckGeo, m.champagne) };
}
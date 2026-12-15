import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
// Gallery uses direct ACES output: shader highlights stay crisp without bloom blow-out.
import { createStudio, disposeStudio } from "./studio.js";
import { createMaterials, shared, PALETTES } from "./materials.js";
import { buildBicycle } from "./scene/bicycle.js";
import { buildPelican } from "./scene/pelican.js";
import { buildDisplay, buildStarfield } from "./scene/stage.js";

const $ = id => document.getElementById(id);
const app = $("app");
const canvas = $("stage");
const status = $("sceneStatus");
const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function boot() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance", preserveDrawingBuffer: true });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.14;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x080d11);
  const camera = new THREE.PerspectiveCamera(30, 1, .1, 100);
  const target = new THREE.Vector3(0, 1.075, 0);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = .065;
  controls.enablePan = false; controls.rotateSpeed = .62; controls.zoomSpeed = .75;
  controls.minDistance = 2.35; controls.maxDistance = 10.5;
  controls.minPolarAngle = .58; controls.maxPolarAngle = 1.69;
  controls.target.copy(target);

  const studio = createStudio();
  const mat = createMaterials(studio);
  mat.obsidian = new THREE.ShaderMaterial({
    name: "polished obsidian lacquer", vertexShader: mat.gold.vertexShader, fragmentShader: mat.gold.fragmentShader,
    uniforms: { ...shared, uStudio: { value: studio.sharp }, uStudioSoft: { value: studio.soft },
      uBase: { value: new THREE.Color("#131b20") }, uTint: { value: new THREE.Color("#8ba3b0") },
      uMetalness: { value: .64 }, uRoughness: { value: .26 }, uIridescence: { value: .12 }, uExposure: { value: .064 } }
  });

  // Live rig: bike, bird, plinth and atmosphere are separate coherent parts.
  const rig = new THREE.Group(); rig.position.y = .018; scene.add(rig);
  const bike = buildBicycle(mat);
  const bird = buildPelican(mat, bike);
  rig.add(bike.group, bird.group);
  const plinth = buildDisplay(mat.obsidian, mat.gold); scene.add(plinth.group);
  const dust = buildStarfield(); scene.add(dust.points);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(18, 80), mat.obsidian); ground.rotation.x = -Math.PI / 2; ground.position.y = -.121; scene.add(ground);

  // Ambient cyclorama backdrop in GLSL: radial gallery light, a warm horizon, fine grain.
  const backdropMat = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { uTime: shared.uTime, uWarm: { value: .55 }, uFlare: { value: 0 }, uPal: { value: 0 } },
    vertexShader: ["varying vec2 vUv;", "void main(){ vUv=uv; gl_Position=vec4(position.xy, 0.99999, 1.0); }"].join("\n"),
    fragmentShader: [
      "precision highp float; varying vec2 vUv;",
      "uniform float uTime; uniform float uWarm; uniform float uFlare; uniform float uPal;",
      "float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}",
      "void main(){",
      "  vec2 uv=vUv; vec2 p=vUv-.5; p.x*=1.25;",
      "  float vignette=1.0-smoothstep(.29,.88,length(p*vec2(.75,.97)));",
      "  vec3 base=mix(vec3(.006,.010,.014),vec3(.014,.020,.025),vUv.y);",
      "  vec2 gp=vec2(.645,.55);",
      "  float g=exp(-dot((uv-gp)*vec2(1.2,.95),(uv-gp)*vec2(1.2,.95))*8.5);",
      "  float low=exp(-pow((uv.y-.32)*3.7,2.0))*exp(-pow((uv.x-.66)*1.9,2.0));",
      "  vec3 rose=vec3(.25,.115,.078); vec3 gold=vec3(.28,.20,.11); vec3 cold=vec3(.07,.155,.195);",
      "  vec3 tint=mix(rose,gold,clamp(uWarm,0.0,1.0)); tint=mix(tint,cold,clamp(uPal*.85,0.0,1.0));",
      "  vec3 col=base+tint*g*(.59+uWarm*.18)+tint*low*.24;",
      "  float haze=sin(uv.x*8.0+uTime*.035+sin(uv.y*6.0))*sin(uv.y*9.0-uTime*.027);",
      "  col+=vec3(.045,.036,.025)*(haze*.5+.5)*g*.20;",
      "  float grain=hash(gl_FragCoord.xy+fract(uTime)*.7)-.5;",
      "  col+=grain*.014+vec3(.014,.007,.002)*uFlare*g;",
      "  col*=mix(.68,1.0,vignette); col*=1.0+uFlare*.11;",
      "  gl_FragColor=vec4(max(col,0.0),1.0);",
      "}"
    ].join("\n")
  });
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), backdropMat); backdrop.frustumCulled = false; backdrop.renderOrder = -100; scene.add(backdrop);

  // Ornamental light ring behind the sculpture — thin, restrained, machined.
  const ringMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: shared.uTime, uFlare: shared.uPulse, uTint: { value: new THREE.Color("#edb987") } },
    vertexShader: "varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
    fragmentShader: [
      "precision highp float; varying vec2 vUv; uniform float uTime; uniform float uFlare; uniform vec3 uTint;",
      "void main(){",
      "  vec2 q=(vUv-.5)*2.0; float a=atan(q.y,q.x); float r=length(q);",
      "  float dash=smoothstep(.938,.954,r)*smoothstep(.968,.955,r);",
      "  float gap=smoothstep(.18,.32,fract(a*13.5/6.2831853+uTime*.016));",
      "  float dots=pow(.5+.5*sin(a*7.0+uTime*.19),24.0)*smoothstep(.985,.966,r)*smoothstep(.94,.958,r);",
      "  float v=dash*gap*.27+dots*.95;",
      "  gl_FragColor=vec4(uTint*v*(1.0+uFlare*2.2), v);",
      "}"
    ].join("\n")
  });
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(4.9, 4.9), ringMat); halo.position.set(0, 1.32, -.78); scene.add(halo);

  // A soft contact shadow anchors the plinth even without a shadow map.
  const shadowMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: "varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
    fragmentShader: "precision highp float; varying vec2 vUv; void main(){ float d=length((vUv-.5)*2.0); float a=smoothstep(1.0,.42,d)*.7; gl_FragColor=vec4(0.0,0.0,0.0,a); }"
  });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2), shadowMat); shadow.rotation.x = -Math.PI / 2; shadow.position.y = -.119; scene.add(shadow);

  // Direct ACES tone mapping. Each material renders its own highlights,
  // so facets stay crisp even on software GL.
  const composer = null, bloom = null;

  let W = window.innerWidth, H = window.innerHeight;
  let mode = "home";
  let tween = null;
  let userHasDragged = false;
  let playing = false;
  let currentPreset = "aurora";
  let flare = 0, flareAge = 0;
  let pointerNdc = { x: 0, y: 0 };
  let pointerId = null, downPoint = null, moved = 0;
  let reduced = reduceQuery.matches;
  let neutralPos = new THREE.Vector3();
  const isFine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  function viewOffsetPx() {
    if (mode === "detail") return { x: 0, y: 0 };
    if (W <= 700) return { x: 0, y: -H * .095 };
    if (W <= 900) return { x: 0, y: -H * .135 };
    return { x: -W * (W > 1300 ? .092 : .082), y: H * .012 };
  }
  function homeView() {
    const desktop = W > 900, mobile = W <= 700;
    const aspect = W / Math.max(1, H);
    const halfTan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    let r;
    if (desktop) r = Math.max(5.8, 2.62 / (2 * halfTan * aspect * .86));
    else if (mobile) r = 8.75;
    else r = 8.05;
    return { r, theta: desktop ? .455 : mobile ? .32 : .36, phi: desktop ? 1.32 : 1.27 };
  }
  function sphericalPos(view, center = target) {
    return new THREE.Vector3(center.x + view.r * Math.sin(view.phi) * Math.sin(view.theta), center.y + view.r * Math.cos(view.phi), center.z + view.r * Math.sin(view.phi) * Math.cos(view.theta));
  }
  function applyViewOffset() {
    const rect = canvas.getBoundingClientRect();
    const cw = Math.max(1, Math.round(rect.width)), ch = Math.max(1, Math.round(rect.height));
    const off = viewOffsetPx();
    camera.setViewOffset(cw, ch, off.x, off.y, cw, ch);
    camera.updateProjectionMatrix();
  }
  function setHomePose() {
    const view = homeView(); controls.target.copy(target);
    camera.position.copy(sphericalPos(view)); neutralPos.copy(camera.position); controls.update();
  }
  function applyLayout() {
    W = window.innerWidth; H = window.innerHeight;
    const mobile = W <= 700;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.7 : 2));
    const rect = canvas.getBoundingClientRect();
    const cw = Math.max(1, rect.width), ch = Math.max(1, rect.height);
    renderer.setSize(cw, ch, false);
    camera.aspect = cw / Math.max(1, ch);
    applyViewOffset();

    dust.material.uniforms.uPixelRatio.value = renderer.getPixelRatio();
    halo.position.set(0, 1.32, -.78); halo.scale.setScalar(W > 900 ? 1.08 : .82);
    if (!userHasDragged && mode === "home" && !tween) { setHomePose(); applyViewOffset(); }
  }
  function syncViewButtons() {
    app.dataset.view = mode;
    document.querySelectorAll("[data-view]").forEach(b => { const on = b.dataset.view === mode; b.classList.toggle("is-active", on); b.setAttribute("aria-pressed", String(on)); });
  }
  function goTo(name) {
    const desktop = W > 900;
    const fromPos = camera.position.clone(), fromTarget = controls.target.clone();
    const duration = 900;
    if (name === "home") {
      mode = "home"; userHasDragged = true; // lock parallax & resets while tween runs
      const view = homeView(); const toPos = sphericalPos(view);
      tween = { start: performance.now(), duration, fromPos, fromTarget, toPos, toTarget: target.clone(), finalize: "home" };
    } else if (name === "side") {
      mode = "side";
      const toPos = desktop ? new THREE.Vector3(.15, 1.42, 6.75) : new THREE.Vector3(.1, 1.41, 8.5);
      tween = { start: performance.now(), duration, fromPos, fromTarget, toPos, toTarget: new THREE.Vector3(0, 1.08, 0), finalize: null };
    } else if (name === "detail") {
      mode = "detail";
      const toTarget = desktop ? new THREE.Vector3(.46, 1.754, 0) : new THREE.Vector3(.33, 1.71, 0);
      const toPos = desktop ? new THREE.Vector3(1.16, 1.99, 2.78) : new THREE.Vector3(.68, 1.8, 2.95);
      tween = { start: performance.now(), duration, fromPos, fromTarget, toPos, toTarget, finalize: null };
    } else if (name === "rear") {
      mode = "rear";
      const toTarget = new THREE.Vector3(0, 1.09, 0);
      const toPos = desktop ? new THREE.Vector3(-4.1, 2.32, -5.8) : new THREE.Vector3(-4.4, 2.56, -6.3);
      tween = { start: performance.now(), duration, fromPos, fromTarget, toPos, toTarget, finalize: null };
    } else return;
    userHasDragged = true; applyViewOffset(); syncViewButtons();
  }
  function syncPalette() {
    document.querySelectorAll("[data-finish]").forEach(b => { const on = b.dataset.finish === currentPreset; b.classList.toggle("is-active", on); b.setAttribute("aria-pressed", String(on)); });
    const p = PALETTES[currentPreset]; $("finishName").textContent = p.label;
    backdropMat.uniforms.uWarm.value = currentPreset === "arctic" ? .12 : currentPreset === "solar" ? .92 : .55;
    backdropMat.uniforms.uPal.value = currentPreset === "arctic" ? 1 : 0;
    ringMat.uniforms.uTint.value.set(currentPreset === "arctic" ? "#a7d9ee" : currentPreset === "solar" ? "#ffd18d" : "#edb987");
    dust.material.uniforms.uTint.value.set(currentPreset === "arctic" ? "#d1ecff" : "#ffd8a1");
    document.documentElement.dataset.finish = currentPreset;
  }
  function applyPalette(key) {
    if (!PALETTES[key]) return;
    currentPreset = key; const v = PALETTES[key].values;
    for (const name of Object.keys(v)) {
      const m = mat[name]; if (!m) continue; const u = m.uniforms;
      if ("base" in v[name]) u.uBase.value.set(v[name].base);
      if ("tint" in v[name]) u.uTint.value.set(v[name].tint);
      if ("iri" in v[name]) u.uIridescence.value = v[name].iri;
      if ("ior" in v[name]) u.uIor.value = v[name].ior;
      if ("dispersion" in v[name]) u.uDispersion.value = v[name].dispersion;
      if ("exposure" in v[name]) u.uExposure.value = v[name].exposure * .07;
    }
    syncPalette();
  }

  function triggerShine() {
    flare = 1; flareAge = 0; shared.uPulse.value = 1; shared.uPulseAge.value = 0;
    app.classList.add("is-flaring");
    clearTimeout(triggerShine.timeout);
    triggerShine.timeout = setTimeout(() => app.classList.remove("is-flaring"), 1750);
    $("liveStatus").textContent = "一道金色高光依次掠过鹈鹕、钻石车架和展示台。";
  }

  // Buttons & keyboard
  document.querySelectorAll("[data-view]").forEach(b => b.addEventListener("click", () => goTo(b.dataset.view)));
  document.querySelectorAll("[data-finish]").forEach(b => b.addEventListener("click", () => applyPalette(b.dataset.finish)));
  $("shadeButton").addEventListener("click", triggerShine);
  $("turntableButton").addEventListener("click", () => {
    playing = !playing; $("turntableButton").classList.toggle("is-active", playing);
    $("turntableButton").setAttribute("aria-pressed", String(playing));
    $("turntableLabel").textContent = playing ? "暂停旋转" : "自动旋转";
  });
  const drawer = $("notesPanel"), scrim = $("drawerScrim"), notesToggle = $("notesToggle");
  if ("inert" in drawer) drawer.inert = true;
  function setDrawer(open) {
    app.classList.toggle("notes-open", open); drawer.setAttribute("aria-hidden", String(!open));
    scrim.hidden = !open; notesToggle.setAttribute("aria-expanded", String(open));
    if ("inert" in drawer) drawer.inert = !open;
    if (open) requestAnimationFrame(() => $("closeNotes").focus({ preventScroll: true }));
    else notesToggle.focus({ preventScroll: true });
  }
  notesToggle.addEventListener("click", () => setDrawer(!app.classList.contains("notes-open")));
  $("closeNotes").addEventListener("click", () => setDrawer(false));
  scrim.addEventListener("click", () => setDrawer(false));
  document.addEventListener("keydown", e => {
    const notesActive = app.classList.contains("notes-open");
    const exportActive = app.classList.contains("export-open");
    if (notesActive || exportActive) {
      const activeDialog = exportActive ? $("exportPanel") : drawer;
      if (e.key === "Escape") { exportActive ? setExport(false) : setDrawer(false); return; }
      if (e.key === "Tab") {
        const focusables = [...activeDialog.querySelectorAll("button, a[href], [tabindex=\"0\"]")].filter(el => !el.disabled && el.offsetParent !== null);
        if (focusables.length) {
          const first = focusables[0], last = focusables[focusables.length - 1];
          if (e.shiftKey && (document.activeElement === first || !activeDialog.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && (document.activeElement === last || !activeDialog.contains(document.activeElement))) { e.preventDefault(); first.focus(); }
        }
      }
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target && ["INPUT", "TEXTAREA"].includes(e.target.tagName)) return;
    if (e.key.toLowerCase() === "r") { $("turntableButton").click(); }
    else if (e.key.toLowerCase() === "s") triggerShine();
    else if (e.key === "1") goTo("home"); else if (e.key === "2") goTo("side"); else if (e.key === "3") goTo("detail");
  });

  const exportPanel = $("exportPanel"), exportScrim = $("exportScrim");
  let lastExportUrl = "", lastExportFilename = "gilded-velocity.png", exportReturnFocus = null;
  if ("inert" in exportPanel) exportPanel.inert = true;
  function setExport(open) {
    app.classList.toggle("export-open", open); exportPanel.setAttribute("aria-hidden", String(!open));
    exportScrim.hidden = !open; if ("inert" in exportPanel) exportPanel.inert = !open;
    if (open) requestAnimationFrame(() => $("closeExport").focus({ preventScroll: true }));
    else {
      const back = exportReturnFocus && exportReturnFocus !== document.body && document.contains(exportReturnFocus) ? exportReturnFocus : $("saveButton");
      back.focus({ preventScroll: true });
    }
  }
  function startExportDownload() {
    const link = $("exportLink"); if (!lastExportUrl) return;
    link.download = lastExportFilename; link.click();
    toast("已发起下载；如被拦截，可右键图片另存");
  }
  function openExport() {
    try {
      // Render a composed landscape keepsake from the current camera angle and finish.
      if (playing) $("turntableButton").click();
      tween = null; renderFrame(performance.now(), 0);
      // The main view is composed to leave room for editorial copy. For the wall print,
      // render the very same camera and materials once more into the full 16:9 frame.
      const outputW = 1920, outputH = 1080;
      const sheet = document.createElement("canvas"); sheet.width = outputW; sheet.height = outputH;
      const sctx = sheet.getContext("2d");
      if (!sctx) throw new Error("Canvas 2D unavailable");
      const exportSize = renderer.getSize(new THREE.Vector2());
      const exportPixelRatio = renderer.getPixelRatio();
      const exportAspect = camera.aspect;
      let exportRendered = false;
      try {
        renderer.setPixelRatio(1); renderer.setSize(outputW, outputH, false);
        camera.aspect = outputW / outputH; camera.clearViewOffset(); camera.updateProjectionMatrix();
        dust.material.uniforms.uPixelRatio.value = 1;
        halo.scale.setScalar(1.16);
        controls.update(); renderer.render(scene, camera);
        sctx.drawImage(canvas, 0, 0, outputW, outputH); exportRendered = true;
      } catch (renderError) {
        console.warn("Native-size export unavailable, using viewport crop", renderError);
        const sw = canvas.width, sh = canvas.height; const targetAspect = outputW / outputH;
        let cw = sw, ch = cw / targetAspect; if (ch > sh) { ch = sh; cw = ch * targetAspect; }
        sctx.imageSmoothingQuality = "high"; sctx.drawImage(canvas, (sw - cw) * .62, (sh - ch) * .5, cw, ch, 0, 0, outputW, outputH);
      } finally {
        renderer.setPixelRatio(exportPixelRatio); renderer.setSize(exportSize.x, exportSize.y, false);
        camera.aspect = exportAspect; applyViewOffset(); camera.updateProjectionMatrix();
        dust.material.uniforms.uPixelRatio.value = exportPixelRatio;
        halo.scale.setScalar(W > 900 ? 1.08 : .82);
        renderFrame(performance.now(), 0);
      }
      // Recessed wordmark, kept small and well clear of the sculpture silhouette.
      if (exportRendered) {
        sctx.fillStyle = "rgba(246,225,190,.72)"; sctx.textBaseline = "middle"; sctx.font = "500 17px Georgia, serif";
        sctx.fillText("G I L D E D   V E L O C I T Y", 53, 61);
        sctx.fillStyle = "rgba(219,189,147,.52)"; sctx.font = "500 12px Segoe UI, sans-serif";
        sctx.fillText("T H E   G I L D E D   P E D A L   /   N° 01", 53, 1023);
        sctx.textAlign = "right"; sctx.fillText(PALETTES[currentPreset].label.toUpperCase(), outputW - 53, 1023);
      }
      sheet.toBlob(blob => {
        if (!blob) { toast("保存失败，请重试"); return; }
        const url = URL.createObjectURL(blob);
        if (lastExportUrl) URL.revokeObjectURL(lastExportUrl);
        lastExportUrl = url; lastExportFilename = "gilded-velocity-" + currentPreset + ".png";
        $("exportImage").src = url; $("exportImage").alt = PALETTES[currentPreset].label + " 表面光泽下的金属鹈鹕与钻石自行车，共 1920 × 1080 像素";
        $("exportFinish").textContent = PALETTES[currentPreset].label;
        if (!app.classList.contains("export-open")) {
          const owner = document.activeElement;
          exportReturnFocus = owner && owner !== document.body && (owner.id === "saveButton" || owner.id === "saveButtonMobile") ? owner : $("saveButton");
          setExport(true);
        }
        $("liveStatus").textContent = "当前雕塑画面已生成预览，可下载为 1920 × 1080 的 PNG 图片。";
      }, "image/png");
    } catch (err) { toast("此浏览器暂时无法导出画面"); console.warn(err); }
  }
  $("saveButton").addEventListener("click", openExport);
  $("saveButtonMobile").addEventListener("click", openExport);
  $("exportDownload").addEventListener("click", startExportDownload);
  $("closeExport").addEventListener("click", () => setExport(false));
  exportScrim.addEventListener("click", () => setExport(false));
  const toastEl = $("toast"); let toastTimer = 0;
  function toast(msg) { toastEl.textContent = msg; toastEl.classList.add("is-visible"); clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove("is-visible"), 2300); }

  // Pointer interaction: drag to orbit, wheel/pinch to zoom, a simple click makes a glint.
  canvas.addEventListener("pointerdown", e => { downPoint = { x: e.clientX, y: e.clientY }; moved = 0; pointerId = e.pointerId; });
  canvas.addEventListener("pointermove", e => {
    if (downPoint && e.pointerId === pointerId) moved = Math.max(moved, Math.hypot(e.clientX - downPoint.x, e.clientY - downPoint.y));
  });
  canvas.addEventListener("pointerup", e => {
    const wasClick = downPoint && moved < 6;
    downPoint = null; pointerId = null;
    if (!wasClick) return;
    const r = canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    const ray = new THREE.Raycaster(); ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObject(rig, true);
    if (hit.length) triggerShine();
  });
  canvas.addEventListener("pointercancel", () => { downPoint = null; pointerId = null; });
  controls.addEventListener("start", () => {
    if (tween) tween = null;
    userHasDragged = true;
    if (mode !== "free") { mode = "free"; syncViewButtons(); }
    app.classList.add("is-orbiting");
  });
  canvas.addEventListener("wheel", () => { userHasDragged = true; if (mode !== "free" && mode !== "detail") { mode = "free"; syncViewButtons(); } }, { passive: true });
  controls.addEventListener("end", () => app.classList.remove("is-orbiting"));

  window.addEventListener("resize", () => { cancelAnimationFrame(resizeRaf); resizeRaf = requestAnimationFrame(() => { applyLayout(); }); });
  let resizeRaf = 0;
  window.addEventListener("pointermove", e => { if (!isFine || reduced || e.pointerType === "touch") return; pointerNdc.x = e.clientX / W * 2 - 1; pointerNdc.y = -(e.clientY / H) * 2 + 1; }, { passive: true });
  window.addEventListener("pointerleave", () => { pointerNdc.x = 0; pointerNdc.y = 0; });
  reduceQuery.addEventListener?.("change", e => { reduced = e.matches; });

  // Rendering
  let lastTime = performance.now(), rafId = 0, running = true;
  const desired = new THREE.Vector3();
  function renderFrame(now, dt) {
    shared.uTime.value += dt;
    dust.material.uniforms.uTime.value = shared.uTime.value;
    if (playing && !reduced && Math.abs(dt) > 0) rig.rotation.y += dt * .19;
    if (tween) {
      const k = clamp((now - tween.start) / tween.duration, 0, 1), e = easeInOut(k);
      camera.position.lerpVectors(tween.fromPos, tween.toPos, e);
      controls.target.lerpVectors(tween.fromTarget, tween.toTarget, e);
      if (k >= 1) { const done = tween; tween = null; userHasDragged = false; if (done.finalize === "home") { userHasDragged = false; neutralPos.copy(camera.position); } }
    } else if (mode === "home" && !reduced && isFine && !playing && !downPoint && dt > 0) {
      desired.copy(neutralPos);
      desired.x += Math.sin(shared.uTime.value * .34) * .038 + pointerNdc.x * .065;
      desired.y += Math.cos(shared.uTime.value * .29) * .024 + pointerNdc.y * .042;
      camera.position.lerp(desired, Math.min(1, dt * .95));
    }
    if (flare > 0) { flare = Math.max(0, flare - dt * .47); flareAge += dt; }
    shared.uPulse.value = flare; shared.uPulseAge.value = flareAge;
    shared.uPulseOrigin.value.set(-1.6, 1.38, 0);
    backdropMat.uniforms.uFlare.value = flare;
    dust.material.uniforms.uFlare.value = flare;
    halo.rotation.z += dt * .03;
    controls.update();
    renderer.render(scene, camera);
  }
  function frame(now) {
    if (!running) return;
    const dt = Math.min(.05, Math.max(0, (now - lastTime) / 1000)); lastTime = now;
    renderFrame(now, dt);
    rafId = requestAnimationFrame(frame);
  }

  applyPalette("aurora");
  applyLayout();
  lastTime = performance.now();
  renderFrame(lastTime, 0);
  app.classList.add("is-ready");
  status.textContent = "3D 雕塑已加载";
  rafId = requestAnimationFrame(frame);

  // Diagnostics & visual QA handle; normal use does not depend on it.
  window.__GILDED__ = {
    renderer, scene, camera, controls, rig, bike, bird, mat, shared, composer, bloom,
    getMode: () => mode, getPreset: () => currentPreset, getPlaying: () => playing, getFlare: () => flare,
    setView: goTo, setFinish: applyPalette, shine: triggerShine, setDrawer, setExport, openExport, renderNow: () => renderFrame(performance.now(), 0),
    drawInfo: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures }),
    setOrbit: (theta, phi, r, ty = 1.08) => {
      if (tween) tween = null; userHasDragged = true; mode = "free"; syncViewButtons();
      camera.aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight); applyViewOffset();
      controls.target.set(0, ty, 0); camera.position.copy(sphericalPos({ r, theta, phi }, controls.target)); controls.update();
    },
    dispose: () => { running = false; cancelAnimationFrame(rafId); controls.dispose(); renderer.dispose(); disposeStudio(studio); }
  };

  if (window.location.search.includes("debug=1")) { window.__GILDED__.setOrbit(0, 1.45, 6.4, 1.08); }
}

try { boot(); } catch (err) {
  console.error(err);
  app.classList.add("has-error");
  $("loader")?.classList.add("is-hidden");
  $("errorMessage").textContent = "此设备或浏览器未能启动 WebGL。请启用硬件加速，或换用最新版 Chrome / Edge 再试。";
}

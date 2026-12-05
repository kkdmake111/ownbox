  // Studio scene in plain three.js (r169, served from /vendor): an open kraft box on light paper, a card lowered into it.
  // The canvas is transparent; the page turns it black-and-white with a CSS filter (.scene), like the reference photo.
  const sceneEl = document.getElementById("scene");
  const mountEl = document.getElementById("r3f");

  function hasWebGL() {
    try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); }
    catch (e) { return false; }
  }

  async function start() {
    if (!sceneEl || !mountEl) return;
    if (!hasWebGL()) { sceneEl.classList.add("failed"); return; }
    const THREE = await import("/vendor/three.module.min.js");
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const TAU = Math.PI * 2;
    let paused = !!(window.ownbox && window.ownbox.paused), visible = true;
    const recMode = !!(window.ownbox && window.ownbox.rec);
    const still = () => reduce || paused;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.cssText = "display:block;width:100%;height:100%";
    mountEl.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 1000);
    camera.position.set(0, 1.5, 5.3);
    const LOOK = new THREE.Vector3(0, 0.82, 0);
    camera.lookAt(LOOK);

    scene.add(new THREE.AmbientLight(0xffffff, 0.55));
    scene.add(new THREE.HemisphereLight(0xffffff, 0x9a9a9a, 0.6));
    const back = new THREE.DirectionalLight(0xffffff, 1.4); back.position.set(1.5, 2.5, -4); scene.add(back);

    // Key light: a spotlight projecting a blinds pattern (gobo from a canvas)
    const gobo = document.createElement("canvas"); gobo.width = gobo.height = 256;
    const g2 = gobo.getContext("2d");
    g2.fillStyle = "#000"; g2.fillRect(0, 0, 256, 256); g2.fillStyle = "#fff";
    for (let i = 6; i < 256; i += 30) g2.fillRect(0, i, 256, 18);
    const blinds = new THREE.CanvasTexture(gobo); blinds.colorSpace = THREE.SRGBColorSpace;
    const key = new THREE.SpotLight(0xffffff, 140, 0, 0.62, 0.3, 2);
    key.position.set(-2.6, 4.2, 3.2); key.map = blinds; key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0004;
    scene.add(key, key.target);

    const std = (color, roughness, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });

    // Floor
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.22 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -0.8; floor.receiveShadow = true; scene.add(floor);

    // Open box with four flaps
    const box = new THREE.Group(); box.rotation.y = 0.7; box.position.y = 0.05; scene.add(box);
    // Natural kraft cardboard: warm brown body, slightly different flap tones, a paper label band and a dark opening
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.1, 1.3), std("#6E4F33", 0.92)); body.castShadow = body.receiveShadow = true; box.add(body);
    const band = new THREE.Mesh(new THREE.BoxGeometry(1.312, 0.2, 1.312), std("#D9D2C6", 0.8)); band.position.y = -0.14; band.castShadow = true; box.add(band);
    const opening = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 1.24), std("#1E140B", 1)); opening.rotation.x = -Math.PI / 2; opening.position.y = 0.552; box.add(opening);
    const top = 0.55, e = 0.65, A = 2.2;
    function flap(hinge, axis, angle, size, offset, color) {
      const h = new THREE.Group(); h.position.set(...hinge);
      if (axis === "z") h.rotation.z = angle; else h.rotation.x = angle;
      const m = new THREE.Mesh(new THREE.BoxGeometry(...size), std(color, 0.9)); m.position.set(...offset);
      m.castShadow = m.receiveShadow = true; h.add(m); box.add(h);
    }
    flap([-e, top, 0], "z", A, [0.65, 0.03, 1.28], [0.325, 0, 0], "#7A5A3B");
    flap([e, top, 0], "z", -A, [0.65, 0.03, 1.28], [-0.325, 0, 0], "#5E4329");
    flap([0, top, e], "x", A, [1.28, 0.03, 0.65], [0, 0, -0.325], "#80603F");
    flap([0, top, -e], "x", -A, [1.28, 0.03, 0.65], [0, 0, 0.325], "#553B23");

    // A paper card standing in the open box: the brand certificate with the blogger's name
    const card = document.createElement("canvas"); card.width = 512; card.height = 640;
    const c2 = card.getContext("2d");
    const cardTex = new THREE.CanvasTexture(card); cardTex.colorSpace = THREE.SRGBColorSpace; cardTex.anisotropy = 4;
    const WIDE = "'Ownbox Wide', 'Inter Tight', Arial, sans-serif";
    function drawCard() {
      c2.fillStyle = "#F4F4F4"; c2.fillRect(0, 0, 512, 640);
      c2.fillStyle = "#111111"; c2.fillRect(0, 0, 512, 22);
      c2.textBaseline = "alphabetic";
      c2.font = "700 24px " + WIDE; c2.fillText("OWNBOX · ПАРТИЯ № 001", 44, 92);
      c2.font = "800 98px " + WIDE; c2.fillText("ТВОЁ", 38, 222); c2.fillText("ИМЯ", 38, 318);
      c2.fillStyle = "#c4c4c4"; for (let y = 380; y <= 500; y += 40) c2.fillRect(44, y, 424 - (y % 80 ? 90 : 0), 4);
      c2.strokeStyle = "#111111"; c2.lineWidth = 6; c2.beginPath(); c2.arc(392, 556, 54, 0, TAU); c2.stroke();
      c2.fillStyle = "#111111"; c2.font = "800 30px " + WIDE; c2.textAlign = "center"; c2.fillText("№1", 392, 567); c2.textAlign = "left";
      cardTex.needsUpdate = true;
    }
    drawCard();
    if (document.fonts && document.fonts.load) document.fonts.load("800 98px 'Ownbox Wide'", "ТВОЁ ИМЯ").then(() => { drawCard(); if (!running) renderer.render(scene, camera); }).catch(() => {});
    const plain = std("#EDEAE3", 0.9);
    const front = new THREE.MeshStandardMaterial({ map: cardTex, roughness: 0.85 });
    const note = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.925, 0.012), [plain, plain, plain, plain, front, plain]);
    // The card hangs on a thread from a point high above the box and is lowered into it, on a loop.
    // It lives outside the spinning box so its face stays toward the viewer; it rides the box's bob.
    const noteHolder = new THREE.Group(); noteHolder.position.y = box.position.y; scene.add(noteHolder);
    const HALF = 0.4625, ANCHOR_Y = 8, REST_Y = top + 0.62 + HALF, START_Y = REST_Y + 3.6;
    const anchor = new THREE.Group(); anchor.position.set(0.04, ANCHOR_Y, -0.05); noteHolder.add(anchor);
    const threadMat = new THREE.MeshBasicMaterial({ color: "#111111", transparent: true, opacity: 0.9, depthWrite: false });
    const threadGeo = new THREE.CylinderGeometry(0.005, 0.005, 1, 6); threadGeo.translate(0, -0.5, 0);
    const thread = new THREE.Mesh(threadGeo, threadMat); anchor.add(thread);
    const hang = new THREE.Group(); anchor.add(hang);           // attach point at the card's top edge
    note.position.set(0, -HALF, 0); note.castShadow = note.receiveShadow = true; hang.add(note);
    const clamp01 = (v) => Math.min(1, Math.max(0, v));
    const smooth = (a, b, v) => { const x = clamp01((v - a) / (b - a)); return x * x * (3 - 2 * x); };
    const outBack = (x) => { const c = 1.15, d = c + 1; return 1 + d * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
    const CYCLE = 12;
    let at = reduce ? 6 : 0;                                      // animation clock, frozen while paused
    function placeNote(time) {
      const u = time % CYCLE;
      let y;
      if (u < 3.2) y = START_Y + (REST_Y - START_Y) * outBack(u / 3.2);                   // lowered in, dips and settles
      else if (u < 10.6) y = REST_Y;                                                        // resting in the box
      else { const k = (u - 10.6) / 1.4; y = REST_Y + (START_Y - REST_Y) * k * k * k; }  // pulled back up
      const settle = u < 10.6 ? smooth(2.4, 3.6, u) : 1 - smooth(10.2, 10.9, u);
      const len = ANCHOR_Y - y;
      thread.scale.y = len; hang.position.y = -len;
      threadMat.opacity = 0.9 * (u < 10.6 ? 1 - smooth(3.6, 4.4, u) : smooth(10, 10.5, u));
      thread.visible = threadMat.opacity > 0.01;
      const amp = 0.03 * (1 - settle);                                                      // pendulum sway on the thread
      anchor.rotation.z = amp * Math.sin(time * 1.9);
      anchor.rotation.x = amp * 0.5 * Math.cos(time * 1.4);
      hang.rotation.set(-0.2 * settle, -0.18 + Math.sin(time * 0.6) * (0.3 - 0.18 * settle), 0.08 * settle);
    }
    placeNote(at);

    // White rim light from behind and a soft fill from the left
    const rim = new THREE.PointLight(0xffffff, 30, 10, 2);
    const warm = new THREE.PointLight(0xffffff, 5, 7, 2); warm.position.set(-2.4, 0.6, 2.2); scene.add(warm);
    rim.position.set(2.1, 1.6, -2.2); scene.add(rim);

    // Pointer in -1..1 over the canvas, like R3F's state.pointer
    const pointer = { x: 0, y: 0 };
    addEventListener("pointermove", (ev) => {
      const r = renderer.domElement.getBoundingClientRect();
      if (!r.width) return;
      pointer.x = ((ev.clientX - r.left) / r.width) * 2 - 1;
      pointer.y = -((ev.clientY - r.top) / r.height) * 2 + 1;
    }, { passive: true });

    function resize() {
      const w = mountEl.clientWidth, hh = mountEl.clientHeight;
      if (!w || !hh) return;
      renderer.setSize(w, hh, false); camera.aspect = w / hh; camera.updateProjectionMatrix(); camera.lookAt(LOOK);
      if (!running) renderer.render(scene, camera);
    }

    const clock = new THREE.Clock();
    let running = false;
    function frame() {
      const d = clock.getDelta(), t = clock.elapsedTime;
      if (!still()) {
        key.position.x += (-2.6 + pointer.x * 1.6 - key.position.x) * 0.06;
        key.position.y += (4.2 + pointer.y * 0.6 - key.position.y) * 0.06;
                box.rotation.y += d * 0.35;
        box.position.y = 0.05 + Math.sin(t * 1.1) * 0.06;
        noteHolder.position.y = box.position.y;
        at += Math.min(d, 0.1); placeNote(at);
      }
      renderer.render(scene, camera);
    }
    function sync() {
      const want = !reduce && visible && !paused;
      if (want && !running) { clock.getDelta(); renderer.setAnimationLoop(frame); running = true; }
      else if (!want && running) { renderer.setAnimationLoop(null); running = false; }
    }

    new ResizeObserver(resize).observe(mountEl);
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; sync(); }).observe(sceneEl);
    addEventListener("ownbox:motion", (ev) => { paused = ev.detail.paused; sync(); });
    resize(); frame(); sync();
    sceneEl.classList.add("ready");
  }

  start().catch(() => { if (sceneEl) sceneEl.classList.add("failed"); });   // the static SVG replaces the skeleton

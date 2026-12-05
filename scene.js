  // Noir scene in plain three.js (r169, served from /vendor): spotlight through blinds, rain, ring, open box.
  const sceneEl = document.getElementById("scene");
  const mountEl = document.getElementById("r3f");

  function hasWebGL() {
    try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); }
    catch (e) { return false; }
  }

  async function start() {
    if (!sceneEl || !mountEl || !hasWebGL()) return;
    const THREE = await import("/vendor/three.module.min.js");
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const TAU = Math.PI * 2;
    let paused = !!(window.ownbox && window.ownbox.paused), visible = true;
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
    scene.fog = new THREE.Fog("#15171E", 6, 13);
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 1000);
    camera.position.set(0, 1.15, 6.2);

    scene.add(new THREE.AmbientLight(0xfff4e8, 0.3));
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
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), std("#1C1F27", 0.95));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -0.8; floor.receiveShadow = true; scene.add(floor);

    // Segmented ring behind the box
    const ringHolder = new THREE.Group(); ringHolder.position.set(0, 0.55, -1.3);
    const ring = new THREE.Group(); ringHolder.add(ring); scene.add(ringHolder);
    const n = 10, arc = (TAU / n) * 0.82, segGeo = new THREE.TorusGeometry(1.45, 0.045, 10, 40, arc), segMat = std("#8C92AC", 0.3, 0.55);
    for (let i = 0; i < n; i++) { const s = new THREE.Mesh(segGeo, segMat); s.rotation.z = (i * TAU) / n; s.castShadow = true; ring.add(s); }

    // Open box with four flaps
    const box = new THREE.Group(); box.rotation.y = 0.7; box.position.y = 0.05; scene.add(box);
    // Natural kraft cardboard: warm brown body, slightly different flap tones, a paper label band and a dark opening
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.1, 1.3), std("#C49A6C", 0.92)); body.castShadow = body.receiveShadow = true; box.add(body);
    const band = new THREE.Mesh(new THREE.BoxGeometry(1.312, 0.2, 1.312), std("#EDE6DA", 0.8)); band.position.y = -0.14; band.castShadow = true; box.add(band);
    const opening = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 1.24), std("#5A3E25", 1)); opening.rotation.x = -Math.PI / 2; opening.position.y = 0.552; box.add(opening);
    const top = 0.55, e = 0.65, A = 2.2;
    function flap(hinge, axis, angle, size, offset, color) {
      const h = new THREE.Group(); h.position.set(...hinge);
      if (axis === "z") h.rotation.z = angle; else h.rotation.x = angle;
      const m = new THREE.Mesh(new THREE.BoxGeometry(...size), std(color, 0.9)); m.position.set(...offset);
      m.castShadow = m.receiveShadow = true; h.add(m); box.add(h);
    }
    flap([-e, top, 0], "z", A, [0.65, 0.03, 1.28], [0.325, 0, 0], "#CDA678");
    flap([e, top, 0], "z", -A, [0.65, 0.03, 1.28], [-0.325, 0, 0], "#B88B5C");
    flap([0, top, e], "x", A, [1.28, 0.03, 0.65], [0, 0, -0.325], "#D4AE80");
    flap([0, top, -e], "x", -A, [1.28, 0.03, 0.65], [0, 0, 0.325], "#B08354");

    // A paper card standing in the open box: the brand certificate with the blogger's name
    const card = document.createElement("canvas"); card.width = 512; card.height = 640;
    const c2 = card.getContext("2d");
    const cardTex = new THREE.CanvasTexture(card); cardTex.colorSpace = THREE.SRGBColorSpace; cardTex.anisotropy = 4;
    function drawCard() {
      c2.fillStyle = "#F6F4EF"; c2.fillRect(0, 0, 512, 640);
      c2.fillStyle = "#A6DCF5"; c2.fillRect(0, 0, 512, 22);
      c2.fillStyle = "#15171E"; c2.textBaseline = "alphabetic";
      c2.font = "600 26px 'Source Serif 4', Georgia, serif"; c2.fillText("OWNBOX · ПАРТИЯ № 001", 44, 92);
      c2.font = "italic 900 86px 'Playfair Display', Georgia, serif"; c2.fillText("Твоё", 40, 214); c2.fillText("имя", 40, 302);
      c2.fillStyle = "#bdbab2"; for (let y = 372; y <= 492; y += 40) c2.fillRect(44, y, 424 - (y % 80 ? 90 : 0), 4);
      c2.strokeStyle = "#8C92AC"; c2.lineWidth = 6; c2.beginPath(); c2.arc(392, 552, 56, 0, TAU); c2.stroke();
      c2.fillStyle = "#8C92AC"; c2.font = "italic 900 34px 'Playfair Display', Georgia, serif"; c2.textAlign = "center"; c2.fillText("№1", 392, 564); c2.textAlign = "left";
      cardTex.needsUpdate = true;
    }
    drawCard();
    if (document.fonts && document.fonts.load) Promise.all([document.fonts.load("italic 900 86px 'Playfair Display'", "Твоё"), document.fonts.load("600 26px 'Source Serif 4'", "ПАРТИЯ")]).then(() => { drawCard(); if (!running) renderer.render(scene, camera); }).catch(() => {});
    const plain = std("#EDEAE3", 0.9);
    const front = new THREE.MeshStandardMaterial({ map: cardTex, roughness: 0.85 });
    const note = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.925, 0.012), [plain, plain, plain, plain, front, plain]);
    // The card hangs on a thread from a point high above the box and is lowered into it, on a loop.
    // It lives outside the spinning box so its face stays toward the viewer; it rides the box's bob.
    const noteHolder = new THREE.Group(); noteHolder.position.y = box.position.y; scene.add(noteHolder);
    const HALF = 0.4625, ANCHOR_Y = 8, REST_Y = top + 0.62 + HALF, START_Y = REST_Y + 3.6;
    const anchor = new THREE.Group(); anchor.position.set(0.04, ANCHOR_Y, -0.05); noteHolder.add(anchor);
    const threadMat = new THREE.MeshBasicMaterial({ color: "#F8F8FF", transparent: true, opacity: 0.9, depthWrite: false });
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

    // Freezing-blue rim light from behind and a soft warm fill that flatters the kraft
    const rim = new THREE.PointLight(0xa6dcf5, 40, 10, 2);
    const warm = new THREE.PointLight(0xffd2a0, 6, 7, 2); warm.position.set(-2.4, 0.6, 2.2); scene.add(warm);
    rim.position.set(2.1, 1.6, -2.2); scene.add(rim);

    // Rain: one instanced mesh
    const count = 380, dummy = new THREE.Object3D();
    const rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.006, 0.34, 0.006),
      new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.26, depthWrite: false }), count);
    rain.frustumCulled = false; scene.add(rain);
    const drops = Array.from({ length: count }, () => ({ x: (Math.random() - 0.5) * 10, y: Math.random() * 7.5 - 2.6, z: -4 + Math.random() * 5, s: 4 + Math.random() * 3 }));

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
      renderer.setSize(w, hh, false); camera.aspect = w / hh; camera.updateProjectionMatrix();
      if (!running) renderer.render(scene, camera);
    }

    const clock = new THREE.Clock();
    let running = false;
    function frame() {
      const d = clock.getDelta(), t = clock.elapsedTime;
      if (!still()) {
        key.position.x += (-2.6 + pointer.x * 1.6 - key.position.x) * 0.06;
        key.position.y += (4.2 + pointer.y * 0.6 - key.position.y) * 0.06;
        ring.rotation.z -= d * 0.18;
        box.rotation.y += d * 0.35;
        box.position.y = 0.05 + Math.sin(t * 1.1) * 0.06;
        noteHolder.position.y = box.position.y;
        at += Math.min(d, 0.1); placeNote(at);
      }
      const dt = Math.min(d, 0.05), move = !still();
      for (let i = 0; i < count; i++) {
        const p = drops[i];
        if (move) { p.y -= p.s * dt; if (p.y < -2.6) p.y = 4.9; }
        dummy.position.set(p.x, p.y, p.z); dummy.rotation.z = 0.1; dummy.updateMatrix();
        rain.setMatrixAt(i, dummy.matrix);
      }
      rain.instanceMatrix.needsUpdate = true;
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

  start().catch(() => { /* the SVG fallback stays visible */ });

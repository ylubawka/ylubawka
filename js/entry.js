/* Улыбашка: 3D-сцены сайта (на three.js + skinview3d)
   1) runIntro: комната-диорама, я сижу за компьютером, камера влетает в монитор
   2) createHero: большой скин: тянется мышью, голова следит за курсором, кнопки поворота, взмах рукой по клику */
import * as THREE from 'three';
import { SkinViewer, FunctionAnimation } from 'skinview3d';

/* ---------- маленькие помощники ---------- */
function canvasTex(w, h, draw, opts) {
  opts = opts || {};
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if (opts.nearest !== false) { t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; }
  if (opts.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(opts.repeat[0], opts.repeat[1]); }
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const lam = (color, extra) => new THREE.MeshLambertMaterial(Object.assign({ color }, extra || {}));
const basic = (map) => new THREE.MeshBasicMaterial({ map });
function box(w, h, d, mat, x, y, z, parent) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  if (parent) parent.add(m);
  return m;
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (x) => x * x * (3 - 2 * x);
const rnd = (seed) => { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };

/* ---------- пиксельные текстуры ---------- */
function plankTexture() {
  return canvasTex(64, 64, (g, w, h) => {
    const r = rnd(7);
    g.fillStyle = '#6a4a32'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) {
      for (let x = 0; x < w; x += 32) {
        const off = ((y / 16) % 2) * 16;
        const tone = 70 + Math.floor(r() * 22);
        g.fillStyle = `rgb(${tone + 34},${tone + 12},${tone - 12})`;
        const px = x + off - 16;
        g.fillRect(px, y, 32, 16);
        g.fillStyle = 'rgba(0,0,0,.28)';
        g.fillRect(px, y, 32, 1);
        g.fillRect(px, y, 1, 16);
      }
    }
    for (let i = 0; i < 90; i++) { g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(Math.floor(r() * w), Math.floor(r() * h), 2, 1); }
  }, { repeat: [6, 5] });
}
function wallTexture(base) {
  return canvasTex(32, 32, (g, w, h) => {
    const r = rnd(11);
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 14; i++) { g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,.02)' : 'rgba(0,0,0,.03)'; g.fillRect(Math.floor(r() * w), Math.floor(r() * h), 2, 2); }
  }, { repeat: [10, 6] });
}
function nightWindow() {
  return canvasTex(96, 72, (g, w, h) => {
    const r = rnd(3);
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, '#0b1230'); grd.addColorStop(1, '#2a2f5a');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 46; i++) { g.fillStyle = r() > 0.8 ? '#ffe9a8' : 'rgba(255,255,255,.75)'; g.fillRect(Math.floor(r() * w), Math.floor(r() * h * 0.8), 1, 1); }
    g.fillStyle = '#f3e7c2'; g.fillRect(68, 10, 10, 10); g.fillStyle = '#d6c99a'; g.fillRect(72, 14, 3, 3);
    g.fillStyle = '#0a0e22';
    for (let x = 0; x < w; x += 8) { const bh = 8 + Math.floor(r() * 14); g.fillRect(x, h - bh, 8, bh); }
    for (let i = 0; i < 30; i++) { g.fillStyle = '#e8a33d'; g.fillRect(Math.floor(r() * w), h - 3 - Math.floor(r() * 16), 1, 1); }
  });
}
function posterTexture(kind) {
  return canvasTex(32, 40, (g, w, h) => {
    g.fillStyle = '#2d2824'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#e8a33d'; g.fillRect(2, 2, w - 4, h - 4);
    g.fillStyle = '#1f1c19'; g.fillRect(4, 4, w - 8, h - 8);
    if (kind === 'smile') {
      g.fillStyle = '#e8a33d'; g.fillRect(10, 11, 4, 5); g.fillRect(18, 11, 4, 5);
      g.fillRect(8, 21, 2, 2); g.fillRect(10, 23, 12, 2); g.fillRect(22, 21, 2, 2);
    } else {
      g.fillStyle = '#9cc49a';
      g.fillRect(7, 9, 8, 2); g.fillStyle = '#e8a33d'; g.fillRect(9, 14, 12, 2);
      g.fillStyle = '#d8d2c6'; g.fillRect(9, 19, 6, 2); g.fillRect(17, 19, 7, 2); g.fillStyle = '#9cc49a'; g.fillRect(7, 24, 10, 2);
      g.fillStyle = '#e8a33d'; g.fillRect(9, 29, 8, 2);
    }
  });
}
function keyboardTexture() {
  return canvasTex(64, 24, (g, w, h) => {
    g.fillStyle = '#2b2a2a'; g.fillRect(0, 0, w, h);
    for (let y = 3; y < h - 2; y += 5) for (let x = 3; x < w - 3; x += 5) { g.fillStyle = (x + y) % 3 ? '#4a4846' : '#5a5755'; g.fillRect(x, y, 4, 4); }
    g.fillStyle = '#6a6663'; g.fillRect(14, h - 7, 34, 4);
  });
}

/* ---------- тексты на мониторах ---------- */
const CODE = [
  [['k', 'fun '], ['f', 'applyCurse'], ['', '(p: Player) {']],
  [['', '    '], ['k', 'val '], ['', 'c = curses.'], ['f', 'random'], ['', '()']],
  [['', '    c.'], ['f', 'apply'], ['', '(p)']],
  [['', '}']],
  [['c', '# telegram bot']],
  [['k', 'async def '], ['f', 'start'], ['', '(m):']],
  [['', '    '], ['k', 'await '], ['', 'm.'], ['f', 'answer'], ['s', '("Привет!")']],
  [['c', '// заказ принят ✓']],
];
const CODE_CHARS = [];
CODE.forEach((line, i) => {
  line.forEach((seg) => { for (const ch of seg[1]) CODE_CHARS.push([seg[0], ch]); });
  if (i < CODE.length - 1) CODE_CHARS.push(['', '\n']);
});
const COL = { '': '#d8d2c6', k: '#e8a33d', f: '#9cc49a', s: '#e0a96a', c: '#7d7466' };

function makeScreens() {
  const main = document.createElement('canvas'); main.width = 512; main.height = 320;
  const side = document.createElement('canvas'); side.width = 384; side.height = 256;
  const mt = new THREE.CanvasTexture(main); mt.colorSpace = THREE.SRGBColorSpace;
  const st = new THREE.CanvasTexture(side); st.colorSpace = THREE.SRGBColorSpace;
  const mg = main.getContext('2d'), sg = side.getContext('2d');
  function drawMain(n, t) {
    mg.fillStyle = '#12100e'; mg.fillRect(0, 0, 512, 320);
    mg.fillStyle = '#26221e'; mg.fillRect(0, 0, 512, 30);
    ['#c96a5a', '#d9b45a', '#7ab87a'].forEach((c, i) => { mg.fillStyle = c; mg.beginPath(); mg.arc(18 + i * 20, 15, 6, 0, 7); mg.fill(); });
    mg.fillStyle = '#8f8677'; mg.font = 'bold 15px monospace'; mg.fillText('curse.kt', 90, 20);
    mg.font = 'bold 21px monospace'; mg.textBaseline = 'top';
    let x = 20, y = 46, ln = 1;
    mg.fillStyle = '#4a443c'; mg.fillText(String(ln), 4, y);
    for (let i = 0; i < n; i++) {
      const [cls, ch] = CODE_CHARS[i];
      if (ch === '\n') { x = 20; y += 30; ln++; mg.fillStyle = '#4a443c'; mg.fillText(String(ln), 4, y); continue; }
      mg.fillStyle = COL[cls]; mg.fillText(ch, x, y); x += 12.6;
    }
    if (Math.floor(t * 2.4) % 2 === 0) { mg.fillStyle = '#e8a33d'; mg.fillRect(x + 1, y + 1, 10, 22); }
    mt.needsUpdate = true;
  }
  function drawSide(t) {
    sg.fillStyle = '#0e1511'; sg.fillRect(0, 0, 384, 256);
    sg.font = 'bold 17px monospace'; sg.textBaseline = 'top';
    const lines = [['#9cc49a', '$ python bot.py'], ['#d8d2c6', 'Бот запущен ✓'], ['#d8d2c6', 'polling...'], ['#e8a33d', '> новая заявка #1'], ['#d8d2c6', 'отправлено админу'], ['#9cc49a', '$ ./gradlew build'], ['#9cc49a', 'BUILD SUCCESSFUL']];
    const shown = Math.min(lines.length, Math.floor(t * 1.4));
    for (let i = 0; i < shown; i++) { sg.fillStyle = lines[i][0]; sg.fillText(lines[i][1], 14, 14 + i * 26); }
    if (Math.floor(t * 2) % 2 === 0) { sg.fillStyle = '#9cc49a'; sg.fillRect(14, 14 + shown * 26, 10, 18); }
    st.needsUpdate = true;
  }
  return { mt, st, drawMain, drawSide };
}

/* ---------- комната ---------- */
function buildRoom(scene) {
  const room = new THREE.Group();
  scene.add(room);

  // пол и стены
  const floor = new THREE.Mesh(new THREE.BoxGeometry(300, 2, 260), new THREE.MeshLambertMaterial({ map: plankTexture() }));
  floor.position.set(8, -22, 0); room.add(floor);
  const wallMat = new THREE.MeshLambertMaterial({ map: wallTexture('#6b6890') });
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(2, 130, 260), wallMat); backWall.position.set(62, 30, 0); room.add(backWall);
  const farWall = new THREE.Mesh(new THREE.BoxGeometry(300, 130, 2), new THREE.MeshLambertMaterial({ map: wallTexture('#625f86') })); farWall.position.set(8, 30, -50); room.add(farWall);
  box(110, 3, 1.2, lam(0x2a2420), 8, -20, -49, room);
  box(1.2, 3, 100, lam(0x2a2420), 60.6, -20, 0, room);

  // окно с ночным небом на дальней стене
  const frame = box(34, 26, 1.2, lam(0x241f1b), 2, 14, -48.8, room);
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(30, 22), basic(nightWindow())); sky.position.set(2, 14, -48.1); room.add(sky);
  box(1, 22, 0.6, lam(0x241f1b), 2, 14, -48, room); box(30, 1, 0.6, lam(0x241f1b), 2, 14, -48, room);
  box(38, 2, 3, lam(0x4a3f33), 2, 0.4, -47.5, room);

  // постеры на задней стене
  const p1 = new THREE.Mesh(new THREE.PlaneGeometry(12, 15), basic(posterTexture('smile'))); p1.position.set(60.8, 18, -20); p1.rotation.y = -Math.PI / 2; room.add(p1);
  const p2 = new THREE.Mesh(new THREE.PlaneGeometry(12, 15), basic(posterTexture('code'))); p2.position.set(60.8, 18, 22); p2.rotation.y = -Math.PI / 2; room.add(p2);
  // полка
  box(6, 1, 30, lam(0x4a3f33), 58, 30, 0, room);
  const colors = [0xc96a5a, 0xe8a33d, 0x7ab87a, 0x6a8fc9, 0xd8d2c6];
  colors.forEach((c, i) => box(4, 6 + (i % 2) * 2, 2.2, lam(c), 58, 33.5 + (i % 2), -11 + i * 2.6, room));

  // кресло
  const chairMat = lam(0x4a4440), chairDark = lam(0x2f2b28);
  box(14, 1.4, 14, lam(0x6a5e52), 1, -7.9, 0, room);
  box(1.4, 18, 14, lam(0x6a5e52), -6, 1.5, 0, room);
  box(0.8, 6, 1.4, chairDark, -3.5, -5, 6.2, room); box(0.8, 6, 1.4, chairDark, -3.5, -5, -6.2, room);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 12, 10), chairDark); pole.position.set(1, -14.6, 0); room.add(pole);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const arm = box(8, 0.9, 1.4, chairMat, 1 + Math.cos(a) * 4, -20.4, Math.sin(a) * 4, room); arm.rotation.y = -a;
    const wheel = new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 6), chairDark); wheel.position.set(1 + Math.cos(a) * 8, -21.2, Math.sin(a) * 8); room.add(wheel);
  }

  // стол
  const wood = lam(0x7a6650), woodDark = lam(0x5a4a3a);
  box(42, 2.2, 74, wood, 26, 1.3, 0, room);
  box(1.4, 22.5, 70, woodDark, 46, -10.6, 0, room);
  box(40, 22.5, 1.4, woodDark, 26, -10.6, 35, room);
  box(40, 22.5, 1.4, woodDark, 26, -10.6, -35, room);
  box(30, 1, 34, lam(0x2a2623), 20, 2.5, -2, room);   // коврик

  // клавиатура и мышь
  const kb = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.9, 17), [lam(0x2b2a2a), lam(0x2b2a2a), basic(keyboardTexture()), lam(0x2b2a2a), lam(0x2b2a2a), lam(0x2b2a2a)]);
  kb.position.set(10, 3.45, 0); room.add(kb);
  box(2.6, 1, 3.8, lam(0x39373a), 11, 3.5, 12.5, room);

  // мониторы
  const screens = makeScreens();
  const mon = new THREE.Group(); mon.position.set(25, 0, 0); room.add(mon);
  box(1.4, 15.5, 25, lam(0x1b1917), 0, 14.5, 0, mon);
  const mscr = new THREE.Mesh(new THREE.PlaneGeometry(23.4, 14.6), basic(screens.mt)); mscr.position.set(-0.75, 14.5, 0); mscr.rotation.y = -Math.PI / 2; mon.add(mscr);
  box(1.2, 5.5, 2.6, lam(0x1b1917), 1.3, 5.2, 0, mon);
  box(5, 0.7, 10, lam(0x1b1917), 1.3, 3, 0, mon);

  const mon2 = new THREE.Group(); mon2.position.set(24, 0, -23); mon2.rotation.y = 0.5; room.add(mon2);
  box(1.2, 11.5, 17, lam(0x1b1917), 0, 12.5, 0, mon2);
  const sscr = new THREE.Mesh(new THREE.PlaneGeometry(16, 10.6), basic(screens.st)); sscr.position.set(-0.65, 12.5, 0); sscr.rotation.y = -Math.PI / 2; mon2.add(sscr);
  box(1, 4.5, 2.2, lam(0x1b1917), 1.1, 5, 0, mon2);
  box(4, 0.7, 8, lam(0x1b1917), 1.1, 3, 0, mon2);

  // кружка с паром
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.4, 3, 10), lam(0xd8d2c6)); mug.position.set(17, 4.4, 17); room.add(mug);
  box(0.6, 1.8, 0.6, lam(0xd8d2c6), 17, 4.4, 19.2, room);
  const steam = [];
  const smat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false });
  for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.7), smat.clone()); room.add(s); steam.push(s); }

  // лампа
  const lampBase = box(3, 0.6, 3, lam(0x2b2623), 40, 2.9, -27, room);
  box(0.6, 8, 0.6, lam(0x2b2623), 40, 7, -27, room);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(3.2, 3, 10, 1, true), new THREE.MeshLambertMaterial({ color: 0xe8a33d, side: THREE.DoubleSide, emissive: 0x6a4410 })); shade.position.set(40, 11.5, -27); room.add(shade);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff1c0 })); bulb.position.set(40, 10.6, -27); room.add(bulb);

  // растение и книги
  box(3.6, 3.6, 3.6, lam(0xb86b4a), 40, 4.7, 26, room);
  const leaf = lam(0x4f9a56);
  [[0, 3.2, 0, 1.6], [1.4, 2.4, 0.8, 1.2], [-1.2, 2.2, -0.9, 1.3], [0.6, 4.2, -0.6, 1.1]].forEach((l) => box(l[3] * 2, l[3] * 2, l[3] * 2, leaf, 40 + l[0], 6.5 + l[1], 26 + l[2], room));
  [[0xc96a5a, 7, 1], [0x6a8fc9, 6, 1.3], [0xe8a33d, 6.4, 1]].forEach((b, i) => box(7, b[2], b[1], lam(b[0]), 44, 3.2 + i * 1.1, 14, room));

  // свет
  const key = new THREE.DirectionalLight(0xffe0b0, 2.4); key.position.set(-40, 60, 50); room.add(key);
  const monLight = new THREE.PointLight(0xb8d4ff, 1.15, 70, 1.2); monLight.position.set(21, 13, 0); room.add(monLight);
  const lampLight = new THREE.PointLight(0xffb45a, 0.9, 60, 1.4); lampLight.position.set(40, 10, -26); room.add(lampLight);
  const windowLight = new THREE.PointLight(0x6a7fd8, 0.5, 70, 1.5); windowLight.position.set(2, 14, -42); room.add(windowLight);

  return { room, screens, steam, monLight, mug };
}

/* ---------- вступление ---------- */
function runIntro(opts) {
  const canvas = opts.canvas;
  const viewer = new SkinViewer({ canvas, width: opts.width, height: opts.height, pixelRatio: 'match-device', background: 0x2b2940 });
  viewer.controls.enabled = false;
  viewer.globalLight.intensity = 2.7;
  viewer.cameraLight.intensity = 0.0;
  viewer.autoRotate = false;
  const scene = viewer.scene;
  scene.fog = new THREE.Fog(0x2b2940, 120, 240);
  const R = buildRoom(scene);

  const w = viewer.playerWrapper;
  w.rotation.y = Math.PI / 2;
  w.position.set(0, 0, 0);

  const T = opts.duration || 8.2;
  const pts = [[-66, 40, 104], [-20, 19, 50], [-6, 17, 26], [4, 15.5, 12.5], [9.5, 14.4, 6.5]];
  const tgs = [[12, 4, -6], [14, 8, 0], [22, 12, 0], [24, 14, 0], [24, 14, 0]];
  const camCurve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  const tgtCurve = new THREE.CatmullRomCurve3(tgs.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  const fovs = [42, 40, 38, 36, 34];

  let started = false, finished = false, titled = false, fading = false;
  let t0 = 0;
  const typeStart = 1.2, charRate = 30;

  const anim = new FunctionAnimation((p, _prog, dt) => {
    if (!started) return;
    const t = (typeof window.__ulT === 'number') ? window.__ulT : (performance.now() - t0) / 1000;
    const s = p.skin;
    // поза: сижу, печатаю
    s.leftLeg.rotation.x = -1.5; s.rightLeg.rotation.x = -1.5;
    s.leftArm.rotation.x = -1.3 + Math.sin(t * 17) * 0.05;
    s.rightArm.rotation.x = -1.3 + Math.cos(t * 13) * 0.05;
    s.leftArm.rotation.z = 0.05; s.rightArm.rotation.z = -0.05;
    s.body.rotation.x = 0.05 + Math.sin(t * 1.6) * 0.01;
    // взгляд: в основном на экран, иногда на боковой монитор
    const glance = smooth(clamp(Math.sin(t * 0.7) * 2.2, 0, 1)) * 0.5;
    s.head.rotation.x = 0.08 + Math.sin(t * 2.3) * 0.02;
    s.head.rotation.y = -glance;

    // экраны
    const n = clamp(Math.floor((t - typeStart) * charRate), 0, CODE_CHARS.length);
    R.screens.drawMain(n, t);
    R.screens.drawSide(Math.max(0, t - 2.4));
    R.monLight.intensity = 0.55 + Math.sin(t * 9) * 0.03 + (n < CODE_CHARS.length ? 0.08 : 0);

    // пар над кружкой
    R.steam.forEach((m, i) => {
      const ph = ((t * 0.5 + i / R.steam.length) % 1);
      m.position.set(17 + Math.sin(ph * 6 + i) * 0.6, 6.2 + ph * 6, 17 + Math.cos(ph * 5 + i) * 0.5);
      m.material.opacity = 0.5 * (1 - ph);
      m.rotation.y = ph * 3;
    });

    // камера
    const u = smooth(clamp(t / T, 0, 1));
    const cp = camCurve.getPoint(u), tp = tgtCurve.getPoint(u);
    viewer.camera.position.copy(cp);
    viewer.controls.target.copy(tp);
    const fi = u * (fovs.length - 1), a = Math.floor(fi), b = Math.min(fovs.length - 1, a + 1);
    const fov = fovs[a] + (fovs[b] - fovs[a]) * (fi - a);
    const portrait = viewer.width / viewer.height < 1;
    viewer.camera.fov = portrait ? Math.min(75, fov * 1.55) : fov;
    viewer.camera.updateProjectionMatrix();

    if (!titled && t > 1.0) { titled = true; opts.onTitle && opts.onTitle(); }
    if (!fading && t > T - 1.0) { fading = true; opts.onFade && opts.onFade(); }
    if (!finished && t >= T) { finished = true; opts.onDone && opts.onDone(); }
  });
  viewer.animation = anim;

  viewer.loadSkin(opts.skinUrl, { model: 'auto-detect' }).then(() => {
    t0 = performance.now();
    started = true;
    opts.onStart && opts.onStart();
  }).catch(() => { opts.onError && opts.onError(); });

  return {
    viewer,
    skip() { if (!finished) { finished = true; opts.onDone && opts.onDone(); } },
    resize(wd, ht) { viewer.setSize(wd, ht); },
    dispose() { try { viewer.dispose(); } catch (e) { /* ничего */ } },
  };
}

/* ---------- скин в шапке страницы ---------- */
function blockTexture(kind) {
  return canvasTex(16, 16, (g, w, h) => {
    const r = rnd(kind.length * 13 + 5);
    const speck = (c, n) => { for (let i = 0; i < n; i++) { g.fillStyle = c; g.fillRect(Math.floor(r() * w), Math.floor(r() * h), 2, 2); } };
    if (kind === 'grass') { g.fillStyle = '#6b4a2e'; g.fillRect(0, 0, w, h); speck('#5a3d25', 22); g.fillStyle = '#5fa24a'; g.fillRect(0, 0, w, 5); speck('#4a8a3a', 6); }
    else if (kind === 'stone') { g.fillStyle = '#8a8680'; g.fillRect(0, 0, w, h); speck('#706c66', 26); speck('#a29e98', 14); }
    else if (kind === 'gem') { g.fillStyle = '#8a8680'; g.fillRect(0, 0, w, h); speck('#706c66', 16); g.fillStyle = '#5fe0e6'; [[3, 3], [9, 5], [5, 10], [11, 11]].forEach((q) => g.fillRect(q[0], q[1], 3, 3)); }
    else if (kind === 'gold') { g.fillStyle = '#e8a33d'; g.fillRect(0, 0, w, h); speck('#f5c76a', 20); speck('#c4821f', 14); }
    else { g.fillStyle = '#c96a5a'; g.fillRect(0, 0, w, h); speck('#e58a7a', 18); speck('#a85044', 14); }
  });
}
function makeCube(kind, size) {
  const t = blockTexture(kind);
  const m = lam(0xffffff, { map: t });
  const mats = kind === 'grass' ? [m, m, lam(0xffffff, { map: canvasTex(16, 16, (g, w, h) => { g.fillStyle = '#5fa24a'; g.fillRect(0, 0, w, h); const r = rnd(9); for (let i = 0; i < 24; i++) { g.fillStyle = r() > .5 ? '#4a8a3a' : '#74b85c'; g.fillRect(Math.floor(r() * w), Math.floor(r() * h), 2, 2); } }) }), m, m, m] : m;
  return new THREE.Mesh(new THREE.BoxGeometry(size, size, size), mats);
}

function createHero(opts) {
  const canvas = opts.canvas, host = opts.host;
  const rect = host.getBoundingClientRect();
  const viewer = new SkinViewer({
    canvas, width: Math.max(200, rect.width), height: Math.max(260, rect.height),
    pixelRatio: 'match-device', zoom: 0.8, fov: 34,
  });
  viewer.globalLight.intensity = 2.4;
  viewer.cameraLight.intensity = 0.7;
  viewer.autoRotate = false;
  viewer.controls.enabled = false;
  const wr = viewer.playerWrapper;
  wr.rotation.y = 0.28;

  const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  function onMove(e) {
    const r = canvas.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height * 0.22;
    ptr.tx = clamp((e.clientX - cx) / (window.innerWidth * 0.45), -1, 1);
    ptr.ty = clamp((e.clientY - cy) / (window.innerHeight * 0.45), -1, 1);
  }
  window.addEventListener('pointermove', onMove, { passive: true });

  const t0 = performance.now();
  viewer.animation = new FunctionAnimation((p) => {
    const t = (performance.now() - t0) / 1000;
    const s = p.skin;
    const br = Math.sin(t * 1.7);
    s.body.rotation.x = br * 0.01;
    s.leftArm.rotation.z = 0.06 + br * 0.012; s.rightArm.rotation.z = -0.06 - br * 0.012;
    p.position.y = br * 0.1;
    ptr.x += (ptr.tx - ptr.x) * 0.1; ptr.y += (ptr.ty - ptr.y) * 0.1;
    const yawTarget = clamp(ptr.x * 1.2 - wr.rotation.y * 0.6, -1.0, 1.0);
    s.head.rotation.y += (yawTarget - s.head.rotation.y) * 0.14;
    s.head.rotation.x += (clamp(ptr.y * 0.6, -0.5, 0.55) - s.head.rotation.x) * 0.14;
    s.body.rotation.y += (yawTarget * 0.18 - s.body.rotation.y) * 0.08;
  });

  viewer.loadSkin(opts.skinUrl, { model: 'auto-detect' }).then(() => { opts.onReady && opts.onReady(); });

  return {
    viewer,
    resize(wd, ht) { viewer.setSize(wd, ht); },
    setPaused(v) { viewer.renderPaused = v; },
    dispose() { window.removeEventListener('pointermove', onMove); try { viewer.dispose(); } catch (e) { /* ничего */ } },
  };
}

window.UL3D = { runIntro, createHero };

import * as THREE from 'https://esm.sh/three@0.158.0';

const statusEl = document.getElementById('status');
const speedEl = document.getElementById('speed');
const scoreEl = document.getElementById('score');
const bestEl = document.getElementById('best');
const nitroBar = document.getElementById('nitroBar');
const overlay = document.getElementById('overlay');
const subText = document.getElementById('subText');
const startBtn = document.getElementById('startBtn');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x040712);
scene.fog = new THREE.FogExp2(0x070d24, 0.0072);

const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.2, 520);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.42;
document.body.appendChild(renderer.domElement);

// Işıklar
scene.add(new THREE.HemisphereLight(0x7aa8ff, 0x0b0f1d, 1.45));
const moonLight = new THREE.DirectionalLight(0xdbe8ff, 2.2);
moonLight.position.set(20, 48, 22);
scene.add(moonLight);

// Yıldızlı Gece Gökyüzü
const starGeo = new THREE.BufferGeometry();
const starPos = [];
for (let i = 0; i < 900; i++) {
  starPos.push(
    (Math.random() - 0.5) * 460,
    25 + Math.random() * 140,
    -40 - Math.random() * 340
  );
}
starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xdceeff, size: 1.1 })));

const world = new THREE.Group();
scene.add(world);

const playerPivot = new THREE.Group();
scene.add(playerPivot);

// Islak Gece Asfaltı + Neon Kenar Yansımaları
function createWetAsphaltTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#111622';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 8000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 16 + Math.floor(Math.random() * 28);
    ctx.fillStyle = `rgb(${v},${v + 3},${v + 10})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Sol/sağ neon yansıma şeritleri
  const gLeft = ctx.createLinearGradient(0, 0, 90, 0);
  gLeft.addColorStop(0, 'rgba(0,229,255,0.45)');
  gLeft.addColorStop(1, 'rgba(0,229,255,0)');
  ctx.fillStyle = gLeft;
  ctx.fillRect(0, 0, 90, 512);

  const gRight = ctx.createLinearGradient(512, 0, 422, 0);
  gRight.addColorStop(0, 'rgba(255,42,133,0.45)');
  gRight.addColorStop(1, 'rgba(255,42,133,0)');
  ctx.fillStyle = gRight;
  ctx.fillRect(422, 0, 90, 512);

  // Kenar çizgileri
  ctx.fillStyle = '#00e5ff';
  ctx.fillRect(14, 0, 8, 512);
  ctx.fillStyle = '#ff2a85';
  ctx.fillRect(490, 0, 8, 512);

  // Kesik şeritler
  ctx.fillStyle = 'rgba(245,250,255,0.85)';
  for (let y = 0; y < 512; y += 128) {
    ctx.fillRect(172, y + 16, 8, 70);
    ctx.fillRect(332, y + 16, 8, 70);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 14);
  return tex;
}

const roadTex = createWetAsphaltTexture();
const road = new THREE.Mesh(
  new THREE.PlaneGeometry(18, 360),
  new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.22, metalness: 0.45 })
);
road.rotation.x = -Math.PI / 2;
road.position.set(0, 0, -140);
world.add(road);

// Bariyerler
const barrierGeo = new THREE.BoxGeometry(0.55, 0.95, 360);
const barrierMat = new THREE.MeshStandardMaterial({ color: 0x2b344d, metalness: 0.75, roughness: 0.28 });
for (const bx of [-9.3, 9.3]) {
  const b = new THREE.Mesh(barrierGeo, barrierMat);
  b.position.set(bx, 0.48, -140);
  world.add(b);
}

// Sokak Lambaları
const roadProps = [];
const poleGeo = new THREE.CylinderGeometry(0.1, 0.14, 7.8, 6);
const poleMat = new THREE.MeshStandardMaterial({ color: 0x3b4666, metalness: 0.85 });
const bulbGeo = new THREE.BoxGeometry(1.7, 0.22, 0.45);
const bulbMatCyan = new THREE.MeshBasicMaterial({ color: 0x55f2ff });
const bulbMatPink = new THREE.MeshBasicMaterial({ color: 0xff4da6 });

for (let i = 0; i < 16; i++) {
  const z = -i * 22;
  for (const side of [-1, 1]) {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.y = 3.9;
    g.add(pole);

    const bulb = new THREE.Mesh(bulbGeo, side === -1 ? bulbMatCyan : bulbMatPink);
    bulb.position.set(-side * 0.95, 7.7, 0);
    g.add(bulb);

    g.position.set(side * 10.2, 0, z);
    scene.add(g);
    roadProps.push(g);
  }
}

// Pencereli Gece Binaları
function createBuildingTexture(accentColor) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#090e1d';
  ctx.fillRect(0, 0, 256, 512);

  for (let y = 16; y < 490; y += 26) {
    for (let x = 14; x < 236; x += 28) {
      if (Math.random() < 0.42) {
        ctx.fillStyle = Math.random() < 0.15 ? accentColor : 'rgba(255, 232, 180, 0.72)';
        ctx.fillRect(x, y, 14, 12);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

const buildingTexCyan = createBuildingTexture('#00e5ff');
const buildingTexPink = createBuildingTexture('#ff2a85');
const buildings = [];
for (let i = 0; i < 28; i++) {
  const h = 18 + Math.random() * 52;
  const w = 8 + Math.random() * 11;
  const d = 9 + Math.random() * 13;
  const side = i % 2 === 0 ? -1 : 1;
  const b = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({
      map: side === -1 ? buildingTexCyan : buildingTexPink,
      emissive: 0x10182b,
      emissiveIntensity: 0.5,
      roughness: 0.65
    })
  );
  b.position.set(side * (18 + Math.random() * 18), h / 2, -Math.random() * 300);
  scene.add(b);
  buildings.push(b);
}

// Detaylı Spor Araba + Far Işıkları + Yan Aynalar
let flameL, flameR, underGlow, tailMat;
function buildSportCar() {
  const car = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xd90452, metalness: 0.88, roughness: 0.16 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x121622, metalness: 0.9, roughness: 0.18 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x091326, metalness: 1.0, roughness: 0.05 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.5, 4.65), bodyMat);
  base.position.y = 0.52;
  car.add(base);

  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.24, 1.55), bodyMat);
  hood.position.set(0, 0.8, -1.25);
  hood.rotation.x = 0.09;
  car.add(hood);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.54, 2.05), glassMat);
  cabin.position.set(0, 1.08, 0.15);
  car.add(cabin);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.12, 1.45), bodyMat);
  roof.position.set(0, 1.38, 0.25);
  car.add(roof);

  // Yan aynalar
  for (const mx of [-1.22, 1.22]) {
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.24), darkMat);
    mirror.position.set(mx, 0.96, -0.55);
    car.add(mirror);
  }

  // Spoiler
  const wing = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.1, 0.55), darkMat);
  wing.position.set(0, 1.36, 2.06);
  car.add(wing);
  for (const sx of [-0.78, 0.78]) {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.56, 0.24), darkMat);
    strut.position.set(sx, 1.07, 2.02);
    car.add(strut);
  }

  // Stop lambaları
  tailMat = new THREE.MeshBasicMaterial({ color: 0xff1638 });
  for (const tx of [-0.74, 0.74]) {
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.17, 0.12), tailMat);
    t.position.set(tx, 0.68, 2.33);
    car.add(t);
  }

  // Ön Far Koni Işıkları
  const beamGeo = new THREE.ConeGeometry(1.4, 18, 12, 1, true);
  beamGeo.rotateX(-Math.PI / 2);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xdff6ff,
    transparent: true,
    opacity: 0.11,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  for (const hx of [-0.72, 0.72]) {
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.set(hx, 0.68, -11.2);
    car.add(beam);
  }

  // Nitro Alevleri
  const flameGeo = new THREE.ConeGeometry(0.2, 1.35, 8);
  flameGeo.rotateX(Math.PI / 2);
  const flameMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.92 });
  flameL = new THREE.Mesh(flameGeo, flameMat);
  flameL.position.set(-0.56, 0.38, 2.95);
  flameL.visible = false;
  car.add(flameL);

  flameR = new THREE.Mesh(flameGeo, flameMat);
  flameR.position.set(0.56, 0.38, 2.95);
  flameR.visible = false;
  car.add(flameR);

  underGlow = new THREE.PointLight(0xff2a85, 3.2, 10);
  underGlow.position.set(0, 0.25, 0.2);
  car.add(underGlow);

  // Tekerlekler & Jantlar
  const wheelGeo = new THREE.CylinderGeometry(0.43, 0.43, 0.38, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x101010, roughness: 0.85 });
  const rimGeo = new THREE.CylinderGeometry(0.25, 0.25, 0.4, 10);
  rimGeo.rotateZ(Math.PI / 2);
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd8d8d8, metalness: 0.95, roughness: 0.1 });

  for (const [x, z] of [[-1.14, 1.42], [1.14, 1.42], [-1.14, -1.42], [1.14, -1.42]]) {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(x, 0.43, z);
    car.add(w);
    const r = new THREE.Mesh(rimGeo, rimMat);
    r.position.set(x, 0.43, z);
    car.add(r);
  }

  playerPivot.add(car);
}

buildSportCar();
if (statusEl) statusEl.textContent = 'Hazır';

// Trafik Arabaları
function createTrafficCar(colorHex) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(2.05, 0.72, 4.35),
    new THREE.MeshStandardMaterial({ color: colorHex, metalness: 0.75, roughness: 0.24 })
  );
  body.position.y = 0.62;
  g.add(body);

  const cab = new THREE.Mesh(
    new THREE.BoxGeometry(1.58, 0.52, 2.1),
    new THREE.MeshStandardMaterial({ color: 0x090f1e, metalness: 0.92, roughness: 0.1 })
  );
  cab.position.set(0, 1.2, 0.1);
  g.add(cab);

  const tail = new THREE.MeshBasicMaterial({ color: 0xff2244 });
  for (const tx of [-0.7, 0.7]) {
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.15, 0.1), tail);
    t.position.set(tx, 0.68, 2.19);
    g.add(t);
  }
  return g;
}

const lanes = [-5.2, 0, 5.2];
const trafficColors = [0x00b4d8, 0xffbe0b, 0x8338ec, 0x3a86ff, 0xfb5607];
const obstacles = [];
for (let i = 0; i < 6; i++) {
  const car = createTrafficCar(trafficColors[i % trafficColors.length]);
  car.position.set(lanes[i % 3], 0, -65 - i * 44);
  car.userData.passed = false;
  scene.add(car);
  obstacles.push(car);
}

// Kontroller
const input = { left: false, right: false, nitro: false };
const bind = (id, keyName) => {
  const el = document.getElementById(id);
  if (!el) return;
  el.onpointerdown = (e) => { e.preventDefault(); input[keyName] = true; };
  el.onpointerup = el.onpointerleave = el.onpointercancel = () => { input[keyName] = false; };
};
bind('leftBtn', 'left');
bind('rightBtn', 'right');
bind('nitroBtn', 'nitro');

addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') input.left = true;
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') input.right = true;
  if (e.key === ' ' || e.key === 'Shift') input.nitro = true;
});
addEventListener('keyup', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') input.left = false;
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') input.right = false;
  if (e.key === ' ' || e.key === 'Shift') input.nitro = false;
});

let running = false;
let speed = 0;
let nitro = 100;
let score = 0;
let best = Number(localStorage.getItem('medusa_midnight_best') || 0);
if (bestEl) bestEl.textContent = best;

function resetObstacles() {
  obstacles.forEach((m, i) => {
    m.position.set(lanes[i % 3], 0, -70 - i * 46);
    m.userData.passed = false;
  });
}

if (startBtn) {
  startBtn.onclick = () => {
    running = true;
    speed = 115;
    nitro = 100;
    score = 0;
    playerPivot.position.set(0, 0, 0);
    playerPivot.rotation.set(0, 0, 0);
    resetObstacles();
    if (overlay) overlay.classList.add('hidden');
  };
}

function crash() {
  running = false;
  const finalScore = Math.floor(score);
  if (finalScore > best) {
    best = finalScore;
    localStorage.setItem('medusa_midnight_best', best);
    if (bestEl) bestEl.textContent = best;
  }
  if (subText) subText.innerHTML = `Kaza yaptın! Skor: <b>${finalScore}</b> • Rekor: <b>${best}</b>`;
  if (startBtn) startBtn.textContent = 'TEKRAR YARIŞ';
  if (overlay) overlay.classList.remove('hidden');
}

function loop() {
  requestAnimationFrame(loop);

  let shake = 0;
  if (running) {
    const boosting = input.nitro && nitro > 1;
    nitro = boosting ? Math.max(0, nitro - 0.68) : Math.min(100, nitro + 0.25);

    const targetSpeed = boosting ? 305 : 172;
    speed += (targetSpeed - speed) * 0.048;
    score += speed * (boosting ? 0.022 : 0.011);

    roadTex.offset.y -= speed * 0.00058;

    for (const p of roadProps) {
      p.position.z += speed * 0.016;
      if (p.position.z > 18) p.position.z -= 352;
    }
    for (const b of buildings) {
      b.position.z += speed * 0.016;
      if (b.position.z > 30) b.position.z = -250 - Math.random() * 60;
    }

    if (flameL && flameR) {
      flameL.visible = boosting;
      flameR.visible = boosting;
      if (boosting) {
        const s = 0.85 + Math.random() * 0.85;
        flameL.scale.set(1, 1, s);
        flameR.scale.set(1, 1, s);
        shake = 0.1;
      }
    }
    if (underGlow) underGlow.color.setHex(boosting ? 0x00e5ff : 0xff2a85);
    if (tailMat) tailMat.color.setHex(boosting ? 0xff4d6d : 0xff1638);

    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    playerPivot.position.x += dir * (boosting ? 0.29 : 0.23);
    playerPivot.position.x = Math.max(-7.2, Math.min(7.2, playerPivot.position.x));
    playerPivot.rotation.y += (-dir * 0.17 - playerPivot.rotation.y) * 0.2;
    playerPivot.rotation.z += (-dir * 0.085 - playerPivot.rotation.z) * 0.2;

    for (const m of obstacles) {
      m.position.z += speed * 0.0115;
      if (m.position.z > 15) {
        m.position.z = -180 - Math.random() * 90;
        m.position.x = lanes[Math.floor(Math.random() * 3)];
        m.userData.passed = false;
      }
      const dz = Math.abs(m.position.z - playerPivot.position.z);
      const dx = Math.abs(m.position.x - playerPivot.position.x);
      if (dz < 3.8 && dx < 1.92) {
        crash();
      } else if (!m.userData.passed && m.position.z > playerPivot.position.z + 2 && dx < 3.4) {
        m.userData.passed = true;
        score += 35; // Yakın geçiş bonusu
      }
    }

    camera.fov += ((boosting ? 80 : 62) - camera.fov) * 0.09;
    camera.updateProjectionMatrix();
  } else {
    speed *= 0.92;
    if (flameL && flameR) {
      flameL.visible = false;
      flameR.visible = false;
    }
  }

  if (speedEl) speedEl.textContent = Math.floor(speed);
  if (scoreEl) scoreEl.textContent = Math.floor(score);
  if (nitroBar) nitroBar.style.width = nitro + '%';

  const targetCam = new THREE.Vector3(
    playerPivot.position.x * 0.72 + (Math.random() - 0.5) * shake,
    3.5 + (Math.random() - 0.5) * shake,
    9.0
  );
  camera.position.lerp(targetCam, 0.14);
  camera.lookAt(playerPivot.position.x * 0.45, 1.3, -22);

  renderer.render(scene, camera);
}

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

loop();

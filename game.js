import * as THREE from 'https://esm.sh/three@0.158.0';
import { GLTFLoader } from 'https://esm.sh/three@0.158.0/examples/jsm/loaders/GLTFLoader.js';

const statusEl = document.getElementById('status');
const speedEl = document.getElementById('speed');
const scoreEl = document.getElementById('score');
const bestEl = document.getElementById('best');
const nitroBar = document.getElementById('nitroBar');
const overlay = document.getElementById('overlay');
const subText = document.getElementById('subText');
const startBtn = document.getElementById('startBtn');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050814);
scene.fog = new THREE.FogExp2(0x070c1e, 0.0085);

const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.2, 500);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.35;
document.body.appendChild(renderer.domElement);

// Işıklar
scene.add(new THREE.HemisphereLight(0x6699ff, 0x0a0a1a, 1.4));
const moonLight = new THREE.DirectionalLight(0xcce0ff, 2.0);
moonLight.position.set(18, 45, 25);
scene.add(moonLight);

const world = new THREE.Group();
scene.add(world);

const playerPivot = new THREE.Group();
scene.add(playerPivot);

// Prosedürel Asfalt Dokusu (Gerçekçi yol hissi)
function createAsphaltTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#141824';
  ctx.fillRect(0, 0, 512, 512);

  // Asfalt pürüzü
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 18 + Math.floor(Math.random() * 24);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 8})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Yan düz çizgiler
  ctx.fillStyle = '#00e5ff';
  ctx.fillRect(16, 0, 10, 512);
  ctx.fillRect(486, 0, 10, 512);

  // Orta kesik şeritler
  ctx.fillStyle = 'rgba(255,255,255,0.78)';
  for (let y = 0; y < 512; y += 128) {
    ctx.fillRect(172, y + 18, 8, 66);
    ctx.fillRect(332, y + 18, 8, 66);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 14);
  return tex;
}

const roadTex = createAsphaltTexture();
const roadMat = new THREE.MeshStandardMaterial({
  map: roadTex,
  roughness: 0.35,
  metalness: 0.25
});
const road = new THREE.Mesh(new THREE.PlaneGeometry(18, 360), roadMat);
road.rotation.x = -Math.PI / 2;
road.position.set(0, 0, -140);
world.add(road);

// Kenar bariyerleri
const barrierGeo = new THREE.BoxGeometry(0.6, 0.9, 360);
const barrierMat = new THREE.MeshStandardMaterial({ color: 0x22293e, metalness: 0.6, roughness: 0.3 });
for (const bx of [-9.4, 9.4]) {
  const b = new THREE.Mesh(barrierGeo, barrierMat);
  b.position.set(bx, 0.45, -140);
  world.add(b);
}

// Akan Sokak Lambaları ve Şehir Silueti
const roadProps = [];
const poleGeo = new THREE.CylinderGeometry(0.1, 0.14, 7.5, 6);
const poleMat = new THREE.MeshStandardMaterial({ color: 0x333c55, metalness: 0.8 });
const bulbGeo = new THREE.BoxGeometry(1.6, 0.22, 0.45);
const bulbMatCyan = new THREE.MeshBasicMaterial({ color: 0x00e5ff });
const bulbMatPink = new THREE.MeshBasicMaterial({ color: 0xff2a85 });

for (let i = 0; i < 16; i++) {
  const z = -i * 22;
  for (const side of [-1, 1]) {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.y = 3.75;
    g.add(pole);

    const bulb = new THREE.Mesh(bulbGeo, side === -1 ? bulbMatCyan : bulbMatPink);
    bulb.position.set(-side * 0.9, 7.4, 0);
    g.add(bulb);

    g.position.set(side * 10.2, 0, z);
    scene.add(g);
    roadProps.push(g);
  }
}

// Yanlarda gece şehir binaları
const buildings = [];
for (let i = 0; i < 24; i++) {
  const h = 14 + Math.random() * 44;
  const w = 7 + Math.random() * 10;
  const d = 8 + Math.random() * 12;
  const side = i % 2 === 0 ? -1 : 1;
  const b = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({
      color: 0x0a0f22,
      emissive: side === -1 ? 0x002244 : 0x330022,
      emissiveIntensity: 0.55,
      roughness: 0.7
    })
  );
  b.position.set(side * (18 + Math.random() * 18), h / 2, -Math.random() * 280);
  scene.add(b);
  buildings.push(b);
}

// Detaylı Spor Araba
let flameL, flameR, underGlow;
function buildSportCar() {
  const car = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xe6005c,
    metalness: 0.85,
    roughness: 0.18
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x111520, metalness: 0.9, roughness: 0.15 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x081022, metalness: 1.0, roughness: 0.05 });

  // Alt şasi
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.52, 4.6), bodyMat);
  base.position.y = 0.52;
  car.add(base);

  // Ön kaput eğimi
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.25, 1.5), bodyMat);
  hood.position.set(0, 0.8, -1.25);
  hood.rotation.x = 0.08;
  car.add(hood);

  // Kabin
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.55, 2.05), glassMat);
  cabin.position.set(0, 1.08, 0.15);
  car.add(cabin);

  // Tavan
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.12, 1.45), bodyMat);
  roof.position.set(0, 1.38, 0.25);
  car.add(roof);

  // Arka Spoiler (Kanat)
  const wing = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.1, 0.52), darkMat);
  wing.position.set(0, 1.35, 2.05);
  car.add(wing);
  for (const sx of [-0.75, 0.75]) {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.55, 0.25), darkMat);
    strut.position.set(sx, 1.06, 2.02);
    car.add(strut);
  }

  // Arka stop lambaları (Parlayan kırmızı)
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xff1133 });
  for (const tx of [-0.72, 0.72]) {
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, 0.12), tailMat);
    t.position.set(tx, 0.68, 2.31);
    car.add(t);
  }

  // Nitro Egzoz Alevleri
  const flameGeo = new THREE.ConeGeometry(0.18, 1.2, 8);
  flameGeo.rotateX(Math.PI / 2);
  const flameMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.9 });
  flameL = new THREE.Mesh(flameGeo, flameMat);
  flameL.position.set(-0.55, 0.38, 2.85);
  flameL.visible = false;
  car.add(flameL);

  flameR = new THREE.Mesh(flameGeo, flameMat);
  flameR.position.set(0.55, 0.38, 2.85);
  flameR.visible = false;
  car.add(flameR);

  // Neon alt aydınlatma
  underGlow = new THREE.PointLight(0xff2a85, 2.8, 9);
  underGlow.position.set(0, 0.25, 0.2);
  car.add(underGlow);

  // Tekerlekler + Jantlar
  const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.36, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.85 });
  const rimGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.38, 10);
  rimGeo.rotateZ(Math.PI / 2);
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xcccccc, metalness: 0.95, roughness: 0.1 });

  for (const [x, z] of [[-1.12, 1.4], [1.12, 1.4], [-1.12, -1.4], [1.12, -1.4]]) {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(x, 0.42, z);
    car.add(w);
    const r = new THREE.Mesh(rimGeo, rimMat);
    r.position.set(x, 0.42, z);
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
    new THREE.BoxGeometry(2.0, 0.72, 4.3),
    new THREE.MeshStandardMaterial({ color: colorHex, metalness: 0.7, roughness: 0.28 })
  );
  body.position.y = 0.62;
  g.add(body);

  const cab = new THREE.Mesh(
    new THREE.BoxGeometry(1.55, 0.52, 2.1),
    new THREE.MeshStandardMaterial({ color: 0x0b1020, metalness: 0.9, roughness: 0.1 })
  );
  cab.position.set(0, 1.2, 0.1);
  g.add(cab);

  const tail = new THREE.MeshBasicMaterial({ color: 0xff2244 });
  for (const tx of [-0.68, 0.68]) {
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.15, 0.1), tail);
    t.position.set(tx, 0.68, 2.16);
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
  scene.add(car);
  obstacles.push(car);
}

// Opsiyonel GLB yükleyici (İleride gerçek 3D dosya eklersen otomatik değiştirir)
const loader = new GLTFLoader();
loader.load('./assets/cars/player.glb', (gltf) => {
  const car = gltf.scene;
  const box = new THREE.Box3().setFromObject(car);
  const size = box.getSize(new THREE.Vector3());
  car.scale.setScalar(4.4 / (Math.max(size.x, size.y, size.z) || 1));
  box.setFromObject(car);
  car.position.y = -box.min.y;
  playerPivot.clear();
  playerPivot.add(car);
}, undefined, () => {});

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
  });
}

if (startBtn) {
  startBtn.onclick = () => {
    running = true;
    speed = 110;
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
    nitro = boosting ? Math.max(0, nitro - 0.7) : Math.min(100, nitro + 0.25);

    const targetSpeed = boosting ? 290 : 165;
    speed += (targetSpeed - speed) * 0.045;
    score += speed * (boosting ? 0.02 : 0.01);

    // Asfalt dokusunu hızla kaydır
    roadTex.offset.y -= speed * 0.00055;

    // Sokak lambaları ve binaları kaydır
    for (const p of roadProps) {
      p.position.z += speed * 0.016;
      if (p.position.z > 18) p.position.z -= 352;
    }
    for (const b of buildings) {
      b.position.z += speed * 0.016;
      if (b.position.z > 30) b.position.z = -240 - Math.random() * 60;
    }

    // Egzoz alevi & kamera sarsıntısı
    if (flameL && flameR) {
      flameL.visible = boosting;
      flameR.visible = boosting;
      if (boosting) {
        const s = 0.8 + Math.random() * 0.8;
        flameL.scale.set(1, 1, s);
        flameR.scale.set(1, 1, s);
        shake = 0.09;
      }
    }
    if (underGlow) underGlow.color.setHex(boosting ? 0x00e5ff : 0xff2a85);

    // Araç hareketi
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    playerPivot.position.x += dir * (boosting ? 0.28 : 0.22);
    playerPivot.position.x = Math.max(-7.2, Math.min(7.2, playerPivot.position.x));
    playerPivot.rotation.y += (-dir * 0.16 - playerPivot.rotation.y) * 0.2;
    playerPivot.rotation.z += (-dir * 0.08 - playerPivot.rotation.z) * 0.2;

    // Trafik arabaları
    for (const m of obstacles) {
      m.position.z += speed * 0.011;
      if (m.position.z > 15) {
        m.position.z = -180 - Math.random() * 90;
        m.position.x = lanes[Math.floor(Math.random() * 3)];
      }
      if (Math.abs(m.position.z - playerPivot.position.z) < 3.8 && Math.abs(m.position.x - playerPivot.position.x) < 1.9) {
        crash();
      }
    }

    camera.fov += ((boosting ? 78 : 62) - camera.fov) * 0.09;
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
    3.6 + (Math.random() - 0.5) * shake,
    9.2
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

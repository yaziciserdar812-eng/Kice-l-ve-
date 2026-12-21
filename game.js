import * as THREE from 'https://esm.sh/three@0.158.0';
import { EffectComposer } from 'https://esm.sh/three@0.158.0/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'https://esm.sh/three@0.158.0/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'https://esm.sh/three@0.158.0/examples/jsm/postprocessing/UnrealBloomPass.js';

const statusEl = document.getElementById('status');
const speedEl = document.getElementById('speed');
const scoreEl = document.getElementById('score');
const bestEl = document.getElementById('best');
const nitroBar = document.getElementById('nitroBar');
const overlay = document.getElementById('overlay');
const subText = document.getElementById('subText');
const startBtn = document.getElementById('startBtn');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x03060f);
scene.fog = new THREE.FogExp2(0x050a18, 0.0068);

const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.2, 560);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.25;
document.body.appendChild(renderer.domElement);

// Sinematik Bloom (Neon & Stop lambası parlaması)
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(innerWidth, innerHeight),
  0.55, // strength
  0.4,  // radius
  0.72  // threshold
);
composer.addPass(bloomPass);

// Işıklar
scene.add(new THREE.HemisphereLight(0x88b4ff, 0x0b0f1e, 1.15));
const moonLight = new THREE.DirectionalLight(0xdceaff, 2.0);
moonLight.position.set(18, 52, 24);
scene.add(moonLight);

// Yıldızlı Gökyüzü
const starGeo = new THREE.BufferGeometry();
const starPos = [];
for (let i = 0; i < 1100; i++) {
  starPos.push((Math.random() - 0.5) * 480, 22 + Math.random() * 145, -35 - Math.random() * 360);
}
starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xe6f2ff, size: 1.0 })));

// Hız / Yağmur Çizgileri
const rainCount = 260;
const rainGeo = new THREE.BufferGeometry();
const rainPos = new Float32Array(rainCount * 3);
for (let i = 0; i < rainCount; i++) {
  rainPos[i * 3] = (Math.random() - 0.5) * 28;
  rainPos[i * 3 + 1] = Math.random() * 14;
  rainPos[i * 3 + 2] = -Math.random() * 90;
}
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
const rainLines = new THREE.Points(
  rainGeo,
  new THREE.PointsMaterial({ color: 0xaad8ff, size: 0.22, transparent: true, opacity: 0.55 })
);
scene.add(rainLines);

const world = new THREE.Group();
scene.add(world);

const playerPivot = new THREE.Group();
scene.add(playerPivot);

// 1024x1024 Yüksek Çözünürlüklü Islak Asfalt
function createHDAsphalt() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0e121c';
  ctx.fillRect(0, 0, 1024, 1024);

  // İnce gerçekçi asfalt greni
  for (let i = 0; i < 24000; i++) {
    const x = Math.random() * 1024;
    const y = Math.random() * 1024;
    const v = 14 + Math.floor(Math.random() * 26);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 7})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Lastik izi koyuluğu (orta şeritler)
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fillRect(140, 0, 110, 1024);
  ctx.fillRect(457, 0, 110, 1024);
  ctx.fillRect(774, 0, 110, 1024);

  // Neon ıslak zemin yansımaları
  const gL = ctx.createLinearGradient(0, 0, 190, 0);
  gL.addColorStop(0, 'rgba(0,229,255,0.42)');
  gL.addColorStop(1, 'rgba(0,229,255,0)');
  ctx.fillStyle = gL;
  ctx.fillRect(0, 0, 190, 1024);

  const gR = ctx.createLinearGradient(1024, 0, 834, 0);
  gR.addColorStop(0, 'rgba(255,42,133,0.42)');
  gR.addColorStop(1, 'rgba(255,42,133,0)');
  ctx.fillStyle = gR;
  ctx.fillRect(834, 0, 190, 1024);

  // Keskin kenar şeritleri
  ctx.fillStyle = '#00f0ff';
  ctx.fillRect(24, 0, 14, 1024);
  ctx.fillStyle = '#ff2a85';
  ctx.fillRect(986, 0, 14, 1024);

  // Şerit çizgileri
  ctx.fillStyle = 'rgba(240,248,255,0.9)';
  for (let y = 0; y < 1024; y += 256) {
    ctx.fillRect(344, y + 36, 12, 130);
    ctx.fillRect(668, y + 36, 12, 130);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 14);
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

const roadTex = createHDAsphalt();
const road = new THREE.Mesh(
  new THREE.PlaneGeometry(18.4, 380),
  new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.18, metalness: 0.55 })
);
road.rotation.x = -Math.PI / 2;
road.position.set(0, 0, -150);
world.add(road);

// Bariyerler
const barrierGeo = new THREE.BoxGeometry(0.5, 0.9, 380);
const barrierMat = new THREE.MeshStandardMaterial({ color: 0x262f47, metalness: 0.8, roughness: 0.25 });
for (const bx of [-9.45, 9.45]) {
  const b = new THREE.Mesh(barrierGeo, barrierMat);
  b.position.set(bx, 0.45, -150);
  world.add(b);
}

// Sokak Lambaları
const roadProps = [];
const poleGeo = new THREE.CylinderGeometry(0.08, 0.13, 8.2, 8);
const poleMat = new THREE.MeshStandardMaterial({ color: 0x3b4666, metalness: 0.9, roughness: 0.2 });
const bulbGeo = new THREE.BoxGeometry(1.8, 0.16, 0.35);
const bulbMatCyan = new THREE.MeshBasicMaterial({ color: 0x33f6ff });
const bulbMatPink = new THREE.MeshBasicMaterial({ color: 0xff3b93 });

for (let i = 0; i < 16; i++) {
  const z = -i * 22;
  for (const side of [-1, 1]) {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.y = 4.1;
    g.add(pole);

    const bulb = new THREE.Mesh(bulbGeo, side === -1 ? bulbMatCyan : bulbMatPink);
    bulb.position.set(-side * 1.0, 8.1, 0);
    g.add(bulb);

    g.position.set(side * 10.3, 0, z);
    scene.add(g);
    roadProps.push(g);
  }
}

// Pencereli HD Gece Binaları
function createBuildingTexture(accent) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 1024;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#070b17';
  ctx.fillRect(0, 0, 512, 1024);

  for (let y = 24; y < 990; y += 36) {
    for (let x = 20; x < 480; x += 38) {
      if (Math.random() < 0.45) {
        const isNeon = Math.random() < 0.18;
        ctx.fillStyle = isNeon ? accent : 'rgba(255, 228, 175, 0.78)';
        ctx.fillRect(x, y, 18, 14);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

const bTexCyan = createBuildingTexture('#00f0ff');
const bTexPink = createBuildingTexture('#ff2a85');
const buildings = [];
for (let i = 0; i < 30; i++) {
  const h = 22 + Math.random() * 56;
  const w = 8 + Math.random() * 12;
  const d = 10 + Math.random() * 14;
  const side = i % 2 === 0 ? -1 : 1;
  const b = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({
      map: side === -1 ? bTexCyan : bTexPink,
      emissive: 0x0c1428,
      emissiveIntensity: 0.45,
      roughness: 0.55,
      metalness: 0.2
    })
  );
  b.position.set(side * (18 + Math.random() * 20), h / 2, -Math.random() * 320);
  scene.add(b);
  buildings.push(b);
}

// Eğimli, Detaylı Spor Araba (Kutu yerine aerodinamik gövde)
let flameL, flameR, underGlow, tailStripMat;
function buildHDCar() {
  const car = new THREE.Group();

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: 0xd9044d,
    metalness: 0.75,
    roughness: 0.16,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08
  });
  const carbonMat = new THREE.MeshStandardMaterial({ color: 0x10131c, metalness: 0.85, roughness: 0.28 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x060b18,
    metalness: 0.9,
    roughness: 0.05,
    clearcoat: 1.0
  });

  // Aerodinamik yan profil (Extrude)
  const shape = new THREE.Shape();
  shape.moveTo(-2.35, 0.28);
  shape.lineTo(2.3, 0.28);
  shape.lineTo(2.22, 0.78);
  shape.lineTo(1.2, 0.95);
  shape.lineTo(0.45, 1.38);
  shape.lineTo(-0.95, 1.35);
  shape.lineTo(-1.85, 0.88);
  shape.lineTo(-2.32, 0.65);
  shape.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 2.04,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.1,
    bevelSegments: 4
  });
  bodyGeo.center();
  bodyGeo.rotateY(Math.PI / 2);

  const bodyMesh = new THREE.Mesh(bodyGeo, paintMat);
  bodyMesh.position.set(0, 0.82, 0);
  car.add(bodyMesh);

  // Arka cam & yan cam şeridi
  const cabinGlass = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.36, 1.85), glassMat);
  cabinGlass.position.set(0, 1.18, 0.18);
  car.add(cabinGlass);

  // Karbon tavan
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.08, 1.25), carbonMat);
  roof.position.set(0, 1.41, 0.22);
  car.add(roof);

  // Geniş arka difüzör
  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.26, 0.2), carbonMat);
  diffuser.position.set(0, 0.38, 2.38);
  car.add(diffuser);

  // Tam genişlik LED stop şeridi (Bloom ile parlar)
  tailStripMat = new THREE.MeshBasicMaterial({ color: 0xff1144 });
  const tailStrip = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.1, 0.08), tailStripMat);
  tailStrip.position.set(0, 0.82, 2.4);
  car.add(tailStrip);

  // Karbon Spoiler
  const wing = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.08, 0.48), carbonMat);
  wing.position.set(0, 1.38, 2.08);
  car.add(wing);
  for (const sx of [-0.72, 0.72]) {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.48, 0.22), carbonMat);
    strut.position.set(sx, 1.12, 2.05);
    car.add(strut);
  }

  // Gerçekçi SpotLight far ışığı (üçgen koni yok)
  const headLightL = new THREE.SpotLight(0xdff5ff, 8, 55, 0.52, 0.75, 1.2);
  headLightL.position.set(-0.7, 0.75, -2.2);
  headLightL.target.position.set(-0.7, 0.0, -24);
  car.add(headLightL);
  car.add(headLightL.target);

  const headLightR = new THREE.SpotLight(0xdff5ff, 8, 55, 0.52, 0.75, 1.2);
  headLightR.position.set(0.7, 0.75, -2.2);
  headLightR.target.position.set(0.7, 0.0, -24);
  car.add(headLightR);
  car.add(headLightR.target);

  // Egzoz alevleri
  const flameGeo = new THREE.ConeGeometry(0.16, 1.25, 10);
  flameGeo.rotateX(Math.PI / 2);
  const flameMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.95 });
  flameL = new THREE.Mesh(flameGeo, flameMat);
  flameL.position.set(-0.58, 0.36, 3.0);
  flameL.visible = false;
  car.add(flameL);

  flameR = new THREE.Mesh(flameGeo, flameMat);
  flameR.position.set(0.58, 0.36, 3.0);
  flameR.visible = false;
  car.add(flameR);

  // Neon alt aydınlatma
  underGlow = new THREE.PointLight(0xff2a85, 3.8, 10);
  underGlow.position.set(0, 0.25, 0.2);
  car.add(underGlow);

  // Tekerlekler + Spor Jantlar
  const wheelGeo = new THREE.CylinderGeometry(0.44, 0.44, 0.38, 22);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0e0e0e, roughness: 0.85 });
  const rimGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.4, 12);
  rimGeo.rotateZ(Math.PI / 2);
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.95, roughness: 0.12 });

  for (const [x, z] of [[-1.14, 1.44], [1.14, 1.44], [-1.14, -1.42], [1.14, -1.42]]) {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(x, 0.44, z);
    car.add(w);
    const r = new THREE.Mesh(rimGeo, rimMat);
    r.position.set(x, 0.44, z);
    car.add(r);
  }

  playerPivot.add(car);
}

buildHDCar();
if (statusEl) statusEl.textContent = 'Hazır';

// Daha detaylı trafik araçları
function createTrafficCar(colorHex) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(2.05, 0.68, 4.35),
    new THREE.MeshPhysicalMaterial({ color: colorHex, metalness: 0.7, roughness: 0.2, clearcoat: 0.8 })
  );
  body.position.y = 0.62;
  g.add(body);

  const cab = new THREE.Mesh(
    new THREE.BoxGeometry(1.62, 0.48, 2.15),
    new THREE.MeshStandardMaterial({ color: 0x080d1a, metalness: 0.9, roughness: 0.08 })
  );
  cab.position.set(0, 1.15, 0.1);
  g.add(cab);

  const tailStrip = new THREE.Mesh(
    new THREE.BoxGeometry(1.72, 0.12, 0.08),
    new THREE.MeshBasicMaterial({ color: 0xff2244 })
  );
  tailStrip.position.set(0, 0.68, 2.19);
  g.add(tailStrip);
  return g;
}

const lanes = [-5.2, 0, 5.2];
const trafficColors = [0x00b4d8, 0xffbe0b, 0x8338ec, 0x3a86ff, 0xfb5607];
const obstacles = [];
for (let i = 0; i < 6; i++) {
  const car = createTrafficCar(trafficColors[i % trafficColors.length]);
  car.position.set(lanes[i % 3], 0, -68 - i * 44);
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
    m.position.set(lanes[i % 3], 0, -72 - i * 46);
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

    const targetSpeed = boosting ? 310 : 175;
    speed += (targetSpeed - speed) * 0.048;
    score += speed * (boosting ? 0.022 : 0.011);

    roadTex.offset.y -= speed * 0.0006;

    // Yağmur / hız çizgisi akışı
    const rp = rainGeo.attributes.position.array;
    for (let i = 0; i < rainCount; i++) {
      rp[i * 3 + 2] += speed * 0.022;
      if (rp[i * 3 + 2] > 14) rp[i * 3 + 2] = -85;
    }
    rainGeo.attributes.position.needsUpdate = true;

    for (const p of roadProps) {
      p.position.z += speed * 0.016;
      if (p.position.z > 18) p.position.z -= 352;
    }
    for (const b of buildings) {
      b.position.z += speed * 0.016;
      if (b.position.z > 30) b.position.z = -270 - Math.random() * 60;
    }

    if (flameL && flameR) {
      flameL.visible = boosting;
      flameR.visible = boosting;
      if (boosting) {
        const s = 0.85 + Math.random() * 0.85;
        flameL.scale.set(1, 1, s);
        flameR.scale.set(1, 1, s);
        shake = 0.09;
      }
    }
    if (underGlow) underGlow.color.setHex(boosting ? 0x00f0ff : 0xff2a85);
    if (tailStripMat) tailStripMat.color.setHex(boosting ? 0xff4d6d : 0xff1144);

    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    playerPivot.position.x += dir * (boosting ? 0.29 : 0.23);
    playerPivot.position.x = Math.max(-7.2, Math.min(7.2, playerPivot.position.x));
    playerPivot.rotation.y += (-dir * 0.16 - playerPivot.rotation.y) * 0.2;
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
        score += 35;
      }
    }

    camera.fov += ((boosting ? 78 : 60) - camera.fov) * 0.09;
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
    3.4 + (Math.random() - 0.5) * shake,
    8.9
  );
  camera.position.lerp(targetCam, 0.14);
  camera.lookAt(playerPivot.position.x * 0.45, 1.25, -24);

  composer.render();
}

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  composer.setSize(innerWidth, innerHeight);
});

loop();

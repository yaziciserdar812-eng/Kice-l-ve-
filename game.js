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
scene.background = new THREE.Color(0x03050d);
scene.fog = new THREE.FogExp2(0x060b1c, 0.0065);

const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.2, 560);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.28;
document.body.appendChild(renderer.domElement);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(innerWidth, innerHeight),
  0.62,
  0.42,
  0.68
);
composer.addPass(bloomPass);

scene.add(new THREE.HemisphereLight(0x88b8ff, 0x090d1a, 1.2));
const moonLight = new THREE.DirectionalLight(0xe4f0ff, 2.2);
moonLight.position.set(18, 52, 24);
scene.add(moonLight);

// Yıldızlar
const starGeo = new THREE.BufferGeometry();
const starPos = [];
for (let i = 0; i < 1100; i++) {
  starPos.push((Math.random() - 0.5) * 480, 22 + Math.random() * 145, -35 - Math.random() * 360);
}
starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xeaf4ff, size: 1.0 })));

// Hız / yağmur çizgileri
const rainCount = 280;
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
  new THREE.PointsMaterial({ color: 0xb8e2ff, size: 0.2, transparent: true, opacity: 0.5 })
);
scene.add(rainLines);

const world = new THREE.Group();
scene.add(world);
const playerPivot = new THREE.Group();
scene.add(playerPivot);

// HD Islak Asfalt
function createHDAsphalt() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0d111a';
  ctx.fillRect(0, 0, 1024, 1024);

  for (let i = 0; i < 24000; i++) {
    const x = Math.random() * 1024;
    const y = Math.random() * 1024;
    const v = 13 + Math.floor(Math.random() * 24);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 7})`;
    ctx.fillRect(x, y, 2, 2);
  }

  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillRect(140, 0, 110, 1024);
  ctx.fillRect(457, 0, 110, 1024);
  ctx.fillRect(774, 0, 110, 1024);

  const gL = ctx.createLinearGradient(0, 0, 195, 0);
  gL.addColorStop(0, 'rgba(0,235,255,0.45)');
  gL.addColorStop(1, 'rgba(0,235,255,0)');
  ctx.fillStyle = gL;
  ctx.fillRect(0, 0, 195, 1024);

  const gR = ctx.createLinearGradient(1024, 0, 829, 0);
  gR.addColorStop(0, 'rgba(255,42,133,0.45)');
  gR.addColorStop(1, 'rgba(255,42,133,0)');
  ctx.fillStyle = gR;
  ctx.fillRect(829, 0, 195, 1024);

  ctx.fillStyle = '#00f0ff';
  ctx.fillRect(24, 0, 14, 1024);
  ctx.fillStyle = '#ff2a85';
  ctx.fillRect(986, 0, 14, 1024);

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
  new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.16, metalness: 0.6 })
);
road.rotation.x = -Math.PI / 2;
road.position.set(0, 0, -150);
world.add(road);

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

// Binalar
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
        ctx.fillStyle = Math.random() < 0.18 ? accent : 'rgba(255, 228, 175, 0.78)';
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

// NFS Tarzı Kavisli Spor Araba (Kutu kabin yok)
let flameL, flameR, underGlow, tailStripMat;
function buildNFSCar() {
  const car = new THREE.Group();

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: 0xe1064c,
    metalness: 0.82,
    roughness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06
  });
  const carbonMat = new THREE.MeshStandardMaterial({ color: 0x0d1018, metalness: 0.88, roughness: 0.25 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x050a16,
    metalness: 0.95,
    roughness: 0.04,
    clearcoat: 1.0
  });
  const caliperMat = new THREE.MeshStandardMaterial({ color: 0xffc300, metalness: 0.7, roughness: 0.25 });

  // Kavisli yan silüet (Bezier eğrileriyle)
  const shape = new THREE.Shape();
  shape.moveTo(-2.38, 0.26);
  shape.quadraticCurveTo(-2.42, 0.62, -1.9, 0.78);
  shape.bezierCurveTo(-1.35, 0.86, -0.95, 1.24, -0.35, 1.26);
  shape.bezierCurveTo(0.32, 1.27, 0.76, 0.92, 1.38, 0.82);
  shape.quadraticCurveTo(2.05, 0.72, 2.34, 0.45);
  shape.lineTo(2.26, 0.26);
  shape.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 1.98,
    bevelEnabled: true,
    bevelThickness: 0.16,
    bevelSize: 0.14,
    bevelSegments: 6
  });
  bodyGeo.center();
  bodyGeo.rotateY(Math.PI / 2);
  const body = new THREE.Mesh(bodyGeo, paintMat);
  body.position.set(0, 0.72, 0);
  car.add(body);

  // Kavisli fastback cam tavanı (ayrı kutu değil, gövdeye gömülü)
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(1.06, 20, 14), glassMat);
  canopy.scale.set(0.84, 0.34, 1.52);
  canopy.position.set(0, 1.18, 0.14);
  car.add(canopy);

  // Karbon tavan şeridi
  const roofStrip = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.06, 1.05), carbonMat);
  roofStrip.position.set(0, 1.48, 0.18);
  car.add(roofStrip);

  // Ön splitter & yan marşpiyel (NFS bodykit)
  const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.08, 0.55), carbonMat);
  splitter.position.set(0, 0.25, -2.35);
  car.add(splitter);

  for (const sx of [-1.14, 1.14]) {
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 2.65), carbonMat);
    skirt.position.set(sx, 0.32, 0.02);
    car.add(skirt);
  }

  // Geniş arka difüzör + çift egzoz
  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.24, 0.28), carbonMat);
  diffuser.position.set(0, 0.34, 2.38);
  car.add(diffuser);

  const pipeGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.35, 10);
  pipeGeo.rotateX(Math.PI / 2);
  for (const px of [-0.58, 0.58]) {
    const pipe = new THREE.Mesh(pipeGeo, new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.95, roughness: 0.15 }));
    pipe.position.set(px, 0.34, 2.52);
    car.add(pipe);
  }

  // İnce agresif LED stop şeridi
  tailStripMat = new THREE.MeshBasicMaterial({ color: 0xff1648 });
  const tailStrip = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.08, 0.08), tailStripMat);
  tailStrip.position.set(0, 0.78, 2.42);
  car.add(tailStrip);

  // GT Spoiler (kavisli ayaklar)
  const wing = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.065, 0.44), carbonMat);
  wing.position.set(0, 1.24, 2.08);
  wing.rotation.x = -0.12;
  car.add(wing);
  for (const sx of [-0.74, 0.74]) {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.38, 0.22), carbonMat);
    strut.position.set(sx, 1.02, 2.05);
    car.add(strut);
  }

  // Gerçekçi SpotLight far ışığı (üçgen koni yok)
  for (const hx of [-0.72, 0.72]) {
    const spot = new THREE.SpotLight(0xe6f8ff, 9, 58, 0.52, 0.78, 1.2);
    spot.position.set(hx, 0.72, -2.25);
    spot.target.position.set(hx, 0, -26);
    car.add(spot);
    car.add(spot.target);
  }

  // Nitro alevleri
  const flameGeo = new THREE.ConeGeometry(0.15, 1.3, 10);
  flameGeo.rotateX(Math.PI / 2);
  const flameMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.95 });
  flameL = new THREE.Mesh(flameGeo, flameMat);
  flameL.position.set(-0.58, 0.34, 3.02);
  flameL.visible = false;
  car.add(flameL);

  flameR = new THREE.Mesh(flameGeo, flameMat);
  flameR.position.set(0.58, 0.34, 3.02);
  flameR.visible = false;
  car.add(flameR);

  // Neon alt aydınlatma
  underGlow = new THREE.PointLight(0xff2a85, 4.2, 11);
  underGlow.position.set(0, 0.24, 0.15);
  car.add(underGlow);

  // Spor tekerlek + kaliper + jant
  const tireGeo = new THREE.CylinderGeometry(0.43, 0.43, 0.38, 24);
  tireGeo.rotateZ(Math.PI / 2);
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x0d0d0d, roughness: 0.85 });
  const rimGeo = new THREE.CylinderGeometry(0.29, 0.29, 0.4, 14);
  rimGeo.rotateZ(Math.PI / 2);
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.95, roughness: 0.1 });
  const caliperGeo = new THREE.BoxGeometry(0.42, 0.14, 0.12);

  for (const [x, z] of [[-1.15, 1.44], [1.15, 1.44], [-1.15, -1.42], [1.15, -1.42]]) {
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.position.set(x, 0.43, z);
    car.add(tire);
    const rim = new THREE.Mesh(rimGeo, rimMat);
    rim.position.set(x, 0.43, z);
    car.add(rim);
    const cal = new THREE.Mesh(caliperGeo, caliperMat);
    cal.position.set(x, 0.43, z - 0.1);
    car.add(cal);
  }

  playerPivot.add(car);
}

buildNFSCar();
if (statusEl) statusEl.textContent = 'Hazır';

// Trafik araçları (daha yuvarlatılmış, kutu gibi değil)
function createTrafficCar(colorHex) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(2.04, 0.56, 4.35),
    new THREE.MeshPhysicalMaterial({ color: colorHex, metalness: 0.72, roughness: 0.18, clearcoat: 0.85 })
  );
  body.position.y = 0.58;
  g.add(body);

  const roof = new THREE.Mesh(new THREE.SphereGeometry(1.02, 16, 12), new THREE.MeshStandardMaterial({ color: 0x070c18, metalness: 0.92, roughness: 0.08 }));
  roof.scale.set(0.82, 0.34, 1.25);
  roof.position.set(0, 1.04, 0.1);
  g.add(roof);

  const tail = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.1, 0.08), new THREE.MeshBasicMaterial({ color: 0xff2244 }));
  tail.position.set(0, 0.66, 2.19);
  g.add(tail);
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

    const targetSpeed = boosting ? 315 : 178;
    speed += (targetSpeed - speed) * 0.048;
    score += speed * (boosting ? 0.022 : 0.011);

    roadTex.offset.y -= speed * 0.0006;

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
    if (tailStripMat) tailStripMat.color.setHex(boosting ? 0xff4d6d : 0xff1648);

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

    camera.fov += ((boosting ? 79 : 60) - camera.fov) * 0.09;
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

  // NFS chase cam (daha alçak ve dinamik)
  const targetCam = new THREE.Vector3(
    playerPivot.position.x * 0.76 + (Math.random() - 0.5) * shake,
    2.95 + (Math.random() - 0.5) * shake,
    8.3
  );
  camera.position.lerp(targetCam, 0.15);
  camera.lookAt(playerPivot.position.x * 0.48, 1.12, -26);

  composer.render();
}

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  composer.setSize(innerWidth, innerHeight);
});

loop();

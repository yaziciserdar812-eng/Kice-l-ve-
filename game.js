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
scene.background = new THREE.Color(0x060913);
scene.fog = new THREE.FogExp2(0x060913, 0.0075);

const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.2, 600);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.25;
document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0x88b4ff, 0x111520, 1.35));
const key = new THREE.DirectionalLight(0xffe6cc, 2.2);
key.position.set(22, 42, 22);
scene.add(key);

const world = new THREE.Group();
scene.add(world);

const playerPivot = new THREE.Group();
scene.add(playerPivot);

const loader = new GLTFLoader();
let mapLoaded = false;
let carLoaded = false;

function updateStatus(extra = '') {
  if (!statusEl) return;
  if (extra) {
    statusEl.textContent = extra;
    return;
  }
  if (mapLoaded && carLoaded) statusEl.textContent = 'Hazır';
  else if (mapLoaded) statusEl.textContent = 'Harita OK • Araç yükleniyor';
  else if (carLoaded) statusEl.textContent = 'Araç OK • Harita yükleniyor';
}

function loadMapWithFallback(paths, idx = 0) {
  if (idx >= paths.length) {
    updateStatus('highway.glb yok/bozuk');
    return;
  }
  loader.load(
    paths[idx],
    (gltf) => {
      world.add(gltf.scene);
      mapLoaded = true;
      updateStatus();
    },
    undefined,
    () => loadMapWithFallback(paths, idx + 1)
  );
}

function loadCarWithFallback(paths, idx = 0) {
  if (idx >= paths.length) {
    updateStatus('player.glb yok/bozuk');
    return;
  }
  loader.load(
    paths[idx],
    (gltf) => {
      const car = gltf.scene;
      const box = new THREE.Box3().setFromObject(car);
      const size = box.getSize(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z) || 1;
      const scale = 4.4 / maxDim;
      car.scale.setScalar(scale);
      box.setFromObject(car);
      car.position.y = -box.min.y;
      playerPivot.add(car);
      carLoaded = true;
      updateStatus();
    },
    undefined,
    () => loadCarWithFallback(paths, idx + 1)
  );
}

loadMapWithFallback(['./assets/map/highway.glb', './assets/assets/map/highway.glb']);
loadCarWithFallback(['./assets/cars/player.glb', './assets/assets/cars/player.glb']);

const obstacles = [];
const obsGeo = new THREE.BoxGeometry(2.1, 1.3, 4.4);
for (let i = 0; i < 6; i++) {
  const mat = new THREE.MeshStandardMaterial({
    color: [0xff2a85, 0x00e5ff, 0xffbe0b][i % 3],
    emissive: [0xff2a85, 0x00e5ff, 0xffbe0b][i % 3],
    emissiveIntensity: 0.45,
    metalness: 0.6,
    roughness: 0.25
  });
  const m = new THREE.Mesh(obsGeo, mat);
  m.position.set(((i % 3) - 1) * 4.2, 0.7, -55 - i * 38);
  scene.add(m);
  obstacles.push(m);
}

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
    m.position.set(((i % 3) - 1) * 4.2, 0.7, -65 - i * 42);
  });
}

if (startBtn) {
  startBtn.onclick = () => {
    running = true;
    speed = 95;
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

  if (running) {
    const boosting = input.nitro && nitro > 1;
    nitro = boosting ? Math.max(0, nitro - 0.75) : Math.min(100, nitro + 0.22);

    const targetSpeed = boosting ? 275 : 150;
    speed += (targetSpeed - speed) * 0.045;
    score += speed * (boosting ? 0.018 : 0.009);

    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    playerPivot.position.x += dir * (boosting ? 0.28 : 0.22);
    playerPivot.position.x = Math.max(-8.5, Math.min(8.5, playerPivot.position.x));
    playerPivot.rotation.y += (-dir * 0.16 - playerPivot.rotation.y) * 0.2;
    playerPivot.rotation.z += (-dir * 0.07 - playerPivot.rotation.z) * 0.2;

    for (const m of obstacles) {
      m.position.z += speed * 0.012;
      if (m.position.z > 14) {
        m.position.z = -180 - Math.random() * 80;
        m.position.x = ((Math.floor(Math.random() * 3)) - 1) * 4.2;
      }
      if (Math.abs(m.position.z - playerPivot.position.z) < 3.6 && Math.abs(m.position.x - playerPivot.position.x) < 1.95) {
        crash();
      }
    }

    camera.fov += ((boosting ? 75 : 60) - camera.fov) * 0.08;
    camera.updateProjectionMatrix();
  } else {
    speed *= 0.92;
  }

  if (speedEl) speedEl.textContent = Math.floor(speed);
  if (scoreEl) scoreEl.textContent = Math.floor(score);
  if (nitroBar) nitroBar.style.width = nitro + '%';

  camera.position.lerp(new THREE.Vector3(playerPivot.position.x * 0.72, 3.8, 9.5), 0.12);
  camera.lookAt(playerPivot.position.x * 0.4, 1.4, -18);

  renderer.render(scene, camera);
}

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

loop();

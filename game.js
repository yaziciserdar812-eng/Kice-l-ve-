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

function buildFallbackRoad() {
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 420),
    new THREE.MeshStandardMaterial({ color: 0x111624, roughness: 0.45, metalness: 0.3 })
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0, -160);
  world.add(road);

  const lineGeo = new THREE.BoxGeometry(0.22, 0.05, 8);
  const lineMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff });
  for (const laneX of [-2.1, 2.1]) {
    for (let z = 10; z > -340; z -= 22) {
      const l = new THREE.Mesh(lineGeo, lineMat);
      l.position.set(laneX, 0.03, z);
      world.add(l);
    }
  }
}

function buildFallbackCar() {
  const car = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 0.72, 4.3),
    new THREE.MeshStandardMaterial({ color: 0xff2a85, metalness: 0.7, roughness: 0.25 })
  );
  body.position.y = 0.65;
  car.add(body);

  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(1.55, 0.55, 2.0),
    new THREE.MeshStandardMaterial({ color: 0x0b132b, metalness: 0.9, roughness: 0.1 })
  );
  cabin.position.set(0, 1.22, -0.15);
  car.add(cabin);

  const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.35, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.8 });
  for (const [x, z] of [[-1.05, 1.3], [1.05, 1.3], [-1.05, -1.3], [1.05, -1.3]]) {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(x, 0.42, z);
    car.add(w);
  }
  playerPivot.add(car);
}

const loader = new GLTFLoader();
let mapLoaded = false;
let carLoaded = false;

function updateStatus() {
  if (!statusEl) return;
  if (mapLoaded && carLoaded) statusEl.textContent = 'Hazır';
  else if (mapLoaded) statusEl.textContent = 'Hazır (Araç modu)';
  else if (carLoaded) statusEl.textContent = 'Hazır (Yol modu)';
  else statusEl.textContent = 'Hazır (Dahili)';
}

buildFallbackRoad();
buildFallbackCar();
updateStatus();

loader.load(
  './assets/map/highway.glb',
  (gltf) => {
    world.clear();
    world.add(gltf.scene);
    mapLoaded = true;
    updateStatus();
  },
  undefined,
  () => {}
);

loader.load(
  './assets/cars/player.glb',
  (gltf) => {
    const car = gltf.scene;
    const box = new THREE.Box3().setFromObject(car);
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    car.scale.setScalar(4.4 / maxDim);
    box.setFromObject(car);
    car.position.y = -box.min.y;
    playerPivot.clear();
    playerPivot.add(car);
    carLoaded = true;
    updateStatus();
  },
  undefined,
  () => {}
);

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

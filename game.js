import * as THREE from 'https://esm.sh/three@0.158.0';
import { GLTFLoader } from 'https://esm.sh/three@0.158.0/examples/jsm/loaders/GLTFLoader.js';

const statusEl = document.getElementById('status');
const speedEl = document.getElementById('speed');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x060913);
scene.fog = new THREE.FogExp2(0x060913, 0.008);

const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.2, 500);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.25;
document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0x88b4ff, 0x111520, 1.3));
const key = new THREE.DirectionalLight(0xffe6cc, 2.2);
key.position.set(20, 40, 20);
scene.add(key);

const world = new THREE.Group();
scene.add(world);

const playerPivot = new THREE.Group();
scene.add(playerPivot);

const loader = new GLTFLoader();
let mapLoaded = false;
let carLoaded = false;

function updateStatus() {
  if (!statusEl) return;
  if (mapLoaded && carLoaded) statusEl.textContent = 'Hazır (Harita + Araç)';
  else if (mapLoaded) statusEl.textContent = 'Harita hazır, araç bekleniyor';
  else if (carLoaded) statusEl.textContent = 'Araç hazır, harita bekleniyor';
}

loader.load(
  './assets/map/highway.glb',
  (gltf) => {
    world.add(gltf.scene);
    mapLoaded = true;
    updateStatus();
  },
  undefined,
  () => {
    if (statusEl) statusEl.textContent = 'highway.glb yüklenemedi';
  }
);

loader.load(
  './assets/assets/cars/player.glb',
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
  () => {
    if (statusEl) statusEl.textContent = 'player.glb yüklenemedi';
  }
);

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

let speed = 0;

function loop() {
  requestAnimationFrame(loop);

  const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  playerPivot.position.x += dir * 0.22;
  playerPivot.position.x = Math.max(-9, Math.min(9, playerPivot.position.x));
  playerPivot.rotation.y += (-dir * 0.14 - playerPivot.rotation.y) * 0.2;

  const targetSpeed = input.nitro ? 240 : 125;
  speed += (targetSpeed - speed) * 0.04;
  if (speedEl) speedEl.textContent = Math.floor(speed);

  camera.fov += ((input.nitro ? 74 : 60) - camera.fov) * 0.08;
  camera.updateProjectionMatrix();

  camera.position.lerp(new THREE.Vector3(playerPivot.position.x * 0.7, 3.8, 9.5), 0.12);
  camera.lookAt(playerPivot.position.x * 0.4, 1.4, -18);

  renderer.render(scene, camera);
}

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

loop();

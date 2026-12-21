// ============================================================
//  MEDUSA MIDNIGHT — game.js  (TAM BİRLEŞTİRİLMİŞ SÜRÜM)
//  Three.js 0.158.0 (esm.sh) · EffectComposer + UnrealBloomPass
// ============================================================

import * as THREE from 'https://esm.sh/three@0.158.0';
import { EffectComposer } from 'https://esm.sh/three@0.158.0/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'https://esm.sh/three@0.158.0/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'https://esm.sh/three@0.158.0/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'https://esm.sh/three@0.158.0/examples/jsm/postprocessing/OutputPass.js';
import { mergeGeometries } from 'https://esm.sh/three@0.158.0/examples/jsm/utils/BufferGeometryUtils.js';

/* ---------- DOM ---------- */
const $ = (id) => document.getElementById(id);
const ui = {
  status: $('status'),
  speed: $('speed'),
  score: $('score'),
  best: $('best'),
  nitroBar: $('nitroBar'),
  overlay: $('overlay'),
  subText: $('subText'),
  startBtn: $('startBtn'),
  leftBtn: $('leftBtn'),
  rightBtn: $('rightBtn'),
  nitroBtn: $('nitroBtn'),
};
const BEST_KEY = 'medusa_midnight_best';

/* ---------- Sabitler ---------- */
const LANES = [-3.4, 0, 3.4];
const LAT_LIMIT = 5.2;
const ROAD_W = 16;
const ROAD_LEN = 800;
const ROAD_REPEAT = 64;          // ~12.5 m'de bir şerit karosu
const BLD_PER_SIDE = 11;
const BLD_SPACING = 27;
const LAMP_PER_SIDE = 9;
const LAMP_SPACING = 33;
const WRAP_SPAN = 297;           // 11*27 = 9*33
const LAMP_COUNT = LAMP_PER_SIDE * 2;
const TRAFFIC_COUNT = 6;
const STREAK_COUNT = 64;
const SPEED_IDLE = 14;           // m/s
const SPEED_CRUISE = 46;
const SPEED_NITRO = 72;
const PR_LEVELS = [Math.min(window.devicePixelRatio || 1, 1.5), 1.0, 0.75];
const NEON = ['#3ff2ff', '#ff3ea5', '#ffb020'];
const WINDOW_PALETTE = ['#ffd38a', '#ffbf66', '#fff3d6', '#8fe7ff', '#c9d8ff', '#ff8fd6'];

/* ---------- Yardımcılar ---------- */
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const setText = (el, t) => { if (el && el.textContent !== t) el.textContent = t; };
const makeCanvas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- Renderer & sahne ---------- */
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(PR_LEVELS[0]);
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.domElement.style.cssText =
  'position:fixed;left:0;top:0;width:100%;height:100%;display:block;z-index:0;touch-action:none;';
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x161031, 70, 340);
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 900);
camera.position.set(0, 2.75, 7.6);
const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());

/* ---------- Gökyüzü kubbesi ---------- */
function makeSkyTexture() {
  const c = makeCanvas(4, 512);
  const g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 0, 512);
  grd.addColorStop(0.0, '#010206');
  grd.addColorStop(0.35, '#070a18');
  grd.addColorStop(0.47, '#1b1135');
  grd.addColorStop(0.5, '#3a1d4f');
  grd.addColorStop(0.56, '#130c26');
  grd.addColorStop(1.0, '#040409');
  g.fillStyle = grd;
  g.fillRect(0, 0, 4, 512);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(600, 24, 14),
  new THREE.MeshBasicMaterial({ map: makeSkyTexture(), side: THREE.BackSide, depthWrite: false, fog: false }),
);
sky.renderOrder = -10;
scene.add(sky);

/* ---------- Ortam haritası (ıslak yansımalar için PMREM) ---------- */
function buildEnvironment() {
  const env = new THREE.Scene();
  env.background = new THREE.Color(0x05060c);
  const quad = new THREE.PlaneGeometry(1, 1);
  const panel = (hex, k, x, y, z, sx, sy) => {
    const m = new THREE.Mesh(quad, new THREE.MeshBasicMaterial({
      color: new THREE.Color(hex).multiplyScalar(k),
      side: THREE.DoubleSide,
    }));
    m.position.set(x, y, z);
    m.scale.set(sx, sy, 1);
    m.lookAt(0, 0, 0);
    env.add(m);
  };
  panel(0xff3ea5, 5.0, -7, 3.5, -6, 6, 7);  // magenta neon
  panel(0x3ff2ff, 4.0, 7, 3.0, -3, 6, 7);   // cyan neon
  panel(0xffc27a, 2.2, 0, 7.5, 7, 14, 4);   // sıcak sokak lambası
  panel(0x1c2440, 1.2, 0, -6, 0, 40, 40);   // ıslak zemin
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(env, 0.04);
  pmrem.dispose();
  return rt.texture;
}
scene.environment = buildEnvironment();

/* ---------- Işıklar (gölgesiz, mobil dostu) ---------- */
scene.add(new THREE.HemisphereLight(0x3d4f86, 0x07080d, 0.5));
const moon = new THREE.DirectionalLight(0x9db7ff, 0.35);
moon.position.set(-6, 14, 4);
scene.add(moon);
// Far aydınlatması: görünür bir koni değil, sadece yoldaki ışık havuzu
const headSpot = new THREE.SpotLight(0xdfeeff, 28, 70, Math.PI / 6.5, 0.5, 1.6);
headSpot.target = new THREE.Object3D();
scene.add(headSpot, headSpot.target);

/* ---------- Yardımcı matrisler ---------- */
const tmpM = new THREE.Matrix4();
const tmpC = new THREE.Color();
const tmpP = new THREE.Vector3();
const tmpS = new THREE.Vector3();

/* ---------- Dokular ---------- */
function makeGlowTexture() {
  const c = makeCanvas(128, 128);
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.22, 'rgba(255,255,255,0.45)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const glowTex = makeGlowTexture();

// 1024x1024 ıslak asfalt: renk + pürüzlülük (G kanalı) haritası
function makeAsphalt() {
  const S = 1024, TAU = Math.PI * 2;
  const cM = makeCanvas(S, S), cR = makeCanvas(S, S);
  const gM = cM.getContext('2d'), gR = cR.getContext('2d');
  const iM = gM.createImageData(S, S), iR = gR.createImageData(S, S);
  const dM = iM.data, dR = iR.data;
  const rnd = mulberry32(1337);
  for (let y = 0; y < S; y++) {
    const fy = y / S;
    for (let x = 0; x < S; x++) {
      const fx = x / S;
      const i = (y * S + x) * 4;
      const wet = Math.sin(fx * TAU * 3 + Math.sin(fy * TAU * 2) * 1.7) * Math.cos(fy * TAU * 2 + 0.6)
                + Math.sin((fx + fy) * TAU * 5) * 0.35;
      const puddle = clamp((wet - 0.45) * 2.4, 0, 1);
      const g = rnd();
      const n = (g - 0.5) * 2;
      const base = 17 + n * 4 + (g > 0.996 ? 26 : 0);
      dM[i] = base * 0.95 - puddle * 4;
      dM[i + 1] = base;
      dM[i + 2] = base * 1.18 + puddle * 6;
      dM[i + 3] = 255;
      dR[i] = 255;
      dR[i + 1] = clamp(0.44 - puddle * 0.37 + n * 0.06, 0.04, 1) * 255;
      dR[i + 2] = 255;
      dR[i + 3] = 255;
    }
  }
  gM.putImageData(iM, 0, 0);
  gR.putImageData(iR, 0, 0);

  const px = (m) => ((m + ROAD_W / 2) / ROAD_W) * S;
  gM.fillStyle = 'rgba(236,232,220,0.9)';
  for (const lx of [-1.7, 1.7]) gM.fillRect(px(lx) - 7, 0, 14, S * 0.26);
  gM.fillStyle = 'rgba(230,226,215,0.75)';
  for (const ex of [-6.6, 6.6]) gM.fillRect(px(ex) - 9, 0, 18, S);

  const map = new THREE.CanvasTexture(cM);
  map.colorSpace = THREE.SRGBColorSpace;
  const rough = new THREE.CanvasTexture(cR);
  for (const t of [map, rough]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1, ROAD_REPEAT);
    t.anisotropy = maxAniso;
  }
  return { map, rough };
}

// Pencereli bina dokusu (512): map + emissiveMap olarak kullanılır
function makeWindowTexture(seed) {
  const S = 512, cols = 8, rows = 12;
  const c = makeCanvas(S, S), g = c.getContext('2d');
  const rnd = mulberry32(seed);
  g.fillStyle = '#10131b';
  g.fillRect(0, 0, S, S);
  const cw = S / cols, ch = S / rows;
  for (let r = 0; r < rows; r++) {
    for (let k = 0; k < cols; k++) {
      const roll = rnd();
      g.fillStyle = roll < 0.34
        ? WINDOW_PALETTE[(rnd() * WINDOW_PALETTE.length) | 0]
        : (roll < 0.42 ? '#29313f' : '#161b27');
      g.fillRect(k * cw + cw * 0.2, r * ch + ch * 0.22, cw * 0.6, ch * 0.5);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = maxAniso;
  return t;
}
const windowMats = [11, 47, 83].map((seed) => {
  const tex = makeWindowTexture(seed);
  return new THREE.MeshStandardMaterial({
    map: tex, emissiveMap: tex, emissive: 0xffffff,
    emissiveIntensity: 0.9, roughness: 0.72, metalness: 0.1,
  });
});

/* ---------- Yol, kaldırım, zemin ---------- */
const roadTex = makeAsphalt();
const road = new THREE.Mesh(
  new THREE.PlaneGeometry(ROAD_W, ROAD_LEN).rotateX(-Math.PI / 2),
  new THREE.MeshStandardMaterial({
    map: roadTex.map, roughnessMap: roadTex.rough,
    roughness: 1, metalness: 0.14, envMapIntensity: 1.25,
  }),
);
scene.add(road);

const concrete = new THREE.MeshStandardMaterial({ color: 0x1b1d26, roughness: 0.85, metalness: 0.02 });
for (const s of [-1, 1]) {
  const walk = new THREE.Mesh(new THREE.BoxGeometry(4, 0.25, ROAD_LEN), concrete);
  walk.position.set(s * 10, 0.125, 0);
  scene.add(walk);
}
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(1400, 1400).rotateX(-Math.PI / 2),
  new THREE.MeshStandardMaterial({ color: 0x07080d, roughness: 0.9 }),
);
ground.position.y = -0.02;
scene.add(ground);

// Yol kenarı neon şeritler (sabit, parlak)
const edgeGeo = new THREE.BoxGeometry(0.14, 0.04, ROAD_LEN);
const edgeL = new THREE.Mesh(edgeGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(0x3ff2ff).multiplyScalar(2.4) }));
const edgeR = new THREE.Mesh(edgeGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff3ea5).multiplyScalar(2.4) }));
edgeL.position.set(-7.85, 0.03, 0);
edgeR.position.set(7.85, 0.03, 0);
scene.add(edgeL, edgeR);

/* ---------- Binalar (pencereli, bazılarında neon tabela) ---------- */
const signGeo = new THREE.BoxGeometry(0.14, 3.2, 1.8);
const signMats = NEON.map((hex) => new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(2.6) }));
const buildings = [];
for (const side of [-1, 1]) {
  for (let k = 0; k < BLD_PER_SIDE; k++) {
    const w = rand(8, 14), d = rand(10, 15), h = rand(16, 58);
    const geo = new THREE.BoxGeometry(w, h, d);
    const uv = geo.attributes.uv;
    const ax = Math.max(1, Math.round(d / 3.4));
    const ay = Math.max(1, Math.round(h / 3.4));
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * ax, uv.getY(i) * ay);
    const mesh = new THREE.Mesh(geo, windowMats[(Math.random() * windowMats.length) | 0]);
    const z = 6 - k * BLD_SPACING;
    mesh.position.set(side * (12.5 + w / 2), h / 2, z);
    if (Math.random() < 0.5) {
      const sign = new THREE.Mesh(signGeo, signMats[(Math.random() * signMats.length) | 0]);
      sign.position.set(-side * (w / 2 + 0.07), rand(-h / 2 + 5, h / 2 - 7), rand(-d / 3, d / 3));
      mesh.add(sign);
    }
    scene.add(mesh);
    buildings.push({ mesh, side, z, depth: d, tint: (Math.random() * NEON.length) | 0 });
  }
}

// Neon zemin yansımaları: yol kenarında renkli havuzlar (tek draw call)
const poolGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const poolMat = new THREE.MeshBasicMaterial({
  map: glowTex, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending,
});
const pools = new THREE.InstancedMesh(poolGeo, poolMat, buildings.length);
pools.frustumCulled = false;
buildings.forEach((b, i) => pools.setColorAt(i, tmpC.set(NEON[b.tint]).multiplyScalar(1.3)));
scene.add(pools);

/* ---------- Sokak lambaları (instanced) ---------- */
const poles = new THREE.InstancedMesh(
  new THREE.CylinderGeometry(0.1, 0.14, 8.2, 8),
  new THREE.MeshStandardMaterial({ color: 0x15171f, roughness: 0.55, metalness: 0.5 }),
  LAMP_COUNT,
);
const heads = new THREE.InstancedMesh(
  new THREE.BoxGeometry(1.5, 0.14, 0.42),
  new THREE.MeshStandardMaterial({ color: 0xffc074, emissive: 0xffa54a, emissiveIntensity: 3.2, roughness: 0.4 }),
  LAMP_COUNT,
);
poles.frustumCulled = false;
heads.frustumCulled = false;
scene.add(poles, heads);
const lampZ = new Float32Array(LAMP_COUNT);
for (let i = 0; i < LAMP_COUNT; i++) lampZ[i] = 10 - (i % LAMP_PER_SIDE) * LAMP_SPACING;

function writeLamps() {
  for (let i = 0; i < LAMP_COUNT; i++) {
    const side = i < LAMP_PER_SIDE ? -1 : 1;
    const z = lampZ[i];
    tmpM.makeTranslation(side * 8.65, 4.1, z);
    poles.setMatrixAt(i, tmpM);
    tmpM.makeTranslation(side * 7.9, 8.05, z);
    heads.setMatrixAt(i, tmpM);
  }
  poles.instanceMatrix.needsUpdate = true;
  heads.instanceMatrix.needsUpdate = true;
}

/* ---------- Hız çizgileri (tek LineSegments) ---------- */
const streakGeo = new THREE.BufferGeometry();
const streakPos = new Float32Array(STREAK_COUNT * 6);
streakGeo.setAttribute('position', new THREE.BufferAttribute(streakPos, 3));
const streakMat = new THREE.LineBasicMaterial({
  color: 0x9fe9ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending,
});
const streakMesh = new THREE.LineSegments(streakGeo, streakMat);
streakMesh.frustumCulled = false;
scene.add(streakMesh);
const streaks = Array.from({ length: STREAK_COUNT }, () => ({ x: 0, y: 0, z: 0, len: 1 }));
function resetStreak(s, scatter) {
  s.x = (Math.random() < 0.5 ? -1 : 1) * rand(1.6, 7.5);
  s.y = rand(0.3, 2.6);
  s.z = scatter ? rand(-140, 6) : rand(-150, -60);
  s.len = rand(0.6, 1.6);
}
streaks.forEach((s) => resetStreak(s, true));

/* ---------- Dünya kaydırma: binalar, havuzlar, lambalar ---------- */
const _quatId = new THREE.Quaternion();
function scrollWorld(dz) {
  for (const b of buildings) {
    b.z += dz;
    if (b.z > 32) b.z -= WRAP_SPAN;
    b.mesh.position.z = b.z;
  }
  for (let i = 0; i < buildings.length; i++) {
    const b = buildings[i];
    tmpP.set(b.side * 7.4, 0.035, b.z);
    tmpS.set(2.6, 1, b.depth);
    tmpM.compose(tmpP, _quatId, tmpS);
    pools.setMatrixAt(i, tmpM);
  }
  pools.instanceMatrix.needsUpdate = true;
  for (let i = 0; i < LAMP_COUNT; i++) {
    lampZ[i] += dz;
    if (lampZ[i] > 32) lampZ[i] -= WRAP_SPAN;
  }
  writeLamps();
}

/* ---------- Malzemeler ---------- */
const SHARED = {
  glass: new THREE.MeshStandardMaterial({ color: 0x060b16, metalness: 0.9, roughness: 0.06, envMapIntensity: 1.6 }),
  black: new THREE.MeshStandardMaterial({ color: 0x0a0b0e, metalness: 0.25, roughness: 0.55 }),
  chrome: new THREE.MeshStandardMaterial({ color: 0xc9d1dc, metalness: 1, roughness: 0.2 }),
  tire: new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.92 }),
  rim: new THREE.MeshStandardMaterial({ color: 0x9aa3b0, metalness: 1, roughness: 0.28 }),
  caliper: new THREE.MeshStandardMaterial({ color: 0xc81d2c, roughness: 0.4, metalness: 0.2 }),
  redLed: new THREE.MeshStandardMaterial({ color: 0xff1a33, emissive: 0xff1a33, emissiveIntensity: 3, roughness: 0.3 }),
  whiteLed: new THREE.MeshStandardMaterial({ color: 0xe8f4ff, emissive: 0xbfe6ff, emissiveIntensity: 3.4, roughness: 0.2 }),
  accent: new THREE.MeshStandardMaterial({ color: 0x3ff2ff, emissive: 0x3ff2ff, emissiveIntensity: 2.2 }),
};
const paintCache = new Map();
function paintMat(hex) {
  if (!paintCache.has(hex)) {
    paintCache.set(hex, new THREE.MeshStandardMaterial({
      color: hex, metalness: 0.7, roughness: 0.26, envMapIntensity: 1.25,
    }));
  }
  return paintCache.get(hex);
}

/* ---------- Gövde profilleri (x = ön-arka, y = yükseklik) ---------- */
function sportLowerShape() {
  const s = new THREE.Shape();
  s.moveTo(-2.1, 0.26);
  s.lineTo(-2.12, 0.6);
  s.quadraticCurveTo(-2.06, 0.8, -1.6, 0.84);
  s.lineTo(-0.6, 0.82);
  s.lineTo(0.7, 0.75);
  s.quadraticCurveTo(1.6, 0.71, 2.0, 0.5);
  s.quadraticCurveTo(2.14, 0.44, 2.14, 0.34);
  s.lineTo(2.16, 0.26);
  s.lineTo(1.9, 0.2);
  s.lineTo(-1.9, 0.2);
  s.quadraticCurveTo(-2.07, 0.21, -2.1, 0.26);
  return s;
}
function sportCabinShape() {
  const s = new THREE.Shape();
  s.moveTo(-1.25, 0.78);
  s.lineTo(-0.72, 1.0);
  s.lineTo(0.1, 1.0);
  s.lineTo(0.56, 0.78);
  s.closePath();
  return s;
}
function sedanLowerShape() {
  const s = new THREE.Shape();
  s.moveTo(-2.0, 0.28);
  s.lineTo(-2.02, 0.66);
  s.quadraticCurveTo(-1.98, 0.82, -1.5, 0.86);
  s.lineTo(0.5, 0.86);
  s.quadraticCurveTo(1.45, 0.84, 1.85, 0.68);
  s.quadraticCurveTo(2.0, 0.6, 2.0, 0.46);
  s.lineTo(1.92, 0.26);
  s.lineTo(-1.9, 0.24);
  s.quadraticCurveTo(-1.99, 0.25, -2.0, 0.28);
  return s;
}
function sedanCabinShape() {
  const s = new THREE.Shape();
  s.moveTo(-1.42, 0.84);
  s.lineTo(-0.95, 1.18);
  s.lineTo(0.38, 1.18);
  s.lineTo(0.92, 0.84);
  s.closePath();
  return s;
}

function extrudeAlongWidth(shape, width, bevel = 0.03) {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.8,
    bevelSegments: 2,
    curveSegments: 12,
    steps: 1,
  });
  const m = new THREE.Matrix4().set(
    0, 0, 1, -(width / 2 - bevel),
    0, 1, 0, 0,
    -1, 0, 0, 0,
    0, 0, 0, 1,
  );
  return geo.applyMatrix4(m);
}

const _m4 = new THREE.Matrix4();
const _qe = new THREE.Quaternion();
const _ve = new THREE.Vector3();
const _one = new THREE.Vector3(1, 1, 1);
const _eu = new THREE.Euler();
function placed(geo, x, y, z, rx = 0, ry = 0, rz = 0) {
  _eu.set(rx, ry, rz);
  _qe.setFromEuler(_eu);
  _ve.set(x, y, z);
  _m4.compose(_ve, _qe, _one);
  return geo.applyMatrix4(_m4);
}

/* Parçaları malzemeye göre birleştirir → araba başına ~7 draw call */
function buildCar(spec) {
  const M = { ...SHARED, paint: paintMat(spec.paint) };
  const sport = spec.kind === 'sport';
  const buckets = new Map();
  const add = (mat, geo) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (!buckets.has(mat)) buckets.set(mat, []);
    buckets.get(mat).push(g);
  };

  add(M.paint, extrudeAlongWidth(spec.lower, spec.bodyW));
  add(M.glass, extrudeAlongWidth(spec.cabin, spec.cabinW));
  add(M.paint, placed(new THREE.BoxGeometry(spec.roof.w, 0.05, spec.roof.len), 0, spec.roof.y, spec.roof.z));

  for (const wz of [spec.frontZ, spec.rearZ]) {
    for (const s of [-1, 1]) {
      const wx = s * spec.track;
      add(M.tire, placed(new THREE.CylinderGeometry(0.33, 0.33, 0.28, 18), wx, 0.33, wz, 0, 0, Math.PI / 2));
      add(M.rim, placed(new THREE.CylinderGeometry(0.2, 0.2, 0.3, 14), wx, 0.33, wz, 0, 0, Math.PI / 2));
      add(M.caliper, placed(new THREE.BoxGeometry(0.05, 0.15, 0.24), wx + s * 0.1, 0.45, wz));
      add(M.paint, placed(
        new THREE.TorusGeometry(0.44, 0.045, 8, 22, Math.PI),
        s * (spec.bodyW / 2 + 0.03), 0.33, wz, 0, Math.PI / 2, 0,
      ));
    }
  }

  for (const s of [-1, 1]) {
    add(M.black, placed(new THREE.BoxGeometry(0.06, 0.09, spec.skirtLen), s * (spec.bodyW / 2 + 0.01), 0.23, 0));
    add(M.paint, placed(new THREE.BoxGeometry(0.15, 0.1, 0.18), s * (spec.bodyW / 2 + 0.1), spec.mirror.y, spec.mirror.z));
    add(M.whiteLed, placed(new THREE.BoxGeometry(0.56, 0.05, 0.05), s * 0.5, spec.headY, spec.noseZ));
  }

  add(M.redLed, placed(new THREE.BoxGeometry(spec.tailW, 0.045, 0.05), 0, spec.tailY, spec.tailZ));

  if (sport) {
    add(M.black, placed(new THREE.BoxGeometry(1.9, 0.04, 0.24), 0, 0.19, -2.1));
    add(M.paint, placed(new THREE.BoxGeometry(1.7, 0.12, 0.1), 0, 0.33, -2.1));
    add(M.black, placed(new THREE.BoxGeometry(1.52, 0.12, 0.22), 0, 0.22, 2.12));
    add(M.black, placed(new THREE.BoxGeometry(1.5, 0.035, 0.22), 0, 1.04, 1

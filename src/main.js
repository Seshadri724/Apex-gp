import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { SMAAPass } from 'three/examples/jsm/postprocessing/SMAAPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { createFallbackF1Car } from './fallbackCar.js';
import { buildMonacoCircuit } from './track.js';

const TOTAL_LAPS = 3;

const canvas = document.getElementById('webgl');
const pixelRatio = Math.min(window.devicePixelRatio, 2);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(pixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x070d18);
scene.fog = new THREE.FogExp2(0x091120, 0.0021);
scene.environmentIntensity = 1.05;

const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.15, 1400);

// Post-Processing Pipeline (Bloom + SMAA + ACES Output)
const composer = new EffectComposer(renderer);
composer.setPixelRatio(pixelRatio);
composer.setSize(window.innerWidth, window.innerHeight);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.38,
  0.48,
  0.86
);
composer.addPass(bloomPass);
const smaaPass = new SMAAPass(
  Math.floor(window.innerWidth * pixelRatio),
  Math.floor(window.innerHeight * pixelRatio)
);
composer.addPass(smaaPass);
composer.addPass(new OutputPass());

// PMREM Environment Generator
const pmrem = new THREE.PMREMGenerator(renderer);
pmrem.compileEquirectangularShader();
let currentEnvRT = null;
let currentBgTex = null;

function applyEnvTexture(tex, useAsBackground, bgIntensity = 0.72) {
  const nextEnvRT = pmrem.fromEquirectangular(tex);
  if (currentEnvRT) currentEnvRT.dispose();
  currentEnvRT = nextEnvRT;
  scene.environment = nextEnvRT.texture;

  if (useAsBackground) {
    if (currentBgTex && currentBgTex !== tex) currentBgTex.dispose();
    currentBgTex = tex;
    scene.background = tex;
    scene.backgroundIntensity = bgIntensity;
    scene.backgroundBlurriness = 0.015;
  } else {
    tex.dispose();
  }
}

function applyFallbackEnv() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#050a16');
  grad.addColorStop(0.45, '#192d50');
  grad.addColorStop(0.52, '#3a4a66');
  grad.addColorStop(1, '#070a10');
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 256);
  g.fillStyle = 'rgba(255,248,230,0.95)';
  for (let i = 0; i < 6; i++) g.fillRect(26 + i * 82, 86, 30, 8);
  const t = new THREE.CanvasTexture(c);
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.colorSpace = THREE.SRGBColorSpace;
  applyEnvTexture(t, false);
}
applyFallbackEnv();

// Lighting Rig (Key floodlight + cool night sky hemisphere fill)
const keyLight = new THREE.DirectionalLight(0xfff0d8, 2.5);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.near = 8;
keyLight.shadow.camera.far = 260;
const sd = 48;
keyLight.shadow.camera.left = -sd;
keyLight.shadow.camera.right = sd;
keyLight.shadow.camera.top = sd;
keyLight.shadow.camera.bottom = -sd;
keyLight.shadow.bias = -0.0004;
keyLight.shadow.normalBias = 0.025;
scene.add(keyLight);
scene.add(keyLight.target);
scene.add(new THREE.HemisphereLight(0x6d9be8, 0x10141c, 0.85));

// Build Wet Floodlit Monaco-inspired Night Circuit
const track = buildMonacoCircuit(scene);

// Car Container & Rig State
const carRoot = new THREE.Group();
scene.add(carRoot);
let activeCarModel = null;
let carRig = null;

function disposeObjectTree(obj) {
  obj.traverse((n) => {
    if (n.geometry) n.geometry.dispose();
    if (n.material) {
      const mats = Array.isArray(n.material) ? n.material : [n.material];
      for (const m of mats) {
        if (m.map) m.map.dispose();
        if (m.roughnessMap) m.roughnessMap.dispose();
        if (m.bumpMap) m.bumpMap.dispose();
        if (m.normalMap) m.normalMap.dispose();
        if (m.emissiveMap) m.emissiveMap.dispose();
        m.dispose();
      }
    }
  });
}

function mountFallbackCar() {
  if (activeCarModel) {
    carRoot.remove(activeCarModel);
    if (carRig?.isCustomGLTF) disposeObjectTree(activeCarModel);
  }
  const built = createFallbackF1Car();
  activeCarModel = built.root;
  carRig = built.rig;
  carRoot.add(activeCarModel);
}
mountFallbackCar();

// GLTF & HDR Auto-Loader + Drag-and-Drop
const gltfLoader = new GLTFLoader();
const rgbeLoader = new RGBELoader();

const toastEl = document.getElementById('toast');
const assetEl = document.getElementById('hud-asset');
const hdrEl = document.getElementById('hud-hdr');
const dropOverlay = document.getElementById('drop-overlay');
let toastTimer = null;

function notify(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2500);
}

function detectRigFromGLTF(model) {
  const wheels = [];
  const frontWheels = [];
  const steerPivots = [];
  const brakeMaterials = [];
  let drsFlap = null;
  let drsBaseRotX = 0;

  model.traverse((n) => {
    const nm = (n.name || '').toLowerCase();
    if (['wheel_fl', 'wheel_fr', 'wheel_rl', 'wheel_rr'].includes(nm)) {
      wheels.push(n);
      if (nm === 'wheel_fl' || nm === 'wheel_fr') frontWheels.push({ node: n, name: nm });
    } else if (nm === 'drs_flap' && !drsFlap) {
      drsFlap = n;
      drsBaseRotX = n.rotation.x;
    }

    if (n.isMesh && n.material && (nm.includes('brake') || nm.includes('rotor') || nm.includes('disc'))) {
      const mats = Array.isArray(n.material) ? n.material : [n.material];
      for (const mat of mats) {
        if (mat?.emissive) brakeMaterials.push(mat);
      }
    }
  });

  // Reparent front wheels into steering pivots after traverse to avoid mutating children mid-iteration
  for (const { node, name } of frontWheels) {
    if (!node.parent) continue;
    const pivot = new THREE.Group();
    pivot.name = `pivot_${name}`;
    pivot.position.copy(node.position);
    pivot.rotation.copy(node.rotation);
    node.position.set(0, 0, 0);
    node.rotation.set(0, 0, 0);
    node.parent.add(pivot);
    pivot.add(node);
    steerPivots.push(pivot);
  }

  return {
    wheels,
    steerPivots,
    drsFlap,
    drsBaseRotX,
    brakeMaterials,
    wheelRadius: 0.365,
    isCustomGLTF: true,
  };
}

function mountGLTF(gltf, label) {
  if (activeCarModel) {
    carRoot.remove(activeCarModel);
    if (carRig?.isCustomGLTF) disposeObjectTree(activeCarModel);
  }
  const model = gltf.scene;

  // Normalize to F1 5.5m length, center horizontally on X/Z, sit tires flush on y=0
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.z) || 1;
  const scale = 5.5 / maxDim;
  model.scale.setScalar(scale);

  box.setFromObject(model);
  const center = box.getCenter(new THREE.Vector3());
  model.position.x -= center.x;
  model.position.z -= center.z;
  model.position.y -= box.min.y;

  model.traverse((n) => {
    if (n.isMesh) {
      n.castShadow = true;
      n.receiveShadow = true;
      const mats = Array.isArray(n.material) ? n.material : [n.material];
      for (const m of mats) {
        if (!m) continue;
        if ('envMapIntensity' in m) m.envMapIntensity = Math.max(m.envMapIntensity || 1, 1.5);
        if (m.isMeshPhysicalMaterial && m.clearcoat > 0.2) {
          m.clearcoatRoughness = Math.min(m.clearcoatRoughness, 0.08);
        }
      }
    }
  });

  carRig = detectRigFromGLTF(model);
  activeCarModel = model;
  carRoot.add(model);

  assetEl.textContent = label.slice(0, 16).toUpperCase();
  notify(`LOADED ${label.toUpperCase()}`);
}

function loadHDRFromURL(url, label, revokeOnDone = false) {
  rgbeLoader.load(
    url,
    (hdr) => {
      hdr.mapping = THREE.EquirectangularReflectionMapping;
      applyEnvTexture(hdr, true, 0.72);
      hdrEl.textContent = label.slice(0, 16).toUpperCase();
      notify(`LOADED ${label.toUpperCase()}`);
      if (revokeOnDone) URL.revokeObjectURL(url);
    },
    undefined,
    () => {
      notify(`FAILED TO LOAD ${label.toUpperCase()}`);
      if (revokeOnDone) URL.revokeObjectURL(url);
    }
  );
}

// Probe /public assets safely (avoids Vite SPA fallback HTML parse errors)
async function assetExists(url) {
  try {
    const res = await fetch(url, { method: 'HEAD' });
    if (!res.ok) return false;
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    return !ct.includes('text/html');
  } catch {
    return false;
  }
}

(async () => {
  if (await assetExists('/models/f1_car.glb')) {
    gltfLoader.load(
      '/models/f1_car.glb',
      (g) => mountGLTF(g, 'f1_car.glb'),
      undefined,
      () => notify('FAILED TO LOAD F1_CAR.GLB')
    );
  }
  if (await assetExists('/hdr/circuit.hdr')) {
    loadHDRFromURL('/hdr/circuit.hdr', 'circuit.hdr', false);
  }
})();

// Drag-and-drop live asset loader (supports .glb, .gltf, .hdr)
let dragDepth = 0;
window.addEventListener('dragenter', (e) => {
  e.preventDefault();
  dragDepth++;
  dropOverlay.classList.add('active');
});
window.addEventListener('dragover', (e) => e.preventDefault());
window.addEventListener('dragleave', (e) => {
  e.preventDefault();
  dragDepth = Math.max(0, dragDepth - 1);
  if (dragDepth === 0) dropOverlay.classList.remove('active');
});
window.addEventListener('drop', (e) => {
  e.preventDefault();
  dragDepth = 0;
  dropOverlay.classList.remove('active');

  const files = Array.from(e.dataTransfer?.files || []);
  for (const file of files) {
    const lower = file.name.toLowerCase();
    const url = URL.createObjectURL(file);
    if (lower.endsWith('.glb') || lower.endsWith('.gltf')) {
      gltfLoader.load(
        url,
        (g) => {
          mountGLTF(g, file.name);
          URL.revokeObjectURL(url);
        },
        undefined,
        () => {
          notify(`FAILED TO LOAD ${file.name.toUpperCase()}`);
          URL.revokeObjectURL(url);
        }
      );
    } else if (lower.endsWith('.hdr')) {
      loadHDRFromURL(url, file.name, true);
    } else {
      URL.revokeObjectURL(url);
      notify('UNSUPPORTED FILE — DROP .GLB OR .HDR');
    }
  }
});

// Particle Sprite Texture (soft glowing radial ember / mist)
function createGlowSprite(inner, mid, outer) {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.35, mid);
  grad.addColorStop(1, outer);
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

// Titanium Spark Emitter (high-speed plank bottoming + barrier scrape)
const SPARK_COUNT = 160;
const sGeo = new THREE.BufferGeometry();
const sPos = new Float32Array(SPARK_COUNT * 3);
const sVel = Array.from({ length: SPARK_COUNT }, () => new THREE.Vector3());
const sLife = new Float32Array(SPARK_COUNT);
for (let i = 0; i < SPARK_COUNT; i++) sPos[i * 3 + 1] = -50;
sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
scene.add(
  new THREE.Points(
    sGeo,
    new THREE.PointsMaterial({
      color: 0xffc86b,
      map: createGlowSprite('rgba(255,255,235,1)', 'rgba(255,170,55,0.9)', 'rgba(255,90,0,0)'),
      size: 0.42,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  )
);
let sIdx = 0;

function emitSpark(x, y, z, vx, vy, vz, life = 0.36) {
  const i = sIdx;
  sIdx = (sIdx + 1) % SPARK_COUNT;
  sPos[i * 3] = x;
  sPos[i * 3 + 1] = y;
  sPos[i * 3 + 2] = z;
  sVel[i].set(vx, vy, vz);
  sLife[i] = life;
}

// Wet Asphalt Tire Spray Mist
const MIST_COUNT = 90;
const mGeo = new THREE.BufferGeometry();
const mPos = new Float32Array(MIST_COUNT * 3);
const mVel = Array.from({ length: MIST_COUNT }, () => new THREE.Vector3());
const mLife = new Float32Array(MIST_COUNT);
for (let i = 0; i < MIST_COUNT; i++) mPos[i * 3 + 1] = -50;
mGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
scene.add(
  new THREE.Points(
    mGeo,
    new THREE.PointsMaterial({
      color: 0xaab8c9,
      map: createGlowSprite('rgba(215,228,242,0.4)', 'rgba(165,185,205,0.18)', 'rgba(120,140,165,0)'),
      size: 1.45,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    })
  )
);
let mIdx = 0;

function emitMist(x, y, z, vx, vy, vz) {
  const i = mIdx;
  mIdx = (mIdx + 1) % MIST_COUNT;
  mPos[i * 3] = x;
  mPos[i * 3 + 1] = y;
  mPos[i * 3 + 2] = z;
  mVel[i].set(vx, vy, vz);
  mLife[i] = 0.42 + Math.random() * 0.25;
}

// Physics, Camera & HUD State
const state = {
  x: track.spawn.x,
  z: track.spawn.z,
  heading: track.spawn.heading,
  speed: 0,
  steer: 0,
  ers: 100,
  drs: false,
  drsAngle: 0,
  brakeHeat: 0.35,
  cam: 'chase',
  paused: false,
  time: 0,
  lap: 1,
  trackIdx: 0,
  passedMid: false,
  finished: false,
};
const input = { up: false, down: false, left: false, right: false, ers: false, drs: false };

const rpmEl = document.getElementById('rpm-strip');
const leds = Array.from({ length: 15 }, () => {
  const d = document.createElement('div');
  d.className = 'rpm-led';
  rpmEl.appendChild(d);
  return d;
});

const btnCam = document.getElementById('btn-cam');
const btnLine = document.getElementById('btn-line');
const btnBloom = document.getElementById('btn-bloom');
const btnReset = document.getElementById('btn-reset');
const btnResume = document.getElementById('btn-resume');
const pauseOverlay = document.getElementById('pause-overlay');
const hudLap = document.getElementById('hud-lap');
const hudSpeed = document.getElementById('hud-speed');
const hudGear = document.getElementById('hud-gear');
const hudTime = document.getElementById('hud-time');
const drsPill = document.getElementById('drs-pill');
const ersFill = document.getElementById('ers-fill');

function toggleCam() {
  state.cam = state.cam === 'chase' ? 'tcam' : 'chase';
  btnCam.textContent = state.cam === 'tcam' ? 'T-CAM' : 'CHASE';
  btnCam.classList.toggle('active', state.cam === 'tcam');
}

function toggleLine() {
  track.racingLine.visible = !track.racingLine.visible;
  btnLine.classList.toggle('active', track.racingLine.visible);
}

function togglePause() {
  state.paused = !state.paused;
  pauseOverlay.classList.toggle('show', state.paused);
}

function resetToGrid() {
  state.x = track.spawn.x;
  state.z = track.spawn.z;
  state.heading = track.spawn.heading;
  state.speed = 0;
  state.steer = 0;
  state.ers = 100;
  state.drs = false;
  state.time = 0;
  state.lap = 1;
  state.trackIdx = 0;
  state.passedMid = false;
  state.finished = false;
  hudLap.textContent = `1/${TOTAL_LAPS}`;
  carRoot.position.set(state.x, 0, state.z);
  carRoot.rotation.y = state.heading;
  const fx = Math.sin(state.heading);
  const fz = Math.cos(state.heading);
  camera.position.set(state.x - fx * 7.2, 2.35, state.z - fz * 7.2);
  camera.lookAt(state.x + fx * 12, 0.95, state.z + fz * 12);
  notify('RESET TO GRID');
}

// Snap camera cleanly behind the car on first frame
{
  const fx = Math.sin(state.heading);
  const fz = Math.cos(state.heading);
  carRoot.position.set(state.x, 0, state.z);
  carRoot.rotation.y = state.heading;
  camera.position.set(state.x - fx * 7.2, 2.35, state.z - fz * 7.2);
  camera.lookAt(state.x + fx * 12, 0.95, state.z + fz * 12);
}

window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
    e.preventDefault();
  }
  if (['KeyW', 'ArrowUp'].includes(e.code)) input.up = true;
  if (['KeyS', 'ArrowDown'].includes(e.code)) input.down = true;
  if (['KeyA', 'ArrowLeft'].includes(e.code)) input.left = true;
  if (['KeyD', 'ArrowRight'].includes(e.code)) input.right = true;
  if (['ShiftLeft', 'ShiftRight', 'Space'].includes(e.code)) input.ers = true;
  if (['KeyE', 'KeyF'].includes(e.code)) input.drs = true;
  if (e.code === 'KeyC' && !e.repeat) toggleCam();
  if (e.code === 'KeyL' && !e.repeat) toggleLine();
  if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat) togglePause();
  if (e.code === 'KeyR' && !e.repeat) resetToGrid();
});

window.addEventListener('keyup', (e) => {
  if (['KeyW', 'ArrowUp'].includes(e.code)) input.up = false;
  if (['KeyS', 'ArrowDown'].includes(e.code)) input.down = false;
  if (['KeyA', 'ArrowLeft'].includes(e.code)) input.left = false;
  if (['KeyD', 'ArrowRight'].includes(e.code)) input.right = false;
  if (['ShiftLeft', 'ShiftRight', 'Space'].includes(e.code)) input.ers = false;
  if (['KeyE', 'KeyF'].includes(e.code)) input.drs = false;
});

btnCam.onclick = toggleCam;
btnLine.onclick = toggleLine;
btnBloom.onclick = () => {
  bloomPass.enabled = !bloomPass.enabled;
  btnBloom.classList.toggle('active', bloomPass.enabled);
};
btnReset.onclick = resetToGrid;
btnResume.onclick = togglePause;

window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const pr = Math.min(window.devicePixelRatio, 2);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(pr);
  renderer.setSize(w, h);
  composer.setPixelRatio(pr);
  composer.setSize(w, h);
  bloomPass.resolution.set(w, h);
  smaaPass.setSize(Math.floor(w * pr), Math.floor(h * pr));
});

const chaseTargetPos = new THREE.Vector3();
let last = performance.now();

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  if (!state.paused) {
    if (!state.finished && (Math.abs(state.speed) > 0.5 || state.time > 0)) {
      state.time += dt;
    }

    const thr = input.up ? 1 : 0;
    const brk = input.down ? 1 : 0;
    const st = (input.left ? 1 : 0) - (input.right ? 1 : 0);
    state.drs = input.drs && state.speed > 38;
    const ersOn = input.ers && state.ers > 2 && thr > 0 && state.speed >= 0;
    state.ers = ersOn
      ? Math.max(0, state.ers - dt * 24)
      : Math.min(100, state.ers + (brk && state.speed > 0.5 ? dt * 20 : dt * 4.5));

    const drag = -0.0028 * state.speed * Math.abs(state.speed);
    let accel = drag;
    if (thr > 0) {
      accel += state.speed < -0.5 ? 52 : 34 + (ersOn ? 15 : 0) + (state.drs ? 7.5 : 0);
    }
    if (brk > 0) {
      accel -= state.speed > 0.5 ? 52 : 16;
    }
    if (thr === 0 && brk === 0 && state.speed < 0) {
      accel += Math.min(Math.abs(state.speed) / dt, 10);
    }
    const prevSpeed = state.speed;
    state.speed = Math.max(-18, Math.min(102, state.speed + accel * dt));
    if (thr === 0 && brk === 0 && prevSpeed < 0 && state.speed > 0) state.speed = 0;

    state.steer += (st - state.steer) * Math.min(1, dt * 11);
    if (Math.abs(state.speed) > 0.6) {
      const dirSign = state.speed >= 0 ? 1 : -1;
      state.heading += state.steer * dirSign * 1.65 * dt * Math.min(1, Math.abs(state.speed) / 12);
    }

    state.x += Math.sin(state.heading) * state.speed * dt;
    state.z += Math.cos(state.heading) * state.speed * dt;

    // Barrier containment + lap progress tracking
    const prevIdx = state.trackIdx;
    const nearest = track.findNearest(state.x, state.z, state.trackIdx);
    state.trackIdx = nearest.index;

    if (Math.abs(nearest.lateral) > nearest.wallLimit) {
      const sign = Math.sign(nearest.lateral);
      state.x = nearest.sample.p.x + nearest.sample.right.x * sign * nearest.wallLimit;
      state.z = nearest.sample.p.z + nearest.sample.right.z * sign * nearest.wallLimit;
      if (Math.abs(state.speed) > 6) {
        state.speed *= 0.96;
        // Barrier scrape sparks
        for (let k = 0; k < 2; k++) {
          emitSpark(
            state.x + nearest.sample.right.x * sign * 0.9,
            0.35 + Math.random() * 0.25,
            state.z + nearest.sample.right.z * sign * 0.9,
            -Math.sin(state.heading) * state.speed * 0.28 + (Math.random() - 0.5) * 5,
            1.8 + Math.random() * 2.5,
            -Math.cos(state.heading) * state.speed * 0.28 + (Math.random() - 0.5) * 5,
            0.28 + Math.random() * 0.16
          );
        }
      }
    }

    // Lap counting (requires passing halfway around the circuit)
    const sampleCount = track.samples.length;
    if (state.trackIdx > sampleCount * 0.42 && state.trackIdx < sampleCount * 0.65) {
      state.passedMid = true;
    }
    if (state.passedMid && prevIdx > sampleCount * 0.85 && state.trackIdx < sampleCount * 0.15) {
      state.passedMid = false;
      if (state.lap < TOTAL_LAPS) {
        state.lap++;
        hudLap.textContent = `${state.lap}/${TOTAL_LAPS}`;
        notify(`LAP ${state.lap} / ${TOTAL_LAPS}`);
      } else if (!state.finished) {
        state.finished = true;
        notify(`CHECKERED FLAG — ${hudTime.textContent}`);
      }
    }

    carRoot.position.set(state.x, 0, state.z);
    carRoot.rotation.y = state.heading;

    // Subtle suspension pitch / body roll feel
    if (activeCarModel) {
      const targetPitch = (brk * (state.speed > 0.5 ? 0.016 : -0.008)) - (thr * 0.01);
      const targetRoll = state.steer * Math.min(1, Math.abs(state.speed) / 50) * 0.024;
      carRoot.rotation.x += (targetPitch - carRoot.rotation.x) * Math.min(1, dt * 8);
      carRoot.rotation.z += (targetRoll - carRoot.rotation.z) * Math.min(1, dt * 8);
    }

    // Animate wheels, steering pivots, DRS flap, brake glow, rain light pulse
    if (carRig) {
      const wheelStep = (state.speed / carRig.wheelRadius) * dt;
      for (const w of carRig.wheels) w.rotation.x += wheelStep;
      for (const p of carRig.steerPivots) p.rotation.y = state.steer * 0.4;

      const targetDrs = state.drs ? -0.48 : 0.0;
      state.drsAngle += (targetDrs - state.drsAngle) * Math.min(1, dt * 12);
      if (carRig.drsFlap) {
        const base = carRig.isCustomGLTF ? carRig.drsBaseRotX : 0;
        carRig.drsFlap.rotation.x = base + state.drsAngle;
      }

      const isBraking = (brk > 0 && state.speed > 4) || (thr > 0 && state.speed < -2);
      const targetHeat = isBraking ? 3.2 : Math.abs(state.speed) > 55 ? 0.95 : 0.35;
      state.brakeHeat += (targetHeat - state.brakeHeat) * Math.min(1, dt * (isBraking ? 12 : 2.5));
      for (const bm of carRig.brakeMaterials) bm.emissiveIntensity = state.brakeHeat;

      if (carRig.rainLightMat) {
        const pulse = Math.sin(now * 0.018) > 0 ? 2.9 : 0.7;
        carRig.rainLightMat.emissiveIntensity = pulse;
        if (carRig.rainGlow) carRig.rainGlow.intensity = pulse * 1.15;
      }
    }

    const fx = Math.sin(state.heading);
    const fz = Math.cos(state.heading);
    const rx = Math.cos(state.heading);
    const rz = -Math.sin(state.heading);

    // High-speed titanium plank sparks
    if (state.speed > 56 && Math.random() < Math.min(0.92, (state.speed - 52) / 38)) {
      const count = state.speed > 76 ? 3 : 2;
      for (let k = 0; k < count; k++) {
        emitSpark(
          state.x - fx * 2.15 + (Math.random() - 0.5) * 0.5,
          0.11,
          state.z - fz * 2.15 + (Math.random() - 0.5) * 0.5,
          -fx * (12 + Math.random() * 8) + (Math.random() - 0.5) * 4.2,
          1.4 + Math.random() * 2.8,
          -fz * (12 + Math.random() * 8) + (Math.random() - 0.5) * 4.2,
          0.26 + Math.random() * 0.2
        );
      }
    }

    // Wet asphalt tire spray behind rear wheels
    if (state.speed > 18 && Math.random() < 0.75) {
      for (const side of [-1, 1]) {
        emitMist(
          state.x - fx * 2.1 + rx * side * 0.85,
          0.22 + Math.random() * 0.16,
          state.z - fz * 2.1 + rz * side * 0.85,
          -fx * (4 + state.speed * 0.08) + (Math.random() - 0.5) * 1.2,
          0.9 + Math.random() * 0.8,
          -fz * (4 + state.speed * 0.08) + (Math.random() - 0.5) * 1.2
        );
      }
    }

    // Integrate sparks
    for (let i = 0; i < SPARK_COUNT; i++) {
      if (sLife[i] > 0) {
        sLife[i] -= dt;
        sPos[i * 3] += sVel[i].x * dt;
        sPos[i * 3 + 1] += sVel[i].y * dt;
        sPos[i * 3 + 2] += sVel[i].z * dt;
        sVel[i].y -= 13.5 * dt;
        if (sPos[i * 3 + 1] < 0.04) {
          sPos[i * 3 + 1] = 0.04;
          sVel[i].y *= -0.38;
        }
      } else {
        sPos[i * 3 + 1] = -50;
      }
    }
    sGeo.attributes.position.needsUpdate = true;

    // Integrate spray mist
    for (let i = 0; i < MIST_COUNT; i++) {
      if (mLife[i] > 0) {
        mLife[i] -= dt;
        mPos[i * 3] += mVel[i].x * dt;
        mPos[i * 3 + 1] += mVel[i].y * dt;
        mPos[i * 3 + 2] += mVel[i].z * dt;
      } else {
        mPos[i * 3 + 1] = -50;
      }
    }
    mGeo.attributes.position.needsUpdate = true;

    // Keep shadow frustum anchored around the car
    keyLight.position.set(state.x + 55, 82, state.z + 36);
    keyLight.target.position.set(state.x, 0, state.z);

    // Camera rigs (Chase + T-Cam onboard over carbon halo & steering wheel)
    const kmh = Math.abs(state.speed) * 3.6;
    const isReversing = state.speed < -0.5;
    const targetFov = (state.cam === 'tcam' ? 68 : 56) + (kmh / 350) * 14;
    camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 6);
    camera.updateProjectionMatrix();

    if (state.cam === 'tcam') {
      camera.position.set(state.x - fx * 0.34, 1.24, state.z - fz * 0.34);
      camera.lookAt(state.x + fx * 22, 0.72, state.z + fz * 22);
    } else {
      chaseTargetPos.set(state.x - fx * 7.2, 2.35, state.z - fz * 7.2);
      camera.position.lerp(chaseTargetPos, Math.min(1, dt * 9.5));
      camera.lookAt(state.x + fx * 12, 0.95, state.z + fz * 12);
    }

    // Telemetry HUD updates
    hudSpeed.textContent = Math.round(kmh);
    const g = isReversing ? 'R' : kmh < 5 ? 'N' : Math.min(8, Math.floor(kmh / 42) + 1);
    hudGear.textContent = g;
    const lit = isReversing
      ? Math.round(Math.min(1, (kmh / 65) * 0.72 + 0.2) * 15)
      : kmh < 5 ? 0 : Math.round(Math.min(1, ((kmh % 42) / 42) * 0.72 + 0.28) * 15);
    leds.forEach((l, i) => {
      l.className = 'rpm-led' + (i < lit ? ' ' + (i < 5 ? 'g' : i < 10 ? 'r' : 'b') : '');
    });
    drsPill.className = 'drs-pill' + (state.drs ? ' on' : '');
    ersFill.style.width = `${state.ers}%`;
    const m = Math.floor(state.time / 60);
    const s = Math.floor(state.time % 60);
    const ms = Math.floor((state.time % 1) * 1000);
    hudTime.textContent = `${m}:${String(s).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
  }

  composer.render();
}
requestAnimationFrame(animate);

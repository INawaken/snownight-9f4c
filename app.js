import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

/* =========================================================================
 *  PERSONALIZED GIFT CONFIGURATION — TO: 储小猫
 * ========================================================================= */
const WISH_STARS_CONFIG = [
  {
    id: 0,
    shortLabel: '初冬花束',
    tag: 'WISH STAR · 01',
    title: '四季有花 · 温柔常在',
    photo: './assets/photos/bouquet.jpg',
    caption: '2026.12.05 · 予你一束温柔白玫瑰',
    body: '初冬的那束白玫瑰，替我记下了很美好的一天。愿往后的每一个冬天，都有鲜花、暖阳与不期而遇的温柔奔向你。',
    pos: new THREE.Vector3(-1.28, 0.72, 0.98),
    chimeNotes: [523.25, 659.25, 783.99, 1046.5] // C5 E5 G5 C6
  },
  {
    id: 1,
    shortLabel: '同淋冬雪',
    tag: 'WISH STAR · 02',
    title: '今朝同淋雪 · 拼豆小默契',
    photo: './assets/photos/bead_pair.jpg',
    caption: 'Mard · 水晶球雪地里并肩的我们',
    body: '把两只背着彼此小斜挎包的拼豆小人搬进了水晶球里，雪花飘落时它们正一起淋雪看星星呢——今朝若是同淋雪，此生也算共白头 💗',
    pos: new THREE.Vector3(1.32, 0.95, 0.86),
    chimeNotes: [587.33, 739.99, 880.0, 1174.66] // D5 F#5 A5 D6
  },
  {
    id: 2,
    shortLabel: '比心时刻',
    tag: 'WISH STAR · 03',
    title: '心有星光 · 岁岁常相伴',
    photo: './assets/photos/heart.jpg',
    caption: '2026.12.05 · 花束前的比心瞬间',
    body: '最喜欢和你在一起时松弛又开心的瞬间。愿我们永远保有眼里的光和心里的热，岁岁年年，常相见、常相伴。',
    pos: new THREE.Vector3(-0.92, 1.85, -0.82),
    chimeNotes: [659.25, 783.99, 987.77, 1318.51] // E5 G5 B5 E6
  },
  {
    id: 3,
    shortLabel: '越来越好',
    tag: 'WISH STAR · 04',
    title: '愿储小猫变得越来越好',
    photo: './assets/photos/bead_baibai.jpg',
    caption: 'Merry Christmas · For 储小猫',
    body: '储小猫，圣诞快乐！新的一岁，愿你平安喜乐、自在如风，所求皆如愿，一步一步，变成自己最喜欢、越来越好的模样。',
    pos: new THREE.Vector3(0.95, 2.02, -0.68),
    chimeNotes: [523.25, 659.25, 783.99, 987.77, 1567.98] // Cmaj7 -> G6
  }
];

/* =========================================================================
 *  WECHAT & MUSIC-BOX CELESTA AUDIO ENGINE
 * ========================================================================= */
class WinterAudioEngine {
  constructor() {
    this.bgm = document.getElementById('bgm');
    this.ctx = null;
    this.muted = false;
    this.unlocked = false;

    // Pre-bind WeChat JSBridge audio readiness
    document.addEventListener('WeixinJSBridgeReady', () => {
      if (this.bgm) {
        this.bgm.load();
      }
    }, false);
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  unlockAndPlay() {
    this.ensureContext();
    this.unlocked = true;
    if (this.bgm && !this.muted) {
      this.bgm.volume = 0.02;
      const p = this.bgm.play();
      if (p && typeof p.then === 'function') {
        p.then(() => this.fadeVolume(0.50, 2200)).catch(() => {});
      } else {
        this.fadeVolume(0.50, 2200);
      }
    }
    // Delicate music-box opening arpeggio
    this.playArpeggio([523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98], 0.095, 0.075);
  }

  fadeVolume(target, durationMs = 1500) {
    if (!this.bgm) return;
    const start = this.bgm.volume;
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / durationMs);
      this.bgm.volume = Math.max(0, Math.min(1, start + (target - start) * p));
      if (p < 1 && !this.muted) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.bgm) {
      if (this.muted) {
        this.bgm.pause();
      } else {
        this.bgm.play().catch(() => {});
        this.bgm.volume = 0.50;
      }
    }
    if (!this.muted) {
      this.playChime(1046.5, 0.06);
    }
    return !this.muted;
  }

  // Synthesize warm mechanical music-box tine + overtone shimmer
  playChime(freq, gainLevel = 0.08, delaySec = 0) {
    if (this.muted) return;
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + delaySec;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    // Classic music-box bell harmonic (3rd partial soft ping)
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2.998, now);

    const g2 = this.ctx.createGain();
    g2.gain.setValueAtTime(0.16, now);
    g2.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainLevel, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 1.85);

    osc1.connect(gain);
    osc2.connect(g2);
    g2.connect(gain);
    gain.connect(this.ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 1.9);
    osc2.stop(now + 0.4);
  }

  playArpeggio(notes, stepSec = 0.085, gainLevel = 0.075) {
    notes.forEach((n, idx) => this.playChime(n, gainLevel, idx * stepSec));
  }
}

/* =========================================================================
 *  PROCEDURAL HIGH-AESTHETIC TEXTURES (SOFT GLOW, PLAQUE)
 * ========================================================================= */
function createGlowSpriteTexture(innerColor = 'rgba(255,250,235,1)', midColor = 'rgba(245,212,150,0.55)') {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0.0, innerColor);
  grad.addColorStop(0.26, midColor);
  grad.addColorStop(0.62, 'rgba(245,205,140,0.12)');
  grad.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createEngravedPlaqueTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 144;
  const ctx = canvas.getContext('2d');

  // Brushed brass plaque background
  const grad = ctx.createLinearGradient(0, 0, 512, 144);
  grad.addColorStop(0, '#c89b57');
  grad.addColorStop(0.5, '#f2d399');
  grad.addColorStop(1, '#b88944');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 144);

  // Subtle double engraved border
  ctx.strokeStyle = 'rgba(58, 34, 10, 0.58)';
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, 488, 120);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(20, 20, 472, 104);

  // Engraved dark-bronze calligraphy
  ctx.fillStyle = '#331d08';
  ctx.textAlign = 'center';
  ctx.font = '600 37px "Songti SC", "STSong", Georgia, serif';
  ctx.fillText('To: 储小猫 · 圣诞快乐', 256, 72);

  ctx.font = 'italic 22px Georgia, "Times New Roman", serif';
  ctx.fillStyle = 'rgba(51, 29, 8, 0.82)';
  ctx.fillText('May Your Days Grow Brighter · 2026.12.25', 256, 108);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/* =========================================================================
 *  MAIN 3D WINTER SNOW GLOBE & STARLIGHT TREE APPLICATION
 * ========================================================================= */
const container = document.getElementById('webgl-container');
const audio = new WinterAudioEngine();

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x080d1f, 0.036);

const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 80);
camera.position.set(0, 2.35, 10.6);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance',
  alpha: true
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

// Post-processing with subtle cinematic Bloom
const composer = new EffectComposer(renderer);
const renderPass = new RenderPass(scene, camera);
composer.addPass(renderPass);

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.58, // strength — gentle dreamy halo
  0.52, // radius
  0.76  // threshold — keeps Polaroids & Perler beads crisp while stars glow!
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// Smooth damped touch OrbitControls
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0.95, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.055;
controls.enablePan = false;
controls.minDistance = 5.6;
controls.maxDistance = 12.8;
controls.minPolarAngle = Math.PI * 0.18;
controls.maxPolarAngle = Math.PI * 0.56;
controls.autoRotate = true;
controls.autoRotateSpeed = 0.45;

// Pause auto-rotate briefly while user drags, then gently resume
let autoRotateResumeTimer = null;
controls.addEventListener('start', () => {
  controls.autoRotate = false;
  if (autoRotateResumeTimer) clearTimeout(autoRotateResumeTimer);
});
controls.addEventListener('end', () => {
  autoRotateResumeTimer = setTimeout(() => {
    if (!state.modalOpen) controls.autoRotate = true;
  }, 4500);
});

/* =========================================================================
 *  LIGHTING SETUP (WARM CABIN HEARTH vs COOL WINTER MOONLIGHT)
 * ========================================================================= */
const ambientLight = new THREE.HemisphereLight(0xaec6ff, 0x2b1d16, 0.65);
scene.add(ambientLight);

const moonLight = new THREE.DirectionalLight(0xdce8ff, 1.15);
moonLight.position.set(4.5, 7.5, 5.0);
moonLight.castShadow = true;
moonLight.shadow.mapSize.set(1024, 1024);
moonLight.shadow.camera.near = 1;
moonLight.shadow.camera.far = 20;
const d = 4.2;
moonLight.shadow.camera.left = -d;
moonLight.shadow.camera.right = d;
moonLight.shadow.camera.top = d;
moonLight.shadow.camera.bottom = -d;
moonLight.shadow.bias = -0.0008;
scene.add(moonLight);

// Warm golden glow emanating from the heart of the Christmas tree & cottage
const hearthLight = new THREE.PointLight(0xffb866, 2.2, 7.5, 1.6);
hearthLight.position.set(0.15, 1.05, 0.45);
scene.add(hearthLight);

const rimWarmLight = new THREE.PointLight(0xf5c6cb, 1.1, 8.0, 1.5);
rimWarmLight.position.set(-2.4, 2.2, -1.8);
scene.add(rimWarmLight);

/* =========================================================================
 *  ASSET LOADING MANAGER
 * ========================================================================= */
const state = {
  opened: false,
  morphProgress: 0,      // 0 = scattered winter galaxy, 1 = spiraling starlight tree
  cameraFlyProgress: 1,
  snowSwirlBoost: 0,     // boosted when user shakes/taps globe
  globeTiltImpulse: 0,
  litStars: new Set(),
  modalOpen: false,
  allLitCelebrated: false
};

const loadingTextEl = document.getElementById('loading-text');
const openGiftBtn = document.getElementById('open-gift-btn');

const manager = new THREE.LoadingManager();
manager.onProgress = (_url, loaded, total) => {
  const pct = Math.min(99, Math.round((loaded / Math.max(1, total)) * 100));
  if (loadingTextEl && !state.opened) {
    loadingTextEl.textContent = `星光收集中 ${pct}%`;
  }
};
manager.onLoad = () => {
  if (openGiftBtn) {
    openGiftBtn.disabled = false;
    loadingTextEl.textContent = '轻触拆开礼物';
  }
};
// Safety fallback so button unlocks even if an optional texture lags
setTimeout(() => {
  if (openGiftBtn && openGiftBtn.disabled) {
    openGiftBtn.disabled = false;
    loadingTextEl.textContent = '轻触拆开礼物';
  }
}, 4500);

// Load Poly Haven CC0 Winter Evening HDRI
const pmremGenerator = new THREE.PMREMGenerator(renderer);
pmremGenerator.compileEquirectangularShader();
new RGBELoader(manager).load(
  './assets/hdri/winter_evening_1k.hdr',
  (hdrTex) => {
    const envMap = pmremGenerator.fromEquirectangular(hdrTex).texture;
    scene.environment = envMap;
    scene.environmentIntensity = 0.82;
    hdrTex.dispose();
    pmremGenerator.dispose();
  },
  undefined,
  () => {}
);

/* =========================================================================
 *  BUILD SNOW GLOBE MUSIC-BOX PEDESTAL, SNOW TERRAIN & CRYSTAL DOME
 * ========================================================================= */
const globeGroup = new THREE.Group();
scene.add(globeGroup);

const GLOBE_RADIUS = 2.66;
const GLOBE_CENTER_Y = 1.26;
const GROUND_Y = -0.34; // Snow floor height inside globe

// 1. Music-Box Walnut & Champagne-Gold Pedestal
const pedestalGroup = new THREE.Group();
globeGroup.add(pedestalGroup);

const walnutMat = new THREE.MeshStandardMaterial({
  color: 0x382015,
  roughness: 0.42,
  metalness: 0.12
});
const goldTrimMat = new THREE.MeshStandardMaterial({
  color: 0xe6be7a,
  roughness: 0.24,
  metalness: 0.88
});

// Upper gold collar cradling the crystal sphere
const collarRadius = Math.sqrt(GLOBE_RADIUS * GLOBE_RADIUS - (GLOBE_CENTER_Y - GROUND_Y) ** 2); // ~2.13
const upperRing = new THREE.Mesh(new THREE.TorusGeometry(collarRadius + 0.03, 0.055, 20, 72), goldTrimMat);
upperRing.rotation.x = Math.PI / 2;
upperRing.position.y = GROUND_Y - 0.02;
pedestalGroup.add(upperRing);

// Tiered cylindrical walnut body
const bodyTop = new THREE.Mesh(
  new THREE.CylinderGeometry(collarRadius + 0.05, collarRadius + 0.22, 0.62, 64),
  walnutMat
);
bodyTop.position.y = GROUND_Y - 0.34;
bodyTop.receiveShadow = true;
pedestalGroup.add(bodyTop);

const midGoldBand = new THREE.Mesh(
  new THREE.CylinderGeometry(collarRadius + 0.235, collarRadius + 0.235, 0.055, 64),
  goldTrimMat
);
midGoldBand.position.y = GROUND_Y - 0.66;
pedestalGroup.add(midGoldBand);

const bodyBase = new THREE.Mesh(
  new THREE.CylinderGeometry(collarRadius + 0.24, collarRadius + 0.38, 0.28, 64),
  walnutMat
);
bodyBase.position.y = GROUND_Y - 0.82;
pedestalGroup.add(bodyBase);

const bottomGoldRim = new THREE.Mesh(
  new THREE.TorusGeometry(collarRadius + 0.37, 0.035, 16, 72),
  goldTrimMat
);
bottomGoldRim.rotation.x = Math.PI / 2;
bottomGoldRim.position.y = GROUND_Y - 0.95;
pedestalGroup.add(bottomGoldRim);

// Curved engraved golden nameplate on front of pedestal ("To: 白白 · 圣诞快乐")
const plaqueTex = createEngravedPlaqueTexture();
const plaqueRadius = collarRadius + 0.165;
const plaqueGeo = new THREE.CylinderGeometry(
  plaqueRadius - 0.04,
  plaqueRadius + 0.04,
  0.34,
  32,
  1,
  true,
  -0.44,
  0.88
);
const plaqueMat = new THREE.MeshStandardMaterial({
  map: plaqueTex,
  roughness: 0.28,
  metalness: 0.78,
  side: THREE.DoubleSide
});
const plaqueMesh = new THREE.Mesh(plaqueGeo, plaqueMat);
plaqueMesh.position.y = GROUND_Y - 0.34;
pedestalGroup.add(plaqueMesh);

// Rotating golden wind-up music-box key (发条钥匙) on the back of pedestal
const windKeyGroup = new THREE.Group();
windKeyGroup.position.set(0, GROUND_Y - 0.36, -(collarRadius + 0.18));
const keyStem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.34, 16), goldTrimMat);
keyStem.rotation.x = Math.PI / 2;
keyStem.position.z = -0.14;
windKeyGroup.add(keyStem);

const bowL = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.026, 12, 24), goldTrimMat);
bowL.position.set(-0.11, 0, -0.30);
windKeyGroup.add(bowL);

const bowR = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.026, 12, 24), goldTrimMat);
bowR.position.set(0.11, 0, -0.30);
windKeyGroup.add(bowR);
pedestalGroup.add(windKeyGroup);

// 2. Sculpted Soft Snow Terrain Inside the Globe
const snowCapHeight = GLOBE_RADIUS - (GLOBE_CENTER_Y - GROUND_Y); // ~1.06
const snowFloorGeo = new THREE.CylinderGeometry(collarRadius, collarRadius * 0.72, 0.32, 64, 4);
const posAttr = snowFloorGeo.attributes.position;
for (let i = 0; i < posAttr.count; i++) {
  const vx = posAttr.getX(i);
  const vy = posAttr.getY(i);
  const vz = posAttr.getZ(i);
  if (vy > 0) {
    const r = Math.hypot(vx, vz);
    // Gentle rolling snow mound higher toward back cabin & center tree
    const mound = Math.max(0, 1 - (r / collarRadius) ** 2) * 0.14
      + Math.sin(vx * 2.1 + 0.4) * Math.cos(vz * 1.9) * 0.045
      + (vz < 0 ? (-vz / collarRadius) * 0.09 : 0);
    posAttr.setY(i, vy + mound);
  }
}
snowFloorGeo.computeVertexNormals();

const snowMat = new THREE.MeshStandardMaterial({
  color: 0xf6f8ff,
  roughness: 0.72,
  metalness: 0.04,
  emissive: 0x101a38,
  emissiveIntensity: 0.18
});
const snowFloor = new THREE.Mesh(snowFloorGeo, snowMat);
snowFloor.position.y = GROUND_Y - 0.15;
snowFloor.receiveShadow = true;
globeGroup.add(snowFloor);

// Helper to get exact snow surface Y at (x, z)
function snowYAt(x, z) {
  const r = Math.hypot(x, z);
  const mound = Math.max(0, 1 - (r / collarRadius) ** 2) * 0.14
    + Math.sin(x * 2.1 + 0.4) * Math.cos(z * 1.9) * 0.045
    + (z < 0 ? (-z / collarRadius) * 0.09 : 0);
  return GROUND_Y + 0.01 + mound;
}

// 3. Cozy Miniature Warm-Lit Nordic Wooden Cottage (tucked behind left of tree)
function buildMiniatureNordicCabin() {
  const cabin = new THREE.Group();
  const timberMat = new THREE.MeshStandardMaterial({ color: 0x5c3a28, roughness: 0.78 });
  const roofSnowMat = new THREE.MeshStandardMaterial({ color: 0xf5f7ff, roughness: 0.65 });
  const windowGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffe4a8,
    emissive: 0xffa838,
    emissiveIntensity: 2.6,
    roughness: 0.2
  });

  const walls = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.46, 0.52), timberMat);
  walls.position.y = 0.23;
  walls.castShadow = true;
  walls.receiveShadow = true;
  cabin.add(walls);

  // Pitched snowy roof
  const roofGeo = new THREE.ConeGeometry(0.56, 0.38, 4);
  roofGeo.rotateY(Math.PI / 4);
  const roof = new THREE.Mesh(roofGeo, roofSnowMat);
  roof.position.y = 0.62;
  roof.scale.set(1.08, 1, 0.94);
  roof.castShadow = true;
  cabin.add(roof);

  // Chimney
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.26, 0.11), timberMat);
  chimney.position.set(0.16, 0.68, -0.1);
  cabin.add(chimney);

  // Glowing front & side windows
  const winFront = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.15), windowGlowMat);
  winFront.position.set(-0.14, 0.25, 0.265);
  cabin.add(winFront);

  const door = new THREE.Mesh(
    new THREE.BoxGeometry(0.13, 0.24, 0.02),
    new THREE.MeshStandardMaterial({ color: 0x3b2216, roughness: 0.8 })
  );
  door.position.set(0.13, 0.12, 0.262);
  cabin.add(door);

  // Tiny warm wreath/lantern dot above door
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 10), windowGlowMat);
  lantern.position.set(0.13, 0.30, 0.28);
  cabin.add(lantern);

  const winSide = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.14), windowGlowMat);
  winSide.rotation.y = Math.PI / 2;
  winSide.position.set(0.315, 0.25, 0);
  cabin.add(winSide);

  cabin.position.set(-0.98, snowYAt(-0.98, -0.68) - 0.02, -0.68);
  cabin.rotation.y = 0.42;
  return cabin;
}
globeGroup.add(buildMiniatureNordicCabin());

/* =========================================================================
 *  LOAD REAL OPEN-SOURCE CC0 KENNEY HOLIDAY KIT 3D MODELS (.GLB)
 * ========================================================================= */
const gltfLoader = new GLTFLoader(manager);
const interiorPropsGroup = new THREE.Group();
globeGroup.add(interiorPropsGroup);

// Normalize any GLB so bottom sits cleanly at y=0 and height = targetHeight
function placeNormalizedGLB(url, targetHeight, pos, rotY = 0, customizer = null) {
  gltfLoader.load(
    url,
    (gltf) => {
      const root = gltf.scene;
      const box = new THREE.Box3().setFromObject(root);
      const size = new THREE.Vector3();
      box.getSize(size);
      const scale = targetHeight / Math.max(0.001, size.y);
      root.scale.setScalar(scale);

      const scaledBox = new THREE.Box3().setFromObject(root);
      const center = new THREE.Vector3();
      scaledBox.getCenter(center);

      const wrapper = new THREE.Group();
      root.position.set(-center.x, -scaledBox.min.y, -center.z);
      root.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          if (child.material) {
            child.material = child.material.clone();
            child.material.roughness = Math.max(0.35, child.material.roughness ?? 0.65);
            if (customizer) customizer(child);
          }
        }
      });
      wrapper.add(root);
      wrapper.position.copy(pos);
      wrapper.rotation.y = rotY;
      interiorPropsGroup.add(wrapper);
    },
    undefined,
    () => {}
  );
}

// 1. Central Snowy Decorated Christmas Tree (Kenney CC0 tree-decorated-snow.glb)
const TREE_BASE_Y = snowYAt(0, -0.08) - 0.02;
const TREE_HEIGHT = 2.48;
placeNormalizedGLB(
  './assets/models/tree-decorated-snow.glb',
  TREE_HEIGHT,
  new THREE.Vector3(0, TREE_BASE_Y, -0.08),
  0.25,
  (mesh) => {
    // Desaturate garish primary reds/greens slightly into refined Nordic forest & warm gold glow
    const c = mesh.material.color;
    if (c) {
      const hsl = {};
      c.getHSL(hsl);
      // Foliage green -> deep muted Nordic pine
      if (hsl.h > 0.22 && hsl.h < 0.48 && hsl.l < 0.65) {
        c.setHSL(0.41, 0.42, 0.22);
      } else if (hsl.s > 0.55 && (hsl.h < 0.08 || hsl.h > 0.92)) {
        // Ornaments -> warm rose-champagne & soft glowing amber
        c.setHex(0xe89c88);
        mesh.material.emissive = new THREE.Color(0xffa955);
        mesh.material.emissiveIntensity = 0.45;
      } else if (hsl.h > 0.10 && hsl.h < 0.20 && hsl.s > 0.4) {
        // Gold ornaments -> glowing champagne gold
        c.setHex(0xf7d89c);
        mesh.material.emissive = new THREE.Color(0xffc966);
        mesh.material.emissiveIntensity = 0.75;
      }
    }
  }
);

// 2. Background Snowy Pines (Kenney CC0 tree-snow-a.glb)
placeNormalizedGLB(
  './assets/models/tree-snow-a.glb',
  1.28,
  new THREE.Vector3(1.05, snowYAt(1.05, -0.82) - 0.03, -0.82),
  -0.4
);
placeNormalizedGLB(
  './assets/models/tree-snow-a.glb',
  1.05,
  new THREE.Vector3(-1.42, snowYAt(-1.42, -0.10) - 0.03, -0.10),
  0.9
);

// 3. Cute Reindeer gazing up at the tree & stars (CC0 reindeer.glb)
placeNormalizedGLB(
  './assets/models/reindeer.glb',
  0.58,
  new THREE.Vector3(1.06, snowYAt(1.06, 0.46) - 0.01, 0.46),
  -0.95
);

// 4. Snowman with Top Hat (CC0 snowman_hat.glb)
placeNormalizedGLB(
  './assets/models/snowman_hat.glb',
  0.54,
  new THREE.Vector3(-1.05, snowYAt(-1.05, 0.62) - 0.01, 0.62),
  0.68
);

// 5. Christmas Presents & Firewood Stack (CC0 present-a-cube.glb, present-b-round.glb, log_stack.glb)
placeNormalizedGLB(
  './assets/models/present-a-cube.glb',
  0.28,
  new THREE.Vector3(-0.48, snowYAt(-0.48, 0.45) - 0.01, 0.45),
  0.35,
  (mesh) => {
    // Refine palette to champagne ivory & rose ribbon
    if (mesh.material.color) {
      const hsl = {};
      mesh.material.color.getHSL(hsl);
      if (hsl.s > 0.4) mesh.material.color.setHex(0xd98a8c);
      else mesh.material.color.setHex(0xf6ead7);
    }
  }
);
placeNormalizedGLB(
  './assets/models/present-b-round.glb',
  0.26,
  new THREE.Vector3(0.56, snowYAt(0.56, 0.42) - 0.01, 0.42),
  -0.5,
  (mesh) => {
    if (mesh.material.color) {
      const hsl = {};
      mesh.material.color.getHSL(hsl);
      if (hsl.s > 0.4) mesh.material.color.setHex(0xe5bf7d);
      else mesh.material.color.setHex(0x2f4d43);
    }
  }
);
placeNormalizedGLB(
  './assets/models/log_stack.glb',
  0.20,
  new THREE.Vector3(-0.62, snowYAt(-0.62, -0.52) - 0.01, -0.52),
  0.42
);

/* =========================================================================
 *  3D HOLLOW PERLER BEAD FIGURINES (白白 & 小熊 STANDING UNDER THE TREE!)
 * ========================================================================= */
const beadPalsGroup = new THREE.Group();
globeGroup.add(beadPalsGroup);

function buildHollowBeadGeometry(outerR = 0.0095, innerR = 0.0036, depth = 0.012) {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.0018,
    bevelSize: 0.0016,
    bevelSegments: 2,
    curveSegments: 10
  });
  geo.center();
  return geo;
}

fetch('./assets/models/beads_data.json')
  .then((r) => r.json())
  .then((data) => {
    const beadPitch = 0.0145;
    const beadGeo = buildHollowBeadGeometry(beadPitch * 0.47, beadPitch * 0.16, beadPitch * 0.72);
    const beadMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.28,
      metalness: 0.02,
      clearcoat: 0.55,
      clearcoatRoughness: 0.25
    });

    function createBeadFigurine(charData) {
      const list = charData.beads;
      const mesh = new THREE.InstancedMesh(beadGeo, beadMat, list.length);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const dummy = new THREE.Object3D();
      const col = new THREE.Color();
      const cxOffset = (charData.cols - 1) * 0.5;

      list.forEach(([gx, gy, hex], i) => {
        dummy.position.set((gx - cxOffset) * beadPitch, gy * beadPitch, 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        col.set(hex);
        mesh.setColorAt(i, col);
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      return mesh;
    }

    // Left: Baibai (white puppy carrying bear bag)
    const baibaiFig = createBeadFigurine(data.baibai);
    baibaiFig.position.set(-0.24, snowYAt(-0.24, 0.88) + 0.01, 0.88);
    baibaiFig.rotation.y = 0.16;
    beadPalsGroup.add(baibaiFig);

    // Right: Little Bear (tan bear carrying Baibai bag)
    const bearFig = createBeadFigurine(data.bear);
    bearFig.position.set(0.25, snowYAt(0.25, 0.88) + 0.01, 0.88);
    bearFig.rotation.y = -0.16;
    beadPalsGroup.add(bearFig);

    // Tiny glowing golden heart floating between the two Perler bead besties
    const heartTex = createGlowSpriteTexture('rgba(255,225,225,1)', 'rgba(245,170,185,0.75)');
    const heartSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: heartTex, transparent: true, blending: THREE.AdditiveBlending })
    );
    heartSprite.scale.set(0.18, 0.18, 0.18);
    heartSprite.position.set(0.0, snowYAt(0, 0.88) + 0.56, 0.90);
    heartSprite.name = 'bestieHeart';
    beadPalsGroup.add(heartSprite);
  })
  .catch(() => {});

/* =========================================================================
 *  MINIATURE 3D HANGING POLAROID PHOTO CHARMS ON THE TREE
 * ========================================================================= */
const texLoader = new THREE.TextureLoader(manager);
function create3DPolaroidCharm(imgUrl, pos, rotY, tiltZ = 0.05) {
  const charm = new THREE.Group();
  const cardMat = new THREE.MeshStandardMaterial({
    color: 0xfbf8f0,
    roughness: 0.6,
    emissive: 0x382c1e,
    emissiveIntensity: 0.18
  });
  const card = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.36, 0.014), cardMat);
  charm.add(card);

  const photoTex = texLoader.load(imgUrl);
  photoTex.colorSpace = THREE.SRGBColorSpace;
  const photoMat = new THREE.MeshBasicMaterial({ map: photoTex });
  const photoPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.25), photoMat);
  photoPlane.position.set(0, 0.025, 0.0085);
  charm.add(photoPlane);

  // Back side also shows the photo
  const photoBack = photoPlane.clone();
  photoBack.rotation.y = Math.PI;
  photoBack.position.set(0, 0.025, -0.0085);
  charm.add(photoBack);

  // Tiny gold hanging thread
  const thread = new THREE.Mesh(
    new THREE.CylinderGeometry(0.003, 0.003, 0.14, 6),
    goldTrimMat
  );
  thread.position.y = 0.24;
  charm.add(thread);

  charm.position.copy(pos);
  charm.rotation.set(0, rotY, tiltZ);
  return charm;
}

const polaroidCharms = [
  create3DPolaroidCharm('./assets/photos/bouquet.jpg', new THREE.Vector3(-0.56, 0.88, 0.42), -0.35, -0.06),
  create3DPolaroidCharm('./assets/photos/heart.jpg', new THREE.Vector3(0.58, 1.05, 0.36), 0.38, 0.06)
];
polaroidCharms.forEach((c) => globeGroup.add(c));

/* =========================================================================
 *  TOP BETHLEHEM STAR & DUAL-POSITION STARLIGHT PARTICLE CHRISTMAS TREE
 * ========================================================================= */
const TREE_TOP_Y = TREE_BASE_Y + TREE_HEIGHT + 0.08;

// Sculpted 3D Eight-Pointed Bethlehem Top Star
const topStarGroup = new THREE.Group();
topStarGroup.position.set(0, TREE_TOP_Y, -0.08);
globeGroup.add(topStarGroup);

const topStarMat = new THREE.MeshStandardMaterial({
  color: 0xfff3d1,
  emissive: 0xffca6b,
  emissiveIntensity: 1.5,
  roughness: 0.18,
  metalness: 0.6
});

const coreOcta = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), topStarMat);
coreOcta.scale.set(1, 1.35, 0.55);
topStarGroup.add(coreOcta);

const crossOcta = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), topStarMat);
crossOcta.rotation.z = Math.PI / 4;
crossOcta.scale.set(1, 1, 0.48);
topStarGroup.add(crossOcta);

const glowTex = createGlowSpriteTexture();
const topStarHalo = new THREE.Sprite(
  new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffe4a3,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  })
);
topStarHalo.scale.set(0.85, 0.85, 1);
topStarGroup.add(topStarHalo);

// Dual-Position Morphing Starlight Particle System (2,400 particles)
// State 0: Floating across the deep midnight winter sky (chaos galaxy)
// State 1: Double-helix golden starlight ribbon & shimmering aura wrapping the Christmas tree!
const STAR_COUNT = 2400;
const starGeo = new THREE.BufferGeometry();
const chaosPositions = new Float32Array(STAR_COUNT * 3);
const treePositions = new Float32Array(STAR_COUNT * 3);
const currentPositions = new Float32Array(STAR_COUNT * 3);
const starColors = new Float32Array(STAR_COUNT * 3);
const starPhases = new Float32Array(STAR_COUNT);

const paletteStar = [
  new THREE.Color(0xffe6ad), // Champagne gold
  new THREE.Color(0xfffcf2), // Pearl white
  new THREE.Color(0xf7c6ce), // Soft blush rose
  new THREE.Color(0xffc773)  // Warm amber lantern
];

for (let i = 0; i < STAR_COUNT; i++) {
  const i3 = i * 3;
  // Chaos state: wide cosmic winter night dome
  const cr = 3.5 + Math.random() * 9.5;
  const cTheta = Math.random() * Math.PI * 2;
  const cPhi = Math.acos(2 * Math.random() - 1);
  chaosPositions[i3] = cr * Math.sin(cPhi) * Math.cos(cTheta);
  chaosPositions[i3 + 1] = 1.4 + cr * Math.cos(cPhi) * 0.65;
  chaosPositions[i3 + 2] = cr * Math.sin(cPhi) * Math.sin(cTheta);

  // Tree state: 70% double-helix golden ribbon spiraling up the conical tree, 30% soft inner tree aura
  const t = Math.pow(Math.random(), 0.82); // 0 = bottom, 1 = top
  const y = TREE_BASE_Y + 0.14 + t * (TREE_HEIGHT - 0.08);
  const coneRadius = (1 - t) * 1.12 + 0.06;

  if (i % 10 < 7) {
    const strand = (i % 2) * Math.PI;
    const spiralAngle = t * Math.PI * 9.5 + strand + (Math.random() - 0.5) * 0.36;
    const radialJitter = coneRadius + (Math.random() - 0.5) * 0.11;
    treePositions[i3] = Math.cos(spiralAngle) * radialJitter;
    treePositions[i3 + 1] = y + (Math.random() - 0.5) * 0.06;
    treePositions[i3 + 2] = -0.08 + Math.sin(spiralAngle) * radialJitter;
  } else {
    // Gentle fairy-dust halo inside the globe around the tree
    const a = Math.random() * Math.PI * 2;
    const rr = coneRadius * (0.45 + Math.random() * 0.85);
    treePositions[i3] = Math.cos(a) * rr;
    treePositions[i3 + 1] = y;
    treePositions[i3 + 2] = -0.08 + Math.sin(a) * rr;
  }

  currentPositions[i3] = chaosPositions[i3];
  currentPositions[i3 + 1] = chaosPositions[i3 + 1];
  currentPositions[i3 + 2] = chaosPositions[i3 + 2];

  const c = paletteStar[i % paletteStar.length];
  starColors[i3] = c.r;
  starColors[i3 + 1] = c.g;
  starColors[i3 + 2] = c.b;
  starPhases[i] = Math.random() * Math.PI * 2;
}

starGeo.setAttribute('position', new THREE.BufferAttribute(currentPositions, 3));
starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));

const starMat = new THREE.PointsMaterial({
  size: 0.085,
  map: glowTex,
  vertexColors: true,
  transparent: true,
  opacity: 0.92,
  blending: THREE.AdditiveBlending,
  depthWrite: false
});
const starParticles = new THREE.Points(starGeo, starMat);
globeGroup.add(starParticles);

/* =========================================================================
 *  SNOWFLAKES INSIDE THE CRYSTAL GLOBE + AMBIENT NIGHT SNOW
 * ========================================================================= */
const GLOBE_SNOW_COUNT = 560;
const globeSnowGeo = new THREE.BufferGeometry();
const globeSnowPos = new Float32Array(GLOBE_SNOW_COUNT * 3);
const globeSnowVel = [];

function randomPointInGlobe() {
  const maxR = GLOBE_RADIUS - 0.18;
  for (let tries = 0; tries < 20; tries++) {
    const u = Math.random();
    const r = maxR * Math.cbrt(u);
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const x = r * Math.sin(phi) * Math.cos(theta);
    const y = GLOBE_CENTER_Y + r * Math.cos(phi);
    const z = r * Math.sin(phi) * Math.sin(theta);
    if (y > GROUND_Y + 0.12) return { x, y, z };
  }
  return { x: 0, y: GLOBE_CENTER_Y + 0.8, z: 0 };
}

for (let i = 0; i < GLOBE_SNOW_COUNT; i++) {
  const p = randomPointInGlobe();
  globeSnowPos[i * 3] = p.x;
  globeSnowPos[i * 3 + 1] = p.y;
  globeSnowPos[i * 3 + 2] = p.z;
  globeSnowVel.push({
    vy: -(0.16 + Math.random() * 0.24),
    swirlPhase: Math.random() * Math.PI * 2,
    swirlSpeed: 0.6 + Math.random() * 0.9
  });
}
globeSnowGeo.setAttribute('position', new THREE.BufferAttribute(globeSnowPos, 3));

const globeSnowMat = new THREE.PointsMaterial({
  size: 0.068,
  map: glowTex,
  color: 0xffffff,
  transparent: true,
  opacity: 0.85,
  blending: THREE.AdditiveBlending,
  depthWrite: false
});
const globeSnowPoints = new THREE.Points(globeSnowGeo, globeSnowMat);
globeGroup.add(globeSnowPoints);

// Ambient distant winter night snow outside the globe
const BG_SNOW_COUNT = 320;
const bgSnowGeo = new THREE.BufferGeometry();
const bgSnowPos = new Float32Array(BG_SNOW_COUNT * 3);
for (let i = 0; i < BG_SNOW_COUNT; i++) {
  bgSnowPos[i * 3] = (Math.random() - 0.5) * 22;
  bgSnowPos[i * 3 + 1] = -3 + Math.random() * 14;
  bgSnowPos[i * 3 + 2] = (Math.random() - 0.5) * 18 - 3;
}
bgSnowGeo.setAttribute('position', new THREE.BufferAttribute(bgSnowPos, 3));
const bgSnowPoints = new THREE.Points(
  bgSnowGeo,
  new THREE.PointsMaterial({
    size: 0.09,
    map: glowTex,
    color: 0xdce6ff,
    transparent: true,
    opacity: 0.42,
    depthWrite: false
  })
);
scene.add(bgSnowPoints);

/* =========================================================================
 *  4 INTERACTIVE WISH STARS (3D MESHES + PROJECTED HTML TOUCH MARKERS)
 * ========================================================================= */
const wishStarMeshes = [];
const starMarkersContainer = document.getElementById('star-markers');
const starMarkerEls = [];

WISH_STARS_CONFIG.forEach((cfg, idx) => {
  const starHolder = new THREE.Group();
  starHolder.position.copy(cfg.pos);

  const mat = new THREE.MeshStandardMaterial({
    color: 0xffe5ad,
    emissive: 0xf4b958,
    emissiveIntensity: 1.25,
    roughness: 0.2,
    metalness: 0.5
  });

  const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.115, 0), mat);
  diamond.scale.set(1, 1.35, 1);
  diamond.userData = { wishId: idx };
  starHolder.add(diamond);

  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffdf9e,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  sprite.scale.set(0.48, 0.48, 1);
  starHolder.add(sprite);

  globeGroup.add(starHolder);
  wishStarMeshes.push({ group: starHolder, mesh: diamond, mat, sprite, basePos: cfg.pos.clone() });

  // Accessible mobile-friendly screen-space touch button
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'star-hotspot';
  btn.innerHTML = `
    <span class="star-hotspot-ring"></span>
    <span class="star-hotspot-label">✦ ${cfg.shortLabel}</span>
  `;
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    openWishStarModal(idx);
  });
  starMarkersContainer.appendChild(btn);
  starMarkerEls.push(btn);
});

/* =========================================================================
 *  CRYSTAL GLASS SNOW GLOBE DOME (RENDERED LAST FOR CRISP REFRACTION/RIM)
 * ========================================================================= */
const thetaMax = Math.PI - Math.acos((GLOBE_CENTER_Y - GROUND_Y) / GLOBE_RADIUS);
const glassDomeGeo = new THREE.SphereGeometry(GLOBE_RADIUS, 64, 48, 0, Math.PI * 2, 0, thetaMax);

const glassDomeMat = new THREE.MeshPhysicalMaterial({
  color: 0xffffff,
  transparent: true,
  opacity: 0.20,
  roughness: 0.05,
  metalness: 0.05,
  ior: 1.45,
  reflectivity: 0.95,
  clearcoat: 1.0,
  clearcoatRoughness: 0.04,
  envMapIntensity: 1.55,
  depthWrite: false,
  side: THREE.FrontSide
});
const glassDome = new THREE.Mesh(glassDomeGeo, glassDomeMat);
glassDome.position.y = GLOBE_CENTER_Y;
glassDome.renderOrder = 8;
globeGroup.add(glassDome);

// Subtle inner rim sheen for hand-blown crystal depth
const glassBackMat = new THREE.MeshPhysicalMaterial({
  color: 0xcfe2ff,
  transparent: true,
  opacity: 0.07,
  roughness: 0.08,
  envMapIntensity: 0.8,
  depthWrite: false,
  side: THREE.BackSide
});
const glassDomeBack = new THREE.Mesh(glassDomeGeo, glassBackMat);
glassDomeBack.position.y = GLOBE_CENTER_Y;
glassDomeBack.renderOrder = 1;
globeGroup.add(glassDomeBack);

/* =========================================================================
 *  STARLIGHT FIREWORKS / METEOR SHOWER SYSTEM (ACT 4 CELEBRATION)
 * ========================================================================= */
const fireworks = [];

function spawnStarlightBurst(origin, colorHex) {
  const count = 90;
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const velocities = [];

  for (let i = 0; i < count; i++) {
    positions[i * 3] = origin.x;
    positions[i * 3 + 1] = origin.y;
    positions[i * 3 + 2] = origin.z;

    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const speed = 0.8 + Math.random() * 2.1;
    velocities.push(
      new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta) * speed,
        Math.cos(phi) * speed + 0.45,
        Math.sin(phi) * Math.sin(theta) * speed
      )
    );
  }

  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    size: 0.13,
    map: glowTex,
    color: colorHex,
    transparent: true,
    opacity: 1.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  const pts = new THREE.Points(geo, mat);
  scene.add(pts);
  fireworks.push({ pts, geo, mat, velocities, age: 0, maxAge: 2.3 });
}

function launchStarlightShower() {
  const burstColors = [0xffe4a0, 0xf7c5cc, 0xfffdf5, 0xffc670];
  const spots = [
    new THREE.Vector3(-2.1, 3.8, -1.6),
    new THREE.Vector3(2.2, 4.1, -1.4),
    new THREE.Vector3(0.0, 4.5, -2.0),
    new THREE.Vector3(-1.2, 3.4, 0.8),
    new THREE.Vector3(1.4, 3.6, 0.6)
  ];
  spots.forEach((p, idx) => {
    setTimeout(() => {
      spawnStarlightBurst(p, burstColors[idx % burstColors.length]);
      audio.playChime(783.99 + idx * 130, 0.055);
    }, idx * 230);
  });
}

/* =========================================================================
 *  INTERACTIVE FLOW: ENVELOPE -> GLOBE -> WISH STARS -> LETTER
 * ========================================================================= */
const introOverlay = document.getElementById('intro-overlay');
const envelopeCard = document.getElementById('envelope-card');
const hudTop = document.getElementById('hud-top');
const hudBottom = document.getElementById('hud-bottom');
const gestureHint = document.getElementById('gesture-hint');
const snowPoemToast = document.getElementById('snow-poem-toast');
let snowPoemTimer = null;

function triggerSnowGlobeShake() {
  state.snowSwirlBoost = 1.0;
  state.globeTiltImpulse = 0.09;
  audio.playArpeggio([659.25, 783.99, 1046.5, 1318.51], 0.07, 0.06);

  if (snowPoemToast) {
    gestureHint.classList.add('hidden');
    snowPoemToast.classList.remove('hidden');
    if (snowPoemTimer) clearTimeout(snowPoemTimer);
    snowPoemTimer = setTimeout(() => {
      snowPoemToast.classList.add('hidden');
    }, 4600);
  }
}

openGiftBtn.addEventListener('click', () => {
  if (state.opened) return;
  state.opened = true;
  state.cameraFlyProgress = 0;

  audio.unlockAndPlay();
  envelopeCard.classList.add('opening');

  setTimeout(() => {
    introOverlay.classList.add('hidden');
    hudTop.classList.remove('hidden');
    hudBottom.classList.remove('hidden');
    starMarkersContainer.classList.remove('hidden');
    gestureHint.classList.remove('hidden');
    setTimeout(() => gestureHint.classList.add('hidden'), 6500);
  }, 650);
});

// Modal handlers
const wishModal = document.getElementById('wish-modal');
const wishTagEl = document.getElementById('wish-tag');
const wishImgEl = document.getElementById('wish-img');
const wishCaptionEl = document.getElementById('wish-caption');
const wishTitleEl = document.getElementById('wish-title');
const wishBodyEl = document.getElementById('wish-body');
const letterBtn = document.getElementById('letter-btn');
const letterBtnText = document.getElementById('letter-btn-text');

function openWishStarModal(idx) {
  const cfg = WISH_STARS_CONFIG[idx];
  if (!cfg) return;

  state.modalOpen = true;
  controls.autoRotate = false;
  audio.playArpeggio(cfg.chimeNotes, 0.085, 0.075);

  // Light up star & top HUD pip
  state.litStars.add(idx);
  const starObj = wishStarMeshes[idx];
  if (starObj) {
    starObj.mat.emissiveIntensity = 2.6;
    starObj.sprite.scale.set(0.68, 0.68, 1);
  }
  if (starMarkerEls[idx]) {
    starMarkerEls[idx].classList.add('visited');
  }
  const pip = document.querySelector(`.pip[data-idx="${idx}"]`);
  if (pip) pip.classList.add('lit');

  // Populate Polaroid Wish Card
  wishTagEl.textContent = `${cfg.tag}  ·  已点亮 ${state.litStars.size} / 4`;
  wishImgEl.src = cfg.photo;
  wishCaptionEl.textContent = cfg.caption;
  wishTitleEl.textContent = cfg.title;
  wishBodyEl.textContent = cfg.body;

  const nextBtn = document.getElementById('wish-next-btn');
  if (state.litStars.size >= WISH_STARS_CONFIG.length) {
    nextBtn.textContent = '开启致储小猫的圣诞信笺 💌';
    letterBtn.classList.add('ready-glow');
    letterBtnText.textContent = '拆开圣诞信笺';
  } else {
    nextBtn.textContent = `继续点亮心愿星 (${state.litStars.size}/4) ✦`;
  }

  wishModal.classList.remove('hidden');
}

function closeWishModal() {
  wishModal.classList.add('hidden');
  state.modalOpen = false;
  controls.autoRotate = true;

  if (state.litStars.size >= WISH_STARS_CONFIG.length && !state.allLitCelebrated) {
    state.allLitCelebrated = true;
    topStarMat.emissiveIntensity = 3.0;
    topStarHalo.scale.set(1.35, 1.35, 1);
    launchStarlightShower();
    setTimeout(() => openLetterModal(), 900);
  }
}

document.getElementById('wish-close-btn').addEventListener('click', closeWishModal);
document.getElementById('wish-next-btn').addEventListener('click', closeWishModal);
wishModal.addEventListener('click', (e) => {
  if (e.target === wishModal) closeWishModal();
});

// Letter modal
const letterModal = document.getElementById('letter-modal');
function openLetterModal() {
  state.modalOpen = true;
  controls.autoRotate = false;
  audio.playArpeggio([523.25, 659.25, 783.99, 1046.5], 0.09, 0.065);
  letterModal.classList.remove('hidden');
}
function closeLetterModal() {
  letterModal.classList.add('hidden');
  state.modalOpen = false;
  controls.autoRotate = true;
}
letterBtn.addEventListener('click', openLetterModal);
document.getElementById('letter-close-btn').addEventListener('click', closeLetterModal);
letterModal.addEventListener('click', (e) => {
  if (e.target === letterModal) closeLetterModal();
});
document.getElementById('letter-firework-btn').addEventListener('click', () => {
  closeLetterModal();
  triggerSnowGlobeShake();
  launchStarlightShower();
});

// Gallery modal
const galleryModal = document.getElementById('gallery-modal');
document.getElementById('album-btn').addEventListener('click', () => {
  state.modalOpen = true;
  controls.autoRotate = false;
  audio.playChime(880, 0.055);
  galleryModal.classList.remove('hidden');
});
function closeGalleryModal() {
  galleryModal.classList.add('hidden');
  state.modalOpen = false;
  controls.autoRotate = true;
}
document.getElementById('gallery-close-btn').addEventListener('click', closeGalleryModal);
galleryModal.addEventListener('click', (e) => {
  if (e.target === galleryModal) closeGalleryModal();
});

// Bottom pill controls & Music toggle
document.getElementById('shake-btn').addEventListener('click', triggerSnowGlobeShake);
document.getElementById('firework-btn').addEventListener('click', launchStarlightShower);

const musicBtn = document.getElementById('music-btn');
musicBtn.addEventListener('click', () => {
  const isPlaying = audio.toggleMute();
  musicBtn.classList.toggle('playing', isPlaying);
});

// Direct 3D tap on snow globe or wish stars
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
let pointerDownPos = { x: 0, y: 0 };

renderer.domElement.addEventListener('pointerdown', (e) => {
  pointerDownPos = { x: e.clientX, y: e.clientY };
});

renderer.domElement.addEventListener('pointerup', (e) => {
  if (!state.opened || state.modalOpen) return;
  const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
  if (dist > 10) return; // Was a drag rotation, not a tap

  pointerNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointerNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);

  const starTargets = wishStarMeshes.map((s) => s.mesh);
  const starHits = raycaster.intersectObjects(starTargets, false);
  if (starHits.length > 0) {
    const id = starHits[0].object.userData.wishId;
    if (typeof id === 'number') {
      openWishStarModal(id);
      return;
    }
  }

  // Tapping the crystal snow globe stirs up a golden-white snow swirl
  const domeHit = raycaster.intersectObject(glassDome, false);
  if (domeHit.length > 0) {
    triggerSnowGlobeShake();
  }
});

// Gentle mobile shake detection (when allowed by browser without intrusive prompt)
let lastShakeTime = 0;
window.addEventListener('devicemotion', (e) => {
  if (!state.opened || state.modalOpen) return;
  const acc = e.accelerationIncludingGravity;
  if (!acc) return;
  const mag = Math.hypot(acc.x || 0, acc.y || 0, acc.z || 0);
  if (mag > 21 && Date.now() - lastShakeTime > 1800) {
    lastShakeTime = Date.now();
    triggerSnowGlobeShake();
  }
});

/* =========================================================================
 *  ANIMATION LOOP (60FPS SMOOTH MORPHING, SNOW PHYSICS & MARKER PROJECTION)
 * ========================================================================= */
const clock = new THREE.Clock();
const projVec = new THREE.Vector3();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());
  const elapsed = clock.getElapsedTime();

  // 1. Camera fly-in & Dual-Position Starlight Morphing after opening gift
  if (state.opened) {
    if (state.cameraFlyProgress < 1) {
      state.cameraFlyProgress = Math.min(1, state.cameraFlyProgress + dt * 0.48);
      const ease = 1 - Math.pow(1 - state.cameraFlyProgress, 3);
      const targetZ = window.innerWidth < 520 ? 8.35 : 7.35;
      camera.position.z = THREE.MathUtils.lerp(10.6, targetZ, ease);
      camera.position.y = THREE.MathUtils.lerp(2.35, 1.82, ease);
    }

    if (state.morphProgress < 1) {
      state.morphProgress = Math.min(1, state.morphProgress + dt * 0.36);
    }
  }

  // Update morphing starlight particles
  const mp = state.morphProgress;
  const easeMorph = mp < 0.5 ? 4 * mp * mp * mp : 1 - Math.pow(-2 * mp + 2, 3) / 2;
  const swirlSpin = (1 - easeMorph) * 2.6;
  const cosS = Math.cos(swirlSpin);
  const sinS = Math.sin(swirlSpin);

  const pArr = starGeo.attributes.position.array;
  for (let i = 0; i < STAR_COUNT; i++) {
    const i3 = i * 3;
    const cx = chaosPositions[i3];
    const cy = chaosPositions[i3 + 1] + Math.sin(elapsed * 0.6 + starPhases[i]) * 0.12;
    const cz = chaosPositions[i3 + 2];

    const tx = treePositions[i3];
    const ty = treePositions[i3 + 1] + Math.sin(elapsed * 1.8 + starPhases[i]) * 0.022;
    const tz = treePositions[i3 + 2];

    const lx = cx + (tx - cx) * easeMorph;
    const ly = cy + (ty - cy) * easeMorph;
    const lz = cz + (tz - cz) * easeMorph;

    // Gentle vortex twist during convergence
    pArr[i3] = lx * cosS - lz * sinS;
    pArr[i3 + 1] = ly;
    pArr[i3 + 2] = lx * sinS + lz * cosS;
  }
  starGeo.attributes.position.needsUpdate = true;

  // 2. Gentle globe shake impulse & music-box key rotation
  if (state.globeTiltImpulse > 0.0005) {
    globeGroup.rotation.z = Math.sin(elapsed * 22) * state.globeTiltImpulse;
    state.globeTiltImpulse *= Math.pow(0.12, dt);
  } else {
    globeGroup.rotation.z = 0;
  }

  if (!audio.muted && state.opened) {
    windKeyGroup.rotation.z += dt * 0.85;
  }

  // 3. Snowflakes inside the crystal sphere
  if (state.snowSwirlBoost > 0.001) {
    state.snowSwirlBoost = Math.max(0, state.snowSwirlBoost - dt * 0.35);
  }
  const sArr = globeSnowGeo.attributes.position.array;
  const maxSnowR = GLOBE_RADIUS - 0.16;

  for (let i = 0; i < GLOBE_SNOW_COUNT; i++) {
    const i3 = i * 3;
    const v = globeSnowVel[i];
    let x = sArr[i3];
    let y = sArr[i3 + 1];
    let z = sArr[i3 + 2];

    if (state.snowSwirlBoost > 0.02) {
      // Magical vortex uplift when globe is shaken/tapped
      const swirlAngle = dt * 3.4 * state.snowSwirlBoost;
      const nx = x * Math.cos(swirlAngle) - z * Math.sin(swirlAngle);
      const nz = x * Math.sin(swirlAngle) + z * Math.cos(swirlAngle);
      x = nx;
      z = nz;
      y += Math.sin(v.swirlPhase + elapsed * 5) * dt * 1.6 * state.snowSwirlBoost;
    }

    y += v.vy * dt * (1 - 0.55 * state.snowSwirlBoost);
    x += Math.sin(elapsed * v.swirlSpeed + v.swirlPhase) * 0.14 * dt;
    z += Math.cos(elapsed * v.swirlSpeed + v.swirlPhase) * 0.14 * dt;

    // Keep snowflakes strictly inside the spherical crystal dome
    const dy = y - GLOBE_CENTER_Y;
    const dist = Math.hypot(x, dy, z);
    if (y < GROUND_Y + 0.08 || dist > maxSnowR) {
      const rp = randomPointInGlobe();
      x = rp.x * 0.75;
      y = GLOBE_CENTER_Y + GLOBE_RADIUS * (0.45 + Math.random() * 0.42);
      z = rp.z * 0.75;
    }

    sArr[i3] = x;
    sArr[i3 + 1] = y;
    sArr[i3 + 2] = z;
  }
  globeSnowGeo.attributes.position.needsUpdate = true;

  // Ambient distant background snow
  const bgArr = bgSnowGeo.attributes.position.array;
  for (let i = 0; i < BG_SNOW_COUNT; i++) {
    bgArr[i * 3 + 1] -= dt * 0.28;
    if (bgArr[i * 3 + 1] < -3) bgArr[i * 3 + 1] = 11;
  }
  bgSnowGeo.attributes.position.needsUpdate = true;

  // 4. Animate Top Star, Perler Bead Bestie Heart, Hanging Polaroids & 4 Wish Stars
  topStarGroup.rotation.y = elapsed * 0.65;
  hearthLight.intensity = 2.05 + Math.sin(elapsed * 3.1) * 0.22;

  const bestieHeart = beadPalsGroup.getObjectByName('bestieHeart');
  if (bestieHeart) {
    const s = 0.17 + Math.sin(elapsed * 3.2) * 0.025;
    bestieHeart.scale.set(s, s, 1);
  }
  beadPalsGroup.rotation.z = Math.sin(elapsed * 1.6) * 0.018;

  polaroidCharms.forEach((c, idx) => {
    c.rotation.z = (idx === 0 ? -0.05 : 0.05) + Math.sin(elapsed * 1.3 + idx * 2) * 0.035;
  });

  wishStarMeshes.forEach((ws, idx) => {
    ws.group.position.y = ws.basePos.y + Math.sin(elapsed * 1.9 + idx * 1.5) * 0.055;
    ws.mesh.rotation.y = elapsed * 1.2 + idx;

    // Project 3D Wish Star position to 2D screen coordinates for mobile touch ring
    if (state.opened && !state.modalOpen && state.morphProgress > 0.45) {
      ws.group.getWorldPosition(projVec);
      projVec.project(camera);
      const sx = (projVec.x * 0.5 + 0.5) * window.innerWidth;
      const sy = (-projVec.y * 0.5 + 0.5) * window.innerHeight;
      const visible = projVec.z < 1 && sx > 24 && sx < window.innerWidth - 24 && sy > 60 && sy < window.innerHeight - 70;
      const el = starMarkerEls[idx];
      if (visible) {
        el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;
        el.style.opacity = '1';
      } else {
        el.style.opacity = '0';
      }
    } else if (starMarkerEls[idx]) {
      starMarkerEls[idx].style.opacity = '0';
    }
  });

  // 5. Update Starlight Fireworks
  for (let i = fireworks.length - 1; i >= 0; i--) {
    const fw = fireworks[i];
    fw.age += dt;
    if (fw.age >= fw.maxAge) {
      scene.remove(fw.pts);
      fw.geo.dispose();
      fw.mat.dispose();
      fireworks.splice(i, 1);
      continue;
    }
    const fa = fw.geo.attributes.position.array;
    for (let j = 0; j < fw.velocities.length; j++) {
      const v = fw.velocities[j];
      v.y -= 1.25 * dt; // soft gravity
      v.multiplyScalar(0.985);
      fa[j * 3] += v.x * dt;
      fa[j * 3 + 1] += v.y * dt;
      fa[j * 3 + 2] += v.z * dt;
    }
    fw.geo.attributes.position.needsUpdate = true;
    fw.mat.opacity = Math.max(0, 1 - (fw.age / fw.maxAge) ** 1.4);
  }

  controls.update();
  composer.render();
}

animate();

/* =========================================================================
 *  RESPONSIVE RESIZE (WECHAT VIEWPORT & SAFE AREA READY)
 * ========================================================================= */
window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
  bloomPass.setSize(w, h);
});

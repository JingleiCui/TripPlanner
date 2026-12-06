import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { createUgreenNasModel } from './ugreenNas.js';
import {
  createBlueprintModuleTexture,
  createBreakerShieldTexture,
  createDocFolioTexture,
  createExplodedLayerTexture,
  createGlowOrbTexture,
  createMiniPhotoTileTexture,
  createPodLabelTexture,
  createReadOnlyShieldTexture,
  createRouterLaneTexture,
  createTactileCardTexture,
} from './textures.js';

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(e0, e1, x) {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

function easeOutCubic(x) {
  const t = clamp01(x);
  return 1 - Math.pow(1 - t, 3);
}

function easeOutExpo(x) {
  const t = clamp01(x);
  return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

function easeInCubic(x) {
  const t = clamp01(x);
  return t * t * t;
}

function easeInOutCubic(x) {
  const t = clamp01(x);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Monotone Cubic Hermite (Fritsch-Carlson PCHIP) 3D + Color + Scale Trajectory Builder.
 * Guarantees C1 continuous velocity everywhere + exact collinear locking on shared axes.
 */
function buildMonotoneSpline(waypoints) {
  const n = waypoints.length;
  const ts = waypoints.map((w) => w[0]);
  const axes = [1, 2, 3].map((colIdx) => {
    const ys = waypoints.map((w) => w[colIdx]);
    const h = new Array(n - 1);
    const delta = new Array(n - 1);
    for (let i = 0; i < n - 1; i++) {
      h[i] = Math.max(1e-5, ts[i + 1] - ts[i]);
      delta[i] = (ys[i + 1] - ys[i]) / h[i];
    }
    const m = new Array(n).fill(0);
    m[0] = delta[0];
    m[n - 1] = delta[n - 2];
    for (let i = 1; i < n - 1; i++) {
      if (delta[i - 1] * delta[i] <= 0) {
        m[i] = 0;
      } else {
        const w1 = 2 * h[i] + h[i - 1];
        const w2 = h[i] + 2 * h[i - 1];
        m[i] = (w1 + w2) / (w1 / delta[i - 1] + w2 / delta[i]);
      }
    }
    return { ys, h, m };
  });

  const colors = waypoints.map((w) => new THREE.Color(w[4]));
  const scales = waypoints.map((w) => w[5]);

  return function evaluate(t, outPos, outColor) {
    const tc = Math.max(ts[0], Math.min(ts[n - 1], t));
    let lo = 0;
    let hi = n - 2;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (tc < ts[mid]) hi = mid - 1;
      else if (tc > ts[mid + 1]) lo = mid + 1;
      else {
        lo = mid;
        break;
      }
    }
    const i = Math.max(0, Math.min(n - 2, lo));
    const dt = axes[0].h[i];
    const u = clamp01((tc - ts[i]) / dt);
    const u2 = u * u;
    const u3 = u2 * u;
    const h00 = 2 * u3 - 3 * u2 + 1;
    const h10 = u3 - 2 * u2 + u;
    const h01 = -2 * u3 + 3 * u2;
    const h11 = u3 - u2;

    const vals = [0, 1, 2].map((a) => {
      const { ys, m } = axes[a];
      return h00 * ys[i] + h10 * dt * m[i] + h01 * ys[i + 1] + h11 * dt * m[i + 1];
    });
    outPos.set(vals[0], vals[1], vals[2]);

    const su = u * u * (3 - 2 * u);
    outColor.copy(colors[i]).lerp(colors[i + 1], su);
    return THREE.MathUtils.lerp(scales[i], scales[i + 1], su);
  };
}

// =============================================================================
// CONTINUOUS FULL-VIDEO GUIDING ORB TRAJECTORY (0.0s -> 58.0s)
// =============================================================================
const ORB_WAYPOINTS_PRE_PORTAL = [
  // Act 01 (0.0s – 4.5s): Enters from studio top-right -> wakes Bay 01 -> fans 5 Polaroids -> leads into Act 02!
  [0.00, 3.20, 1.55, 2.35, 0x00e5a8, 0.90],
  [0.95, -1.68, -0.12, 2.35, 0x00e5a8, 0.96],
  [1.55, -2.55, 1.62, 2.45, 0x00e5a8, 0.90],
  [2.35, -0.22, 2.42, 2.68, 0x00e5a8, 0.95],
  [3.40, 2.15, 1.72, 2.45, 0x00e5a8, 0.90],
  [4.35, -2.10, 0.65, 2.15, 0x00e5a8, 0.88],
  // Act 02 (4.5s – 9.2s): Silky wave across Sheets 01 -> 02 -> 03 -> 04 -> 05 -> dives dead-center into Portal!
  [5.05, -2.85, 1.88, 2.00, 0x00e5a8, 0.92],
  [5.60, -1.97, 1.96, 1.25, 0xf5a623, 0.92],
  [6.15, -1.09, 1.96, 0.50, 0x00e5a8, 0.92],
  [6.70, -0.21, 1.96, -0.25, 0xf5a623, 0.92],
  [7.25, 0.67, 1.92, -1.00, 0x00e5a8, 0.95],
  [8.05, 0.00, 0.35, 1.85, 0x00e5a8, 1.00],
  [9.20, 0.00, 0.20, -0.60, 0x00e5a8, 1.08],
];

const ORB_WAYPOINTS_POST_PORTAL = [
  // Act 03 (9.2s – 13.8s): Emerges dead-center -> sweeps directly across "Trip Planner" (y=+0.42) ->
  // loops down-left -> calmly lights 5 minimal input chips across 10.90–12.75s -> arcs into Act 04!
  [9.20, 0.00, 0.20, 2.20, 0x00e5a8, 1.02],
  [9.58, -2.02, 0.42, 1.60, 0x00e5a8, 0.90],
  [10.38, 2.02, 0.42, 1.60, 0x00e5a8, 0.92],
  [10.90, -2.20, -0.82, 1.55, 0x00e5a8, 0.82],
  [12.75, 2.20, -0.82, 1.55, 0xf5a623, 0.86],
  [13.80, -2.85, 0.45, 1.20, 0x00e5a8, 0.88],

  // Act 04 (13.8s – 21.0s): Guides intro -> traverses Lane 01 -> loops to Lane 02 -> loops to Lane 03 -> arcs into Act 05!
  [14.65, -1.75, 0.85, 1.10, 0x00e5a8, 0.85],
  [15.45, -4.48, 1.04, 0.39, 0x00e5a8, 0.78],
  [16.45, 0.14, 1.04, -0.21, 0x00e5a8, 0.84],
  [17.10, -4.48, -0.04, 0.39, 0xf5a623, 0.78],
  [18.10, 0.14, -0.04, -0.21, 0xf5a623, 0.84],
  [18.75, -4.48, -1.12, 0.39, 0x8ca4be, 0.78],
  [19.75, 0.14, -1.12, -0.21, 0x8ca4be, 0.84],
  [20.45, -1.45, 0.68, 0.85, 0x00e5a8, 0.84],
  [21.00, -2.85, 0.38, 1.15, 0x00e5a8, 0.88],

  // Act 05 (21.0s – 30.0s): Guides photo-agent EXIF scan -> file-agent doc click -> document-agent 6-Bay Shield!
  [21.85, -1.80, 0.76, 1.05, 0x00e5a8, 0.84],
  [22.40, -4.05, 0.82, 0.55, 0x00e5a8, 0.78],
  [23.25, -0.25, 0.82, 0.55, 0x00e5a8, 0.82],
  [24.05, -2.55, 1.24, 0.78, 0x00e5a8, 0.80],
  [24.95, -2.95, 0.84, 0.65, 0xf5a623, 0.80],
  [25.80, -1.05, 0.32, 0.72, 0xf5a623, 0.85],
  [26.95, -2.15, 1.35, 0.72, 0xf5a623, 0.80],
  [27.85, -3.65, -1.06, 0.92, 0x00e5a8, 0.80],
  [29.05, -1.72, -1.06, 0.92, 0x00e5a8, 0.80],
  [30.00, -2.85, 0.42, 1.10, 0x00e5a8, 0.88],

  // Act 06 (30.0s – 37.0s): Loupe scan 2011 -> 1991 -> LOCKED EXACTLY ON LASER (x=-2.17, z=0.38) across 32.92–36.10s!
  [30.85, -1.85, 0.65, 1.05, 0x00e5a8, 0.85],
  [31.55, -3.62, -1.16, 0.55, 0x00e5a8, 0.78],
  [32.45, -0.72, -1.16, 0.55, 0xf5a623, 0.78],
  [32.92, -2.17, 1.68, 0.38, 0xff4d5a, 0.94],
  [33.85, -2.17, -1.42, 0.38, 0xff4d5a, 0.94],
  [34.95, -2.17, 0.92, 0.38, 0xff4d5a, 0.90],
  [36.10, -2.17, -0.38, 0.38, 0xff4d5a, 0.90],
  [37.00, -2.85, 0.42, 1.10, 0x00e5a8, 0.88],

  // Act 07 (37.0s – 44.8s): Links Round A -> leads 1.1s Light Ruler (-5.5 -> +5.5) -> highlights Round B -> into Act 08!
  [37.95, -1.96, 1.45, 0.85, 0x00e5a8, 0.85],
  [39.15, 1.96, 1.45, 0.85, 0x00e5a8, 0.85],
  [40.35, -5.50, 0.15, 1.15, 0x00e5a8, 0.92],
  [40.90, 0.00, 0.15, 1.15, 0xf5a623, 0.98],
  [41.45, 5.50, 0.15, 1.15, 0xf5a623, 0.92],
  [42.65, 1.96, -1.22, 0.85, 0xf5a623, 0.85],
  [43.85, -1.96, 1.22, 0.85, 0xf5a623, 0.85],
  [44.80, -2.85, 0.45, 1.10, 0x00e5a8, 0.88],

  // Act 08 (44.8s – 54.6s): Guides 4 Blueprint Modules 1->2->3->4 -> launches probe into HALT Shield -> deflects safely!
  [45.75, -3.65, 0.98, 0.65, 0x00e5a8, 0.84],
  [46.45, -0.65, 0.98, 0.65, 0x00e5a8, 0.84],
  [47.20, -3.65, -0.06, 0.65, 0x00e5a8, 0.84],
  [47.95, -3.15, -1.12, 0.72, 0x00e5a8, 0.84],
  [48.75, -1.10, -1.12, 0.72, 0xf5a623, 0.86],
  [49.95, -2.15, 1.48, 0.85, 0x00e5a8, 0.84],
  [50.80, -4.85, -0.02, 0.65, 0xff4d5a, 0.92],
  [51.35, -3.92, -0.02, 0.65, 0xff4d5a, 1.00],
  [52.25, -3.28, 1.18, 0.75, 0xff4d5a, 0.86],
  [53.25, -1.02, 0.52, 0.72, 0x00e5a8, 0.82],
  [54.00, -1.02, -0.52, 0.72, 0x00e5a8, 0.82],
  [54.60, -2.65, 0.25, 1.85, 0x00e5a8, 0.90],

  // Act 09 (54.6s – 58.0s): Closes Bay 01 -> lights STATIC-PASS LCD -> ascending crown drift!
  [55.35, -1.65, 0.15, 2.25, 0x00e5a8, 0.94],
  [55.90, 1.55, 0.18, 2.15, 0x00e5a8, 1.04],
  [56.95, 1.95, 1.25, 1.95, 0x00e5a8, 0.88],
  [58.00, 1.35, 1.58, 1.85, 0x00e5a8, 0.84],
];

const evalOrbPre = buildMonotoneSpline(ORB_WAYPOINTS_PRE_PORTAL);
const evalOrbPost = buildMonotoneSpline(ORB_WAYPOINTS_POST_PORTAL);

export function evalGuidingOrb(t, outPos, outColor) {
  if (t < 9.20) {
    return evalOrbPre(t, outPos, outColor);
  }
  return evalOrbPost(t, outPos, outColor);
}

/**
 * Deterministic Tactile Beat Camera Micro-Impulses (locked 1-to-1 with SFX transients!)
 */
const BEAT_IMPACTS = [
  { t: 0.95, amp: 0.035, rot: 0.0025, fov: -0.45, decay: 15, freq: 44 }, // Bay 01 mechanical pop
  { t: 9.20, amp: 0.085, rot: 0.0055, fov: -1.60, decay: 12, freq: 48 }, // Portal punch-out Brand Slam!
  { t: 16.35, amp: 0.026, rot: 0.0018, fov: -0.35, decay: 16, freq: 46 }, // Router Lane 01 lock
  { t: 18.00, amp: 0.026, rot: 0.0018, fov: -0.35, decay: 16, freq: 46 }, // Router Lane 02 lock
  { t: 19.65, amp: 0.026, rot: 0.0018, fov: -0.35, decay: 16, freq: 46 }, // Router Lane 03 lock
  { t: 25.80, amp: 0.032, rot: 0.0020, fov: -0.40, decay: 16, freq: 48 }, // Doc confirm click
  { t: 27.85, amp: 0.048, rot: 0.0032, fov: -0.65, decay: 14, freq: 42 }, // 6-Bay READ-ONLY Shield lock
  { t: 32.92, amp: 0.075, rot: 0.0052, fov: -1.10, decay: 12, freq: 52 }, // Act 06 Crimson Laser Strike!
  { t: 40.90, amp: 0.045, rot: 0.0030, fov: -0.75, decay: 14, freq: 46 }, // Act 07 Light-Ruler mid-flip
  { t: 46.35, amp: 0.024, rot: 0.0015, fov: -0.28, decay: 18, freq: 50 }, // Blueprint Mod 1 snap
  { t: 47.10, amp: 0.024, rot: 0.0015, fov: -0.28, decay: 18, freq: 50 }, // Blueprint Mod 2 snap
  { t: 47.85, amp: 0.024, rot: 0.0015, fov: -0.28, decay: 18, freq: 50 }, // Blueprint Mod 3 snap
  { t: 48.65, amp: 0.028, rot: 0.0018, fov: -0.32, decay: 18, freq: 50 }, // Blueprint Mod 4 snap
  { t: 51.35, amp: 0.092, rot: 0.0065, fov: -1.35, decay: 11, freq: 54 }, // Act 08 Probe hits HALT Shield!
  { t: 55.35, amp: 0.038, rot: 0.0024, fov: -0.45, decay: 15, freq: 44 }, // Act 09 Bay 01 flush click
  { t: 55.90, amp: 0.052, rot: 0.0035, fov: -0.80, decay: 13, freq: 46 }, // Act 09 STATIC-PASS lock!
];

export function evalBeatImpact(t, mScale = 1) {
  if (mScale === 0) return { dx: 0, dy: 0, rotZ: 0, dFov: 0 };
  let dx = 0;
  let dy = 0;
  let rotZ = 0;
  let dFov = 0;
  for (let i = 0; i < BEAT_IMPACTS.length; i++) {
    const b = BEAT_IMPACTS[i];
    const dt = t - b.t;
    if (dt >= 0 && dt < 0.45) {
      const env = Math.exp(-b.decay * dt);
      const waveX = Math.sin(dt * b.freq);
      const waveY = Math.cos(dt * b.freq * 1.27);
      dx += b.amp * env * waveX * (i % 2 === 0 ? 1 : -1);
      dy += b.amp * 0.78 * env * waveY;
      rotZ += b.rot * env * waveX;
      dFov += b.fov * Math.exp(-b.decay * 0.85 * dt) * Math.sin(Math.min(1, dt * 18) * Math.PI * 0.5);
    }
  }
  return { dx, dy, rotZ, dFov };
}

function create3DCursorMesh() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(0, -0.56);
  shape.lineTo(0.15, -0.42);
  shape.lineTo(0.27, -0.65);
  shape.lineTo(0.36, -0.60);
  shape.lineTo(0.24, -0.37);
  shape.lineTo(0.42, -0.37);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x334455,
    roughness: 0.25,
    metalness: 0.15,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.z = 0.12;
  return mesh;
}

export async function createWorld(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x040507);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.74;

  const camera = new THREE.PerspectiveCamera(28, window.innerWidth / window.innerHeight, 0.15, 120);
  camera.position.set(0, 0.22, 14.8);

  const keyLight = new THREE.DirectionalLight(0xffffff, 1.45);
  keyLight.position.set(7, 11, 10);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x00e5a8, 0.72);
  rimLight.position.set(-9, 5, -6);
  scene.add(rimLight);

  // ===========================================================================
  // CONTINUOUS HERO MOTIF: The Guiding Memory Orb + 16-Sprite Luminous Comet Tail
  // ===========================================================================
  const haloTex = createGlowOrbTexture();
  const orbGroup = new THREE.Group();

  const orbCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.135, 24, 24),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      depthTest: false,
      depthWrite: false,
    })
  );
  orbCore.renderOrder = 35;

  const haloSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: haloTex,
      color: 0x00e5a8,
      transparent: true,
      opacity: 0.94,
      blending: THREE.AdditiveBlending,
      depthTest: false,
      depthWrite: false,
    })
  );
  haloSprite.scale.set(1.85, 1.85, 1);
  haloSprite.renderOrder = 34;

  const outerBloom = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: haloTex,
      color: 0x00e5a8,
      transparent: true,
      opacity: 0.26,
      blending: THREE.AdditiveBlending,
      depthTest: false,
      depthWrite: false,
    })
  );
  outerBloom.scale.set(4.1, 4.1, 1);
  outerBloom.renderOrder = 33;

  const orbLight = new THREE.PointLight(0x00e5a8, 2.9, 11, 1.6);
  orbGroup.add(outerBloom, haloSprite, orbCore, orbLight);
  scene.add(orbGroup);

  const TRAIL_COUNT = 16;
  const trailGroup = new THREE.Group();
  const trailSprites = Array.from({ length: TRAIL_COUNT }, (_, i) => {
    const frac = 1 - (i + 1) / (TRAIL_COUNT + 1);
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: haloTex,
        color: 0x00e5a8,
        transparent: true,
        opacity: 0.36 * Math.pow(frac, 1.55),
        blending: THREE.AdditiveBlending,
        depthTest: false,
        depthWrite: false,
      })
    );
    sp.userData = { baseScale: 1.05 * Math.pow(frac, 0.85), baseOpacity: 0.36 * Math.pow(frac, 1.55) };
    sp.renderOrder = 32;
    trailGroup.add(sp);
    return sp;
  });
  scene.add(trailGroup);

  const [imgBj, imgMy, imgAkCamp, imgCd, imgXm, imgBali, imgLego, imgDino] = await Promise.all([
    loadImage('/assets/photos/bj91_hero.jpg'),
    loadImage('/assets/photos/my_hero_stairs.jpg'),
    loadImage('/assets/photos/ak_hero_camp.jpg'),
    loadImage('/assets/photos/cd_01.jpg'),
    loadImage('/assets/photos/xm_01.jpg'),
    loadImage('/assets/photos/bali_01.jpg'),
    loadImage('/assets/photos/lego_02.jpg'),
    loadImage('/assets/photos/dino_01.jpg'),
  ]);

  function makePolaroid(img, caption) {
    const c = document.createElement('canvas');
    c.width = 420;
    c.height = 490;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#f5f6f8';
    ctx.beginPath();
    ctx.roundRect(6, 6, 408, 478, 24);
    ctx.fill();
    if (img) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(26, 26, 368, 356, 14);
      ctx.clip();
      const ia = img.width / img.height;
      const dw = 356 * ia;
      ctx.drawImage(img, 26 - (dw - 368) * 0.5, 26, dw, 356);
      ctx.restore();
    }
    ctx.fillStyle = '#1b2028';
    ctx.font = '700 24px "PingFang SC", sans-serif';
    ctx.fillText(caption, 32, 436);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;

    const grp = new THREE.Group();
    const body = new THREE.Mesh(
      new RoundedBoxGeometry(1.22, 1.44, 0.04, 3, 0.04),
      new THREE.MeshStandardMaterial({ color: 0xdfe4ec, roughness: 0.4, metalness: 0.1 })
    );
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(1.18, 1.39),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true })
    );
    face.position.z = 0.024;
    grp.add(body, face);
    return grp;
  }

  // ===========================================================================
  // ACTS 01 & 02 (0.0s – 9.2s), ACT 05, ACT 09: 3D Ugreen 6-Bay AI NAS + Sheets
  // ===========================================================================
  const nasStage = new THREE.Group();
  const nas = createUgreenNasModel();
  nasStage.add(nas.root);

  const finalePulseRing = new THREE.Mesh(
    new THREE.RingGeometry(0.45, 0.56, 48),
    new THREE.MeshBasicMaterial({
      color: 0x00e5a8,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  nasStage.add(finalePulseRing);

  const polaroidSpecs = [
    { img: imgBj, label: '北京 · 故宫', target: [-2.68, 1.55, 2.32], rotZ: 0.15 },
    { img: imgCd, label: '成都 · 熊猫', target: [-1.48, 2.04, 2.45], rotZ: 0.07 },
    { img: imgMy, label: '北京 · 慕田峪', target: [-0.22, 2.26, 2.55], rotZ: 0.0 },
    { img: imgXm, label: '厦门 · 鼓浪屿', target: [1.04, 2.06, 2.45], rotZ: -0.07 },
    { img: imgAkCamp, label: '阿拉斯加 · 露营', target: [2.22, 1.58, 2.32], rotZ: -0.14 },
  ];
  const polaroids = polaroidSpecs.map((sp) => {
    const p = makePolaroid(sp.img, sp.label);
    p.userData = sp;
    nasStage.add(p);
    return p;
  });

  const layerDefs = [
    { index: 1, en: 'ARCHIVE', zh: '相册原图', kind: 'photos', accent: '#00e5a8' },
    { index: 2, en: 'REVIEW', zh: '旅行复盘', kind: 'review', accent: '#f5a623' },
    { index: 3, en: 'TRIGGER', zh: '触发门禁', kind: 'gate', accent: '#00e5a8' },
    { index: 4, en: 'DELEGATE', zh: '只读委托', kind: 'agents', accent: '#f5a623' },
    { index: 5, en: 'ITINERARY', zh: '专属方案', kind: 'plan', accent: '#00e5a8' },
  ];
  const glassLayers = layerDefs.map((def, i) => {
    const tex = createExplodedLayerTexture(def);
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.18, 3.10), mat);
    mesh.renderOrder = 15 - i;
    nasStage.add(mesh);
    return { mesh, mat, idx: i };
  });
  scene.add(nasStage);

  // ===========================================================================
  // ACT 04 (13.8s – 21.0s): 3-Tier 3D Precision Optical Router Matrix
  // ===========================================================================
  const routerStage = new THREE.Group();

  const spineMat = new THREE.MeshStandardMaterial({
    color: 0x263241,
    metalness: 0.78,
    roughness: 0.25,
  });
  const spineRod = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 2.75, 16), spineMat);
  spineRod.position.set(-2.38, 0, -0.02);
  routerStage.add(spineRod);

  const laneSpecs = [
    {
      y: 1.08,
      code: 'ROUTE 01 · TRIGGER',
      inputQuote: '“五一去哪？看慕田峪相册”',
      gateTag: '触发比选',
      outcomeTitle: '★ 生成主推 + 备选方案',
      outcomeSub: '千岛湖游船索道 / 苏州平地园林',
      accent: '#00e5a8',
      hex: 0x00e5a8,
      kind: 'go',
    },
    {
      y: 0.0,
      code: 'ROUTE 02 · CONFIRM',
      inputQuote: '“已定去南京玩三天”',
      gateTag: '先问确认',
      outcomeTitle: '? 先问是否做目的地对比',
      outcomeSub: '尊重已定计划 · 绝不强推新地点',
      accent: '#f5a623',
      hex: 0xf5a623,
      kind: 'ask',
    },
    {
      y: -1.08,
      code: 'ROUTE 03 · BYPASS',
      inputQuote: '“帮我找去年海边的照片”',
      gateTag: '旁路让行',
      outcomeTitle: '↷ 交还基础助手直接处理',
      outcomeSub: '纯搜图查天气 · 绝不越俎代庖',
      accent: '#8ca4be',
      hex: 0x8ca4be,
      kind: 'skip',
    },
  ];

  const routerLanes = laneSpecs.map((spec) => {
    const coupler = new THREE.Mesh(
      new THREE.TorusGeometry(0.085, 0.022, 12, 24),
      new THREE.MeshBasicMaterial({ color: spec.hex })
    );
    coupler.position.set(-2.38, spec.y, 0.02);
    const bridgePin = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.028, 0.028),
      new THREE.MeshBasicMaterial({ color: spec.hex, transparent: true, opacity: 0.65 })
    );
    bridgePin.position.set(-2.26, spec.y, 0.02);
    routerStage.add(coupler, bridgePin);

    const laneGrp = new THREE.Group();
    laneGrp.position.set(0, spec.y, 0);

    const chassis = new THREE.Mesh(
      new RoundedBoxGeometry(4.36, 0.88, 0.075, 4, 0.05),
      new THREE.MeshStandardMaterial({
        color: 0x121a24,
        metalness: 0.65,
        roughness: 0.28,
      })
    );

    const texIdle = createRouterLaneTexture({ ...spec, state: 'idle' });
    const texActive = createRouterLaneTexture({ ...spec, state: 'active' });
    const texDone = createRouterLaneTexture({ ...spec, state: 'done' });

    const faceMat = new THREE.MeshBasicMaterial({ map: texIdle, transparent: true });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(4.30, 0.84), faceMat);
    face.position.z = 0.042;

    const beaconGrp = new THREE.Group();
    beaconGrp.position.set(2.36, 0, 0.04);
    const beaconMat = new THREE.MeshStandardMaterial({
      color: spec.hex,
      emissive: spec.hex,
      emissiveIntensity: 0.15,
      roughness: 0.22,
      metalness: 0.45,
    });
    if (spec.kind === 'go') {
      const pMain = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.42, 0.11, 2, 0.02), beaconMat);
      pMain.position.set(-0.06, 0.04, 0);
      const pSub = new THREE.Mesh(new RoundedBoxGeometry(0.09, 0.28, 0.09, 2, 0.02), beaconMat);
      pSub.position.set(0.08, -0.03, 0);
      beaconGrp.add(pMain, pSub);
    } else if (spec.kind === 'ask') {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.035, 14, 28), beaconMat);
      beaconGrp.add(ring);
    } else {
      const barA = new THREE.Mesh(new RoundedBoxGeometry(0.20, 0.045, 0.045, 2, 0.01), beaconMat);
      barA.position.set(0, 0.06, 0);
      barA.rotation.z = -0.52;
      const barB = new THREE.Mesh(new RoundedBoxGeometry(0.20, 0.045, 0.045, 2, 0.01), beaconMat);
      barB.position.set(0, -0.06, 0);
      barB.rotation.z = 0.52;
      beaconGrp.add(barA, barB);
    }

    laneGrp.add(chassis, face, beaconGrp);
    routerStage.add(laneGrp);
    return {
      spec,
      laneGrp,
      faceMat,
      texIdle,
      texActive,
      texDone,
      beaconMat,
      coupler,
    };
  });
  scene.add(routerStage);

  // ===========================================================================
  // ACT 05 (21.0s – 30.0s): 3D NAS X-Ray Workbench (photo-agent / file-agent / document-agent)
  // ===========================================================================
  const workbenchStage = new THREE.Group();

  const photoGridGroup = new THREE.Group();
  photoGridGroup.position.set(-2.15, 0.80, 0.18);
  photoGridGroup.rotation.set(0.10, 0.13, 0);
  photoGridGroup.scale.setScalar(0.82);

  const eightImgs = [
    [imgBj, '06-24', true],
    [imgMy, '11-24', true],
    [imgAkCamp, '无EXIF', false],
    [imgCd, '07-04', false],
    [imgXm, '02-26', false],
    [imgBali, '无EXIF', false],
    [imgLego, '无EXIF', false],
    [imgDino, '无EXIF', false],
  ];
  const miniTiles = eightImgs.map(([im, tag, isSample], idx) => {
    const col = idx % 4;
    const row = Math.floor(idx / 4);
    const texIdle = createMiniPhotoTileTexture(im, tag, false);
    const texSampled = isSample ? createMiniPhotoTileTexture(im, tag, true) : texIdle;
    const mat = new THREE.MeshBasicMaterial({ map: texIdle, transparent: true });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.86), mat);
    const bx = (col - 1.5) * 1.16;
    const by = (0.5 - row) * 0.96;
    mesh.position.set(bx, by, 0);
    photoGridGroup.add(mesh);
    return { mesh, mat, texIdle, texSampled, isSample, bx, by };
  });

  const exifScanBar = new THREE.Mesh(
    new THREE.PlaneGeometry(0.06, 2.02),
    new THREE.MeshBasicMaterial({ color: 0x00e5a8, transparent: true, opacity: 0 })
  );
  exifScanBar.position.z = 0.08;
  photoGridGroup.add(exifScanBar);
  workbenchStage.add(photoGridGroup);

  const docPickGroup = new THREE.Group();
  docPickGroup.position.set(-2.15, 0.84, 0.26);
  docPickGroup.scale.setScalar(0.84);

  const docLeftMat = new THREE.MeshBasicMaterial({
    map: createDocFolioTexture('旧行程草稿.md', 'CANDIDATE 01', false),
    transparent: true,
  });
  const docLeft = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 1.76), docLeftMat);
  docLeft.position.set(-0.92, 0, 0);
  docLeft.rotation.y = 0.12;

  const docRightIdle = createDocFolioTexture('行程与复盘.md', 'CANDIDATE 02', false);
  const docRightPicked = createDocFolioTexture('行程与复盘.md', 'CANDIDATE 02', true);
  const docRightMat = new THREE.MeshBasicMaterial({ map: docRightIdle, transparent: true });
  const docRight = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 1.76), docRightMat);
  docRight.position.set(0.92, 0, 0.08);
  docRight.rotation.y = -0.10;

  const cursorAct5 = create3DCursorMesh();
  cursorAct5.scale.setScalar(0.54);
  const clickRipple5 = new THREE.Mesh(
    new THREE.RingGeometry(0.12, 0.18, 32),
    new THREE.MeshBasicMaterial({ color: 0xf5a623, transparent: true, opacity: 0, side: THREE.DoubleSide })
  );
  docPickGroup.add(docLeft, docRight, cursorAct5, clickRipple5);
  workbenchStage.add(docPickGroup);

  const shieldMat = new THREE.MeshBasicMaterial({
    map: createReadOnlyShieldTexture(),
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const readOnlyShield = new THREE.Mesh(new THREE.PlaneGeometry(2.06, 1.26), shieldMat);
  readOnlyShield.position.set(-2.66, -1.06, 0.78);
  readOnlyShield.rotation.y = -0.15;
  readOnlyShield.renderOrder = 18;
  workbenchStage.add(readOnlyShield);
  scene.add(workbenchStage);

  // ===========================================================================
  // ACT 06 (30.0s – 37.0s): 20-Year Date Conflict Forensic Stage + Exact Laser
  // ===========================================================================
  const forensicStage = new THREE.Group();

  function makeThickInspectionCard(tex, pos, rotY, rotZ) {
    const grp = new THREE.Group();
    grp.position.set(pos[0], pos[1], pos[2]);
    grp.rotation.set(0, rotY, rotZ);
    grp.scale.setScalar(0.88);

    const slab = new THREE.Mesh(
      new RoundedBoxGeometry(2.62, 3.35, 0.08, 4, 0.08),
      new THREE.MeshStandardMaterial({ color: 0xd8dee6, roughness: 0.35, metalness: 0.12 })
    );
    const front = new THREE.Mesh(
      new THREE.PlaneGeometry(2.58, 3.30),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true })
    );
    front.position.z = 0.044;
    grp.add(slab, front);
    return grp;
  }

  const cardBjTex = createTactileCardTexture({
    theme: 'light',
    headerTag: '相册原图 · 北京三日',
    title: '景山俯瞰故宫屋顶群',
    photoImg: imgBj,
    lines: ['机型  Canon EOS 600D（数码）', '状态  已查看画面（缩小副本）'],
    stampText: 'EXIF · 2011-06-24',
    stampColor: '#ff4d5a',
  });

  const cardDocTex = createTactileCardTexture({
    theme: 'light',
    headerTag: '旅行复盘 · 行程与复盘.md',
    title: '北京景山与故宫三日记录',
    photoImg: null,
    lines: [
      '第 1 天  上午爬景山看故宫全景',
      '第 3 天  走故宫中轴线，出来腿都直了',
      '痛点     广场没阴凉没座位，台阶太多',
      '下次     有树有水、走累随时能坐下',
    ],
    stampText: '文档日期 · 1991-06-30',
    stampColor: '#e08e0b',
  });

  const forensicLeft = makeThickInspectionCard(cardBjTex, [-3.62, 0.05, 0], 0.11, 0.015);
  const forensicRight = makeThickInspectionCard(cardDocTex, [-0.72, 0.02, -0.08], -0.09, -0.012);
  forensicStage.add(forensicLeft, forensicRight);

  const loupeRing = new THREE.Mesh(
    new THREE.RingGeometry(0.42, 0.48, 48),
    new THREE.MeshBasicMaterial({ color: 0x00e5a8, transparent: true, opacity: 0, side: THREE.DoubleSide })
  );
  forensicStage.add(loupeRing);

  const laserLine = new THREE.Mesh(
    new THREE.PlaneGeometry(0.048, 3.55),
    new THREE.MeshBasicMaterial({
      color: 0xff4d5a,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  laserLine.position.set(-2.17, 0.04, 0.38);
  laserLine.renderOrder = 25;
  forensicStage.add(laserLine);
  scene.add(forensicStage);

  // ===========================================================================
  // ACT 07 (37.0s – 44.8s): Controlled Variable A/B Flip + Fast Light Ruler
  // ===========================================================================
  const abStage = new THREE.Group();

  function makeDoubleSidedFlipCard(frontTex, backTex, xPos, tiltY) {
    const grp = new THREE.Group();
    grp.position.set(xPos, 0.02, 0);
    grp.userData = { baseTiltY: tiltY };

    const core = new THREE.Mesh(
      new RoundedBoxGeometry(2.74, 3.48, 0.09, 4, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x1b2430, roughness: 0.3, metalness: 0.55 })
    );
    const fMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2.69, 3.42),
      new THREE.MeshBasicMaterial({ map: frontTex, transparent: true })
    );
    fMesh.position.z = 0.048;

    const bMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2.69, 3.42),
      new THREE.MeshBasicMaterial({ map: backTex, transparent: true })
    );
    bMesh.rotation.y = Math.PI;
    bMesh.position.z = -0.048;

    grp.add(core, fMesh, bMesh);
    return grp;
  }

  const texInputA = createTactileCardTexture({
    theme: 'light',
    headerTag: 'A 轮相册 · 慕田峪长城',
    title: '上行石阶与城墙垛口',
    photoImg: imgMy,
    lines: ['“台阶又陡又长，我爸膝盖不行”', '“念叨了一路：下回得有缆车上下”'],
    stampText: '输入变量 A · 怕陡台阶',
    stampColor: '#00b884',
  });

  const texInputB = createTactileCardTexture({
    theme: 'light',
    headerTag: 'B 轮相册 · 阿拉斯加露营',
    title: '黄昏草滩帐篷与远山',
    photoImg: imgAkCamp,
    lines: ['“篝火和睡帐篷是孩子们最爱”', '“包死沉，下回营地最好车能直达”'],
    stampText: '输入变量 B · 爱露营划船',
    stampColor: '#e08e0b',
  });

  const texPlanA = createTactileCardTexture({
    theme: 'dark',
    headerTag: 'A 轮主推方案 · 逐日慢节奏',
    title: '千岛湖 · 住湖畔酒店',
    photoImg: null,
    lines: [
      'D1  自驾抵达入住 · 平坦湖岸短走',
      'D2  坐船游湖观景 + 可选索道上下',
      'D3  自然醒慢走 · 低负担返程',
      '',
      '核心逻辑：把看风景与爬台阶彻底拆开',
    ],
    stampText: '✔ 游船观景 + 索道上下',
    stampColor: '#00e5a8',
  });

  const texPlanB = createTactileCardTexture({
    theme: 'dark',
    headerTag: 'B 轮主推方案 · 逐日慢节奏',
    title: '桐庐溪畔营地 · 车到营位',
    photoImg: null,
    lines: [
      'D1  车直达帐篷旁免搬运 · 傍晚篝火',
      'D2  平水划船 · 老人坐岸边座椅看护',
      'D3  成人分担收营 · 配备小木屋退路',
      '',
      '核心逻辑：保留露营划船，免去负重徒步',
    ],
    stampText: '✔ 车停帐篷旁 + 平水划船',
    stampColor: '#f5a623',
  });

  const flipLeft = makeDoubleSidedFlipCard(texInputA, texInputB, -1.96, 0.13);
  const flipRight = makeDoubleSidedFlipCard(texPlanA, texPlanB, 1.96, -0.13);
  abStage.add(flipLeft, flipRight);

  const sweepBar = new THREE.Mesh(
    new THREE.PlaneGeometry(0.055, 4.55),
    new THREE.MeshBasicMaterial({ color: 0x00e5a8, transparent: true, opacity: 0, side: THREE.DoubleSide })
  );
  sweepBar.position.set(-5.5, 0.02, 1.15);
  abStage.add(sweepBar);
  scene.add(abStage);

  // ===========================================================================
  // ACT 08 (44.8s – 54.6s): Orb-Guided 4-Module Blueprint + Separated Breaker Halt
  // ===========================================================================
  const blueprintStage = new THREE.Group();
  const boardGroup = new THREE.Group();
  boardGroup.position.set(-2.15, -0.06, 0);
  boardGroup.rotation.set(-0.08, 0.14, 0);
  boardGroup.scale.setScalar(0.92);

  const baseBoard = new THREE.Mesh(
    new RoundedBoxGeometry(4.55, 3.45, 0.08, 4, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x0b121b, roughness: 0.4, metalness: 0.5 })
  );
  boardGroup.add(baseBoard);

  function makeModTile(w, h, tex, targetPos) {
    const grp = new THREE.Group();
    const slab = new THREE.Mesh(
      new RoundedBoxGeometry(w, h, 0.06, 3, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x162230, roughness: 0.3, metalness: 0.4 })
    );
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(w - 0.03, h - 0.03),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true })
    );
    face.position.z = 0.034;
    grp.add(slab, face);
    grp.userData = { targetPos };
    boardGroup.add(grp);
    return grp;
  }

  const bpBlocks = [
    makeModTile(4.2, 0.92, createBlueprintModuleTexture('header'), [0, 1.08, 0.08]),
    makeModTile(4.2, 1.08, createBlueprintModuleTexture('timeline'), [0, -0.02, 0.08]),
    makeModTile(2.04, 1.02, createBlueprintModuleTexture('evidence', imgMy), [-1.08, -1.14, 0.08]),
    makeModTile(2.04, 1.02, createBlueprintModuleTexture('verify'), [1.08, -1.14, 0.08]),
  ];
  blueprintStage.add(boardGroup);

  const haltGroup = new THREE.Group();
  haltGroup.position.set(-2.10, -0.02, 0.55);

  const probeRay = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.045, 0.045),
    new THREE.MeshBasicMaterial({ color: 0xff4d5a })
  );
  probeRay.position.set(-2.55, 0, 0);

  const breakerShield = new THREE.Mesh(
    new THREE.PlaneGeometry(1.78, 1.78),
    new THREE.MeshBasicMaterial({
      map: createBreakerShieldTexture(),
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  );
  breakerShield.position.set(-1.26, 0, 0.08);

  const lockedFolder1 = new THREE.Group();
  lockedFolder1.position.set(1.08, 0.54, -0.05);
  lockedFolder1.add(
    new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createPodLabelTexture('🔒', '私人家庭相册 · 未触碰', '#00e5a8'),
        transparent: true,
      })
    )
  );
  lockedFolder1.children[0].scale.set(2.10, 0.50, 1);

  const lockedFolder2 = new THREE.Group();
  lockedFolder2.position.set(1.08, -0.54, -0.05);
  lockedFolder2.add(
    new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createPodLabelTexture('🔒', '工作备份目录 · 未触碰', '#00e5a8'),
        transparent: true,
      })
    )
  );
  lockedFolder2.children[0].scale.set(2.10, 0.50, 1);

  haltGroup.add(probeRay, breakerShield, lockedFolder1, lockedFolder2);
  blueprintStage.add(haltGroup);
  scene.add(blueprintStage);

  const orbPos = new THREE.Vector3();
  const orbColor = new THREE.Color();
  const trailTmpPos = new THREE.Vector3();
  const trailTmpCol = new THREE.Color();

  // ===========================================================================
  // Deterministic Master Update(t) for silky t in [0, 58.0s]
  // ===========================================================================
  function update(t, reducedMotion = false) {
    const mScale = reducedMotion ? 0 : 1;

    const inAct12 = t < 9.2;
    const inAct3 = t >= 9.2 && t < 13.8;
    const inAct4 = t >= 13.8 && t < 21.0;
    const inAct5 = t >= 21.0 && t < 30.0;
    const inAct6 = t >= 30.0 && t < 37.0;
    const inAct7 = t >= 37.0 && t < 44.8;
    const inAct8 = t >= 44.8 && t < 54.6;
    const inAct9 = t >= 54.6;

    nasStage.visible = inAct12 || inAct5 || inAct9;
    finalePulseRing.visible = false;
    routerStage.visible = inAct4;
    workbenchStage.visible = inAct5;
    forensicStage.visible = inAct6;
    abStage.visible = inAct7;
    blueprintStage.visible = inAct8;

    // 1. Evaluate Unified C1 Guiding Orb + 16-Sprite Luminous Comet Tail
    const orbScale = evalGuidingOrb(t, orbPos, orbColor);
    orbGroup.position.copy(orbPos);
    orbGroup.scale.setScalar(orbScale);
    haloSprite.material.color.copy(orbColor);
    outerBloom.material.color.copy(orbColor);
    orbLight.color.copy(orbColor);

    const segMinT = t >= 9.20 ? 9.20 : 0.0;
    for (let k = 0; k < TRAIL_COUNT; k++) {
      const sp = trailSprites[k];
      if (mScale === 0) {
        sp.visible = false;
        continue;
      }
      const tau = Math.max(segMinT, t - (k + 1) * 0.020);
      const s = evalGuidingOrb(tau, trailTmpPos, trailTmpCol);
      const dist = orbPos.distanceTo(trailTmpPos);
      sp.visible = dist > 0.015;
      sp.position.copy(trailTmpPos);
      sp.material.color.copy(trailTmpCol);
      const sc = sp.userData.baseScale * s;
      sp.scale.set(sc, sc, 1);
      sp.material.opacity = sp.userData.baseOpacity * clamp01(dist * 3.5);
    }

    let camPos = new THREE.Vector3(0, 0.22, 14.8);
    let camLook = new THREE.Vector3(0, 0.1, 0);
    let baseFov = 28.0;

    // -------------------------------------------------------------------------
    // ACTS 01 & 02 (0.0s – 9.2s): Dynamic Push/Pull + C∞ Silky 5-Sheet Wave + Portal
    // -------------------------------------------------------------------------
    if (inAct12) {
      nas.setScreenMode('ready');
      const enterNas = easeOutExpo(smoothstep(0.0, 0.85, t));
      const toExplode = easeInOutCubic(smoothstep(4.5, 5.25, t));
      const zoomThrough = easeInCubic(smoothstep(7.95, 9.20, t));

      const baseRotY = -0.22 + Math.sin(t * 0.7) * 0.028 * mScale;
      nas.root.position.set(
        THREE.MathUtils.lerp(0.05, 4.68, toExplode),
        THREE.MathUtils.lerp(-0.92, 0.08, toExplode),
        THREE.MathUtils.lerp(0.0, -2.45, toExplode) - (1 - enterNas) * 1.9
      );
      nas.root.rotation.set(
        THREE.MathUtils.lerp(0.09, 0.05, toExplode),
        THREE.MathUtils.lerp(baseRotY, -0.58, toExplode),
        0
      );
      nas.root.scale.setScalar(THREE.MathUtils.lerp(0.82, 0.64, toExplode) * (1 - zoomThrough * 0.55));

      const bayOpen = easeOutExpo(smoothstep(0.90, 1.32, t)) * (1 - smoothstep(4.05, 4.60, t));
      nas.setBay01Open(bayOpen);

      polaroids.forEach((p, idx) => {
        const pOut = easeOutExpo(smoothstep(1.22 + idx * 0.10, 1.72 + idx * 0.10, t));
        const pIn = 1 - easeInOutCubic(smoothstep(3.90, 4.48, t));
        const vis = pOut * pIn;
        p.visible = vis > 0.01;
        const origin = [-1.75, -0.2, 1.9];
        const dst = p.userData.target;
        const floatY = Math.sin(t * 1.7 + idx) * 0.04 * mScale;
        p.position.set(
          THREE.MathUtils.lerp(origin[0], dst[0], vis),
          THREE.MathUtils.lerp(origin[1], dst[1] + floatY, vis),
          THREE.MathUtils.lerp(origin[2], dst[2], vis)
        );
        p.scale.setScalar(0.25 + 0.75 * vis);
        p.rotation.z = p.userData.rotZ * vis;
        p.rotation.y = 0.12 * vis;
      });

      const activeFloat = THREE.MathUtils.lerp(-0.25, 4.15, smoothstep(4.90, 7.45, t));
      const waveWeight = smoothstep(4.85, 5.15, t) * (1 - smoothstep(7.75, 8.20, t));

      glassLayers.forEach(({ mesh, mat, idx }) => {
        const deal = easeOutCubic(smoothstep(4.55 + idx * 0.07, 5.15 + idx * 0.07, t));
        mesh.visible = deal > 0.01;

        const diff = idx - activeFloat;
        const gauss = Math.exp(-(diff * diff) / 0.34);
        const activeBoost = THREE.MathUtils.lerp(0.45, gauss, smoothstep(4.85, 5.15, t));

        const sig = diff / Math.sqrt(0.42 + diff * diff);
        const spreadX = sig * (diff < 0 ? 0.46 : 0.30) * waveWeight;
        const spreadZ = -sig * (diff < 0 ? 0.36 : 0.22) * waveWeight;

        const baseX = -2.85 + idx * 0.88 + spreadX;
        const baseY = 0.28 + activeBoost * 0.25;
        const baseZ = 1.85 - idx * 0.75 + spreadZ;

        const startPos = [3.6, 0.15, -1.7];
        const isPortalSheet = idx === 4;
        const portalPrep = isPortalSheet ? easeInOutCubic(smoothstep(7.65, 8.55, t)) : 0;

        mesh.position.set(
          THREE.MathUtils.lerp(THREE.MathUtils.lerp(startPos[0], baseX, deal), 0, portalPrep),
          THREE.MathUtils.lerp(THREE.MathUtils.lerp(startPos[1], baseY, deal), 0.2, portalPrep),
          THREE.MathUtils.lerp(THREE.MathUtils.lerp(startPos[2], baseZ, deal), 1.8, portalPrep)
        );

        const targetRotY = THREE.MathUtils.lerp(-0.52, -0.17, activeBoost);
        mesh.rotation.y = THREE.MathUtils.lerp(targetRotY, 0, portalPrep);

        const otherPortalFade = !isPortalSheet
          ? 1 - smoothstep(7.75, 8.35, t)
          : 1 - smoothstep(8.88, 9.20, t);
        mat.opacity = deal * otherPortalFade * (0.15 + 0.83 * (isPortalSheet && t > 7.25 ? Math.max(activeBoost, 0.94) : activeBoost));
      });

      if (t < 4.5) {
        const pullOut = easeInOutCubic(smoothstep(0.8, 2.8, t));
        camPos.set(
          orbPos.x * 0.06 * mScale,
          THREE.MathUtils.lerp(0.05, 0.28, pullOut),
          THREE.MathUtils.lerp(13.3, 14.85, pullOut)
        );
        camLook.set(orbPos.x * 0.08 * mScale, THREE.MathUtils.lerp(-0.15, 0.22, pullOut), 0);
      } else {
        const trackU = smoothstep(4.85, 7.55, t);
        const trackX = THREE.MathUtils.lerp(-0.95, 0.62, trackU) * toExplode;
        camPos.set(
          THREE.MathUtils.lerp(trackX, 0, zoomThrough),
          THREE.MathUtils.lerp(0.26, 0.20, zoomThrough),
          THREE.MathUtils.lerp(14.55, 0.35, zoomThrough)
        );
        camLook.set(
          THREE.MathUtils.lerp(trackX * 0.82, 0, zoomThrough),
          0.20,
          THREE.MathUtils.lerp(0, -1.5, zoomThrough)
        );
        baseFov = THREE.MathUtils.lerp(28.0, 35.0, zoomThrough);
      }
    } else {
      polaroids.forEach((p) => {
        p.visible = false;
      });
      glassLayers.forEach(({ mesh }) => {
        mesh.visible = false;
      });
    }

    // -------------------------------------------------------------------------
    // ACT 03 (9.2s – 13.8s): Clean Brand Slam (no green line!) + Orb sweeps Trip Planner
    // -------------------------------------------------------------------------
    if (inAct3) {
      const punch = easeOutExpo(smoothstep(9.20, 9.90, t));
      const driftIn = smoothstep(10.0, 13.7, t);
      camPos.set(
        orbPos.x * 0.05 * mScale,
        0.20 + orbPos.y * 0.03 * mScale,
        THREE.MathUtils.lerp(10.8, 14.85, punch) - driftIn * 0.55
      );
      camLook.set(orbPos.x * 0.08 * mScale, 0.12, 0);
      baseFov = THREE.MathUtils.lerp(33.0, 28.0, punch);
    }

    // -------------------------------------------------------------------------
    // ACT 04 (13.8s – 21.0s): 3-Tier Router + Dynamic Zoom-In/Track/Pull-Back
    // -------------------------------------------------------------------------
    if (inAct4) {
      const glideIn = easeOutExpo(smoothstep(13.8, 14.6, t));
      const dolly = easeOutExpo(smoothstep(14.85, 15.45, t));
      const overviewPull = easeInOutCubic(smoothstep(19.9, 20.7, t));
      const exit4 = smoothstep(20.55, 21.0, t);

      routerStage.position.set(
        THREE.MathUtils.lerp(1.75, -2.18, dolly) + (1 - glideIn) * 2.0,
        -0.04 - exit4 * 0.65,
        THREE.MathUtils.lerp(-1.6, 0.0, dolly)
      );
      routerStage.rotation.set(0.02, THREE.MathUtils.lerp(-0.18, 0.13, dolly), 0);
      routerStage.scale.setScalar(THREE.MathUtils.lerp(0.86, 1.0, dolly));

      camPos.set(
        0,
        0.22 + (dolly * (1 - overviewPull) * orbPos.y * 0.06) * mScale,
        THREE.MathUtils.lerp(15.45, 14.15, dolly) + overviewPull * 0.35
      );
      camLook.set(
        (dolly * (1 - overviewPull) * -0.18) * mScale,
        0.10 + (dolly * (1 - overviewPull) * orbPos.y * 0.08) * mScale,
        0
      );

      const laneTriggers = [15.50, 17.15, 18.80];
      routerLanes.forEach((lane, idx) => {
        const pStart = laneTriggers[idx];
        const nextStart = idx < 2 ? laneTriggers[idx + 1] : 20.10;

        const isActive = t >= pStart && t < nextStart;
        const isDone = t >= nextStart;
        lane.faceMat.map = isActive ? lane.texActive : isDone ? lane.texDone : lane.texIdle;

        const stepPop = isActive
          ? easeOutExpo(smoothstep(pStart, pStart + 0.30, t))
          : isDone
            ? 0.38
            : 0;
        lane.laneGrp.position.z = stepPop * 0.22;
        lane.laneGrp.scale.setScalar(1 + (isActive ? 0.024 * stepPop : 0));
        lane.beaconMat.emissiveIntensity = isActive ? 0.88 : isDone ? 0.45 : 0.12;
        lane.coupler.scale.setScalar(isActive ? 1.24 : 1.0);
      });
    }

    // -------------------------------------------------------------------------
    // ACT 05 (21.0s – 30.0s): Uliya Multi-Agent Workbench + Focus Zooms
    // -------------------------------------------------------------------------
    if (inAct5) {
      nas.setScreenMode('ready');
      nas.setBay01Open(0);

      const glideIn = easeOutExpo(smoothstep(21.0, 21.75, t));
      const dolly = easeOutExpo(smoothstep(22.05, 22.65, t));
      const clickZoom = Math.sin(smoothstep(25.1, 27.0, t) * Math.PI) * 0.38 * mScale;
      const exit5 = smoothstep(29.55, 30.0, t);

      const stageShiftX = THREE.MathUtils.lerp(3.15, 0.0, dolly);
      nas.root.position.set(-2.15 + stageShiftX, -1.18 - (1 - glideIn) * 0.9 - exit5 * 0.7, -0.35);
      nas.root.rotation.set(0.09, -0.15 + Math.sin(t * 0.55) * 0.022 * mScale, 0);
      nas.root.scale.setScalar(0.49 * glideIn * (1 - exit5 * 0.22));
      workbenchStage.position.x = stageShiftX;

      camPos.set(
        0,
        0.22 + orbPos.y * 0.03 * mScale,
        THREE.MathUtils.lerp(15.5, 14.3, dolly) - clickZoom
      );
      camLook.set(orbPos.x * 0.04 * mScale, 0.10 + orbPos.y * 0.04 * mScale, 0);

      const showGrid = smoothstep(22.10, 22.45, t) * (1 - smoothstep(24.55, 24.90, t));
      photoGridGroup.visible = showGrid > 0.01;
      if (photoGridGroup.visible) {
        const scanU = clamp01((t - 22.40) / 0.85);
        exifScanBar.visible = t >= 22.38 && t <= 23.28;
        exifScanBar.position.x = THREE.MathUtils.lerp(-2.35, 2.35, scanU);
        exifScanBar.material.opacity = Math.sin(scanU * Math.PI) * 0.92;

        const lift = easeOutExpo(smoothstep(23.22, 23.68, t));
        miniTiles.forEach((tile) => {
          tile.mat.map = tile.isSample && t >= 23.25 ? tile.texSampled : tile.texIdle;
          tile.mat.opacity = showGrid * (tile.isSample ? 1.0 : 1.0 - lift * 0.74);
          const s = tile.isSample ? 1 + lift * 0.22 : 1 - lift * 0.08;
          tile.mesh.scale.setScalar(s);
          tile.mesh.position.set(
            tile.bx + (tile.isSample ? (tile.bx < 0 ? 0.18 : 0.30) * lift : 0),
            tile.by + (tile.isSample ? 0.06 * lift : 0),
            tile.isSample ? 0.42 * lift : 0
          );
        });
      }

      const showDocs = smoothstep(24.75, 25.15, t) * (1 - exit5);
      docPickGroup.visible = showDocs > 0.01;
      if (docPickGroup.visible) {
        const picked = t >= 25.80;
        const pickAnim = easeOutExpo(smoothstep(25.80, 26.28, t));
        const centerForDocAgent = easeInOutCubic(smoothstep(27.35, 27.85, t));

        docRightMat.map = picked ? docRightPicked : docRightIdle;
        docRightMat.opacity = showDocs;
        docRight.scale.setScalar(1 + pickAnim * 0.08 - centerForDocAgent * 0.04);
        docRight.position.set(
          THREE.MathUtils.lerp(0.92, 0.0, centerForDocAgent),
          0,
          0.08 + pickAnim * 0.22
        );
        docRight.rotation.y = THREE.MathUtils.lerp(-0.10, 0.04, centerForDocAgent);

        docLeftMat.opacity = showDocs * (1 - pickAnim * 0.65) * (1 - centerForDocAgent);
        docLeft.visible = docLeftMat.opacity > 0.02;
        docLeft.scale.setScalar(1 - pickAnim * 0.12);

        cursorAct5.visible = t < 27.35;
        const curU = easeOutExpo(smoothstep(25.20, 25.80, t));
        cursorAct5.position.set(
          THREE.MathUtils.lerp(1.85, 1.34, curU),
          THREE.MathUtils.lerp(-1.15, -0.62, curU),
          0.38 - (t >= 25.77 && t <= 25.96 ? 0.08 : 0)
        );
        const rip5 = clamp01((t - 25.80) / 0.55);
        clickRipple5.visible = rip5 > 0 && rip5 < 1;
        clickRipple5.position.set(1.32, -0.62, 0.34);
        clickRipple5.scale.setScalar(1 + rip5 * 2.2);
        clickRipple5.material.opacity = (1 - rip5) * 0.9;
      }

      const shieldVis = easeOutExpo(smoothstep(27.55, 28.00, t)) * (1 - exit5);
      readOnlyShield.visible = shieldVis > 0.01;
      shieldMat.opacity = shieldVis * 0.95;
      readOnlyShield.scale.setScalar(0.86 + 0.14 * shieldVis);
    }

    // -------------------------------------------------------------------------
    // ACT 06 (30.0s – 37.0s): Close-Up Loupe Zoom -> Snap Pull-Back + Exact Red Laser!
    // -------------------------------------------------------------------------
    if (inAct6) {
      const glideIn = easeOutExpo(smoothstep(30.0, 30.75, t));
      const dolly = easeOutExpo(smoothstep(30.95, 31.50, t));
      const exit6 = smoothstep(36.55, 37.0, t);

      const shiftX = THREE.MathUtils.lerp(2.85, 0.0, dolly);
      forensicStage.position.x = shiftX;

      const inspectZoom = smoothstep(31.2, 31.6, t) * (1 - easeOutExpo(smoothstep(32.88, 33.15, t)));
      camPos.set(
        0,
        0.20 - inspectZoom * 0.12 * mScale,
        THREE.MathUtils.lerp(15.4, 14.4, dolly) - inspectZoom * 0.48 * mScale
      );
      camLook.set(inspectZoom * -0.25 * mScale, 0.10 - inspectZoom * 0.14 * mScale, 0);

      const splitPush = easeOutExpo(smoothstep(32.92, 33.35, t));
      forensicLeft.position.set(-3.62 - splitPush * 0.24, 0.05 - (1 - glideIn) * 0.9 - exit6 * 0.75, 0);
      forensicRight.position.set(-0.72 + splitPush * 0.24, 0.02 - (1 - glideIn) * 0.9 - exit6 * 0.75, -0.08);

      const loupeVis = smoothstep(31.35, 31.65, t) * (1 - smoothstep(32.60, 32.88, t));
      loupeRing.visible = loupeVis > 0.01;
      loupeRing.material.opacity = loupeVis * 0.92;
      loupeRing.position.set(orbPos.x - shiftX, orbPos.y, 0.45);

      const laserDraw = easeOutCubic(smoothstep(32.92, 33.45, t));
      const laserFadeOut = 1 - smoothstep(36.05, 36.35, t);
      laserLine.visible = t >= 32.92 && laserFadeOut > 0.01;
      laserLine.scale.y = Math.max(0.02, laserDraw);
      laserLine.position.set(-2.17, THREE.MathUtils.lerp(1.72, 0.04, laserDraw), 0.38);
      laserLine.material.opacity = smoothstep(32.92, 33.04, t) * laserFadeOut * 0.96;
    }

    // -------------------------------------------------------------------------
    // ACT 07 (37.0s – 44.8s): Controlled Variable A/B + Synchronized Light Ruler!
    // -------------------------------------------------------------------------
    if (inAct7) {
      const glideIn = easeOutExpo(smoothstep(37.0, 37.75, t));
      const dolly = easeOutExpo(smoothstep(38.00, 38.55, t));
      const sweepZoom = Math.sin(smoothstep(40.30, 41.50, t) * Math.PI) * 0.42 * mScale;
      const exit7 = smoothstep(44.35, 44.8, t);

      abStage.position.x = THREE.MathUtils.lerp(2.45, 0.0, dolly);
      camPos.set(
        orbPos.x * 0.03 * mScale,
        0.16,
        THREE.MathUtils.lerp(15.5, 14.5, dolly) - sweepZoom
      );
      camLook.set(orbPos.x * 0.05 * mScale, 0.08, 0);

      flipLeft.scale.setScalar((0.86 + 0.14 * glideIn) * (1 - exit7 * 0.2));
      flipRight.scale.setScalar((0.86 + 0.14 * glideIn) * (1 - exit7 * 0.2));
      flipLeft.position.y = 0.02 - (1 - glideIn) * 0.85 + Math.sin(t * 1.2) * 0.025 * mScale;
      flipRight.position.y = 0.02 - (1 - glideIn) * 0.85 + Math.cos(t * 1.2) * 0.025 * mScale;

      const sweepActive = t >= 40.32 && t <= 41.48;
      sweepBar.visible = sweepActive;
      if (sweepActive) {
        const sweepU = clamp01((t - 40.35) / 1.10);
        sweepBar.position.x = orbPos.x - abStage.position.x;
        sweepBar.material.opacity = Math.sin(sweepU * Math.PI) * 0.96;
        sweepBar.material.color.copy(orbColor);
      }

      const flipL = easeInOutCubic(smoothstep(40.45, 40.95, t));
      const flipR = easeInOutCubic(smoothstep(40.85, 41.35, t));
      flipLeft.rotation.y = flipLeft.userData.baseTiltY + flipL * Math.PI;
      flipRight.rotation.y = flipRight.userData.baseTiltY + flipR * Math.PI;
    }

    // -------------------------------------------------------------------------
    // ACT 08 (44.8s – 54.6s): Orb-Guided 4-Module Assembly (5.0s) + Hexagon Halt (3.8s)!
    // -------------------------------------------------------------------------
    if (inAct8) {
      const dolly = easeOutExpo(smoothstep(45.65, 46.20, t));
      const toHalt = easeInOutCubic(smoothstep(50.70, 51.20, t));
      const exit8 = smoothstep(54.15, 54.6, t);

      blueprintStage.position.x = THREE.MathUtils.lerp(2.6, 0.0, dolly);

      const buildZoom = smoothstep(45.8, 46.4, t) * (1 - smoothstep(48.9, 49.7, t)) * 0.35 * mScale;
      camPos.set(
        orbPos.x * 0.03 * mScale,
        0.18 + orbPos.y * 0.03 * mScale,
        THREE.MathUtils.lerp(15.5, 14.3, dolly) - buildZoom
      );
      camLook.set(orbPos.x * 0.04 * mScale, 0.09 + orbPos.y * 0.04 * mScale, 0);

      boardGroup.position.set(-2.15, -0.06 - exit8 * 0.7, THREE.MathUtils.lerp(0, -1.8, toHalt));
      boardGroup.scale.setScalar(0.92 * THREE.MathUtils.lerp(1.0, 0.52, toHalt) * (1 - toHalt * 0.88));
      boardGroup.visible = toHalt < 0.96;

      const modSnapTimes = [45.95, 46.70, 47.45, 48.25];
      bpBlocks.forEach((blk, idx) => {
        const snap = easeOutExpo(smoothstep(modSnapTimes[idx], modSnapTimes[idx] + 0.45, t));
        blk.visible = snap > 0.01;
        const tp = blk.userData.targetPos;
        blk.position.set(tp[0], tp[1] + (1 - snap) * 0.65, tp[2] + (1 - snap) * 0.75);
        blk.scale.setScalar(0.80 + 0.20 * snap);
      });

      haltGroup.visible = t >= 50.80;
      if (haltGroup.visible) {
        const rayShoot = clamp01((t - 50.85) / 0.50);
        probeRay.scale.x = Math.max(0.01, rayShoot);
        probeRay.position.x = THREE.MathUtils.lerp(-3.15, -2.55, rayShoot);

        const shieldHit = easeOutExpo(smoothstep(51.30, 51.65, t)) * (1 - exit8);
        breakerShield.material.opacity = shieldHit * 0.96;
        breakerShield.scale.setScalar(0.76 + 0.24 * shieldHit);

        lockedFolder1.visible = shieldHit > 0.1;
        lockedFolder2.visible = shieldHit > 0.1;
      }
    }

    // -------------------------------------------------------------------------
    // ACT 09 (54.6s – 58.0s): Continuous Hero Push-In + Metallic Turn + Orb Docking!
    // -------------------------------------------------------------------------
    if (inAct9) {
      const fIn = easeOutExpo(smoothstep(54.6, 55.3, t));
      const heroProgress = smoothstep(54.6, 58.0, t);
      const closeBay = 1 - easeInOutCubic(smoothstep(54.75, 55.38, t));
      nas.setBay01Open(closeBay * 0.48);
      nas.setScreenMode(t >= 55.88 ? 'pass' : 'ready');

      nas.root.position.set(0, -0.16 - (1 - fIn) * 0.65, 0);
      nas.root.rotation.set(
        THREE.MathUtils.lerp(0.09, 0.06, heroProgress),
        THREE.MathUtils.lerp(-0.32, -0.13, easeOutCubic(heroProgress)),
        0
      );
      nas.root.scale.setScalar(0.72 * (0.88 + 0.12 * fIn));

      camPos.set(
        orbPos.x * 0.04 * mScale,
        THREE.MathUtils.lerp(0.24, 0.18, heroProgress),
        THREE.MathUtils.lerp(15.15, 13.88, easeOutCubic(heroProgress))
      );
      camLook.set(orbPos.x * 0.05 * mScale, 0.06, 0);

      const ringU = clamp01((t - 55.88) / 0.85);
      if (ringU > 0 && ringU < 1) {
        finalePulseRing.visible = true;
        finalePulseRing.position.set(1.52, 0.18, 1.95);
        finalePulseRing.scale.setScalar(1 + ringU * 2.8);
        finalePulseRing.material.opacity = (1 - ringU) * 0.85;
      }
    }

    const impact = evalBeatImpact(t, mScale);
    camera.fov = baseFov + impact.dFov;
    camera.updateProjectionMatrix();

    camera.position.set(camPos.x + impact.dx, camPos.y + impact.dy, camPos.z);
    camera.lookAt(camLook);
    camera.rotation.z += impact.rotZ;

    renderer.render(scene, camera);
    return impact;
  }

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
  }

  return { update, resize, camera, scene };
}

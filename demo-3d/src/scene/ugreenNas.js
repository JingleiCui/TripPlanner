import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {
  createBrushedMetalTexture,
  createChassisBottomStripTexture,
  createDriveBayTexture,
  createNasScreenTexture,
} from './textures.js';

export function createUgreenNasModel() {
  const root = new THREE.Group();

  const metalTex = createBrushedMetalTexture();
  const silverAluminumMat = new THREE.MeshStandardMaterial({
    map: metalTex,
    color: 0xd4dae2,
    metalness: 0.78,
    roughness: 0.28,
  });

  const darkSideChassisMat = new THREE.MeshStandardMaterial({
    color: 0x20252d,
    metalness: 0.55,
    roughness: 0.48,
  });

  const matteRecessMat = new THREE.MeshStandardMaterial({
    color: 0x12151b,
    metalness: 0.25,
    roughness: 0.75,
  });

  const shellGeo = new RoundedBoxGeometry(6.4, 4.1, 4.3, 6, 0.24);
  const shellMesh = new THREE.Mesh(shellGeo, silverAluminumMat);
  root.add(shellMesh);

  const rearSleeveGeo = new RoundedBoxGeometry(6.44, 4.12, 3.35, 5, 0.22);
  const rearSleeve = new THREE.Mesh(rearSleeveGeo, darkSideChassisMat);
  rearSleeve.position.z = -0.52;
  root.add(rearSleeve);

  const bezelGeo = new RoundedBoxGeometry(5.86, 2.98, 0.32, 4, 0.14);
  const bezelMesh = new THREE.Mesh(bezelGeo, matteRecessMat);
  bezelMesh.position.set(0, 0.24, 2.04);
  root.add(bezelMesh);

  const cavityGeo = new THREE.BoxGeometry(4.45, 2.72, 1.8);
  const cavityMat = new THREE.MeshBasicMaterial({ color: 0x05070a });
  const cavity = new THREE.Mesh(cavityGeo, cavityMat);
  cavity.position.set(-0.62, 0.24, 1.32);
  root.add(cavity);

  const bays = [];
  const bayWidth = 0.67;
  const bayHeight = 2.66;
  const bayDepth = 1.45;
  const startX = -2.48;
  const pitchX = 0.745;

  const caddyBodyMat = new THREE.MeshStandardMaterial({
    color: 0x1a1e26,
    metalness: 0.4,
    roughness: 0.6,
  });

  for (let i = 0; i < 6; i++) {
    const numStr = `0${i + 1}`;
    const bayPivot = new THREE.Group();
    const bx = startX + i * pitchX;
    bayPivot.position.set(bx, 0.24 - bayHeight * 0.5, 2.22);

    const caddyGeo = new RoundedBoxGeometry(bayWidth, bayHeight, bayDepth, 3, 0.05);
    const caddy = new THREE.Mesh(caddyGeo, caddyBodyMat);
    caddy.position.set(0, bayHeight * 0.5, -bayDepth * 0.5);
    bayPivot.add(caddy);

    const faceTex = createDriveBayTexture(numStr, i === 0);
    const faceMat = new THREE.MeshStandardMaterial({
      map: faceTex,
      metalness: 0.68,
      roughness: 0.26,
    });
    const faceGeo = new THREE.PlaneGeometry(bayWidth - 0.02, bayHeight - 0.02);
    const face = new THREE.Mesh(faceGeo, faceMat);
    face.position.set(0, bayHeight * 0.5, 0.015);
    bayPivot.add(face);

    root.add(bayPivot);
    bays.push(bayPivot);
  }

  const screenTexReady = createNasScreenTexture('ready');
  const screenTexPass = createNasScreenTexture('pass');
  const screenMat = new THREE.MeshBasicMaterial({ map: screenTexReady });
  const screenGeo = new THREE.PlaneGeometry(1.06, 2.74);
  const screenMesh = new THREE.Mesh(screenGeo, screenMat);
  screenMesh.position.set(2.26, 0.24, 2.225);
  root.add(screenMesh);

  const stripTex = createChassisBottomStripTexture();
  const stripMat = new THREE.MeshBasicMaterial({
    map: stripTex,
    transparent: true,
    depthWrite: false,
  });
  const stripMesh = new THREE.Mesh(new THREE.PlaneGeometry(5.85, 0.66), stripMat);
  stripMesh.position.set(0, -1.58, 2.17);
  root.add(stripMesh);

  let currentMode = 'ready';
  function setScreenMode(mode) {
    if (mode === currentMode) return;
    currentMode = mode;
    screenMat.map = mode === 'pass' ? screenTexPass : screenTexReady;
    screenMat.needsUpdate = true;
  }

  function setBay01Open(amount) {
    const k = Math.max(0, Math.min(1, amount));
    bays[0].position.z = 2.22 + k * 0.52;
    bays[0].rotation.x = k * 0.14;
  }

  return { root, bays, setBay01Open, setScreenMode };
}

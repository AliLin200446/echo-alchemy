// src/main.js
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

import { createCaveMaterial } from "./materials/caveMaterial.js";
import { createBismuthMaterial } from "./materials/bismuthMaterial.js";
import { createBismuthMesh } from "./geometry/bismuth.js";
import { createAudioController } from "./audio/audioController.js";

const canvas = document.querySelector("#c");

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: "high-performance",
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.setClearColor(0x000000, 1);

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(
  50,
  window.innerWidth / window.innerHeight,
  0.01,
  200
);
camera.position.set(0.0, 1.1, 5.0);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.enablePan = false;
controls.minDistance = 2.0;
controls.maxDistance = 12.0;
// controls.autoRotate = true;
// controls.autoRotateSpeed = 0.35;

// Shared uniforms (both materials reference these)
const sharedUniforms = {
  uTime: { value: 0 },
  uAudio: { value: 0 },
};

// Cave shell
const caveGeo = new THREE.SphereGeometry(18, 160, 90);
const caveMat = createCaveMaterial(sharedUniforms);
const cave = new THREE.Mesh(caveGeo, caveMat);
scene.add(cave);

// Bismuth artifact
const bismuthMat = createBismuthMaterial(sharedUniforms);
const bismuth = createBismuthMesh(bismuthMat, {
  steps: 150,
  baseSize: 0.7,
  heightStep: 0.085,
  stepStride: 0.19,
  taper: 0.993,
});
bismuth.position.set(0, -0.25, 0);
scene.add(bismuth);

// (No ambient light — shaders handle lighting)
// But you *can* add a super-dim helper light for debugging if you want:
// scene.add(new THREE.AxesHelper(1));

// Audio
const audio = createAudioController();

// If you have an <audio id="track" src="..."> element:
const audioEl = document.querySelector("#track");
if (audioEl) {
  audio.useMediaElement(audioEl).catch(console.error);
}

// Browsers require user gesture to start AudioContext.
// Wire this to any “Enter” / “Start” UI you have.
window.addEventListener("pointerdown", async () => {
  await audio.resume();
  if (audioEl && audioEl.paused) {
    try { await audioEl.play(); } catch {}
  }
}, { once: true });

// Animation loop
const clock = new THREE.Clock();

function tick() {
  const t = clock.getElapsedTime();
  sharedUniforms.uTime.value = t;

  // audio in 0..1
  const a = audio.update();
  sharedUniforms.uAudio.value = a;

  // Slow artifact breathing (optional, feels “alive”)
  bismuth.rotation.y = t * 0.18;
  bismuth.rotation.x = Math.sin(t * 0.12) * 0.05;

  controls.update();
  renderer.render(scene, camera);

  requestAnimationFrame(tick);
}
tick();

window.addEventListener("resize", () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
});

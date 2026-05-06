import * as THREE from "three";
import { OrbitControls } from "jsm/controls/OrbitControls.js";

import getStarfield from "./src/getStarfield.js";
import { getFresnelMat } from "./src/getFresnelMat.js";

/** Earth textures from Three.js examples (no local ./textures/ required). */
const TEX =
  "https://raw.githubusercontent.com/mrdoob/three.js/r161/examples/textures/planets";

const w = window.innerWidth;
const h = window.innerHeight;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, w / h, 0.1, 1000);
camera.position.set(0, 0, 10);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(w, h);
document.body.appendChild(renderer.domElement);

renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

const earthGroup = new THREE.Group();
earthGroup.rotation.z = (-23.4 * Math.PI) / 180;
scene.add(earthGroup);
new OrbitControls(camera, renderer.domElement);

const detail = 12;
const loader = new THREE.TextureLoader();
const geometry = new THREE.IcosahedronGeometry(1, detail);
const material = new THREE.MeshPhongMaterial({
  map: loader.load(`${TEX}/earth_atmos_2048.jpg`),
  specularMap: loader.load(`${TEX}/earth_specular_2048.jpg`),
  bumpMap: loader.load(`${TEX}/earth_normal_2048.jpg`),
  bumpScale: 0.05,
});

const earthMesh = new THREE.Mesh(geometry, material);
earthGroup.add(earthMesh);

const lightsMat = new THREE.MeshBasicMaterial({
  map: loader.load(`${TEX}/earth_lights_2048.png`),
  blending: THREE.AdditiveBlending,
});
const lightsMesh = new THREE.Mesh(geometry, lightsMat);
earthGroup.add(lightsMesh);

const cloudsMat = new THREE.MeshStandardMaterial({
  map: loader.load(`${TEX}/earth_clouds_1024.png`),
  transparent: true,
  opacity: 0.85,
  blending: THREE.AdditiveBlending,
  alphaMap: loader.load(`${TEX}/earth_clouds_1024.png`),
});
const cloudsMesh = new THREE.Mesh(geometry, cloudsMat);
cloudsMesh.scale.setScalar(1.003);
earthGroup.add(cloudsMesh);

const fresnelMat = getFresnelMat();
const glowMesh = new THREE.Mesh(geometry, fresnelMat);
glowMesh.scale.setScalar(1.01);
earthGroup.add(glowMesh);

const stars = getStarfield({ numStars: 2000 });
scene.add(stars);

const sunLight = new THREE.DirectionalLight(0xffffff, 2.0);
sunLight.position.set(-2, 0.5, 1.5);
scene.add(sunLight);

const orbitMarkersGroup = new THREE.Group();
scene.add(orbitMarkersGroup);

const demoGroup = new THREE.Group();
const predictionGroup = new THREE.Group();
const trailGroup = new THREE.Group();
orbitMarkersGroup.add(demoGroup);
orbitMarkersGroup.add(predictionGroup);
orbitMarkersGroup.add(trailGroup);

const ORBIT_SHELL_R = 2.5;
const EARTH_SPIN = 0.0005;
const ORBIT_MARKERS_SPIN = 0.000275;

/** Circular orbit on a shell (avoids y = r·sin(i) hemisphere bias). */
function orbitShellFromIncRaanU(incDeg, raanDeg, uRad) {
  const i = THREE.MathUtils.degToRad(incDeg);
  const Om = THREE.MathUtils.degToRad(raanDeg);
  const r = ORBIT_SHELL_R;
  const cosu = Math.cos(uRad);
  const sinu = Math.sin(uRad);
  const x = r * (Math.cos(Om) * cosu - Math.sin(Om) * sinu * Math.cos(i));
  const y = r * (Math.sin(Om) * cosu + Math.cos(Om) * sinu * Math.cos(i));
  const z = r * sinu * Math.sin(i);
  return { x, y, z };
}

function lstmStepToXYZ(incDeg, raanDeg, stepIdx, trajLen) {
  const denom = Math.max(trajLen - 1, 1);
  const u = (stepIdx / denom) * Math.PI * 2;
  return orbitShellFromIncRaanU(incDeg, raanDeg, u);
}

function addSatellitePoint(group, x, y, z, color = 0xff0000, size = 0.05) {
  const pointGeometry = new THREE.SphereGeometry(size, 16, 16);
  const pointMaterial = new THREE.MeshBasicMaterial({ color });
  const pointMesh = new THREE.Mesh(pointGeometry, pointMaterial);
  pointMesh.position.set(x, y, z);
  group.add(pointMesh);
  return pointMesh;
}

/** Fallback sample TLE-derived angles (same as before). */
const tleData = [
  { tle1: 61.9914, tle2: 143.0659 },
  { tle1: 97.8182, tle2: 203.504 },
  { tle1: 61.994, tle2: 143.0498 },
  { tle1: 61.9974, tle2: 143.0659 },
  { tle1: 53.1517, tle2: 319.0618 },
  { tle1: 62.0224, tle2: 143.1056 },
  { tle1: 62.0335, tle2: 143.0974 },
  { tle1: 62.049, tle2: 143.1102 },
  { tle1: 59.1602, tle2: 15.40704 },
  { tle1: 62.0734, tle2: 143.1381 },
];

function plotDemoTle() {
  while (demoGroup.children.length) demoGroup.remove(demoGroup.children[0]);
  tleData.forEach((tle, idx) => {
    const u = (idx / Math.max(tleData.length - 1, 1)) * Math.PI * 2;
    const pos = orbitShellFromIncRaanU(tle.tle1, tle.tle2, u);
    addSatellitePoint(demoGroup, pos.x, pos.y, pos.z, 0xff4444, 0.05);
  });
}

/**
 * predicted_positions.json: array of trajectories; each trajectory is ~30 steps.
 * Each step has x,y,z = first 3 inverse-scaled LSTM outputs (inclination°, RAAN°, eccentricity).
 * We plot using inclination + RAAN like the debris view.
 */
let predictionTrajectories = null;

function clearPredictions() {
  while (predictionGroup.children.length) {
    predictionGroup.remove(predictionGroup.children[0]);
  }
  while (trailGroup.children.length) {
    trailGroup.remove(trailGroup.children[0]);
  }
}

function plotPredictionDay(dayIndex) {
  clearPredictions();
  if (!predictionTrajectories || !predictionTrajectories.length) return;

  predictionTrajectories.forEach((traj, i) => {
    if (!traj || !traj.length) return;
    const hue = (i / Math.max(predictionTrajectories.length, 1)) * 0.85;
    traj.forEach((p, stepIdx) => {
      if (!p) return;
      const pos = lstmStepToXYZ(p.x, p.y, stepIdx, traj.length);
      const highlight = stepIdx === dayIndex;
      const size = highlight ? 0.085 : 0.038;
      const color = new THREE.Color().setHSL(
        hue,
        highlight ? 0.9 : 0.75,
        highlight ? 0.58 : 0.42
      );
      addSatellitePoint(predictionGroup, pos.x, pos.y, pos.z, color.getHex(), size);
    });
  });

  predictionTrajectories.forEach((traj, i) => {
    if (!traj || traj.length < 2) return;
    const pts = traj.map((p, stepIdx) => {
      const pos = lstmStepToXYZ(p.x, p.y, stepIdx, traj.length);
      return new THREE.Vector3(pos.x, pos.y, pos.z);
    });
    const geom = new THREE.BufferGeometry().setFromPoints(pts);
    const hue = (i / Math.max(predictionTrajectories.length, 1)) * 0.85;
    const lineCol = new THREE.Color().setHSL(hue, 0.7, 0.45);
    const line = new THREE.Line(
      geom,
      new THREE.LineBasicMaterial({ color: lineCol, transparent: true, opacity: 0.45 })
    );
    trailGroup.add(line);
  });
}

function setStatus(msg) {
  const el = document.getElementById("status-text");
  if (el) el.textContent = msg;
}

fetch("./predicted_positions.json")
  .then((r) => {
    if (!r.ok) throw new Error(String(r.status));
    return r.json();
  })
  .then((data) => {
    predictionTrajectories = data;
    const slider = document.getElementById("day-slider");
    const maxDay = Math.max(
      0,
      ...data.map((t) => (Array.isArray(t) ? t.length - 1 : 0))
    );
    if (slider) {
      slider.max = String(maxDay);
      slider.value = "0";
    }
    plotPredictionDay(0);
    setStatus(`LSTM predictions loaded (${data.length} objects, ${maxDay + 1} days).`);
    while (demoGroup.children.length) demoGroup.remove(demoGroup.children[0]);
  })
  .catch(() => {
    predictionTrajectories = null;
    plotDemoTle();
    setStatus(
      "No predicted_positions.json — showing demo TLE points. Run: cd finalproj && python3 lstm.py, then copy finalproj/predicted_positions.json here."
    );
  });

const daySlider = document.getElementById("day-slider");
const dayLabel = document.getElementById("day-label");
if (daySlider) {
  daySlider.addEventListener("input", () => {
    const d = parseInt(daySlider.value, 10) || 0;
    if (dayLabel) dayLabel.textContent = String(d);
    if (predictionTrajectories) plotPredictionDay(d);
  });
}

function animate() {
  requestAnimationFrame(animate);
  stars.rotation.y -= 0.0001;
  earthGroup.rotation.y += EARTH_SPIN;
  orbitMarkersGroup.rotation.y += ORBIT_MARKERS_SPIN;
  renderer.render(scene, camera);
}
animate();

function handleWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}
window.addEventListener("resize", handleWindowResize, false);

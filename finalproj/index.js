import * as THREE from "three";
import { OrbitControls } from 'jsm/controls/OrbitControls.js';
import { twoline2satrec, propagate } from "satellite.js";
import getStarfield from "./src/getStarfield.js";
import { getFresnelMat } from "./src/getFresnelMat.js";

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
earthGroup.rotation.z = -23.4 * Math.PI / 180;
scene.add(earthGroup);
new OrbitControls(camera, renderer.domElement);

/**
 * Earth spins on its tilted axis; debris is in a separate group. If only earthGroup.rotation.y
 * runs, points near the instantaneous rotation axis barely move on screen. We also spin all
 * orbit markers around world Y so every dot visibly drifts.
 */
const EARTH_SPIN = 0.0005;
const ORBIT_MARKERS_SPIN = 0.000275;

const orbitMarkersGroup = new THREE.Group();
scene.add(orbitMarkersGroup);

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

const debrisGroup = new THREE.Group();
const predictionGroup = new THREE.Group();
const trailGroup = new THREE.Group();
orbitMarkersGroup.add(debrisGroup);
orbitMarkersGroup.add(predictionGroup);
orbitMarkersGroup.add(trailGroup);

let debrisData = [];
let predictionTrajectories = null; 

/** Fixed colors by radar cross-section size (matches filter dropdown). */
function styleForRcs(rcsSize) {
  const k = String(rcsSize ?? "")
    .trim()
    .toUpperCase();
  switch (k) {
    case "LARGE":
      return { color: 0xff1a1a, radius: 0.052 };
    case "MEDIUM":
      return { color: 0x16a34a, radius: 0.044 };
    case "SMALL":
      return { color: 0x1e6bff, radius: 0.036 };
    default:
      return { color: 0x9ca3af, radius: 0.042 };
  }
}

function addDebrisPoint(x, y, z, rcsSize) {
  const { color, radius } = styleForRcs(rcsSize);
  const pointGeometry = new THREE.SphereGeometry(radius, 8, 8);
  const pointMaterial = new THREE.MeshBasicMaterial({ color });
  const pointMesh = new THREE.Mesh(pointGeometry, pointMaterial);
  pointMesh.position.set(x, y, z);
  debrisGroup.add(pointMesh);
}

const ORBIT_SHELL_R = 2.5;

/**
 * Real TLE → ECI position (km), normalized to a display shell. Fixes hemisphere clustering from inc/RAAN-only math.
 * Three.js: Y up ≈ ECI +Z north, X/Z from ECI X/Y.
 */
function tleToScenePosition(tleLine1, tleLine2) {
  try {
    const satrec = twoline2satrec(String(tleLine1).trim(), String(tleLine2).trim());
    const pv = propagate(satrec, new Date());
    const p = pv.position;
    if (p === false || p == null || typeof p.x !== "number") return null;
    const mag = Math.hypot(p.x, p.y, p.z);
    if (mag < 1e-6) return null;
    const s = ORBIT_SHELL_R / mag;
    return { x: p.x * s, y: p.z * s, z: -p.y * s };
  } catch {
    return null;
  }
}

/** Fallback: circular orbit on a shell from inc/RAAN + argument of latitude u (rad). */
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

function tleFallbackFromLine2(tleLine2, salt) {
  const parts = String(tleLine2).trim().split(/\s+/);
  const inc = parseFloat(parts[2]);
  const raan = parseFloat(parts[3]);
  if (!Number.isFinite(inc) || !Number.isFinite(raan)) return null;
  const u = (salt % 360) * (Math.PI / 180);
  return orbitShellFromIncRaanU(inc, raan, u);
}

// Function to clear debris from the scene
function clearDebris() {
  while (debrisGroup.children.length > 0) {
    debrisGroup.remove(debrisGroup.children[0]);
  }
}

/** LSTM stores inc/RAAN (x,y); spread along orbit using step index as mean-anomaly proxy. */
function lstmStepToXYZ(incDeg, raanDeg, stepIdx, trajLen) {
  const denom = Math.max(trajLen - 1, 1);
  const u = (stepIdx / denom) * Math.PI * 2;
  return orbitShellFromIncRaanU(incDeg, raanDeg, u);
}

function clearLstmVisuals() {
  while (predictionGroup.children.length) predictionGroup.remove(predictionGroup.children[0]);
  while (trailGroup.children.length) trailGroup.remove(trailGroup.children[0]);
}

function drawLstm(dayIndex) {
  clearLstmVisuals();
  if (!predictionTrajectories || !predictionTrajectories.length) return;
  predictionTrajectories.forEach((traj, i) => {
    if (!traj || !traj.length) return;
    const hue = (i / predictionTrajectories.length) * 0.85;
    traj.forEach((p, stepIdx) => {
      if (!p) return;
      const pos = lstmStepToXYZ(p.x, p.y, stepIdx, traj.length);
      const highlight = stepIdx === dayIndex;
      const size = highlight ? 0.08 : 0.038;
      const color = new THREE.Color().setHSL(hue, highlight ? 0.9 : 0.75, highlight ? 0.58 : 0.42);
      const g = new THREE.SphereGeometry(size, 10, 10);
      const m = new THREE.MeshBasicMaterial({ color: color.getHex() });
      const mesh = new THREE.Mesh(g, m);
      mesh.position.set(pos.x, pos.y, pos.z);
      predictionGroup.add(mesh);
    });
  });
  predictionTrajectories.forEach((traj, i) => {
    if (!traj || traj.length < 2) return;
    const pts = traj.map((p, stepIdx) => {
      const pos = lstmStepToXYZ(p.x, p.y, stepIdx, traj.length);
      return new THREE.Vector3(pos.x, pos.y, pos.z);
    });
    const geom = new THREE.BufferGeometry().setFromPoints(pts);
    const hue = (i / predictionTrajectories.length) * 0.85;
    const lineCol = new THREE.Color().setHSL(hue, 0.7, 0.45);
    const line = new THREE.Line(
      geom,
      new THREE.LineBasicMaterial({ color: lineCol, transparent: true, opacity: 0.45 })
    );
    trailGroup.add(line);
  });
}

// Function to filter and plot debris based on selected options
function filterDebris() {
  clearDebris();
  const size = document.getElementById('filter_size').value;
  const objectType = document.getElementById('filter_object_type').value;
  const country = document.getElementById('filter_country').value;

  console.log("Filter Criteria: Size:", size, "Object Type:", objectType, "Country:", country);

  const filteredDebris = debrisData.filter(debris =>
    (size === 'ALL' || debris.RCS_SIZE === size) &&
    (objectType === 'ALL' || debris.OBJECT_TYPE === objectType) &&
    (country === 'ALL' || debris.COUNTRY_CODE === country)
  );

  console.log("Filtered Debris Count:", filteredDebris.length); // Log filtered count

  filteredDebris.forEach((debris, idx) => {
    let pos = tleToScenePosition(debris.TLE_LINE1, debris.TLE_LINE2);
    if (!pos) pos = tleFallbackFromLine2(debris.TLE_LINE2, idx);
    if (!pos || !Number.isFinite(pos.x)) return;
    addDebrisPoint(pos.x, pos.y, pos.z, debris.RCS_SIZE);
  });
}

// Populate dropdown options from data (must include ALL so the default filter is not a single country)
function populateFilters() {
  const countrySelect = document.getElementById('filter_country');
  countrySelect.innerHTML = '';
  const allOpt = document.createElement('option');
  allOpt.value = 'ALL';
  allOpt.textContent = 'ALL';
  countrySelect.appendChild(allOpt);
  const countries = new Set(
    debrisData.map((d) => d.COUNTRY_CODE).filter((c) => c != null && c !== '')
  );
  [...countries].sort().forEach((country) => {
    const option = document.createElement('option');
    option.value = country;
    option.textContent = country;
    countrySelect.appendChild(option);
  });
  countrySelect.value = 'ALL';
}

// Load debris catalog + optional LSTM predictions (same folder as index.html)
Promise.all([
  fetch("./data/data.json").then((response) => response.json()),
  fetch("./predicted_positions.json")
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null),
])
  .then(([data, pred]) => {
    debrisData = data;
    console.log("Data loaded:", debrisData.length);
    console.log("Sample Entry:", JSON.stringify(debrisData[0]));
    populateFilters();
    filterDebris();
    if (pred && pred.length) {
      predictionTrajectories = pred;
      const slider = document.getElementById("pred_day");
      if (slider) {
        const maxD = Math.max(...pred.map((t) => (Array.isArray(t) ? t.length - 1 : 0)));
        slider.max = String(maxD);
      }
      drawLstm(0);
    }
  })
  .catch((error) => console.error("Error loading data:", error));

// Listen for filter changes
document.getElementById('filter_size').addEventListener('change', filterDebris);
document.getElementById('filter_object_type').addEventListener('change', filterDebris);
document.getElementById('filter_country').addEventListener('change', filterDebris);

const predDay = document.getElementById("pred_day");
if (predDay) {
  predDay.addEventListener("input", () => {
    const d = parseInt(predDay.value, 10) || 0;
    const lbl = document.getElementById("pred_day_label");
    if (lbl) lbl.textContent = String(d);
    drawLstm(d);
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
window.addEventListener('resize', handleWindowResize, false);






//////////////////////////////////////////////////////////////////////// ALL 5000000000

// import * as THREE from "three";
// import { OrbitControls } from 'jsm/controls/OrbitControls.js';
// import getStarfield from "./src/getStarfield.js";
// import { getFresnelMat } from "./src/getFresnelMat.js";

// const w = window.innerWidth;
// const h = window.innerHeight;
// const scene = new THREE.Scene();
// const camera = new THREE.PerspectiveCamera(75, w / h, 0.1, 1000);
// camera.position.set(0, 0, 10);
// const renderer = new THREE.WebGLRenderer({ antialias: true });
// renderer.setSize(w, h);
// document.body.appendChild(renderer.domElement);

// renderer.toneMapping = THREE.ACESFilmicToneMapping;
// renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

// const earthGroup = new THREE.Group();
// earthGroup.rotation.z = -23.4 * Math.PI / 180;
// scene.add(earthGroup);
// new OrbitControls(camera, renderer.domElement);

// const detail = 12;
// const loader = new THREE.TextureLoader();
// const geometry = new THREE.IcosahedronGeometry(1, detail);
// const material = new THREE.MeshPhongMaterial({
//   map: loader.load("./textures/00_earthmap1k.jpg"),
//   specularMap: loader.load("./textures/02_earthspec1k.jpg"),
//   bumpMap: loader.load("./textures/01_earthbump1k.jpg"),
//   bumpScale: 0.04,
// });

// const earthMesh = new THREE.Mesh(geometry, material);
// earthGroup.add(earthMesh);

// const lightsMat = new THREE.MeshBasicMaterial({
//   map: loader.load("./textures/03_earthlights1k.jpg"),
//   blending: THREE.AdditiveBlending,
// });
// const lightsMesh = new THREE.Mesh(geometry, lightsMat);
// earthGroup.add(lightsMesh);

// const cloudsMat = new THREE.MeshStandardMaterial({
//   map: loader.load("./textures/04_earthcloudmap.jpg"),
//   transparent: true,
//   opacity: 0.8,
//   blending: THREE.AdditiveBlending,
//   alphaMap: loader.load('./textures/05_earthcloudmaptrans.jpg'),
// });
// const cloudsMesh = new THREE.Mesh(geometry, cloudsMat);
// cloudsMesh.scale.setScalar(1.003);
// earthGroup.add(cloudsMesh);

// const fresnelMat = getFresnelMat();
// const glowMesh = new THREE.Mesh(geometry, fresnelMat);
// glowMesh.scale.setScalar(1.01);
// earthGroup.add(glowMesh);

// const stars = getStarfield({ numStars: 2000 });
// scene.add(stars);

// const sunLight = new THREE.DirectionalLight(0xffffff, 2.0);
// sunLight.position.set(-2, 0.5, 1.5);
// scene.add(sunLight);

// const debrisGroup = new THREE.Group();
// scene.add(debrisGroup);

// let debrisData = []; // Holds loaded debris data
// let debrisObjects = []; // Holds each debris object and its random velocity

// // Function to create and add a debris point with random initial position and velocity
// function addDebrisPoint() {
//   const radius = 2.5 + Math.random() * 0.5; // Random radius around the Earth
//   const theta = Math.random() * Math.PI * 2;
//   const phi = Math.random() * Math.PI;

//   const x = radius * Math.sin(phi) * Math.cos(theta);
//   const y = radius * Math.sin(phi) * Math.sin(theta);
//   const z = radius * Math.cos(phi);

//   const pointGeometry = new THREE.SphereGeometry(0.05, 32, 32);
//   const pointMaterial = new THREE.MeshBasicMaterial({ color: 0xff0000 });
//   const pointMesh = new THREE.Mesh(pointGeometry, pointMaterial);
//   pointMesh.position.set(x, y, z);

//   // Set random velocities for movement
//   const velocity = new THREE.Vector3(
//     (Math.random() - 0.5) * 0.001,
//     (Math.random() - 0.5) * 0.001,
//     (Math.random() - 0.5) * 0.001
//   );

//   debrisGroup.add(pointMesh);
//   debrisObjects.push({ mesh: pointMesh, velocity });
// }

// // Function to load debris data and add points with random positions
// fetch("./data/data.json")
//   .then(response => response.json())
//   .then(data => {
//     debrisData = data;
//     debrisData.forEach(() => addDebrisPoint()); // Add a debris point for each data entry
//     console.log("Debris points added:", debrisObjects.length);
//   })
//   .catch(error => console.error('Error loading data:', error));

// // Update positions to create random movements
// function updateDebrisPositions() {
//   debrisObjects.forEach(debris => {
//     debris.mesh.position.add(debris.velocity);

//     // Optional: bounce debris within a certain radius to simulate natural movement
//     const distance = debris.mesh.position.length();
//     const maxRadius = 3.0;
//     if (distance > maxRadius) {
//       debris.velocity.multiplyScalar(-1); // Reverse direction
//     }
//   });
// }

// function animate() {
//   requestAnimationFrame(animate);
//   stars.rotation.y -= 0.0002;
//   updateDebrisPositions(); // Update debris each frame
//   renderer.render(scene, camera);
// }
// animate();

// function handleWindowResize() {
//   camera.aspect = window.innerWidth / window.innerHeight;
//   camera.updateProjectionMatrix();
//   renderer.setSize(window.innerWidth, window.innerHeight);
// }
// window.addEventListener('resize', handleWindowResize, false);


//////////////////////////////////ONLY 500 ARE PLOTTED 

// import * as THREE from "three";
// import { OrbitControls } from 'jsm/controls/OrbitControls.js';
// import getStarfield from "./src/getStarfield.js";
// import { getFresnelMat } from "./src/getFresnelMat.js";

// const w = window.innerWidth;
// const h = window.innerHeight;
// const scene = new THREE.Scene();
// const camera = new THREE.PerspectiveCamera(75, w / h, 0.1, 1000);
// camera.position.set(0, 0, 10);
// const renderer = new THREE.WebGLRenderer({ antialias: true });
// renderer.setSize(w, h);
// document.body.appendChild(renderer.domElement);

// renderer.toneMapping = THREE.ACESFilmicToneMapping;
// renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

// const earthGroup = new THREE.Group();
// earthGroup.rotation.z = -23.4 * Math.PI / 180;
// scene.add(earthGroup);
// new OrbitControls(camera, renderer.domElement);

// const detail = 12;
// const loader = new THREE.TextureLoader();
// const geometry = new THREE.IcosahedronGeometry(1, detail);
// const material = new THREE.MeshPhongMaterial({
//   map: loader.load("./textures/00_earthmap1k.jpg"),
//   specularMap: loader.load("./textures/02_earthspec1k.jpg"),
//   bumpMap: loader.load("./textures/01_earthbump1k.jpg"),
//   bumpScale: 0.04,
// });

// const earthMesh = new THREE.Mesh(geometry, material);
// earthGroup.add(earthMesh);

// const lightsMat = new THREE.MeshBasicMaterial({
//   map: loader.load("./textures/03_earthlights1k.jpg"),
//   blending: THREE.AdditiveBlending,
// });
// const lightsMesh = new THREE.Mesh(geometry, lightsMat);
// earthGroup.add(lightsMesh);

// const cloudsMat = new THREE.MeshStandardMaterial({
//   map: loader.load("./textures/04_earthcloudmap.jpg"),
//   transparent: true,
//   opacity: 0.8,
//   blending: THREE.AdditiveBlending,
//   alphaMap: loader.load('./textures/05_earthcloudmaptrans.jpg'),
// });
// const cloudsMesh = new THREE.Mesh(geometry, cloudsMat);
// cloudsMesh.scale.setScalar(1.003);
// earthGroup.add(cloudsMesh);

// const fresnelMat = getFresnelMat();
// const glowMesh = new THREE.Mesh(geometry, fresnelMat);
// glowMesh.scale.setScalar(1.01);
// earthGroup.add(glowMesh);

// const stars = getStarfield({ numStars: 2000 });
// scene.add(stars);

// const sunLight = new THREE.DirectionalLight(0xffffff, 2.0);
// sunLight.position.set(-2, 0.5, 1.5);
// scene.add(sunLight);

// const debrisGroup = new THREE.Group();
// scene.add(debrisGroup);

// let debrisData = []; // Holds loaded debris data
// let debrisObjects = []; // Holds each debris object and its random velocity

// // Function to create and add a debris point with random initial position and velocity
// function addDebrisPoint(x, y, z) {
//   const pointGeometry = new THREE.SphereGeometry(0.05, 32, 32);
//   const pointMaterial = new THREE.MeshBasicMaterial({ color: 0xff0000 });
//   const pointMesh = new THREE.Mesh(pointGeometry, pointMaterial);
//   pointMesh.position.set(x, y, z);

//   // Set random velocities for movement
//   const velocity = new THREE.Vector3(
//     (Math.random() - 0.5) * 0.001,
//     (Math.random() - 0.5) * 0.001,
//     (Math.random() - 0.5) * 0.001
//   );

//   debrisGroup.add(pointMesh);
//   debrisObjects.push({ mesh: pointMesh, velocity });
// }

// // Function to load debris data and randomly add 500 points
// fetch("./data/data.json")
//   .then(response => response.json())
//   .then(data => {
//     debrisData = data.slice(0, 500); // Limit to 500 entries
//     debrisData.forEach(debris => {
//       const radius = 2.5 + Math.random() * 0.5; // Random radius around the Earth
//       const theta = Math.random() * Math.PI * 2;
//       const phi = Math.random() * Math.PI;
      
//       const x = radius * Math.sin(phi) * Math.cos(theta);
//       const y = radius * Math.sin(phi) * Math.sin(theta);
//       const z = radius * Math.cos(phi);
//       addDebrisPoint(x, y, z);
//     });
//     console.log("Debris points added:", debrisObjects.length);
//   })
//   .catch(error => console.error('Error loading data:', error));

// // Function to update positions to create random movements
// function updateDebrisPositions() {
//   debrisObjects.forEach(debris => {
//     debris.mesh.position.add(debris.velocity);

//     // Optional: bounce debris within a certain radius to simulate natural movement
//     const distance = debris.mesh.position.length();
//     const maxRadius = 3.0;
//     if (distance > maxRadius) {
//       debris.velocity.multiplyScalar(-1); // Reverse direction
//     }
//   });
// }

// // Filter debris based on size and country
// function filterDebris() {
//   const size = document.getElementById('filter_size').value;
//   const country = document.getElementById('filter_country').value;

//   debrisGroup.children.forEach((debris, index) => {
//     const debrisDataItem = debrisData[index];
//     debris.visible = 
//       (size === 'ALL' || debrisDataItem.RCS_SIZE === size) &&
//       (country === 'ALL' || debrisDataItem.COUNTRY_CODE === country);
//   });
// }

// // Populate dropdown options for filters
// function populateFilters() {
//   const sizeSelect = document.getElementById('filter_size');
//   const countrySelect = document.getElementById('filter_country');

//   // Get unique sizes and countries
//   const sizes = Array.from(new Set(debrisData.map(d => d.RCS_SIZE)));
//   const countries = Array.from(new Set(debrisData.map(d => d.COUNTRY_CODE)));

//   sizes.forEach(size => {
//     const option = document.createElement('option');
//     option.value = size;
//     option.textContent = size;
//     sizeSelect.appendChild(option);
//   });

//   countries.forEach(country => {
//     const option = document.createElement('option');
//     option.value = country;
//     option.textContent = country;
//     countrySelect.appendChild(option);
//   });
// }

// // Event listeners for filters
// document.getElementById('filter_size').addEventListener('change', filterDebris);
// document.getElementById('filter_country').addEventListener('change', filterDebris);

// function animate() {
//   requestAnimationFrame(animate);
//   stars.rotation.y -= 0.0002;
//   updateDebrisPositions(); // Update debris each frame
//   renderer.render(scene, camera);
// }
// animate();

// function handleWindowResize() {
//   camera.aspect = window.innerWidth / window.innerHeight;
//   camera.updateProjectionMatrix();
//   renderer.setSize(window.innerWidth, window.innerHeight);
// }
// window.addEventListener('resize', handleWindowResize, false);



////////////////////////////////////////////////////////////////////////with modifyable sizes
// import * as THREE from "three";
// import { OrbitControls } from 'jsm/controls/OrbitControls.js';
// import getStarfield from "./src/getStarfield.js";
// import { getFresnelMat } from "./src/getFresnelMat.js";

// const w = window.innerWidth;
// const h = window.innerHeight;
// const scene = new THREE.Scene();
// const camera = new THREE.PerspectiveCamera(75, w / h, 0.1, 1000);
// camera.position.set(0, 0, 10);
// const renderer = new THREE.WebGLRenderer({ antialias: true });
// renderer.setSize(w, h);
// document.body.appendChild(renderer.domElement);

// renderer.toneMapping = THREE.ACESFilmicToneMapping;
// renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

// const earthGroup = new THREE.Group();
// earthGroup.rotation.z = -23.4 * Math.PI / 180;
// scene.add(earthGroup);
// new OrbitControls(camera, renderer.domElement);

// const detail = 12;
// const loader = new THREE.TextureLoader();
// const geometry = new THREE.IcosahedronGeometry(1, detail);
// const material = new THREE.MeshPhongMaterial({
//   map: loader.load("./textures/00_earthmap1k.jpg"),
//   specularMap: loader.load("./textures/02_earthspec1k.jpg"),
//   bumpMap: loader.load("./textures/01_earthbump1k.jpg"),
//   bumpScale: 0.04,
// });

// const earthMesh = new THREE.Mesh(geometry, material);
// earthGroup.add(earthMesh);

// const lightsMat = new THREE.MeshBasicMaterial({
//   map: loader.load("./textures/03_earthlights1k.jpg"),
//   blending: THREE.AdditiveBlending,
// });
// const lightsMesh = new THREE.Mesh(geometry, lightsMat);
// earthGroup.add(lightsMesh);

// const cloudsMat = new THREE.MeshStandardMaterial({
//   map: loader.load("./textures/04_earthcloudmap.jpg"),
//   transparent: true,
//   opacity: 0.8,
//   blending: THREE.AdditiveBlending,
//   alphaMap: loader.load('./textures/05_earthcloudmaptrans.jpg'),
// });
// const cloudsMesh = new THREE.Mesh(geometry, cloudsMat);
// cloudsMesh.scale.setScalar(1.003);
// earthGroup.add(cloudsMesh);

// const fresnelMat = getFresnelMat();
// const glowMesh = new THREE.Mesh(geometry, fresnelMat);
// glowMesh.scale.setScalar(1.01);
// earthGroup.add(glowMesh);

// const stars = getStarfield({ numStars: 2000 });
// scene.add(stars);

// const sunLight = new THREE.DirectionalLight(0xffffff, 2.0);
// sunLight.position.set(-2, 0.5, 1.5);
// scene.add(sunLight);

// const debrisGroup = new THREE.Group();
// scene.add(debrisGroup);

// // Store debris size filter
// let selectedSize = 'ALL';

// // Function to create random debris points
// function createRandomDebris(numDebris) {
//   const sizes = ['SMALL', 'MEDIUM', 'LARGE'];
//   const colors = {
//     LARGE: 0xff0000, // Red
//     MEDIUM: 0xffff00, // Yellow
//     SMALL: 0x00ff00, // Green
//   };

//   for (let i = 0; i < numDebris; i++) {
//     const size = sizes[Math.floor(Math.random() * sizes.length)];
//     const pointGeometry = new THREE.SphereGeometry(size === 'LARGE' ? 0.1 : (size === 'MEDIUM' ? 0.07 : 0.05), 32, 32);
//     const pointMaterial = new THREE.MeshBasicMaterial({ color: colors[size] });

//     const pointMesh = new THREE.Mesh(pointGeometry, pointMaterial);
    
//     // Generate random coordinates within a specified range around the Earth
//     const radius = 2.5; // Radius around Earth
//     const x = (Math.random() - 0.5) * radius * 2;
//     const y = (Math.random() - 0.5) * radius * 2;
//     const z = (Math.random() - 0.5) * radius * 2;
//     pointMesh.position.set(x, y, z);
    
//     // Assign a random name to the debris
//     pointMesh.name = `Debris_${i + 1}`;
//     pointMesh.userData.size = size; // Store size

//     // Assign random velocity with different speeds, slightly increased
//     pointMesh.userData.velocity = new THREE.Vector3(
//       (Math.random() - 0.5) * 0.0005,  // Slightly faster random velocity
//       (Math.random() - 0.5) * 0.0005,
//       (Math.random() - 0.5) * 0.0005
//     );

//     debrisGroup.add(pointMesh);
//   }
// }

// // Function to update debris positions and ensure they stay within bounds
// function updateDebrisPositions() {
//   debrisGroup.children.forEach(debrisPoint => {
//     debrisPoint.position.add(debrisPoint.userData.velocity);

//     // Keep debris points within a specific radius around the Earth
//     const radius = 2.5; // Radius around Earth
//     const distanceFromCenter = debrisPoint.position.length();

//     if (distanceFromCenter > radius) {
//       // Reset position if outside the radius
//       debrisPoint.position.set(
//         (Math.random() - 0.5) * radius * 2,
//         (Math.random() - 0.5) * radius * 2,
//         (Math.random() - 0.5) * radius * 2
//       );

//       // Reset velocity for smooth transition
//       debrisPoint.userData.velocity.set(
//         (Math.random() - 0.5) * 0.0009,
//         (Math.random() - 0.5) * 0.0009,
//         (Math.random() - 0.5) * 0.001
//       );
//     }
//   });
// }

// // Function to filter debris based on selected size
// function filterDebris() {
//   debrisGroup.children.forEach(debrisPoint => {
//     if (selectedSize === 'ALL' || debrisPoint.userData.size === selectedSize) {
//       debrisPoint.visible = true;
//     } else {
//       debrisPoint.visible = false;
//     }
//   });
// }

// // Create random debris points
// createRandomDebris(100); // Specify the number of debris points

// // Event listener for size selection
// document.getElementById('filter_size').addEventListener('change', (event) => {
//   selectedSize = event.target.value;
//   filterDebris(); // Update the visibility of debris based on the selected size
// });

// function animate() {
//   requestAnimationFrame(animate);
//   stars.rotation.y -= 0.0002;
//   updateDebrisPositions(); // Update positions of debris
//   renderer.render(scene, camera);
// }
// animate();

// function handleWindowResize() {
//   camera.aspect = window.innerWidth / window.innerHeight;
//   camera.updateProjectionMatrix();
//   renderer.setSize(window.innerWidth, window.innerHeight);
// }
// window.addEventListener('resize', handleWindowResize, false);

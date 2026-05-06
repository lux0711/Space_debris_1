
import * as THREE from "three";
import { OrbitControls } from 'jsm/controls/OrbitControls.js';
import getStarfield from "./src/getStarfield.js";
import { getFresnelMat } from "./src/getFresnelMat.js";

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

const detail = 12;
const loader = new THREE.TextureLoader();
const geometry = new THREE.IcosahedronGeometry(1, detail);
const material = new THREE.MeshPhongMaterial({
  map: loader.load("./textures/00_earthmap1k.jpg"),
  specularMap: loader.load("./textures/02_earthspec1k.jpg"),
  bumpMap: loader.load("./textures/01_earthbump1k.jpg"),
  bumpScale: 0.04,
});

const earthMesh = new THREE.Mesh(geometry, material);
earthGroup.add(earthMesh);

const lightsMat = new THREE.MeshBasicMaterial({
  map: loader.load("./textures/03_earthlights1k.jpg"),
  blending: THREE.AdditiveBlending,
});
const lightsMesh = new THREE.Mesh(geometry, lightsMat);
earthGroup.add(lightsMesh);

const cloudsMat = new THREE.MeshStandardMaterial({
  map: loader.load("./textures/04_earthcloudmap.jpg"),
  transparent: true,
  opacity: 0.8,
  blending: THREE.AdditiveBlending,
  alphaMap: loader.load('./textures/05_earthcloudmaptrans.jpg'),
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
scene.add(debrisGroup);

let debrisData = []; // Holds loaded debris data
let debrisObjects = []; // Holds each debris object and its random velocity

// Function to create and add a debris point with random initial position and velocity
function addDebrisPoint() {
  const radius = 2.5 + Math.random() * 0.5; // Random radius around the Earth
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.random() * Math.PI;

  const x = radius * Math.sin(phi) * Math.cos(theta);
  const y = radius * Math.sin(phi) * Math.sin(theta);
  const z = radius * Math.cos(phi);

  const pointGeometry = new THREE.SphereGeometry(0.05, 32, 32);
  const pointMaterial = new THREE.MeshBasicMaterial({ color: 0xff0000 });
  const pointMesh = new THREE.Mesh(pointGeometry, pointMaterial);
  pointMesh.position.set(x, y, z);

  // Set random velocities for movement
  const velocity = new THREE.Vector3(
    (Math.random() - 0.5) * 0.001,
    (Math.random() - 0.5) * 0.001,
    (Math.random() - 0.5) * 0.001
  );

  debrisGroup.add(pointMesh);
  debrisObjects.push({ mesh: pointMesh, velocity });
}

// Function to load debris data and add points with random positions
fetch("./data/data.json")
  .then(response => response.json())
  .then(data => {
    debrisData = data;
    debrisData.forEach(() => addDebrisPoint()); // Add a debris point for each data entry
    console.log("Debris points added:", debrisObjects.length);
  })
  .catch(error => console.error('Error loading data:', error));

// Update positions to create random movements
function updateDebrisPositions() {
  debrisObjects.forEach(debris => {
    debris.mesh.position.add(debris.velocity);

    // Optional: bounce debris within a certain radius to simulate natural movement
    const distance = debris.mesh.position.length();
    const maxRadius = 3.0;
    if (distance > maxRadius) {
      debris.velocity.multiplyScalar(-1); // Reverse direction
    }
  });
}

function animate() {
  requestAnimationFrame(animate);
  stars.rotation.y -= 0.0002;
  updateDebrisPositions(); // Update debris each frame
  renderer.render(scene, camera);
}
animate();

function handleWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', handleWindowResize, false);

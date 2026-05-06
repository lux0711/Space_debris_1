// app.mjs
import express from 'express';
import path from 'path';
import * as THREE from "three";
import { OrbitControls } from 'jsm/controls/OrbitControls.js';
import getStarfield from "./src/getStarfield.js";
import { getFresnelMat } from "./src/getFresnelMat.js";

const app = express();
const PORT = process.env.PORT || 3000;

// Serve static files from the 'public' directory
app.use(express.static(path.join(__dirname, 'public')));

// Endpoint to provide debris data
app.get('/debris-data', (req, res) => {
  const debrisData = [
    { position: { x: 1, y: 1, z: 1 } },
    { position: { x: 2, y: 2, z: 2 } },
    { position: { x: 3, y: 3, z: 3 } },
    // Add more data as needed or load from a JSON file
  ];
  res.json(debrisData);
});

// Start the Express server
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});

// Initialize Three.js after the server is started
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

// Create debris group
const debrisGroup = new THREE.Group();
scene.add(debrisGroup);

// Function to create and add a debris point
function addDebrisPoint(x, y, z) {
  const pointGeometry = new THREE.SphereGeometry(0.05, 32, 32);
  const pointMaterial = new THREE.MeshBasicMaterial({ color: 0xff0000 });
  const pointMesh = new THREE.Mesh(pointGeometry, pointMaterial);
  pointMesh.position.set(x, y, z);
  debrisGroup.add(pointMesh);
}

// Fetch debris data from the server
fetch('/debris-data')
  .then(response => response.json())
  .then(debrisData => {
    debrisData.forEach(debris => {
      const { x, y, z } = debris.position; // Assumes position exists in the JSON data
      addDebrisPoint(x, y, z);
    });
  })
  .catch(error => console.error('Error loading debris data:', error));

// Animation loop
function animate() {
  requestAnimationFrame(animate);
  renderer.render(scene, camera);
}
animate();

// Handle window resize
function handleWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', handleWindowResize, false);

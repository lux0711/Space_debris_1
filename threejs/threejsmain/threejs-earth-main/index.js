import * as THREE from "three";
import { OrbitControls } from 'jsm/controls/OrbitControls.js';

const w = window.innerWidth;
const h = window.innerHeight;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, w / h, 0.1, 1000);
camera.position.set(0, 0, 3); // Adjust camera position for better visibility
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(w, h);
document.body.appendChild(renderer.domElement);

const earthGroup = new THREE.Group();
earthGroup.rotation.z = -23.4 * Math.PI / 180;
scene.add(earthGroup);

// Load Earth Texture
const loader = new THREE.TextureLoader();
const geometry = new THREE.IcosahedronGeometry(1, 12); // Geometry for the Earth
const material = new THREE.MeshPhongMaterial({
  map: loader.load("./textures/00_earthmap1k.jpg"),
  bumpMap: loader.load("./textures/01_earthbump1k.jpg"),
  bumpScale: 0.1,
});
const earthMesh = new THREE.Mesh(geometry, material);
earthGroup.add(earthMesh);

// Light Source
const sunLight = new THREE.DirectionalLight(0xffffff, 1);
sunLight.position.set(-2, 2, 1);
scene.add(sunLight);

// Add ambient light to illuminate the dark side of the Earth
const ambientLight = new THREE.AmbientLight(0x404040, 0.5); // Soft white light
scene.add(ambientLight);

// Sample satellite data (Latitude, Longitude, Altitude, and other details)
const satellites = [
  { id: "2024-128J", name: "OBJECT J", lat: 61.5807939, lon: 143.0659, alt: 575.64 },
  { id: "2024-128H", name: "OBJECT H", lat: 61.9848, lon: 143.0512, alt: 579.92 },
  { id: "2024-128G", name: "OBJECT G", lat: 61.9940, lon: 143.0498, alt: 571.03 },
  { id: "2024-128F", name: "OBJECT F", lat: 61.9974, lon: 143.0659, alt: 579.46 },
  { id: "2024-128E", name: "OBJECT E", lat: 62.0135, lon: 143.0749, alt: 582.50 },
  { id: "2024-128D", name: "OBJECT D", lat: 61.9939, lon: 143.0504, alt: 576.53 },
  { id: "2024-128C", name: "OBJECT C", lat: 61.9939, lon: 143.0508, alt: 568.68 },
  { id: "2024-128B", name: "OBJECT B", lat: 61.9940, lon: 143.0513, alt: 572.78 },
  { id: "2024-128A", name: "OBJECT A", lat: 61.9959, lon: 143.0746, alt: 576.90 },
  { id: "2024-126G", name: "OBJECT G", lat: 97.3214, lon: 43.3326, alt: 508.21 }
];

// Function to create and add glowing satellite points to the scene
function addSatellitePoint(id, name, lat, lon, alt) {
  const position = convertToXYZ(lat, lon, alt);
  const pointGeometry = new THREE.SphereGeometry(0.05, 32, 32); // Size of the point
  const pointMaterial = new THREE.MeshStandardMaterial({
    color: 0xffcc00, // Bright yellow color
    emissive: 0xffcc00, // Emissive color for glow effect
    emissiveIntensity: 1, // Intensity of the glow
  });
  const pointMesh = new THREE.Mesh(pointGeometry, pointMaterial);
  
  pointMesh.position.set(position.x, position.y, position.z);
  
  // Store satellite data for interaction
  pointMesh.userData = { id, name, lat, lon, alt };
  scene.add(pointMesh);
}

// Convert latitude, longitude, and altitude to 3D Cartesian coordinates
function convertToXYZ(lat, lon, alt) {
  const earthRadius = 1; // Earth radius scaled to 1 for the model
  const altitude = alt / 6371; // Convert altitude from km to a fraction of Earth's radius

  // Convert degrees to radians
  const latitude = THREE.MathUtils.degToRad(lat);
  const longitude = THREE.MathUtils.degToRad(lon);

  // Calculate 3D coordinates
  const x = (earthRadius + altitude) * Math.cos(latitude) * Math.cos(longitude);
  const y = (earthRadius + altitude) * Math.cos(latitude) * Math.sin(longitude);
  const z = (earthRadius + altitude) * Math.sin(latitude);

  return { x, y, z };
}

// Add satellites to the scene
satellites.forEach(sat => {
  addSatellitePoint(sat.id, sat.name, sat.lat, sat.lon, sat.alt);
});

// Raycaster for mouse interaction
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

// Show satellite details on hover
function showSatelliteDetails(data) {
  const details = `ID: ${data.id}\nName: ${data.name}\nLatitude: ${data.lat}\nLongitude: ${data.lon}\nAltitude: ${data.alt} km`;
  console.log(details); // Log to console for now
}

// Hide satellite details
function hideSatelliteDetails() {
  // You can add any specific logic for hiding details if needed
}

// Event listener for mouse movement
window.addEventListener('mousemove', onMouseMove, false);

function onMouseMove(event) {
  // Calculate mouse position in normalized device coordinates
  mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

  // Update the raycaster with the camera and mouse position
  raycaster.setFromCamera(mouse, camera);

  // Calculate objects intersecting the picking ray
  const intersects = raycaster.intersectObjects(scene.children, true);
  
  // Check if we intersected any satellite points
  if (intersects.length > 0) {
    const firstIntersected = intersects[0];
    if (firstIntersected.object.userData) {
      showSatelliteDetails(firstIntersected.object.userData);
    }
  } else {
    hideSatelliteDetails();
  }
}

function animate() {
  requestAnimationFrame(animate);
  renderer.render(scene, camera);
}

animate();

function handleWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', handleWindowResize, false);

// Enable orbit controls for the camera
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; // an animation loop is required when either damping or auto-rotation are enabled
controls.dampingFactor = 0.25;
controls.screenSpacePanning = false;
controls.maxPolarAngle = Math.PI / 2;
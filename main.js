import * as THREE from 'https://cdn.skypack.dev/three@0.132.2';
import { OrbitControls } from 'https://cdn.skypack.dev/three@0.132.2/examples/jsm/controls/OrbitControls.js';

class PhysicsDemo {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    this.init();
  }

  init() {
    // Set up Three.js scene
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(75, this.container.clientWidth / this.container.clientHeight, 0.1, 1000);
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    this.container.appendChild(this.renderer.domElement);

    // Set up physics world
    this.world = new CANNON.World();
    this.world.gravity.set(0, -9.82, 0);

    this.setupScene();
    this.setupLights();
    this.setupControls();
    this.animate();
  }

  setupScene() {
    // Add ground
    const groundGeometry = new THREE.PlaneGeometry(10, 10);
    const groundMaterial = new THREE.MeshStandardMaterial({ color: 0x808080 });
    this.ground = new THREE.Mesh(groundGeometry, groundMaterial);
    this.ground.rotation.x = -Math.PI / 2;
    this.scene.add(this.ground);

    // Add physics ground
    const groundShape = new CANNON.Plane();
    const groundBody = new CANNON.Body({ mass: 0 });
    groundBody.addShape(groundShape);
    groundBody.quaternion.setFromAxisAngle(new CANNON.Vec3(1, 0, 0), -Math.PI / 2);
    this.world.addBody(groundBody);

    // Add demo objects
    this.addPhysicsObject();
  }

  addPhysicsObject() {
    // Create a sphere
    const radius = 0.5;
    const sphereGeometry = new THREE.SphereGeometry(radius);
    const sphereMaterial = new THREE.MeshStandardMaterial({ color: 0x3498db });
    this.sphere = new THREE.Mesh(sphereGeometry, sphereMaterial);
    this.scene.add(this.sphere);

    // Create physics sphere
    const sphereShape = new CANNON.Sphere(radius);
    this.sphereBody = new CANNON.Body({
      mass: 5,
      shape: sphereShape,
    });
    this.sphereBody.position.set(0, 5, 0);
    this.world.addBody(this.sphereBody);
  }

  setupLights() {
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    this.scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(5, 5, 5);
    this.scene.add(directionalLight);
  }

  setupControls() {
    this.camera.position.set(0, 5, 10);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
  }

  animate() {
    requestAnimationFrame(() => this.animate());

    // Update physics
    this.world.step(1 / 60);

    // Update visual sphere position
    this.sphere.position.copy(this.sphereBody.position);
    this.sphere.quaternion.copy(this.sphereBody.quaternion);

    // Update controls
    this.controls.update();

    // Render scene
    this.renderer.render(this.scene, this.camera);
  }
}

// Initialize demos when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  const physicsDemo = new PhysicsDemo('physics-demo');
  
  // Code syntax highlighting
  const physicsCode = document.getElementById('physics-code');
  physicsCode.textContent = `
// Physics Engine Core Example
class PhysicsWorld {
  constructor() {
    this.bodies = [];
    this.gravity = new Vector3(0, -9.81, 0);
    this.collisionDetector = new BroadphaseCollision();
  }

  step(deltaTime) {
    // Update forces
    this.applyGravity();
    
    // Detect collisions
    const collisions = this.collisionDetector.detectCollisions(this.bodies);
    
    // Resolve collisions
    this.resolveCollisions(collisions);
    
    // Update positions
    this.integrate(deltaTime);
  }
}`;

  const twinCode = document.getElementById('twin-code');
  twinCode.textContent = `
// Digital Twin Integration Example
class DigitalTwin {
  constructor(physicalSystem) {
    this.physicalSystem = physicalSystem;
    this.virtualModel = new PhysicsWorld();
    this.sensorData = new SensorInterface();
  }

  synchronize() {
    // Get real-world data
    const sensorReadings = this.sensorData.getCurrentReadings();
    
    // Update virtual model
    this.virtualModel.updateState(sensorReadings);
    
    // Predict future states
    const prediction = this.virtualModel.simulate(timeStep);
  }
}`;
});
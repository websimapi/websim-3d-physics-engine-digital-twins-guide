import * as THREE from 'https://cdn.skypack.dev/three@0.132.2';
import { OrbitControls } from 'https://cdn.skypack.dev/three@0.132.2/examples/jsm/controls/OrbitControls.js';

// Show loading indicator
const loadingIndicator = document.getElementById('loading');
loadingIndicator.style.display = 'block';

// Ensure CANNON is loaded
if (typeof CANNON === 'undefined') {
  throw new Error('CANNON.js not loaded! Please check your script includes.');
}

class PhysicsDemo {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    this.objects = [];
    this.parameters = {
      gravity: -9.82,
      restitution: 0.7,
      friction: 0.3,
      spawnHeight: 5
    };
    this.init();
    this.setupGUI();
    this.setupEventListeners();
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
    this.world.gravity.set(0, this.parameters.gravity, 0);
    this.world.broadphase = new CANNON.NaiveBroadphase();
    this.world.solver.iterations = 10;

    this.setupScene();
    this.setupLights();
    this.setupControls();
    this.animate();
  }

  setupGUI() {
    const gui = new dat.GUI({ autoPlace: false });
    document.getElementById('physics-parameters').appendChild(gui.domElement);
    
    gui.add(this.parameters, 'gravity', -20, 0).onChange(value => {
      this!._world.gravity.set(0, value, 0);
    });
    gui.add(this.parameters, 'restitution', 0, 1);
    gui.add(this.parameters, 'friction', 0, 1);
    gui.add(this.parameters, 'spawnHeight', 1, 10);
  }

  setupScene() {
    // Enhanced ground plane
    const groundGeometry = new THREE.PlaneGeometry(20, 20);
    const groundMaterial = new THREE.MeshStandardMaterial({ 
      color: 0x808080,
      roughness: 0.7,
      metalness: 0.3
    });
    this.ground = new THREE.Mesh(groundGeometry, groundMaterial);
    this.ground.rotation.x = -Math.PI / 2;
    this.scene.add(this.ground);

    // Physics ground
    const groundShape = new CANNON.Plane();
    const groundBody = new CANNON.Body({ mass: 0 });
    groundBody.addShape(groundShape);
    groundBody.quaternion.setFromAxisAngle(new CANNON.Vec3(1, 0, 0), -Math.PI / 2);
    this.world.addBody(groundBody);

    // Add walls to contain objects
    this.addWalls();
  }

  addWalls() {
    const wallMaterial = new CANNON.Material();
    const wallShape = new CANNON.Plane();
    const walls = [
      { pos: [10, 0, 0], rot: [0, -Math.PI/2, 0] },
      { pos: [-10, 0, 0], rot: [0, Math.PI/2, 0] },
      { pos: [0, 0, 10], rot: [0, Math.PI, 0] },
      { pos: [0, 0, -10], rot: [0, 0, 0] }
    ];

    walls.forEach(wall => {
      const wallBody = new CANNON.Body({ mass: 0, material: wallMaterial });
      wallBody.addShape(wallShape);
      wallBody.position.set(...wall.pos);
      wallBody.quaternion.setFromEuler(...wall.rot);
      this.world.addBody(wallBody);
    });
  }

  addSphere() {
    const radius = 0.5;
    const sphereGeometry = new THREE.SphereGeometry(radius);
    const sphereMaterial = new THREE.MeshStandardMaterial({
      color: Math.random() * 0xffffff,
      metalness: 0.3,
      roughness: 0.4
    });
    const sphere = new THREE.Mesh(sphereGeometry, sphereMaterial);
    this.scene.add(sphere);

    const sphereShape = new CANNON.Sphere(radius);
    const sphereBody = new CANNON.Body({
      mass: 1,
      shape: sphereShape,
      material: new CANNON.Material({
        restitution: this.parameters.restitution,
        friction: this.parameters.friction
      })
    });
    
    sphereBody.position.set(
      (Math.random() - 0.5) * 5,
      this.parameters.spawnHeight,
      (Math.random() - 0.5) * 5
    );
    
    this.world.addBody(sphereBody);
    this.objects.push({ mesh: sphere, body: sphereBody });
  }

  addCube() {
    const size = 1;
    const geometry = new THREE.BoxGeometry(size, size, size);
    const material = new THREE.MeshStandardMaterial({
      color: Math.random() * 0xffffff,
      metalness: 0.3,
      roughness: 0.4
    });
    const cube = new THREE.Mesh(geometry, material);
    this.scene.add(cube);

    const cubeShape = new CANNON.Button(new CANNON.Vec3(size/2, size/2, size/2));
    const cubeBody = new CANNON.Body({
      mass: 1,
      shape: cubeShape,
      material: new CANNON.Material({
        restitution: this.parameters.restitution,
        friction: this.parameters.friction
      })
    });
    
    cubeBody.position.set(
      (Math.random() - 0.5) * 5,
      this.parameters.spawnHeight,
      (Math.random() - 0.5) * 5
    );
    
    this.world.addBody(cubeBody);
    this.objects.push({ mesh: cube, body: cubeBody });
  }

  setupEventListeners() {
    document.getElementById('add-sphere').addEventListener('click', () => this.addSphere());
    document.getElementById('add-cube').addEventListener('click', () => this.addCube());
    document.getElementById('reset-scene').addEventListener('click', () => this.resetScene());
  }

  resetScene() {
    this.objects.forEach(obj => {
      this.scene.remove(obj.mesh);
      this.world.remove(obj.body);
    });
    this.objects = [];
  }

  setupLights() {
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    this.scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(5, 5, 5);
    directionalLight.castShadow = true;
    this.scene.add(directionalLight);

    const hemisphereLight = new THREE.HemisphereLight(0xffffbb, 0x080820, 0.5);
    this.scene.add(hemisphereLight);
  }

  setupControls() {
    this.camera.position.set(0, 10, 15);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
  }

  animate() {
    requestAnimationFrame(() => this.animate());

    // Update physics
    this.world.step(1 / 60);

    // Update visual objects
    this.objects.forEach(obj => {
      obj.mesh.position.copy(obj.body.position);
      obj.mesh.quaternion.copy(obj.body.quaternion);
    });

    // Update controls
    this.controls.update();

    // Render scene
    this.renderer.render(this.scene, this.camera);
  }
}

class DigitalTwinDemo {
  constructor(realWorldId, digitalTwinId) {
    // Ensure elements exist before proceeding
    this.realWorldContainer = document.getElementById(realWorldId);
    this.twinContainer = document.getElementById(digitalTwinId);
    
    if (!this.realWorldContainer || !this.twinContainer) {
      throw new Error('Container elements not found!');
    }
    
    // Setup both scenes
    this.setupRealWorld();
    this.setupDigitalTwin();
    
    // Parameters that can diverge between real and virtual
    this.parameters = {
      gravity: -9.82,
      noise: 0.1,
      synchronizationRate: 1.0
    };
    
    this.setupGUI();
    this.animate();
  }

  setupRealWorld() {
    // Real world scene setup
    this.realScene = new THREE.Scene();
    this.realCamera = new THREE.PerspectiveCamera(
      75,
      this.realWorldContainer.clientWidth / this.realWorldContainer.clientHeight,
      0.1,
      1000
    );
    
    this.realRenderer = new THREE.WebGLRenderer({ antialias: true });
    this.realRenderer.setSize(
      this.realWorldContainer.clientWidth,
      this.realWorldContainer.clientHeight
    );
    this.realWorldContainer.appendChild(this.realRenderer.domElement);

    // Real world physics
    this.realWorld = new CANNON.World();
    this.realWorld.gravity.set(0, this.parameters.gravity, 0);
    
    // Real world controls
    this.realControls = new OrbitControls(this.realCamera, this.realRenderer.domElement);
    this.realCamera.position.set(5, 5, 5);
    
    this.setupRealWorldObjects();
  }

  setupDigitalTwin() {
    // Digital twin scene setup
    this.twinScene = new THREE.Scene();
    this.twinCamera = new THREE.PerspectiveCamera(
      75,
      this.twinContainer.clientWidth / this.twinContainer.clientHeight,
      0.1,
      1000
    );
    
    this.twinRenderer = new THREE.WebGLRenderer({ antialias: true });
    this.twinRenderer.setSize(
      this.twinContainer.clientWidth,
      this.twinContainer.clientHeight
    );
    this.twinContainer.appendChild(this.twinRenderer.domElement);

    // Twin physics
    this.twinWorld = new CANNON.World();
    this.twinWorld.gravity.set(0, this.parameters.gravity, 0);
    
    // Twin controls
    this.twinControls = new OrbitControls(this.twinCamera, this.twinRenderer.domElement);
    this.twinCamera.position.set(5, 5, 5);
    
    this.setupTwinObjects();
  }

  setupRealWorldObjects() {
    // Add pendulum to real world
    const sphereGeometry = new THREE.SphereGeometry(0.5);
    const sphereMaterial = new THREE.MeshPhongMaterial({ color: 0xff0000 });
    this.realPendulum = new THREE.Mesh(sphereGeometry, sphereMaterial);
    this.realScene.add(this.realPendulum);

    // Physics body for pendulum
    const sphereShape = new CANNON.Sphere(0.5);
    this.realPendulumBody = new CANNON.Body({
      mass: 1,
      shape: sphereShape,
      position: new CANNON.Vec3(0, 3, 0)
    });
    this.realWorld.addBody(this.realPendulumBody);

    // Add anchor point and constraint
    const pivotA = new CANNON.Vec3(0, 0, 0);
    const pivotB = new CANNON.Vec3(0, 2, 0);
    this.realConstraint = new CANNON.PointToPointConstraint(
      this.realPendulumBody,
      pivotA,
      new CANNON.Body({ mass: 0 }),
      pivotB
    );
    this.realWorld.addConstraint(this.realConstraint);

    this.setupLights(this.realScene);
  }

  setupTwinObjects() {
    // Mirror setup from real world for digital twin
    const sphereGeometry = new THREE.SphereGeometry(0.5);
    const sphereMaterial = new THREE.MeshPhongMaterial({ color: 0x0000ff });
    this.twinPendulum = new THREE.Mesh(sphereGeometry, sphereMaterial);
    this.twinScene.add(this.twinPendulum);

    const sphereShape = new CANNON.Sphere(0.5);
    this.twinPendulumBody = new CANNON.Body({
      mass: 1,
      shape: sphereShape,
      position: new CANNON.Vec3(0, 3, 0)
    });
    this.twinWorld.addBody(this.twinPendulumBody);

    const pivotA = new CANNON.Vec3(0, 0, 0);
    const pivotB = new CANNON.Vec3(0, 2, 0);
    this.twinConstraint = new CANNON.PointToPointConstraint(
      this.twinPendulumBody,
      pivotA,
      new CANNON.Body({ mass: 0 }),
      pivotB
    );
    this.twinWorld.addConstraint(this.twinConstraint);

    this.setupLights(this.twinScene);
  }

  setupLights(scene) {
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(5, 5, 5);
    scene.add(directionalLight);
  }

  setupGUI() {
    const gui = new dat.GUI({ autoPlace: false });
    document.getElementById('twin-parameters').appendChild(gui.domElement);
    
    gui.add(this.parameters, 'noise', 0, 0.5).name('Sensor Noise');
    gui.add(this.parameters, 'synchronizationRate', 0, 1).name('Sync Rate');
  }

  animate() {
    requestAnimationFrame(() => this.animate());

    // Step physics with added noise for "real world"
    this.realWorld.step(1/60);
    this.twinWorld.step(1/60);

    // Add some noise to real world to simulate sensor errors
    const noise = (Math.random() - 0.5) * this.parameters.noise;
    this.realPendulumBody.position.y += noise;

    // Sync digital twin based on sync rate
    if (Math.random() < this.parameters.synchronizationRate) {
      this.twinPendulumBody.position.copy(this.realPendulumBody.position);
      this.twinPendulumBody.velocity.copy(this.realPendulumBody.velocity);
    }

    // Update visuals
    this.realPendulum.position.copy(this.realPendulumBody.position);
    this.twinPendulum.position.copy(this.twinPendulumBody.position);

    // Update controls and render
    this.realControls.update();
    this.twinControls.update();
    
    this.realRenderer.render(this.realScene, this.realCamera);
    this.twinRenderer.render(this.twinScene, this.twinCamera);
  }
}

// Initialize when DOM is loaded and ensure all resources are available
window.addEventListener('load', () => {
  try {
    // Hide loading indicator
    loadingIndicator.style.display = 'none';
    
    // Initialize demos
    const physicsDemo = new PhysicsDemo('physics-demo');
    const twinDemo = new DigitalTwinDemo('real-world', 'digital-twin');
    
    // Update code examples
    updateCodeExamples();
  } catch (error) {
    console.error('Error initializing demos:', error);
    loadingIndicator.textContent = 'Error loading physics engine. Please refresh the page.';
  }
});

function updateCodeExamples() {
  const physicsCode = document.getElementById('physics-code');
  const twinCode = document.getElementById('twin-code');
  
  if (physicsCode && twinCode) {
    physicsCode.textContent = `
// Advanced Physics Engine Implementation
class PhysicsWorld {
  constructor() {
    this.bodies = [];
    this.gravity = new CANNON.Vec3(0, -9.81, 0);
    this.collisionDetector = new CANNON.NaiveBroadphase();
    this.constraintSolver = new CANNON.SequentialImpulseSolver();
    this.integrator = new CANNON.VerletIntegrator();
  }

  step(deltaTime) {
    // Apply external forces
    this.applyGravity();
    this.applyAerodynamics();
    
    // Broad phase collision detection
    const pairs = this.collisionDetector.detectCollisions(this.bodies);
    
    // Narrow phase collision detection
    const contacts = this.narrowPhaseDetection(pairs);
    
    // Solve constraints and collisions
    this.constraintSolver.solve(contacts, deltaTime);
    
    // Integrate positions and velocities
    this.integrator.integrate(this.bodies, deltaTime);
    
    // Update spatial partitioning
    this.updateBroadphase();
  }

  // Additional advanced physics methods...
}`;

    twinCode.textContent = `
// Advanced Digital Twin Implementation
class DigitalTwin {
  constructor(physicalSystem) {
    this.physicalSystem = physicalSystem;
    this.virtualModel = new CANNON.World();
    this.sensorNetwork = new SensorNetwork();
    this.stateEstimator = new KalmanFilter();
    this.predictionEngine = new MachineLearningPredictor();
  }

  synchronize() {
    // Get real-world sensor data
    const sensorData = this.sensorNetwork.gatherData();
    
    // Process and filter sensor data
    const filteredState = this.stateEstimator.update(sensorData);
    
    // Update virtual model state
    this.virtualModel.setState(filteredState);
    
    // Generate predictions
    const futurePredictions = this.predictionEngine.predict(
      this.virtualModel.getState(),
      this.getHistoricalData()
    );
    
    // Analyze divergence
    this.analyzeDivergence(filteredState, futurePredictions);
  }

  // Additional advanced twin methods...
}`;
  }
}

// Export classes for potential reuse
export { PhysicsDemo, DigitalTwinDemo };
import * as THREE from 'https://cdn.skypack.dev/three@0.132.2';
import { OrbitControls } from 'https://cdn.skypack.dev/three@0.132.2/examples/jsm/controls/OrbitControls.js';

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
      this.world.gravity.set(0, value, 0);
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

    const cubeShape = new CANNON.Box(new CANNON.Vec3(size/2, size/2, size/2));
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

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  const physicsDemo = new PhysicsDemo('physics-demo');
  
  // Update code examples with more detailed implementations
  const physicsCode = document.getElementById('physics-code');
  physicsCode.textContent = `
// Advanced Physics Engine Implementation
class PhysicsWorld {
  constructor() {
    this.bodies = [];
    this.gravity = new Vector3(0, -9.81, 0);
    this.collisionDetector = new BroadphaseCollision();
    this.constraintSolver = new SequentialImpulseSolver();
    this.integrator = new VerletIntegrator();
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

  const twinCode = document.getElementById('twin-code');
  twinCode.textContent = `
// Advanced Digital Twin Implementation
class DigitalTwin {
  constructor(physicalSystem) {
    this.physicalSystem = physicalSystem;
    this.virtualModel = new PhysicsWorld();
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
});
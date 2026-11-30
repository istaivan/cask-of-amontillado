import * as THREE from 'three';
import { CONFIG } from './config.js';

export class Minimap {
  constructor() {
    this.container = document.getElementById('minimap');
    this.width = 300;
    this.height = 260; // Accounting for header
    
    this.setupRenderer();
    this.setupScene();
    this.setupCamera();
    this.setupLights();
    this.createGrid();
    
    this.helperMarkers = [];
    this.playerMarker = null;
  }

  setupRenderer() {
    this.renderer = new THREE.WebGLRenderer({ 
      antialias: true,
      alpha: true 
    });
    this.renderer.setSize(this.width, this.height);
    this.renderer.setClearColor(0x000000, 0);
    this.container.appendChild(this.renderer.domElement);
  }

  setupScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0a0a0a);
  }

  setupCamera() {
    this.camera = new THREE.PerspectiveCamera(
      45,
      this.width / this.height,
      0.1,
      500
    );
    
    // Angled top-down view to show depth
    this.camera.position.set(60, 80, 60);
    this.camera.lookAt(0, -35, 0);
  }

  setupLights() {
    const ambientLight = new THREE.AmbientLight(0x404040, 2);
    this.scene.add(ambientLight);
    
    const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
    directionalLight.position.set(10, 20, 10);
    this.scene.add(directionalLight);
  }

  createGrid() {
    // Create a simplified representation of the underground
    const gridSize = CONFIG.GRID_SIZE * CONFIG.CELL_SIZE;
    const gridHelper = new THREE.GridHelper(gridSize, 20, 0x00ffff, 0x004444);
    gridHelper.position.y = 0;
    this.scene.add(gridHelper);
    
    // Depth grid
    const depthGrid = new THREE.GridHelper(gridSize, 20, 0x00ffff, 0x002222);
    depthGrid.position.y = -CONFIG.PLAYER_DEPTH * CONFIG.CELL_SIZE;
    this.scene.add(depthGrid);
    
    // Vertical lines showing depth
    const lineMaterial = new THREE.LineBasicMaterial({ 
      color: 0x004444,
      transparent: true,
      opacity: 0.3
    });
    
    for (let i = -gridSize/2; i <= gridSize/2; i += gridSize/20) {
      const points = [
        new THREE.Vector3(i, 0, 0),
        new THREE.Vector3(i, -CONFIG.PLAYER_DEPTH * CONFIG.CELL_SIZE, 0)
      ];
      const geometry = new THREE.BufferGeometry().setFromPoints(points);
      const line = new THREE.Line(geometry, lineMaterial);
      this.scene.add(line);
    }
    
    // Depth indicator box
    const boxGeometry = new THREE.BoxGeometry(
      gridSize * 0.9,
      CONFIG.PLAYER_DEPTH * CONFIG.CELL_SIZE,
      gridSize * 0.9
    );
    const boxMaterial = new THREE.MeshBasicMaterial({
      color: 0x001a1a,
      transparent: true,
      opacity: 0.1,
      wireframe: true
    });
    const box = new THREE.Mesh(boxGeometry, boxMaterial);
    box.position.y = -CONFIG.PLAYER_DEPTH * CONFIG.CELL_SIZE / 2;
    this.scene.add(box);
  }

  createPlayerMarker(player) {
    const geometry = new THREE.SphereGeometry(2, 16, 16);
    const material = new THREE.MeshBasicMaterial({
      color: CONFIG.COLORS.player,
      emissive: CONFIG.COLORS.player,
      emissiveIntensity: 1
    });
    
    this.playerMarker = new THREE.Mesh(geometry, material);
    
    // Add pulsing ring around player
    const ringGeometry = new THREE.RingGeometry(2, 4, 32);
    const ringMaterial = new THREE.MeshBasicMaterial({
      color: CONFIG.COLORS.player,
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide
    });
    const ring = new THREE.Mesh(ringGeometry, ringMaterial);
    ring.rotation.x = Math.PI / 2;
    this.playerMarker.add(ring);
    this.playerRing = ring;
    
    // Add beacon light
    const light = new THREE.PointLight(CONFIG.COLORS.player, 2, 30);
    this.playerMarker.add(light);
    
    this.scene.add(this.playerMarker);
    
    this.updatePlayerPosition(player);
  }

  createHelperMarker(helper, index) {
    const group = new THREE.Group();
    
    // Helper body
    const geometry = new THREE.ConeGeometry(1.5, 3, 8);
    const material = new THREE.MeshBasicMaterial({
      color: helper.color,
      emissive: helper.color,
      emissiveIntensity: 0.8
    });
    
    const mesh = new THREE.Mesh(geometry, material);
    mesh.rotation.x = Math.PI;
    group.add(mesh);
    
    // Trail line showing path
    const trailMaterial = new THREE.LineBasicMaterial({
      color: helper.color,
      transparent: true,
      opacity: 0.6,
      linewidth: 2
    });
    const trailGeometry = new THREE.BufferGeometry();
    const trailPoints = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, 0)];
    trailGeometry.setFromPoints(trailPoints);
    const trail = new THREE.Line(trailGeometry, trailMaterial);
    group.add(trail);
    
    // Helper light
    const light = new THREE.PointLight(helper.color, 1, 20);
    group.add(light);
    
    this.scene.add(group);
    
    this.helperMarkers.push({
      mesh: group,
      trail: trail,
      light: light,
      startY: 0,
      helper: helper
    });
  }

  updatePlayerPosition(player) {
    if (!this.playerMarker) return;
    
    const pos = player.getGridPosition();
    this.playerMarker.position.set(
      (pos.x - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE,
      pos.y * CONFIG.CELL_SIZE,
      (pos.z - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE
    );
  }

  updateHelperPositions(helpers) {
    helpers.forEach((helper, index) => {
      if (this.helperMarkers[index]) {
        const marker = this.helperMarkers[index];
        const pos = helper.getGridPosition();
        
        const worldX = (pos.x - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE;
        const worldY = pos.y * CONFIG.CELL_SIZE;
        const worldZ = (pos.z - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE;
        
        marker.mesh.position.set(worldX, worldY, worldZ);
        
        // Update trail
        if (!marker.startY) marker.startY = worldY;
        
        const trailStart = new THREE.Vector3(worldX, marker.startY, worldZ);
        const trailEnd = new THREE.Vector3(worldX, worldY, worldZ);
        const points = [
          trailStart.sub(marker.mesh.position),
          trailEnd.sub(marker.mesh.position)
        ];
        marker.trail.geometry.setFromPoints(points);
        
        // Pulse light when boosted
        if (helper.isBoosted) {
          marker.light.intensity = 1.5 + Math.sin(Date.now() * 0.01) * 0.5;
        } else {
          marker.light.intensity = 0.8;
        }
      }
    });
  }

  update(deltaTime) {
    // Rotate player ring
    if (this.playerRing) {
      this.playerRing.rotation.z += deltaTime * 2;
      this.playerRing.scale.set(
        1 + Math.sin(Date.now() * 0.003) * 0.2,
        1 + Math.sin(Date.now() * 0.003) * 0.2,
        1
      );
    }
    
    // Gentle camera rotation for better depth perception
    const time = Date.now() * 0.0002;
    this.camera.position.x = Math.cos(time) * 60;
    this.camera.position.z = Math.sin(time) * 60;
    this.camera.lookAt(0, -35, 0);
    
    this.renderer.render(this.scene, this.camera);
  }

  initialize(player, helpers) {
    this.createPlayerMarker(player);
    helpers.forEach((helper, index) => this.createHelperMarker(helper, index));
  }

  hide() {
    if (this.container) {
      this.container.style.display = 'none';
    }
  }

  show() {
    if (this.container) {
      this.container.style.display = 'block';
    }
  }
}

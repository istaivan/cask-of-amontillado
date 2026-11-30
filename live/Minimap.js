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
    // Dynamically sync markers for ALL recruited helpers (1..6) and prune dead ones
    if (!Array.isArray(helpers)) return;
    if (!this.helperMarkerMap) this.helperMarkerMap = new Map();

    // Remove markers for dead or removed helpers
    for (const [h, marker] of this.helperMarkerMap.entries()) {
      if (h.isDead || !helpers.includes(h)) {
        this.scene.remove(marker.mesh);
        this.helperMarkerMap.delete(h);
      }
    }

    helpers.forEach((helper, index) => {
      if (helper.isDead) return;
      let marker = this.helperMarkerMap.get(helper);
      if (!marker) {
        this.createHelperMarker(helper, index);
        marker = this.helperMarkers[this.helperMarkers.length - 1];
        this.helperMarkerMap.set(helper, marker);
      }
      const pos = helper.getGridPosition();
      const worldX = (pos.x - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE;
      const worldY = pos.y * CONFIG.CELL_SIZE;
      const worldZ = (pos.z - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE;

      marker.mesh.position.set(worldX, worldY, worldZ);

      if (marker.startY === 0) marker.startY = worldY;
      const trailStart = new THREE.Vector3(worldX, marker.startY, worldZ);
      const trailEnd = new THREE.Vector3(worldX, worldY, worldZ);
      marker.trail.geometry.setFromPoints([
        trailStart.sub(marker.mesh.position),
        trailEnd.sub(marker.mesh.position)
      ]);

      if (helper.fighting) {
        marker.light.intensity = 2.2 + Math.sin(Date.now() * 0.02) * 1.0;
      } else if (helper.isBoosted) {
        marker.light.intensity = 1.5 + Math.sin(Date.now() * 0.01) * 0.5;
      } else {
        marker.light.intensity = 0.8;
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
  
  updateEntities(hazardSystem, surfaceWar) {
    const now = Date.now();
    if (this.lastEntityUpdate && now - this.lastEntityUpdate < 200) return;
    this.lastEntityUpdate = now;

    // Dispose old entity markers cleanly (zero GPU leak!)
    if (!this.entityMarkers) this.entityMarkers = [];
    this.entityMarkers.forEach(m => {
      this.scene.remove(m);
      m.material?.dispose();
    });
    this.entityMarkers = [];
    if (!this.sharedDotGeo) {
      this.sharedDotGeo = new THREE.SphereGeometry(0.5, 6, 6);
    }
    
    // PSYCHIC CREATURES - purple gradient (brighter when absorbed into network!)
    if (hazardSystem?.psychicCreatures) {
      hazardSystem.psychicCreatures.forEach((c, i) => {
        const hue = c.absorbed ? 0.52 : (0.7 + (i % 8) * 0.05);
        const color = new THREE.Color().setHSL(hue, 0.9, c.absorbed ? 0.7 : 0.6);
        const m = this.addDot(c.baseX, c.baseY, c.baseZ, color.getHex(), c.absorbed ? 0.55 : 0.75, true);
        this.entityMarkers.push(m);
      });
    }
    
    // HOSTILE CREATURES - red-orange, brighter by Mark
    if (hazardSystem?.animals) {
      hazardSystem.animals.forEach(a => {
        if (!a.mesh) return;
        const mark = a.rank || a.mark || 1;
        const intensity = 0.4 + Math.min(0.45, mark * 0.04);
        const color = new THREE.Color().setHSL(0.05, 1.0, intensity);
        const m = this.addDot(a.mesh.position.x, a.mesh.position.y, a.mesh.position.z, 
                             color.getHex(), 0.6 + mark * 0.08, false);
        this.entityMarkers.push(m);
      });
    }
    
    // TANKS - green, brighter by Mark
    if (surfaceWar?.tanks) {
      surfaceWar.tanks.forEach(t => {
        if (!t.mesh) return;
        const mark = t.mark || 1;
        const intensity = 0.4 + Math.min(0.45, mark * 0.03);
        const color = new THREE.Color().setHSL(0.33, 0.9, intensity);
        const m = this.addDot(t.mesh.position.x, t.mesh.position.y, t.mesh.position.z,
                             color.getHex(), 1.0, true);
        this.entityMarkers.push(m);
      });
    }
    
    // TERMINATORS - red, brighter by Mark
    if (surfaceWar?.terminators) {
      surfaceWar.terminators.forEach(t => {
        if (t.isDead || !t.mesh) return;
        const mark = t.mark || 1;
        const intensity = 0.5 + Math.min(0.4, mark * 0.025);
        const color = new THREE.Color().setHSL(0.0, 1.0, intensity);
        const m = this.addDot(t.mesh.position.x, t.mesh.position.y, t.mesh.position.z,
                             color.getHex(), 1.2, true);
        this.entityMarkers.push(m);
      });
    }
    
    // GROUND SOLDIERS - small orange
    if (surfaceWar?.enemies) {
      surfaceWar.enemies.forEach(e => {
        if (!e.mesh) return;
        const m = this.addDot(e.mesh.position.x, e.mesh.position.y, e.mesh.position.z,
                             0xff8800, 0.45, false);
        this.entityMarkers.push(m);
      });
    }
  }
  
  addDot(x, y, z, color, size) {
    const mat = new THREE.MeshBasicMaterial({ color: color });
    const m = new THREE.Mesh(this.sharedDotGeo, mat);
    m.scale.setScalar(size);
    m.position.set(x, y, z);
    this.scene.add(m);
    return m;
  }

  initialize(player, helpers) {
    this.createPlayerMarker(player);
    this.helperMarkerMap = new Map();
    helpers.forEach((helper, index) => {
      this.createHelperMarker(helper, index);
      this.helperMarkerMap.set(helper, this.helperMarkers[this.helperMarkers.length - 1]);
    });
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

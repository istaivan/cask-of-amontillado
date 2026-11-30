import * as THREE from 'three';
import { CONFIG } from './config.js';

export class Underground {
  constructor(scene) {
    this.scene = scene;
    this.grid = {};  // Store dug-out cells
    this.dirtMeshes = [];
    this.tunnelMeshes = [];
    this.isVisible = true;
    
    this.createUnderground();
    this.createPlayerChamber();
  }

  hide() {
    this.dirtMeshes.forEach(mesh => {
      mesh.visible = false;
    });
    this.tunnelMeshes.forEach(mesh => {
      mesh.visible = false;
    });
    this.isVisible = false;
  }

  show() {
    this.dirtMeshes.forEach(mesh => {
      mesh.visible = true;
    });
    this.tunnelMeshes.forEach(mesh => {
      mesh.visible = true;
    });
    this.isVisible = true;
  }

  createUnderground() {
    // Create a large underground cross-section
    // Use larger chunks for better performance with the 100x80 grid
    
    const sliceZ = Math.floor(CONFIG.GRID_SIZE / 2);
    
    // Create layers with merged geometry for performance
    const layerSize = 10; // Merge 10x10 blocks into one mesh
    
    for (let lx = 0; lx < CONFIG.GRID_SIZE; lx += layerSize) {
      for (let ly = -CONFIG.GRID_DEPTH; ly < 1; ly += layerSize) {
        const geometry = new THREE.BoxGeometry(
          CONFIG.CELL_SIZE * layerSize * 0.95,
          CONFIG.CELL_SIZE * layerSize * 0.95,
          CONFIG.CELL_SIZE * 0.95
        );
        
        const worldX = (lx + layerSize / 2 - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE;
        const worldY = (ly + layerSize / 2) * CONFIG.CELL_SIZE;
        const worldZ = (sliceZ - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE;
        
        // Geological Catacomb Strata color bands (7 distinct subterranean layers from 0 to 70km!)
        const depthKm = Math.abs(ly);
        const strataPalette = [
          0x8B4513, // 0-10km: Catacomb Vaults (loam & brick)
          0x7A5C3E, // 10-20km: Nitre Caverns (crystalline saltpeter earth)
          0x5F6368, // 20-30km: Limestone Crypts (pale slate)
          0x3D2E4F, // 30-40km: Obsidian Veins (deep volcanic glass)
          0x2B2F3A, // 40-50km: Basalt Chasms (dark ironstone)
          0x4F2018, // 50-60km: Magma Conduits (warm ember rock)
          0x2A0E16  // 60-70km: Fortunato's Oubliette (crimson-black catacomb stone)
        ];
        const bandIdx = Math.min(strataPalette.length - 1, Math.floor(depthKm / 10));
        const color = new THREE.Color(strataPalette[bandIdx]);
        
        const material = new THREE.MeshStandardMaterial({
          color: color,
          roughness: 0.9,
          metalness: 0.1
        });
        
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(worldX, worldY, worldZ);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        
        this.scene.add(mesh);
        this.dirtMeshes.push(mesh);
      }
    }
    
    // Still track individual cells for digging
    for (let x = 0; x < CONFIG.GRID_SIZE; x++) {
      for (let y = -CONFIG.GRID_DEPTH; y < 1; y++) {
        const key = `${x},${y},${sliceZ}`;
        this.grid[key] = { x, y, z: sliceZ }; // Store position instead of mesh
      }
    }
  }

  createPlayerChamber() {
    // Create a small chamber where the player is trapped
    const chamberY = -CONFIG.PLAYER_DEPTH;
    const chamberX = Math.floor(CONFIG.GRID_SIZE / 2);
    const chamberZ = Math.floor(CONFIG.GRID_SIZE / 2);
    
    // Clear a 3x3 chamber
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = 0; dy <= 1; dy++) {
        for (let dz = -1; dz <= 1; dz++) {
          const key = `${chamberX + dx},${chamberY + dy},${chamberZ + dz}`;
          if (this.grid[key]) {
            this.scene.remove(this.grid[key]);
            delete this.grid[key];
          }
        }
      }
    }
    
    // Add chamber walls (stone)
    const wallMaterial = new THREE.MeshStandardMaterial({
      color: 0x444444,
      roughness: 0.8,
      metalness: 0.2
    });
    
    const wallGeometry = new THREE.BoxGeometry(CONFIG.CELL_SIZE * 4, CONFIG.CELL_SIZE * 3, 0.2);
    const backWall = new THREE.Mesh(wallGeometry, wallMaterial);
    backWall.position.set(
      (chamberX - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE,
      chamberY * CONFIG.CELL_SIZE,
      (chamberZ - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE - CONFIG.CELL_SIZE * 1.5
    );
    this.scene.add(backWall);
    
    // Add ambient light in chamber
    const chamberLight = new THREE.PointLight(CONFIG.COLORS.player, 2, 10);
    chamberLight.position.set(
      (chamberX - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE,
      chamberY * CONFIG.CELL_SIZE + CONFIG.CELL_SIZE,
      (chamberZ - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE
    );
    this.scene.add(chamberLight);
  }

  digCell(gridX, gridY, gridZ) {
    const key = `${gridX},${gridY},${gridZ}`;
    
    if (this.grid[key]) {
      delete this.grid[key];
      
      // Create tunnel marker with particle effect
      this.createTunnelMarker(gridX, gridY, gridZ);
      this.createDigParticles(gridX, gridY, gridZ);
    }
  }

  createTunnelMarker(gridX, gridY, gridZ) {
    const worldX = (gridX - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE;
    const worldY = gridY * CONFIG.CELL_SIZE;
    const worldZ = (gridZ - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE;
    
    const geometry = new THREE.BoxGeometry(
      CONFIG.CELL_SIZE * 0.85,
      CONFIG.CELL_SIZE * 0.85,
      CONFIG.CELL_SIZE * 0.85
    );
    const material = new THREE.MeshStandardMaterial({
      color: CONFIG.COLORS.tunnel,
      roughness: 0.95,
      emissive: 0x0a0a0a,
      emissiveIntensity: 0.5
    });
    
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(worldX, worldY, worldZ);
    this.tunnelMeshes.push(mesh);
    this.scene.add(mesh);
    
    // Add a glow effect to freshly dug tunnels
    const glowGeometry = new THREE.BoxGeometry(
      CONFIG.CELL_SIZE * 1.1,
      CONFIG.CELL_SIZE * 1.1,
      CONFIG.CELL_SIZE * 1.1
    );
    const glowMaterial = new THREE.MeshBasicMaterial({
      color: 0x444444,
      transparent: true,
      opacity: 0.3,
      wireframe: true
    });
    const glow = new THREE.Mesh(glowGeometry, glowMaterial);
    glow.position.copy(mesh.position);
    this.scene.add(glow);
    
    // Fade out the glow
    setTimeout(() => {
      const startTime = Date.now();
      const animate = () => {
        const elapsed = Date.now() - startTime;
        const progress = Math.min(elapsed / 1000, 1);
        glowMaterial.opacity = 0.3 * (1 - progress);
        
        if (progress < 1) {
          requestAnimationFrame(animate);
        } else {
          this.scene.remove(glow);
        }
      };
      animate();
    }, 500);
  }

  createDigParticles(gridX, gridY, gridZ) {
    // Create dirt particles flying out when cell is dug
    const worldX = (gridX - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE;
    const worldY = gridY * CONFIG.CELL_SIZE;
    const worldZ = (gridZ - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE;
    
    const particleCount = 8;
    for (let i = 0; i < particleCount; i++) {
      const geometry = new THREE.BoxGeometry(0.1, 0.1, 0.1);
      const material = new THREE.MeshBasicMaterial({
        color: CONFIG.COLORS.dirt
      });
      const particle = new THREE.Mesh(geometry, material);
      particle.position.set(worldX, worldY, worldZ);
      
      const velocity = new THREE.Vector3(
        (Math.random() - 0.5) * 2,
        Math.random() * 2,
        (Math.random() - 0.5) * 2
      );
      
      this.scene.add(particle);
      
      // Animate particle
      const startTime = Date.now();
      const animate = () => {
        const elapsed = (Date.now() - startTime) / 1000;
        const progress = Math.min(elapsed / 0.5, 1);
        
        particle.position.add(velocity.clone().multiplyScalar(0.016));
        velocity.y -= 0.05; // Gravity
        particle.rotation.x += 0.1;
        particle.rotation.y += 0.1;
        
        material.opacity = 1 - progress;
        material.transparent = true;
        
        if (progress < 1) {
          requestAnimationFrame(animate);
        } else {
          this.scene.remove(particle);
        }
      };
      animate();
    }
  }

  getPlayerPosition() {
    return {
      x: Math.floor(CONFIG.GRID_SIZE / 2),
      y: -CONFIG.PLAYER_DEPTH,
      z: Math.floor(CONFIG.GRID_SIZE / 2)
    };
  }
}

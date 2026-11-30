import * as THREE from 'three';
import { CONFIG } from './config.js';

export class Player {
  constructor(scene, gridPosition) {
    this.gridX = gridPosition.x;
    this.gridY = gridPosition.y;
    this.gridZ = gridPosition.z;
    
    this.createMesh();
    scene.add(this.mesh);
    
    this.time = 0;
  }

  createMesh() {
    const group = new THREE.Group();
    
    // Player body - a glowing figure showing isolation
    const bodyGeometry = new THREE.CapsuleGeometry(0.5, 1.5, 8, 8);
    const bodyMaterial = new THREE.MeshStandardMaterial({
      color: CONFIG.COLORS.player,
      emissive: CONFIG.COLORS.player,
      emissiveIntensity: 0.6,
      metalness: 0.5,
      roughness: 0.5
    });
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.position.y = 1;
    group.add(body);
    
    // Head
    const headGeometry = new THREE.SphereGeometry(0.4, 16, 16);
    const headMaterial = new THREE.MeshStandardMaterial({
      color: CONFIG.COLORS.player,
      emissive: CONFIG.COLORS.player,
      emissiveIntensity: 0.8
    });
    const head = new THREE.Mesh(headGeometry, headMaterial);
    head.position.y = 2.2;
    group.add(head);
    this.head = head;
    
    // Distress beacon light
    const beaconLight = new THREE.PointLight(CONFIG.COLORS.player, 3, 15);
    beaconLight.position.y = 2.5;
    group.add(beaconLight);
    this.beaconLight = beaconLight;
    
    // Position in world
    group.position.x = (this.gridX - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE;
    group.position.y = this.gridY * CONFIG.CELL_SIZE;
    group.position.z = (this.gridZ - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE;
    
    this.mesh = group;
  }

  update(deltaTime) {
    this.time += deltaTime;
    
    // Gentle idle animation - looking around anxiously
    if (this.head) {
      this.head.rotation.y = Math.sin(this.time * 0.5) * 0.3;
      this.head.position.y = 2.2 + Math.sin(this.time * 2) * 0.05;
    }
    
    // Pulsing beacon light showing distress
    if (this.beaconLight) {
      this.beaconLight.intensity = 3 + Math.sin(this.time * 3) * 1.5;
    }
  }

  celebrate() {
    // Victory animation when rescued
    if (this.mesh) {
      const startY = this.mesh.position.y;
      const duration = 1000;
      const startTime = Date.now();
      
      const animate = () => {
        const elapsed = Date.now() - startTime;
        const progress = elapsed / duration;
        
        if (progress < 1) {
          // Jump for joy
          this.mesh.position.y = startY + Math.sin(progress * Math.PI * 4) * 2;
          this.mesh.rotation.y += 0.1;
          requestAnimationFrame(animate);
        }
      };
      
      animate();
    }
  }

  getGridPosition() {
    return {
      x: this.gridX,
      y: this.gridY,
      z: this.gridZ
    };
  }
}

import * as THREE from 'three';
import { CONFIG } from './config.js';
import { selectTalentRank, getTalentRankData, formatHelperName } from './TalentRankSystem.js';

export class Helper {
  constructor(startX, startZ, color, name, greekLetter = null, incarnation = 1) {
    this.name = name;
    this.greekLetter = greekLetter; // Base Greek letter (e.g., 'Alpha')
    this.incarnation = incarnation;  // Incarnation number (starts at 1)
    this.color = color;
    this.type = CONFIG.HELPER_TYPES.DIGGER; // Default type
    
    // Talent Rank System (v4)
    this.talentRank = selectTalentRank();
    this.talentData = getTalentRankData(this.talentRank);
    this.displayName = formatHelperName(this.name, this.talentRank);
    
    console.log(`Helper created: ${this.displayName} (Rank ${this.talentRank})`);
    
    // Combat Stats (v11 - based on specialty & talent rank)
    this.calculateCombatStats();
    
    // Grid position (in cells)
    this.gridX = startX;
    this.gridY = 0;  // Start at surface
    this.gridZ = startZ;
    
    // Target position for smooth movement
    this.targetGridY = 0;
    
    // Digging state
    this.isDigging = true;
    this.digProgress = 0;
    this.cellsDigged = 0;
    this.speed = CONFIG.HELPER_DIG_SPEED;
    this.isBoosted = false;
    this.boostTimer = 0;
    
    // Life state
    this.isDead = false;
    this.fighting = false;
    
    // Create 3D representation
    this.createMesh();
  }
  
  calculateCombatStats() {
    const baseHP = 100;
    const baseDamage = 10;
    
    // Specialty modifiers
    const specialtyMods = {
      DIGGER: { hp: 1.0, damage: 1.0 },      // Balanced
      DEFENDER: { hp: 1.5, damage: 0.8 },    // Tanky, low damage
      FAST: { hp: 0.7, damage: 1.3 },        // Glass cannon
      ENGINEER: { hp: 1.2, damage: 0.9 },    // Slightly tanky
      PSYCHIC: { hp: 0.8, damage: 1.2 }      // High damage
    };
    
    // Talent rank modifiers (1-10): +10% per rank above 1
    const talentMod = 1.0 + (this.talentRank - 1) * 0.1;
    
    const spec = specialtyMods[this.type] || specialtyMods.DIGGER;
    
    this.maxHp = Math.floor(baseHP * spec.hp * talentMod);
    this.hp = this.maxHp;
    this.damage = baseDamage * spec.damage * talentMod;
    this.defense = Math.floor(5 * talentMod);
    
    // Combat effectiveness for Phase 2 conversion
    this.combatEffectiveness = talentMod;
  }

  createMesh() {
    // Helper body - a capsule-like character
    const group = new THREE.Group();
    
    // Body - larger for 100km scale
    const bodyGeometry = new THREE.CapsuleGeometry(0.6, 1.8, 8, 8);
    const bodyMaterial = new THREE.MeshStandardMaterial({ 
      color: this.color,
      emissive: this.color,
      emissiveIntensity: 0.5,
      metalness: 0.3,
      roughness: 0.7
    });
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.position.y = 1.2;
    group.add(body);
    this.body = body;
    
    // Drill/Shovel - larger and more prominent
    const drillGeometry = new THREE.ConeGeometry(0.4, 1.2, 8);
    const drillMaterial = new THREE.MeshStandardMaterial({ 
      color: 0xcccccc,
      metalness: 0.9,
      roughness: 0.1,
      emissive: 0x444444,
      emissiveIntensity: 0.2
    });
    const drill = new THREE.Mesh(drillGeometry, drillMaterial);
    drill.position.y = 0.3;
    drill.rotation.x = Math.PI;
    group.add(drill);
    this.drill = drill;
    
    // Light to show active status - scaled by talent rank
    const lightIntensity = 2 * this.talentData.glowIntensity;
    const light = new THREE.PointLight(this.color, lightIntensity, 8);
    light.position.y = 2;
    group.add(light);
    this.light = light;
    
    // Trail effect - visual line showing path dug
    const trailGeometry = new THREE.CylinderGeometry(0.3, 0.3, 0, 8);
    const trailMaterial = new THREE.MeshBasicMaterial({
      color: this.color,
      transparent: true,
      opacity: 0.4
    });
    const trail = new THREE.Mesh(trailGeometry, trailMaterial);
    group.add(trail);
    this.trail = trail;
    this.trailStartY = 0;
    
    // Smoke particles rising from digger (visual flair)
    this.smokeParticles = [];
    this.lastSmokeSpawn = 0;
    
    // Apply talent rank visual scaling
    group.scale.multiplyScalar(this.talentData.visualScale);
    
    this.mesh = group;
    this.updateMeshPosition();
  }

  updateMeshPosition() {
    if (this.mesh) {
      this.mesh.position.x = (this.gridX - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE;
      this.mesh.position.y = this.gridY * CONFIG.CELL_SIZE;
      this.mesh.position.z = (this.gridZ - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE;
    }
  }

  update(deltaTime) {
    if (!this.isDigging) return;
    
    // Update boost
    if (this.isBoosted) {
      this.boostTimer -= deltaTime;
      if (this.boostTimer <= 0) {
        this.isBoosted = false;
        this.speed = CONFIG.HELPER_DIG_SPEED;
      }
      // Pulse light when boosted
      this.light.intensity = 2.5 + Math.sin(Date.now() * 0.01) * 1;
      
      // Body pulses when boosted
      if (this.body) {
        const scale = 1 + Math.sin(Date.now() * 0.01) * 0.1;
        this.body.scale.set(scale, scale, scale);
      }
    } else {
      this.light.intensity = 1.5;
      if (this.body) {
        this.body.scale.set(1, 1, 1);
      }
    }
    
    // Animate drill rotation - faster when digging
    if (this.drill) {
      this.drill.rotation.z += deltaTime * 15;
    }
    
    // Dig downward
    this.digProgress += this.speed * deltaTime;
    
    if (this.digProgress >= 1.0) {
      this.digProgress = 0;
      this.gridY -= 1;  // Dig down one cell
      this.cellsDigged++;
      this.updateMeshPosition();
    }
    
    // Smooth interpolation
    const visualY = this.gridY - this.digProgress;
    this.mesh.position.y = visualY * CONFIG.CELL_SIZE;
    
    // Update trail to show progress
    if (this.trail) {
      if (this.trailStartY === 0) {
        this.trailStartY = this.mesh.position.y;
      }
      
      const trailLength = Math.abs(this.mesh.position.y - this.trailStartY);
      this.trail.geometry = new THREE.CylinderGeometry(0.25, 0.25, trailLength, 8);
      this.trail.position.y = (this.trailStartY + this.mesh.position.y) / 2 - this.mesh.position.y;
    }
    
    // Spawn smoke particles while digging
    const now = Date.now();
    if (now - this.lastSmokeSpawn > 100) { // Every 100ms
      this.spawnSmokeParticle();
      this.lastSmokeSpawn = now;
    }
    
    // Update existing smoke particles
    this.updateSmokeParticles(deltaTime);
  }
  
  spawnSmokeParticle() {
    // Create small smoke puff at digger's drill position
    const smokeGeometry = new THREE.SphereGeometry(0.15, 8, 8);
    const smokeMaterial = new THREE.MeshBasicMaterial({
      color: 0x888888,
      transparent: true,
      opacity: 0.5
    });
    const smoke = new THREE.Mesh(smokeGeometry, smokeMaterial);
    
    // Position at drill location with slight randomness
    smoke.position.copy(this.mesh.position);
    smoke.position.x += (Math.random() - 0.5) * 0.5;
    smoke.position.y += 0.3; // Just above drill
    smoke.position.z += (Math.random() - 0.5) * 0.5;
    
    // Store particle data
    smoke.userData = {
      velocity: {
        y: 1.5 + Math.random() * 0.5, // Rising speed
        x: (Math.random() - 0.5) * 0.3,
        z: (Math.random() - 0.5) * 0.3
      },
      age: 0,
      maxAge: 1.5 // 1.5 seconds lifetime
    };
    
    this.smokeParticles.push(smoke);
    
    // Add to parent scene (need to get scene reference)
    if (this.mesh.parent) {
      this.mesh.parent.add(smoke);
    }
  }
  
  updateSmokeParticles(deltaTime) {
    // Update and remove old smoke particles
    for (let i = this.smokeParticles.length - 1; i >= 0; i--) {
      const smoke = this.smokeParticles[i];
      const data = smoke.userData;
      
      // Update age
      data.age += deltaTime;
      
      if (data.age >= data.maxAge) {
        // Remove old particle
        if (smoke.parent) {
          smoke.parent.remove(smoke);
        }
        smoke.geometry.dispose();
        smoke.material.dispose();
        this.smokeParticles.splice(i, 1);
      } else {
        // Update position (rise upward)
        smoke.position.y += data.velocity.y * deltaTime;
        smoke.position.x += data.velocity.x * deltaTime;
        smoke.position.z += data.velocity.z * deltaTime;
        
        // Fade out over time
        const ageRatio = data.age / data.maxAge;
        smoke.material.opacity = 0.5 * (1 - ageRatio);
        
        // Grow slightly
        const scale = 1 + ageRatio * 0.5;
        smoke.scale.set(scale, scale, scale);
      }
    }
  }

  pause() {
    this.isDigging = false;
  }

  resume() {
    this.isDigging = true;
  }

  applyBoost(duration = CONFIG.BOOST_DURATION) {
    this.isBoosted = true;
    this.boostTimer = duration;
    this.speed = CONFIG.HELPER_BOOSTED_SPEED;
    
    // Visual feedback
    if (this.mesh) {
      this.mesh.scale.set(1.2, 1.2, 1.2);
      setTimeout(() => {
        if (this.mesh) this.mesh.scale.set(1, 1, 1);
      }, 200);
    }
  }

  applySlow(slowFactor = 0.5, duration = 3) {
    const originalSpeed = this.speed;
    this.speed = originalSpeed * slowFactor;
    
    setTimeout(() => {
      if (!this.isBoosted) {
        this.speed = CONFIG.HELPER_DIG_SPEED;
      }
    }, duration * 1000);
  }

  getCurrentDepth() {
    // Return depth with sub-cell precision for smoother display updates
    // gridY is negative (goes down), digProgress is 0-1 within current cell
    // When gridY=-5 and digProgress=0.5, we're at 5.5km depth
    return Math.abs(this.gridY) + this.digProgress;
  }

  getGridPosition() {
    return {
      x: this.gridX,
      y: this.gridY,
      z: this.gridZ
    };
  }

  hasReachedTarget(targetY) {
    // More forgiving check - within 1km of target (handles 0.01km increment precision)
    // Helper gridY is in km (e.g., -70.47), targetY is in km (e.g., -70)
    // Check if helper is at or past target depth
    return this.gridY <= targetY + 0.5; // Within 0.5km above target
  }
}

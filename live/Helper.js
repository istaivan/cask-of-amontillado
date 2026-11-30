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
    
    // Specialty modifiers (case-insensitive normalization for CONFIG.HELPER_TYPES)
    const specialtyMods = {
      DIGGER: { hp: 1.0, damage: 1.0 },      // Balanced
      DEFENDER: { hp: 1.5, damage: 0.8 },    // Tanky, low damage
      FAST: { hp: 0.7, damage: 1.3 },        // Glass cannon
      ENGINEER: { hp: 1.2, damage: 0.9 },    // Slightly tanky
      PSYCHIC: { hp: 0.8, damage: 1.2 }      // High damage
    };
    
    // Talent rank modifiers (1-10): +10% per rank above 1
    const talentMod = 1.0 + (this.talentRank - 1) * 0.1;
    
    const typeKey = String(this.type || 'DIGGER').toUpperCase();
    const spec = specialtyMods[typeKey] || specialtyMods.DIGGER;
    
    this.maxHp = Math.floor(baseHP * spec.hp * talentMod);
    this.hp = this.maxHp;
    this.damage = baseDamage * spec.damage * talentMod;
    this.defense = Math.floor(5 * talentMod);

    // Specialty base dig speed: Diggers dig 15% faster, Engineers 5% faster
    const digMul = typeKey === 'DIGGER' ? 1.15 : (typeKey === 'ENGINEER' ? 1.05 : 1.0);
    this.baseDigSpeed = CONFIG.HELPER_DIG_SPEED * digMul * (1 + (this.talentRank - 1) * 0.02);
    if (!this.isBoosted) {
      this.speed = this.baseDigSpeed;
    }

    // Combat effectiveness for Phase 2 conversion
    this.combatEffectiveness = talentMod;
  }

  takeDamage(rawAmount) {
    if (this.isDead) return false;
    if (this.invulnerable) return true; // Shielded!
    const armorMul = 1 - Math.min(0.9, this.armorReduction || 0);
    const defMit = Math.max(0.45, 1 - (this.defense || 5) * 0.015);
    const finalDmg = Math.max(4, rawAmount * armorMul * defMit);
    this.hp = Math.max(0, (this.hp ?? this.maxHp ?? 100) - finalDmg);
    this.updateHpBar();
    return this.hp > 0;
  }

  heal(amount) {
    if (this.isDead) return;
    this.hp = Math.min(this.maxHp || 100, (this.hp || 0) + amount);
    this.updateHpBar();
  }

  updateHpBar() {
    if (!this.hpBarFill || !this.hpBarGroup) return;
    const ratio = Math.max(0.02, (this.hp || 0) / Math.max(1, this.maxHp || 100));
    this.hpBarFill.scale.x = ratio;
    const col = ratio > 0.6 ? 0x00ff66 : (ratio > 0.3 ? 0xffcc00 : 0xff3322);
    this.hpBarFill.material.color.setHex(col);
    this.hpBarGroup.visible = this.fighting || ratio < 0.99;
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
    
    // Trail effect - unit-height cylinder scaled in update() (zero per-frame geometry allocation)
    const trailGeometry = new THREE.CylinderGeometry(0.25, 0.25, 1, 8);
    const trailMaterial = new THREE.MeshBasicMaterial({
      color: this.color,
      transparent: true,
      opacity: 0.4
    });
    const trail = new THREE.Mesh(trailGeometry, trailMaterial);
    trail.scale.y = 0.01;
    group.add(trail);
    this.trail = trail;
    this.trailStartY = 0;

    // Talent Rank 8-10 high-rank golden/prismatic aura halo ring(s)
    this.auraRings = [];
    if (this.talentRank >= 8) {
      const auraColor = this.talentRank === 10 ? 0x00ffff : (this.talentRank === 9 ? 0xffd700 : 0xffaa00);
      const ringGeo = new THREE.TorusGeometry(1.15, 0.08, 8, 24);
      const ringMat = new THREE.MeshBasicMaterial({
        color: auraColor,
        transparent: true,
        opacity: 0.8
      });
      const ring1 = new THREE.Mesh(ringGeo, ringMat);
      ring1.position.y = 1.4;
      ring1.rotation.x = Math.PI / 2;
      group.add(ring1);
      this.auraRings.push(ring1);

      if (this.talentRank === 10) {
        const ring2 = new THREE.Mesh(
          new THREE.TorusGeometry(1.35, 0.06, 8, 24),
          new THREE.MeshBasicMaterial({ color: 0xffd700, transparent: true, opacity: 0.75 })
        );
        ring2.position.y = 1.4;
        ring2.rotation.y = Math.PI / 3;
        group.add(ring2);
        this.auraRings.push(ring2);
      }
    }

    // Floating 3D HP bar (visible during combat or when injured!)
    const hpBarGroup = new THREE.Group();
    hpBarGroup.position.set(0, 3.2, 0);
    const hpBg = new THREE.Mesh(
      new THREE.PlaneGeometry(2.0, 0.24),
      new THREE.MeshBasicMaterial({ color: 0x220000, side: THREE.DoubleSide })
    );
    hpBarGroup.add(hpBg);
    const hpFill = new THREE.Mesh(
      new THREE.PlaneGeometry(1.9, 0.17),
      new THREE.MeshBasicMaterial({ color: 0x00ff66, side: THREE.DoubleSide })
    );
    hpFill.position.z = 0.02;
    hpBarGroup.add(hpFill);
    hpBarGroup.visible = false;
    group.add(hpBarGroup);
    this.hpBarGroup = hpBarGroup;
    this.hpBarFill = hpFill;

    // Smoke particles rising from digger (visual flair)
    this.smokeParticles = [];
    this.lastSmokeSpawn = 0;

    // Apply talent rank visual scaling
    this.baseScale = this.talentData.visualScale || 1.0;
    group.scale.setScalar(this.baseScale);
    
    this.mesh = group;
    this.updateMeshPosition();
  }

  setFightingVisual(active) {
    if (!this.body || !this.body.material) return;
    if (active) {
      this.body.material.emissive.setHex(0xff3300);
      this.body.material.emissiveIntensity = 1.1;
    } else {
      this.body.material.emissive.setHex(this.color);
      this.body.material.emissiveIntensity = 0.5;
    }
    this.updateHpBar();
  }

  updateMeshPosition() {
    if (this.mesh) {
      this.mesh.position.x = (this.gridX - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE;
      this.mesh.position.y = this.gridY * CONFIG.CELL_SIZE;
      this.mesh.position.z = (this.gridZ - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE;
    }
  }

  update(deltaTime) {
    // Update high-rank aura rings even while paused/fighting
    if (this.auraRings && this.auraRings.length > 0) {
      const t = Date.now() * 0.004;
      this.auraRings.forEach((ring, idx) => {
        ring.rotation.z += deltaTime * (idx === 0 ? 2.5 : -3.2);
        if (idx === 1) ring.rotation.x += deltaTime * 1.8;
        const pulse = 1.0 + Math.sin(t + idx) * 0.12;
        ring.scale.setScalar(pulse);
        if (this.talentRank === 10 && idx === 0) {
          ring.material.color.setHSL((t * 0.15) % 1, 1.0, 0.6);
        }
      });
    }

    if (!this.isDigging) return;
    
    // Update boost
    if (this.isBoosted) {
      this.boostTimer -= deltaTime;
      if (this.boostTimer <= 0) {
        this.isBoosted = false;
        this.speed = CONFIG.HELPER_DIG_SPEED;
      }
      // Pulse light when boosted
      this.light.intensity = 2.5 * this.talentData.glowIntensity + Math.sin(Date.now() * 0.01) * 1;
      
      // Body pulses when boosted
      if (this.body) {
        const scale = 1 + Math.sin(Date.now() * 0.01) * 0.1;
        this.body.scale.set(scale, scale, scale);
      }
    } else {
      const baseGlow = 1.5 * (this.talentData.glowIntensity || 1.0);
      this.light.intensity = this.talentRank >= 8
        ? baseGlow + Math.sin(Date.now() * 0.006) * 0.6
        : baseGlow;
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
    
    // Update trail without reallocating geometry
    if (this.trail) {
      if (this.trailStartY === 0) {
        this.trailStartY = this.mesh.position.y;
      }
      
      const trailLength = Math.max(0.01, Math.abs(this.mesh.position.y - this.trailStartY));
      this.trail.scale.y = trailLength / (this.baseScale || 1.0);
      this.trail.position.y = ((this.trailStartY + this.mesh.position.y) / 2 - this.mesh.position.y) / (this.baseScale || 1.0);
    }
    
    // Spawn smoke (or golden sparkle for Rank 8-10) particles while digging
    const now = Date.now();
    if (now - this.lastSmokeSpawn > 100) {
      this.spawnSmokeParticle();
      this.lastSmokeSpawn = now;
    }
    
    // Update existing smoke particles
    this.updateSmokeParticles(deltaTime);
  }
  
  spawnSmokeParticle() {
    // Golden/prismatic sparkles for Rank 8-10, standard drill smoke for Rank 1-7
    const isHighRank = this.talentRank >= 8;
    const smokeGeometry = new THREE.SphereGeometry(isHighRank ? 0.18 : 0.15, 6, 6);
    const smokeMaterial = new THREE.MeshBasicMaterial({
      color: isHighRank ? (this.talentRank === 10 ? 0x00ffff : 0xffd700) : 0x888888,
      transparent: true,
      opacity: isHighRank ? 0.85 : 0.5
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
    
    // Visual feedback (preserve talentData.visualScale)
    if (this.mesh) {
      const s = this.baseScale || this.talentData.visualScale || 1.0;
      this.mesh.scale.setScalar(s * 1.2);
      setTimeout(() => {
        if (this.mesh) this.mesh.scale.setScalar(s);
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

import * as THREE from 'three';
import { CONFIG } from './config.js';

export class SurfaceWar {
  constructor(scene, underground) {
    this.scene = scene;
    this.underground = underground;
    this.enemies = [];
    this.tanks = [];
    this.terminators = [];
    this.tracers = [];
    this.explosions = [];
    this.lastEnemySpawn = Date.now();
    this.lastTerminatorSpawn = Date.now();
    this.surfaceHelperStates = new Map(); // Track each helper's evasion state
    this.surfaceSmokes = [];
    this.warningLight = null;
    this.disposed = false;
    
    this.createWarZone();
    this.createTanks();
  }

  dispose() {
    this.disposed = true;
    this.surfaceSmokes.forEach(s => {
      if (s.mesh && s.mesh.parent) s.mesh.parent.remove(s.mesh);
    });
    this.surfaceSmokes = [];
    if (this.warningLight && this.warningLight.parent) {
      this.warningLight.parent.remove(this.warningLight);
    }
    this.warningLight = null;
  }

  createWarZone() {
    // Create surface battlefield indicators (driven by update(), zero leaked rAF/setInterval loops)
    const surfaceY = 2;
    
    for (let i = 0; i < 20; i++) {
      const geometry = new THREE.SphereGeometry(0.5, 8, 8);
      const material = new THREE.MeshBasicMaterial({
        color: 0x333333,
        transparent: true,
        opacity: 0.3
      });
      const smoke = new THREE.Mesh(geometry, material);
      smoke.position.set(
        (Math.random() - 0.5) * CONFIG.GRID_SIZE * CONFIG.CELL_SIZE,
        surfaceY + Math.random() * 3,
        (Math.random() - 0.5) * CONFIG.GRID_SIZE * CONFIG.CELL_SIZE
      );
      this.scene.add(smoke);
      this.surfaceSmokes.push({ mesh: smoke, surfaceY, startTime: Date.now() + Math.random() * 5000 });
    }
    
    const warningLight = new THREE.PointLight(0xff0000, 2, 30);
    warningLight.position.set(0, surfaceY + 5, 0);
    this.scene.add(warningLight);
    this.warningLight = warningLight;
  }

  createTanks() {
    // Create 3-4 tanks patrolling the surface
    for (let i = 0; i < 4; i++) {
      const tank = this.createTank(i);
      this.tanks.push(tank);
    }
  }

  createTank(index, helpers = []) {
    // Determine tank Mark based on deepest helper depth
    const deepestDepth = this.getDeepestHelperDepth(helpers);
    const mark = this.selectMarkLevel(deepestDepth);
    const effectiveness = 1.0 + (mark - 1) * 0.05; // +5% per mark
    
    const group = new THREE.Group();
    
    // Tank body (Mark I-XX scaling, darker armored plating, extra armor/twin barrels Mk.X+, energy core Mk.XV+)
    const markScale = 1.0 + (mark - 1) * 0.025;
    const armorShade = Math.max(0x0d, 0x2e - mark);
    const bodyColor = (armorShade << 16) | (armorShade << 8) | armorShade;
    const bodyGeometry = new THREE.BoxGeometry(2, 1, 3);
    const bodyMaterial = new THREE.MeshStandardMaterial({
      color: bodyColor,
      metalness: Math.min(0.98, 0.78 + mark * 0.01),
      roughness: Math.max(0.1, 0.32 - mark * 0.01),
      emissive: mark >= 15 ? 0x440000 : (mark >= 10 ? 0x220000 : 0x000000),
      emissiveIntensity: mark >= 15 ? 0.6 : 0.25
    });
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.position.y = 1;
    group.add(body);
    
    // Tank turret
    const turretGeometry = new THREE.CylinderGeometry(0.7, 0.9, 0.8, 8);
    const turretMaterial = new THREE.MeshStandardMaterial({
      color: 0x1a1a1a,
      metalness: 0.92,
      roughness: 0.18
    });
    const turret = new THREE.Mesh(turretGeometry, turretMaterial);
    turret.position.y = 1.9;
    group.add(turret);
    
    // Tank barrel (twin barrels for Mark X+)
    const barrelGeometry = new THREE.CylinderGeometry(0.15, 0.15, 2, 8);
    const barrel = new THREE.Mesh(barrelGeometry, turretMaterial);
    barrel.rotation.z = Math.PI / 2;
    barrel.position.set(1, 1.9, mark >= 10 ? 0.22 : 0);
    group.add(barrel);
    if (mark >= 10) {
      const barrel2 = new THREE.Mesh(barrelGeometry, turretMaterial);
      barrel2.rotation.z = Math.PI / 2;
      barrel2.position.set(1, 1.9, -0.22);
      group.add(barrel2);
      // Heavy reactive armor side skirts
      const skirtGeo = new THREE.BoxGeometry(0.2, 0.65, 2.8);
      const leftSkirt = new THREE.Mesh(skirtGeo, turretMaterial);
      leftSkirt.position.set(-1.1, 1.0, 0);
      group.add(leftSkirt);
      const rightSkirt = new THREE.Mesh(skirtGeo, turretMaterial);
      rightSkirt.position.set(1.1, 1.0, 0);
      group.add(rightSkirt);
    }
    if (mark >= 15) {
      // Glowing plasma core & crimson energy shield ring for Mark XV-XX
      const core = new THREE.Mesh(
        new THREE.SphereGeometry(0.35, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0xff2200 })
      );
      core.position.set(0, 2.45, 0);
      group.add(core);
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(1.7, 0.07, 6, 20),
        new THREE.MeshBasicMaterial({ color: 0xff4400, transparent: true, opacity: 0.65 })
      );
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 1.4;
      group.add(halo);
    }
    
    // Red targeting light (brighter at higher Marks)
    const light = new THREE.PointLight(0xff0000, 3 + mark * 0.25, 15 + mark * 0.5);
    light.position.set(0, 2.5, 0);
    group.add(light);
    group.scale.setScalar(markScale);
    
    // Position tank in patrol pattern
    const angle = (index / 4) * Math.PI * 2;
    const radius = 30;
    group.position.set(
      Math.cos(angle) * radius,
      1,
      Math.sin(angle) * radius
    );
    
    this.scene.add(group);
    
    return {
      mesh: group,
      turret: turret,
      barrel: barrel,
      light: light,
      patrolAngle: angle,
      patrolRadius: radius,
      patrolSpeed: 0.3 + Math.random() * 0.2,
      lastShot: Date.now(),
      target: null,
      mark: mark,
      effectiveness: effectiveness,
      points: Math.floor(500 * effectiveness), // Base 500, scales with Mark
      hp: Math.floor(100 * effectiveness),
      maxHp: Math.floor(100 * effectiveness)
    };
  }

  createEnemy() {
    // Ground soldier
    const geometry = new THREE.ConeGeometry(0.5, 1.5, 4);
    const material = new THREE.MeshStandardMaterial({
      color: CONFIG.COLORS.enemy,
      emissive: CONFIG.COLORS.enemy,
      emissiveIntensity: 0.5
    });
    
    const enemy = new THREE.Mesh(geometry, material);
    enemy.position.set(
      (Math.random() - 0.5) * CONFIG.GRID_SIZE * CONFIG.CELL_SIZE * 0.8,
      1,
      (Math.random() - 0.5) * CONFIG.GRID_SIZE * CONFIG.CELL_SIZE * 0.8
    );
    enemy.rotation.z = Math.PI;
    
    // Add targeting light
    const light = new THREE.PointLight(CONFIG.COLORS.enemy, 2, 8);
    light.position.y = 2;
    enemy.add(light);
    
    this.scene.add(enemy);
    this.enemies.push({
      mesh: enemy,
      light: light,
      targetHelper: null,
      speed: 8,
      lifetime: 10000,
      spawnTime: Date.now(),
      chaseTarget: null
    });
    
    return enemy;
  }

  createTerminator(helpers = []) {
    // Determine terminator Mark based on deepest helper depth
    const deepestDepth = this.getDeepestHelperDepth(helpers);
    const mark = this.selectMarkLevel(deepestDepth);
    const effectiveness = 1.0 + (mark - 1) * 0.05; // +5% per mark
    
    // Scary robotic digger - menacing appearance
    const group = new THREE.Group();
    
    // Main body - angular, threatening
    const bodyGeometry = new THREE.BoxGeometry(1.5, 2, 1.5);
    const bodyMaterial = new THREE.MeshStandardMaterial({
      color: CONFIG.COLORS.terminator,
      metalness: 0.9,
      roughness: 0.1,
      emissive: 0x330000,
      emissiveIntensity: 0.3
    });
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.position.y = 1;
    group.add(body);
    
    // Head - glowing red eye
    const headGeometry = new THREE.BoxGeometry(1, 1, 1);
    const head = new THREE.Mesh(headGeometry, bodyMaterial);
    head.position.y = 2.5;
    group.add(head);
    
    // Red glowing "eye" scanner
    const eyeGeometry = new THREE.BoxGeometry(0.8, 0.2, 0.1);
    const eyeMaterial = new THREE.MeshBasicMaterial({
      color: 0xff0000,
      emissive: 0xff0000,
      emissiveIntensity: 1
    });
    const eye = new THREE.Mesh(eyeGeometry, eyeMaterial);
    eye.position.set(0, 2.5, 0.5);
    group.add(eye);
    
    // Drill arms
    const drillGeometry = new THREE.ConeGeometry(0.2, 1, 6);
    const drillMaterial = new THREE.MeshStandardMaterial({
      color: 0x666666,
      metalness: 0.8,
      roughness: 0.2
    });
    
    const leftDrill = new THREE.Mesh(drillGeometry, drillMaterial);
    leftDrill.position.set(-1, 1, 0.5);
    leftDrill.rotation.z = -Math.PI / 2;
    group.add(leftDrill);
    
    const rightDrill = new THREE.Mesh(drillGeometry, drillMaterial);
    rightDrill.position.set(1, 1, 0.5);
    rightDrill.rotation.z = Math.PI / 2;
    group.add(rightDrill);
    
    // Weapon barrels on shoulders
    const weaponGeometry = new THREE.CylinderGeometry(0.15, 0.15, 0.8, 8);
    const weaponMaterial = new THREE.MeshStandardMaterial({
      color: 0x222222,
      metalness: 0.9
    });
    
    const leftWeapon = new THREE.Mesh(weaponGeometry, weaponMaterial);
    leftWeapon.position.set(-0.8, 2.2, 0.3);
    leftWeapon.rotation.x = Math.PI / 4;
    group.add(leftWeapon);
    
    const rightWeapon = new THREE.Mesh(weaponGeometry, weaponMaterial);
    rightWeapon.position.set(0.8, 2.2, 0.3);
    rightWeapon.rotation.x = Math.PI / 4;
    group.add(rightWeapon);
    
    // Menacing red glow + Mark I-XX visual progression
    const markScale = 1.0 + (mark - 1) * 0.025;
    if (mark >= 10) {
      const shoulderPlateGeo = new THREE.BoxGeometry(0.45, 0.55, 1.3);
      const lPlate = new THREE.Mesh(shoulderPlateGeo, bodyMaterial);
      lPlate.position.set(-0.95, 1.8, 0);
      group.add(lPlate);
      const rPlate = new THREE.Mesh(shoulderPlateGeo, bodyMaterial);
      rPlate.position.set(0.95, 1.8, 0);
      group.add(rPlate);
    }
    if (mark >= 15) {
      const chestCore = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.42, 0),
        new THREE.MeshBasicMaterial({ color: 0xff2244 })
      );
      chestCore.position.set(0, 1.2, 0.8);
      group.add(chestCore);
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(1.4, 0.06, 6, 20),
        new THREE.MeshBasicMaterial({ color: 0xff0044, transparent: true, opacity: 0.7 })
      );
      halo.position.y = 2.6;
      halo.rotation.x = Math.PI / 2;
      group.add(halo);
    }
    const light = new THREE.PointLight(0xff0000, 4 + mark * 0.3, 15 + mark * 0.5);
    light.position.y = 2.5;
    group.add(light);
    group.scale.setScalar(markScale);
    
    // Spawn on surface at random location
    group.position.set(
      (Math.random() - 0.5) * CONFIG.GRID_SIZE * CONFIG.CELL_SIZE * 0.6,
      0,
      (Math.random() - 0.5) * CONFIG.GRID_SIZE * CONFIG.CELL_SIZE * 0.6
    );
    
    this.scene.add(group);
    
    // Pick closest helper as target
    const targetHelper = this.findClosestHelper();
    
    const terminator = {
      mesh: group,
      body: body,
      eye: eye,
      leftDrill: leftDrill,
      rightDrill: rightDrill,
      leftWeapon: leftWeapon,
      rightWeapon: rightWeapon,
      light: light,
      gridX: Math.floor(group.position.x / CONFIG.CELL_SIZE + CONFIG.GRID_SIZE / 2),
      gridY: 0,
      gridZ: Math.floor(group.position.z / CONFIG.CELL_SIZE + CONFIG.GRID_SIZE / 2),
      targetHelper: targetHelper,
      lastShot: Date.now(),
      lastDig: Date.now(),
      isDead: false,
      spawnTime: Date.now(),
      mark: mark,
      effectiveness: effectiveness,
      points: Math.floor(1000 * effectiveness), // Base 1000, scales with Mark
      hp: Math.floor(200 * effectiveness),
      maxHp: Math.floor(200 * effectiveness)
    };
    
    this.terminators.push(terminator);
    return terminator;
  }

  findClosestHelper(helpers) {
    if (!helpers || helpers.length === 0) return null;
    
    let closest = null;
    let minDistance = Infinity;
    
    helpers.forEach(helper => {
      if (helper.isDead) return;
      const distance = Math.abs(helper.gridY); // Distance from surface
      if (distance < minDistance) {
        minDistance = distance;
        closest = helper;
      }
    });
    
    return closest;
  }

  createTracerBullet(startPos, endPos, color = 0xffff00) {
    // Glowing tracer bullet (color-coded for enemy fire, orange wide-shot, purple homing missile!)
    const direction = new THREE.Vector3().subVectors(endPos, startPos);
    const distance = Math.max(0.1, direction.length());
    direction.normalize();
    
    const geometry = new THREE.CylinderGeometry(0.06, 0.09, distance, 4);
    const material = new THREE.MeshBasicMaterial({
      color: color
    });
    
    const tracer = new THREE.Mesh(geometry, material);
    tracer.position.copy(startPos).add(direction.multiplyScalar(distance / 2));
    tracer.lookAt(endPos);
    tracer.rotateX(Math.PI / 2);
    
    // Add glow
    const light = new THREE.PointLight(color, 5, 10);
    light.position.copy(startPos);
    this.scene.add(light);
    
    this.scene.add(tracer);
    
    // Animate tracer flying
    const startTime = Date.now();
    const duration = 200; // 0.2 second flight
    
    const animate = () => {
      if (this.disposed) {
        this.scene.remove(tracer);
        this.scene.remove(light);
        geometry.dispose();
        material.dispose();
        return;
      }
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      if (progress < 1) {
        const currentPos = new THREE.Vector3().lerpVectors(startPos, endPos, progress);
        light.position.copy(currentPos);
        requestAnimationFrame(animate);
      } else {
        this.scene.remove(tracer);
        this.scene.remove(light);
        geometry.dispose();
        material.dispose();
      }
    };
    animate();
    
    return { mesh: tracer, light: light, endTime: Date.now() + duration };
  }

  getHelperEvasionState(helper) {
    if (!this.surfaceHelperStates.has(helper)) {
      this.surfaceHelperStates.set(helper, {
        evasionTimer: 0,
        evasionDirection: new THREE.Vector2(Math.random() - 0.5, Math.random() - 0.5).normalize(),
        lastEvasionChange: Date.now()
      });
    }
    return this.surfaceHelperStates.get(helper);
  }

  updateHelperEvasion(helper, deltaTime) {
    if (!helper || !helper.mesh || helper.isDead) return;
    
    const state = this.getHelperEvasionState(helper);
    const now = Date.now();
    
    // Change evasion direction every 1-2 seconds
    if (now - state.lastEvasionChange > 1000 + Math.random() * 1000) {
      state.evasionDirection = new THREE.Vector2(Math.random() - 0.5, Math.random() - 0.5).normalize();
      state.lastEvasionChange = now;
    }
    
    // Apply evasion movement (helpers dodge around while on surface)
    if (helper.gridY > -5) { // Only evade near surface
      const evasionSpeed = 0.3;
      helper.mesh.position.x += state.evasionDirection.x * evasionSpeed * deltaTime;
      helper.mesh.position.z += state.evasionDirection.y * evasionSpeed * deltaTime;
      
      // Keep within bounds
      const maxDistance = 40;
      if (Math.abs(helper.mesh.position.x) > maxDistance) {
        helper.mesh.position.x = Math.sign(helper.mesh.position.x) * maxDistance;
        state.evasionDirection.x *= -1;
      }
      if (Math.abs(helper.mesh.position.z) > maxDistance) {
        helper.mesh.position.z = Math.sign(helper.mesh.position.z) * maxDistance;
        state.evasionDirection.y *= -1;
      }
    }
  }

  attackHelper(helper, gameManager, isDefenderHelper = false, fromTerminator = false, attacker = null) {
    if (!helper || !helper.mesh || helper.isDead) return false;
    
    // Get Mark effectiveness multiplier from attacker (tank or terminator)
    const effectiveness = (attacker && attacker.effectiveness) ? attacker.effectiveness : 1.0;
    
    // CHECK BUFF SYSTEM FOR INVULNERABILITY OR ARMOR
    const damageReduction = gameManager.buffSystem.getDamageReduction(helper);
    if (damageReduction >= 1.0) {
      // Fully invulnerable (shield buff)
      return false;
    }
    
    // EARLY GAME GRACE PERIOD - First 15 seconds of game
    const gameElapsed = (Date.now() - gameManager.gameStartTime) / 1000; // seconds
    
    // Calculate early game protection based on:
    // 1. Time-based protection (first 15 seconds)
    // 2. Math question performance bonus
    // 3. Helper-specific multiplier (first digger gets full protection, others get half)
    
    // EARLY GAME PROTECTION: Extended to cover critical 0-10km zone
    // Changed from 15 seconds to depth-based (first 10km)
    let earlyGameProtection = 0;
    const depth = Math.abs(helper.gridY);
    
    if (depth < 10) {
      // Protection for first 10km (critical zone where tanks are deadly)
      // Base protection: 95% (was 80%)
      const baseProtection = 0.95;
      
      // Get math question performance (0.0 to 1.0) — uses asked/total cleanly!
      const stats = gameManager.questionGen.getStats();
      const qCount = stats.asked || stats.total || 0;
      const mathPerformance = qCount > 0 ? (stats.correct / qCount) : 0.5;
      
      // Math performance adds up to 10% extra protection (but capped at 99% total)
      const mathBonus = mathPerformance * 0.10;
      
      // ALL helpers get equal protection
      const helperMultiplier = 1.0;
      
      // Fade protection slightly with depth (95% at 0km → 90% at 10km)
      const depthFade = 1.0 - (depth / 10) * 0.05; // 100% → 95%
      
      earlyGameProtection = (baseProtection + mathBonus) * helperMultiplier * depthFade;
    }
    
    // DEPTH-BASED PROTECTION: Additional protection as you go deeper
    let depthProtection = 0;
    
    if (helper.gridY < 0) {
      // Underground protection
      if (depth >= 5) {
        // Below 5km: Exponential protection increase
        // At 5km: ~95%, At 10km: ~98%, At 20km+: ~99%+
        const depthFactor = Math.min(depth / 5, 5); // Cap at 5x multiplier
        depthProtection = 0.95 * (1 + (depthFactor - 1) * 0.2); // Scales from 95% to 99%+
      } else {
        // 0-5km: Linear scaling from 75% to 95%
        // At 0km (surface): 75%
        // At 1km: 79%
        // At 2km: 83%
        // At 3km: 87%
        // At 4km: 91%
        // At 5km: 95%
        depthProtection = 0.75 + (depth / 5) * 0.20;
      }
    }
    
    // Base evasion on surface (only applies if at surface with no other protection)
    let baseEvasion = helper.gridY >= 0 ? 0.10 : 0; // 10% dodge chance at surface
    
    // Defender helpers get bonus
    const defenderBonus = isDefenderHelper ? 0.10 : 0;
    
    // Terminator shots are very inaccurate
    const terminatorPenalty = fromTerminator ? (1 - CONFIG.TERMINATOR_SHOT_ACCURACY) : 0;
    
    // BUFF ARMOR REDUCTION (if not invulnerable)
    const armorBonus = damageReduction;
    
    // Mark effectiveness reduces survival chance
    // Higher mark = more deadly
    // effectiveness: 1.0 (Mark I) to 1.95 (Mark XX)
    // effectivenessPenalty: 0 (Mark I) to -0.095 (Mark XX, -9.5%)
    const effectivenessPenalty = (effectiveness - 1.0) * 0.10; // 10% of effectiveness bonus
    
    // Total survival chance (cap at 99.5% to avoid complete invulnerability)
    const survivalChance = Math.min(
      earlyGameProtection + depthProtection + baseEvasion + defenderBonus + terminatorPenalty + armorBonus - effectivenessPenalty,
      0.995
    );
    
    if (Math.random() < survivalChance) {
      // Survived! Show appropriate feedback
      // Only show evasion messages, not explicit "early game protection" for first few km
      if (earlyGameProtection > 0 && depth < 3 && Math.random() < 0.15) {
        // Show generic evasion message for early game (15% chance to avoid spam)
        gameManager.showNotification(`🛡️ ${helper.displayName || helper.name} evaded enemy fire!`, 'success');
      } else if (armorBonus > 0) {
        gameManager.showNotification(`🛡️ ${helper.displayName || helper.name}'s armor absorbed the hit!`, 'success');
      }
      return false;
    }
    
    // Helper took a direct hit — deduct from specialty/rank-scaled HP before lethal kill!
    const rawDamage = (fromTerminator ? 55 : 42) * effectiveness;
    const survivedHit = helper.takeDamage ? helper.takeDamage(rawDamage) : false;
    if (survivedHit) {
      gameManager.showNotification(
        `💥 ${helper.displayName || helper.name} took fire (${Math.ceil(helper.hp)}/${helper.maxHp} HP left)!`,
        'warning'
      );
      return false;
    }

    this.killHelper(helper, gameManager);
    return true;
  }

  killHelper(helper, gameManager) {
    if (helper.isDead) return;
    
    helper.isDead = true;
    
    // Create death explosion
    this.createExplosion(helper.mesh.position);
    
    // Remove helper from scene
    if (helper.mesh) {
      this.scene.remove(helper.mesh);
    }
    
    // Clean up state
    this.surfaceHelperStates.delete(helper);
    
    // Show notification
    gameManager.showNotification(`💥 ${helper.displayName || helper.name} was killed by enemy fire!`, 'danger');
    
    // Remove from active helpers
    const index = gameManager.helpers.indexOf(helper);
    if (index > -1) {
      gameManager.helpers.splice(index, 1);
    }
  }

  killTerminator(terminator, gameManager) {
    if (terminator.isDead) return;
    
    terminator.isDead = true;
    
    // Big explosion for terminator death
    this.createExplosion(terminator.mesh.position);
    this.createExplosion(terminator.mesh.position); // Double explosion!
    
    // Remove from scene
    if (terminator.mesh) {
      this.scene.remove(terminator.mesh);
    }
    
    // Calculate points based on Mark level - 2% bonus per Mark
    const basePoints = CONFIG.TERMINATOR_KILL_POINTS;
    const markLevel = terminator.mark || 1;
    const markBonus = (markLevel - 1) * 0.02; // 2% per Mark above I
    const totalPoints = Math.floor(basePoints * (1 + markBonus));
    
    // Award points
    gameManager.addScore(totalPoints);
    
    // Show notification with Mark level (fixed toRoman -> toRomanNumeral)
    const markRoman = this.toRomanNumeral(markLevel);
    gameManager.showNotification(
      `🤖💥 Terminator Mark ${markRoman} destroyed! +${totalPoints} pts`,
      'success'
    );
    
    // Remove from array
    const index = this.terminators.indexOf(terminator);
    if (index > -1) {
      this.terminators.splice(index, 1);
    }
  }

  createExplosion(position) {
    const particleCount = 20;
    const particles = [];
    
    for (let i = 0; i < particleCount; i++) {
      const geometry = new THREE.SphereGeometry(0.2, 4, 4);
      const material = new THREE.MeshBasicMaterial({
        color: Math.random() > 0.5 ? 0xff6600 : 0xffff00
      });
      const particle = new THREE.Mesh(geometry, material);
      particle.position.copy(position);
      
      const velocity = new THREE.Vector3(
        (Math.random() - 0.5) * 5,
        Math.random() * 5 + 2,
        (Math.random() - 0.5) * 5
      );
      
      this.scene.add(particle);
      particles.push({ mesh: particle, velocity: velocity });
    }
    
    // Animate explosion
    const startTime = Date.now();
    const animate = () => {
      const elapsed = (Date.now() - startTime) / 1000;
      const progress = Math.min(elapsed / 1.0, 1);
      
      particles.forEach(p => {
        p.mesh.position.add(p.velocity.clone().multiplyScalar(0.016));
        p.velocity.y -= 0.1; // Gravity
        p.mesh.material.opacity = 1 - progress;
        p.mesh.material.transparent = true;
      });
      
      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        particles.forEach(p => this.scene.remove(p.mesh));
      }
    };
    animate();
    
    // Add flash light
    const flash = new THREE.PointLight(0xff6600, 15, 25);
    flash.position.copy(position);
    this.scene.add(flash);
    
    setTimeout(() => {
      this.scene.remove(flash);
    }, 200);
  }

  update(deltaTime, helpers, gameManager) {
    if (this.disposed) return;
    const now = Date.now();

    // Update rising surface war smoke & pulsing warning light (replaces leaked rAF/setInterval)
    for (const s of this.surfaceSmokes) {
      if (now > s.startTime) {
        s.mesh.position.y += 0.6 * deltaTime;
        s.mesh.material.opacity = Math.max(0, 0.3 * (1 - (s.mesh.position.y - s.surfaceY) / 10));
        if (s.mesh.position.y > s.surfaceY + 10) s.mesh.position.y = s.surfaceY;
      }
    }
    if (this.warningLight) {
      this.warningLight.intensity = 2.2 + Math.sin(now * 0.015) * 1.4;
    }
    
    // Update tanks - patrol and shoot
    this.tanks.forEach(tank => {
      // Patrol in circle
      tank.patrolAngle += tank.patrolSpeed * deltaTime;
      tank.mesh.position.x = Math.cos(tank.patrolAngle) * tank.patrolRadius;
      tank.mesh.position.z = Math.sin(tank.patrolAngle) * tank.patrolRadius;
      
      // Rotate turret to face center (where helpers are)
      tank.turret.rotation.y += deltaTime * 0.5;
      
      // Pulse light
      tank.light.intensity = 3 + Math.sin(now * 0.005) * 2;
      
      // Shoot at surface helpers (only effective within 5km of surface)
      if (now - tank.lastShot > 2000) { // Shoot every 2 seconds
        const surfaceHelpers = helpers.filter(h => !h.isDead && h.gridY > -5); // Only target within 5km
        if (surfaceHelpers.length > 0) {
          const target = surfaceHelpers[Math.floor(Math.random() * surfaceHelpers.length)];
          tank.lastShot = now;
          
          // Fire tracer from barrel tip
          const barrelTip = new THREE.Vector3();
          tank.barrel.getWorldPosition(barrelTip);
          barrelTip.x += 1;
          
          this.createTracerBullet(barrelTip, target.mesh.position.clone());
          
          // Check if hit
          const isDefender = target.type === CONFIG.HELPER_TYPES.DEFENDER;
          setTimeout(() => {
            if (this.attackHelper(target, gameManager, isDefender, false, tank)) {
              this.createExplosion(target.mesh.position);
            }
          }, 200);
        }
      }
    });
    
    // Spawn ground soldiers periodically
    if (now - this.lastEnemySpawn > CONFIG.ENEMY_SPAWN_INTERVAL * 1000) {
      this.lastEnemySpawn = now;
      
      const surfaceHelpers = helpers.filter(h => !h.isDead && h.gridY > -10);
      if (surfaceHelpers.length > 0) {
        const target = surfaceHelpers[Math.floor(Math.random() * surfaceHelpers.length)];
        const enemy = this.createEnemy();
        enemy.targetHelper = target;
        
        // Attack after delay (fixed enemy.mesh.position + scene.remove(enemy.mesh) leak!)
        setTimeout(() => {
          if (this.disposed) return;
          const isDefender = target.type === CONFIG.HELPER_TYPES.DEFENDER;
          if (!target.isDead && this.attackHelper(target, gameManager, isDefender)) {
            if (enemy.mesh) this.createExplosion(enemy.mesh.position);
          }
          if (enemy.mesh) this.scene.remove(enemy.mesh);
          const index = this.enemies.indexOf(enemy);
          if (index > -1) {
            this.enemies.splice(index, 1);
          }
        }, 3000);
      }
    }
    
    // Update ground soldiers - chase helpers
    this.enemies.forEach((enemy, index) => {
      // Remove old enemies
      if (now - enemy.spawnTime > enemy.lifetime) {
        this.scene.remove(enemy.mesh);
        this.enemies.splice(index, 1);
        return;
      }
      
      // Chase target helper
      if (enemy.targetHelper && !enemy.targetHelper.isDead) {
        const direction = new THREE.Vector3()
          .subVectors(enemy.targetHelper.mesh.position, enemy.mesh.position)
          .normalize();
        
        enemy.mesh.position.add(direction.multiplyScalar(enemy.speed * deltaTime));
        enemy.mesh.lookAt(enemy.targetHelper.mesh.position);
      }
      
      // Pulse enemy lights
      enemy.light.intensity = 2 + Math.sin(now * 0.01) * 1;
      
      // Rotate
      enemy.mesh.rotation.y += deltaTime * 2;
    });
    
    // Spawn Terminator bots periodically
    if (now - this.lastTerminatorSpawn > CONFIG.TERMINATOR_SPAWN_INTERVAL * 1000) {
      this.lastTerminatorSpawn = now;
      
      // Only spawn if helpers are underground
      const undergroundHelpers = helpers.filter(h => !h.isDead && h.gridY < -2);
      if (undergroundHelpers.length > 0) {
        const terminator = this.createTerminator(helpers);
        terminator.targetHelper = this.findClosestHelper(helpers);
        const markRoman = this.toRomanNumeral(terminator.mark);
        gameManager.showNotification(
          `🤖 Terminator Mark ${markRoman} deployed! (+${((terminator.effectiveness - 1) * 100).toFixed(0)}% combat power)`,
          'danger'
        );
      }
    }
    
    // Update terminators - dig toward helpers
    this.terminators.forEach((terminator, index) => {
      if (terminator.isDead) {
        this.terminators.splice(index, 1);
        return;
      }
      
      // Retarget if current target is dead
      if (!terminator.targetHelper || terminator.targetHelper.isDead) {
        terminator.targetHelper = this.findClosestHelper(helpers);
      }
      
      // Animate drills spinning
      terminator.leftDrill.rotation.x += deltaTime * 10;
      terminator.rightDrill.rotation.x += deltaTime * 10;
      
      // Pulse eye scanner
      const eyeIntensity = 0.5 + Math.sin(now * 0.01) * 0.5;
      terminator.eye.material.emissiveIntensity = eyeIntensity;
      terminator.light.intensity = 3 + eyeIntensity * 2;
      
      // Dig toward target helper
      if (terminator.targetHelper && !terminator.targetHelper.isDead && now - terminator.lastDig > 1000 / CONFIG.TERMINATOR_DIG_SPEED) {
        terminator.lastDig = now;
        
        const targetPos = terminator.targetHelper.getGridPosition();
        
        // Move toward target (slower than helpers!)
        if (terminator.gridY > targetPos.y) {
          // Dig down
          terminator.gridY--;
          this.underground.digCell(terminator.gridX, terminator.gridY, terminator.gridZ);
        } else if (Math.abs(terminator.gridX - targetPos.x) > 0) {
          // Move horizontally
          terminator.gridX += Math.sign(targetPos.x - terminator.gridX);
          this.underground.digCell(terminator.gridX, terminator.gridY, terminator.gridZ);
        } else if (Math.abs(terminator.gridZ - targetPos.z) > 0) {
          // Move in Z
          terminator.gridZ += Math.sign(targetPos.z - terminator.gridZ);
          this.underground.digCell(terminator.gridX, terminator.gridY, terminator.gridZ);
        }
        
        // Update mesh position
        terminator.mesh.position.set(
          (terminator.gridX - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE,
          terminator.gridY * CONFIG.CELL_SIZE,
          (terminator.gridZ - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE
        );
      }
      
      // Shoot at nearby helpers (very inaccurate!)
      if (terminator.targetHelper && !terminator.targetHelper.isDead && now - terminator.lastShot > CONFIG.TERMINATOR_SHOT_INTERVAL * 1000) {
        terminator.lastShot = now;
        
        const distance = Math.sqrt(
          Math.pow(terminator.gridX - terminator.targetHelper.getGridPosition().x, 2) +
          Math.pow(terminator.gridY - terminator.targetHelper.getGridPosition().y, 2) +
          Math.pow(terminator.gridZ - terminator.targetHelper.getGridPosition().z, 2)
        );
        
        // Only shoot if within range
        if (distance < 15) {
          // Fire from weapon barrels
          const weaponPos = new THREE.Vector3();
          terminator.leftWeapon.getWorldPosition(weaponPos);
          
          // Add inaccuracy to shot
          const inaccuracy = 5;
          const targetPos = terminator.targetHelper.mesh.position.clone();
          targetPos.x += (Math.random() - 0.5) * inaccuracy;
          targetPos.y += (Math.random() - 0.5) * inaccuracy;
          targetPos.z += (Math.random() - 0.5) * inaccuracy;
          
          this.createTracerBullet(weaponPos, targetPos);
          
          // Check if hit (very low accuracy!)
          const isDefender = terminator.targetHelper.type === CONFIG.HELPER_TYPES.DEFENDER;
          setTimeout(() => {
            if (terminator.targetHelper && !terminator.targetHelper.isDead) {
              if (this.attackHelper(terminator.targetHelper, gameManager, isDefender, true, terminator)) {
                this.createExplosion(terminator.targetHelper.mesh.position);
              }
            }
          }, 200);
        }
      }
    });
    
    // Update helper evasion movements
    helpers.forEach(helper => {
      if (!helper.isDead && helper.gridY > -5) {
        this.updateHelperEvasion(helper, deltaTime);
      }
    });
    
    // Clean up old tracers
    this.tracers = this.tracers.filter(tracer => {
      if (now > tracer.endTime) {
        this.scene.remove(tracer.mesh);
        if (tracer.light) this.scene.remove(tracer.light);
        return false;
      }
      return true;
    });
  }
  
  // Called when a psychic creature attacks a terminator
  creatureAttackTerminator(terminator, gameManager) {
    if (!terminator || terminator.isDead) return;
    
    // Psychic creatures are VERY effective against terminators!
    // 75% chance to destroy terminator
    if (Math.random() < 0.75) {
      this.killTerminator(terminator, gameManager);
      return true;
    }
    return false;
  }
  
  // MARK SYSTEM - Tanks and Terminators have Mark levels I-XX
  getDeepestHelperDepth(helpers) {
    if (!helpers || helpers.length === 0) return 0;
    return helpers.reduce((deepest, h) => {
      if (h.isDead) return deepest;
      const depth = Math.abs(h.gridY);
      return depth > deepest ? depth : deepest;
    }, 0);
  }
  
  selectMarkLevel(deepestDepth) {
    // Mark I-XX (1-20)
    // Probability: 0.8^(n-1) for Mark n (exponentially decreasing)
    // Depth bonus: +0.33% per km to higher mark chances
    
    const depthBonus = deepestDepth * 0.0033; // 0.33% per km
    
    // Calculate probabilities for each mark
    const probabilities = [];
    for (let n = 1; n <= 20; n++) {
      // Base probability: 0.8^(n-1)
      // Mark I: 0.8^0 = 1.0
      // Mark II: 0.8^1 = 0.8
      // Mark III: 0.8^2 = 0.64
      // Mark XX: 0.8^19 = 0.0144
      let prob = Math.pow(0.8, n - 1);
      
      // Add depth bonus (increases chance for higher marks)
      // This shifts probability toward higher marks as depth increases
      if (n > 1) {
        prob += depthBonus * (n - 1);
      }
      
      probabilities.push(prob);
    }
    
    // Normalize probabilities to sum to 1
    const total = probabilities.reduce((sum, p) => sum + p, 0);
    const normalized = probabilities.map(p => p / total);
    
    // Select mark based on weighted random
    const random = Math.random();
    let cumulative = 0;
    for (let i = 0; i < normalized.length; i++) {
      cumulative += normalized[i];
      if (random <= cumulative) {
        return i + 1; // Return mark number (1-20)
      }
    }
    
    return 1; // Fallback to Mark I
  }
  
  toRomanNumeral(num) {
    const romanNumerals = [
      'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X',
      'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX'
    ];
    return romanNumerals[num - 1] || 'I';
  }
}

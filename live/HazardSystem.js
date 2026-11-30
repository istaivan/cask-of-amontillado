import * as THREE from 'three';
import { CONFIG } from './config.js';
import { 
  selectCreatureType, 
  selectCreatureRank, 
  getCreatureFullName, 
  getCreatureStats,
  CREATURE_TYPES 
} from './CreatureVarietySystem.js';

export class HazardSystem {
  constructor(scene) {
    this.scene = scene;
    this.animals = [];
    this.obstacles = [];
    this.floods = [];
    this.psychicCreatures = [];
    this.activeIntervals = [];
    
    this.lastAnimalCheck = Date.now();
    this.lastHazardCheck = Date.now();
    this.lastPsychicCheck = Date.now();
  }

  dispose() {
    this.activeIntervals.forEach(id => clearInterval(id));
    this.activeIntervals = [];
  }

  createAnimal(depth, xPos, zPos) {
    // Create hostile underground creature with distinct 3D archetype geometry + HP bar + combat ring
    const typeKey = selectCreatureType();
    const rank = selectCreatureRank();
    const stats = getCreatureStats(typeKey, rank);
    const fullName = getCreatureFullName(typeKey, rank);
    const sz = stats.size;
    
    const group = new THREE.Group();
    const bodyMaterial = new THREE.MeshStandardMaterial({
      color: stats.color,
      emissive: stats.color,
      emissiveIntensity: stats.glowIntensity,
      roughness: 0.5,
      metalness: 0.25
    });

    // Archetype silhouette by species
    if (['PURPLE_WORM', 'ROCK_BORER', 'MAGMA_SERPENT', 'LEECH'].includes(typeKey)) {
      // Segmented burrowing worm
      for (let s = 0; s < 4; s++) {
        const seg = new THREE.Mesh(new THREE.SphereGeometry(sz * (1 - s * 0.14), 10, 10), bodyMaterial);
        seg.position.set(0, 0, -s * sz * 0.9);
        group.add(seg);
      }
    } else if (['CAVE_SPIDER', 'SCORPION', 'CENTIPEDE'].includes(typeKey)) {
      // Multi-legged arachnid/arthropod
      const thorax = new THREE.Mesh(new THREE.SphereGeometry(sz * 0.85, 10, 10), bodyMaterial);
      group.add(thorax);
      const abdomen = new THREE.Mesh(new THREE.SphereGeometry(sz * 1.05, 10, 10), bodyMaterial);
      abdomen.position.set(0, 0.1, -sz * 1.1);
      group.add(abdomen);
      const legGeo = new THREE.CylinderGeometry(sz * 0.08, sz * 0.05, sz * 1.6, 5);
      for (let side of [-1, 1]) {
        for (let l = -1; l <= 1; l++) {
          const leg = new THREE.Mesh(legGeo, bodyMaterial);
          leg.position.set(side * sz * 0.95, -sz * 0.2, l * sz * 0.55);
          leg.rotation.z = side * 0.85;
          group.add(leg);
        }
      }
    } else if (['CRYSTAL_GOLEM', 'STONE_BEETLE', 'HOOK_HORROR', 'UMBER_HULK'].includes(typeKey)) {
      // Angular armored/crystalline brute
      const core = new THREE.Mesh(new THREE.DodecahedronGeometry(sz * 1.1, 0), bodyMaterial);
      group.add(core);
      const crest = new THREE.Mesh(new THREE.OctahedronGeometry(sz * 0.55, 0), bodyMaterial);
      crest.position.set(0, sz * 0.95, 0);
      group.add(crest);
    } else if (['SHADOW_BAT', 'STIRGE', 'CAVE_DRAKE'].includes(typeKey)) {
      // Winged cave predator
      const torso = new THREE.Mesh(new THREE.ConeGeometry(sz * 0.7, sz * 1.8, 8), bodyMaterial);
      torso.rotation.x = Math.PI / 2;
      group.add(torso);
      const wingGeo = new THREE.BoxGeometry(sz * 2.4, sz * 0.08, sz * 0.8);
      const wings = new THREE.Mesh(wingGeo, bodyMaterial);
      wings.position.set(0, sz * 0.2, 0);
      group.add(wings);
    } else if (['SHRIEKER', 'MYCONID', 'GELATINOUS_SLIME'].includes(typeKey)) {
      // Fungal / gelatinous subterranean horror
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(sz * 0.45, sz * 0.65, sz * 1.2, 8), bodyMaterial);
      group.add(stalk);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(sz * 1.25, sz * 0.85, 10), bodyMaterial);
      cap.position.y = sz * 0.85;
      group.add(cap);
    } else {
      // Standard subterranean beast with horns
      const body = new THREE.Mesh(new THREE.SphereGeometry(sz, 14, 14), bodyMaterial);
      group.add(body);
      const hornGeo = new THREE.ConeGeometry(sz * 0.22, sz * 0.75, 6);
      for (const side of [-1, 1]) {
        const horn = new THREE.Mesh(hornGeo, bodyMaterial);
        horn.position.set(side * sz * 0.5, sz * 0.75, sz * 0.25);
        horn.rotation.z = -side * 0.35;
        group.add(horn);
      }
    }
    
    // Glowing eyes
    const eyeGeometry = new THREE.SphereGeometry(sz * 0.22, 8, 8);
    const eyeMaterial = new THREE.MeshBasicMaterial({ color: stats.eyeColor });
    const eye1 = new THREE.Mesh(eyeGeometry, eyeMaterial);
    eye1.position.set(-sz * 0.36, sz * 0.15, sz * 0.82);
    group.add(eye1);
    const eye2 = new THREE.Mesh(eyeGeometry, eyeMaterial);
    eye2.position.set(sz * 0.36, sz * 0.15, sz * 0.82);
    group.add(eye2);

    // Red combat danger aura ring on floor + floating HP bar
    const combatRing = new THREE.Mesh(
      new THREE.TorusGeometry(sz * 1.5, 0.08, 6, 20),
      new THREE.MeshBasicMaterial({ color: 0xff2200, transparent: true, opacity: 0.0 })
    );
    combatRing.rotation.x = Math.PI / 2;
    combatRing.position.y = -sz * 0.6;
    group.add(combatRing);

    const hpBarBg = new THREE.Mesh(
      new THREE.PlaneGeometry(sz * 2.2, 0.28),
      new THREE.MeshBasicMaterial({ color: 0x330000, side: THREE.DoubleSide })
    );
    hpBarBg.position.set(0, sz * 1.6, 0);
    group.add(hpBarBg);
    const hpBarFill = new THREE.Mesh(
      new THREE.PlaneGeometry(sz * 2.1, 0.2),
      new THREE.MeshBasicMaterial({ color: 0xff3300, side: THREE.DoubleSide })
    );
    hpBarFill.position.set(0, sz * 1.6, 0.02);
    group.add(hpBarFill);
    
    // Warning light - intensity varies by rank
    const light = new THREE.PointLight(stats.color, stats.glowIntensity * 3, 12);
    group.add(light);
    
    const worldX = (xPos - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE;
    const worldY = depth * CONFIG.CELL_SIZE;
    const worldZ = (zPos - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE;
    
    group.position.set(worldX, worldY, worldZ);
    
    this.scene.add(group);
    
    return {
      mesh: group,
      light: light,
      combatRing: combatRing,
      hpBarFill: hpBarFill,
      depth: depth,
      position: { x: xPos, z: zPos },
      aggressive: true,
      spawnTime: Date.now(),
      typeKey: typeKey,
      rank: rank,
      name: fullName,
      hp: stats.hp,
      maxHp: stats.hp,
      points: stats.points
    };
  }

  createObstacle(depth, xPos, zPos) {
    // Falling rock/boulder
    const geometry = new THREE.DodecahedronGeometry(1.2, 0);
    const material = new THREE.MeshStandardMaterial({
      color: CONFIG.COLORS.obstacle,
      roughness: 0.9,
      metalness: 0.2
    });
    
    const obstacle = new THREE.Mesh(geometry, material);
    
    const worldX = (xPos - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE;
    const worldY = (depth + 5) * CONFIG.CELL_SIZE; // Start above
    const worldZ = (zPos - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE;
    
    obstacle.position.set(worldX, worldY, worldZ);
    
    this.scene.add(obstacle);
    
    return {
      mesh: obstacle,
      targetY: depth * CONFIG.CELL_SIZE,
      fallSpeed: 2,
      position: { x: xPos, z: zPos },
      spawnTime: Date.now()
    };
  }

  createFlood(depth, xPos, zPos) {
    // Water flooding in
    const geometry = new THREE.BoxGeometry(
      CONFIG.CELL_SIZE * 3,
      CONFIG.CELL_SIZE * 2,
      CONFIG.CELL_SIZE * 3
    );
    const material = new THREE.MeshStandardMaterial({
      color: CONFIG.COLORS.flood,
      transparent: true,
      opacity: 0.6,
      emissive: CONFIG.COLORS.flood,
      emissiveIntensity: 0.2
    });
    
    const flood = new THREE.Mesh(geometry, material);
    
    const worldX = (xPos - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE;
    const worldY = depth * CONFIG.CELL_SIZE;
    const worldZ = (zPos - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE;
    
    flood.position.set(worldX, worldY, worldZ);
    
    this.scene.add(flood);
    
    return {
      mesh: flood,
      depth: depth,
      position: { x: xPos, z: zPos },
      spawnTime: Date.now()
    };
  }

  checkAnimalEncounter(helper, gameManager) {
    const helperDepth = Math.abs(helper.gridY);
    
    // Only spawn animals at certain depths
    if (helperDepth < CONFIG.ANIMAL_SPAWN_DEPTH) return;
    
    // Check if helper encounters an animal
    const nearbyAnimals = this.animals.filter(animal => {
      const dx = Math.abs(animal.position.x - helper.gridX);
      const dz = Math.abs(animal.position.z - helper.gridZ);
      const dy = Math.abs(animal.depth - helper.gridY);
      return dx < 2 && dz < 2 && dy < 2;
    });
    
    if (nearbyAnimals.length > 0 && !helper.fighting) {
      const animal = nearbyAnimals[0];
      
      // Defender helpers can fight back instantly
      if (helper.type === CONFIG.HELPER_TYPES.DEFENDER) {
        const pts = animal.points || CONFIG.CREATURE_DEFEATED_POINTS;
        this.removeAnimal(animal);
        gameManager.addScore(pts);
        gameManager.showNotification(`🛡️ ${helper.displayName || helper.name} slayed ${animal.name}! +${pts}`, 'success');
      } else {
        // Helper must stop and fight
        this.startFight(helper, animal, gameManager);
      }
    }
  }

  startFight(helper, animal, gameManager) {
    if (helper.fighting || helper.isDead) return;
    helper.fighting = true;
    helper.pause();
    if (helper.setFightingVisual) helper.setFightingVisual(true);
    if (animal.combatRing) animal.combatRing.material.opacity = 0.85;
    
    const helperLabel = helper.displayName || helper.name;
    gameManager.showNotification(`⚔️ ${helperLabel} engages ${animal.name} (${Math.ceil(animal.hp)} HP)!`, 'warning');
    
    // Stat-driven fight duration: stronger helpers finish fights faster!
    const helperDps = Math.max(8, (helper.damage || 10) * (1 + (gameManager.correctAnswerStreak || 0) * 0.08));
    const fightDuration = Math.max(2200, Math.min(6000, ((animal.hp || 40) / helperDps) * 1400));
    const fightStart = Date.now();
    
    // Create combat visual effect & live HP bar updates
    this.createCombatEffect(helper.mesh.position, animal.mesh.position, animal, fightStart, fightDuration);
    
    setTimeout(() => {
      if (helper.setFightingVisual) helper.setFightingVisual(false);
      if (helper.isDead || gameManager.isGameOver || gameManager.phase2System?.isActive) {
        helper.fighting = false;
        return;
      }
      // If creature was already blasted by a buff or psionic pulse, resume cleanly!
      if (!this.animals.includes(animal)) {
        helper.fighting = false;
        helper.resume();
        return;
      }

      // Real combat exchange: creature chips helper HP based on rank, mitigated by defense/armor/shield
      const beastHit = (18 + (animal.rank || 1) * 5) * (helper.type === CONFIG.HELPER_TYPES.DEFENDER ? 0.55 : 1.0);
      const mathBonus = Math.min(0.28, (gameManager.correctAnswerStreak || 0) * 0.07);
      const dodged = Math.random() < (0.35 + mathBonus);
      const survived = dodged || (helper.takeDamage ? helper.takeDamage(beastHit) : true);

      if (survived) {
        const basePoints = animal.points || CONFIG.CREATURE_DEFEATED_POINTS;
        const rankBonus = ((animal.rank || 1) - 1) * 0.05;
        const pts = Math.floor(basePoints * (1 + rankBonus));
        this.removeAnimal(animal);
        helper.fighting = false;
        helper.resume();
        gameManager.addScore(pts);
        const hpStr = `${Math.ceil(helper.hp)}/${helper.maxHp} HP`;
        gameManager.showNotification(`✓ ${helperLabel} slew ${animal.name}! +${pts} pts (${hpStr})`, 'success');
      } else {
        this.killHelperByAnimal(helper, animal, gameManager);
        this.removeAnimal(animal);
      }
    }, fightDuration);
  }

  createCombatEffect(pos1, pos2, animal = null, startTime = Date.now(), duration = 7000) {
    // Sparks/particles + floating HP bar depletion during fight
    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      if (animal && animal.hpBarFill) {
        const ratio = Math.max(0.05, 1 - elapsed / duration);
        animal.hpBarFill.scale.x = ratio;
      }
      if (animal && animal.combatRing) {
        animal.combatRing.rotation.z += 0.35;
      }
      for (let i = 0; i < 3; i++) {
        const geometry = new THREE.SphereGeometry(0.2, 4, 4);
        const material = new THREE.MeshBasicMaterial({
          color: Math.random() > 0.5 ? 0xff6600 : 0xffff00
        });
        const spark = new THREE.Mesh(geometry, material);
        
        const midX = (pos1.x + pos2.x) / 2 + (Math.random() - 0.5) * 2;
        const midY = (pos1.y + pos2.y) / 2 + (Math.random() - 0.5) * 2;
        const midZ = (pos1.z + pos2.z) / 2 + (Math.random() - 0.5) * 2;
        
        spark.position.set(midX, midY, midZ);
        this.scene.add(spark);
        
        setTimeout(() => {
          this.scene.remove(spark);
          geometry.dispose();
          material.dispose();
        }, 500);
      }
    }, 200);
    this.activeIntervals.push(interval);
    
    setTimeout(() => {
      clearInterval(interval);
    }, duration + 200);
  }

  checkObstacleCollision(helper, gameManager) {
    // Check if helper is hit by falling obstacle
    const nearbyObstacles = this.obstacles.filter(obs => {
      const dx = Math.abs(obs.position.x - helper.gridX);
      const dz = Math.abs(obs.position.z - helper.gridZ);
      const dy = Math.abs(obs.mesh.position.y / CONFIG.CELL_SIZE - helper.gridY);
      return dx < 1 && dz < 1 && dy < 2;
    });
    
    if (nearbyObstacles.length > 0) {
      const obstacle = nearbyObstacles[0];
      
      // Engineer helpers automatically clear obstacles & fortify the shaft
      const helperLabel = helper.displayName || helper.name;
      if (helper.type === CONFIG.HELPER_TYPES.ENGINEER) {
        this.removeObstacle(obstacle);
        gameManager.addScore(CONFIG.OBSTACLE_CLEARED_POINTS);
        gameManager.showNotification(`🔧 ${helperLabel} cleared & braced a rockfall! +${CONFIG.OBSTACLE_CLEARED_POINTS}`, 'success');
      } else if (helper.invulnerable) {
        this.removeObstacle(obstacle);
        gameManager.showNotification(`🔰 ${helperLabel}'s SHIELD shattered a falling boulder!`, 'success');
      } else {
        const helperDepth = Math.abs(helper.gridY);
        const depthPercent = helperDepth / CONFIG.PLAYER_DEPTH;
        const baseSurvival = 0.90 - (depthPercent * 0.35);
        const mathBonus = Math.min(0.32, (gameManager.correctAnswerStreak || 0) * 0.08);
        const survivalChance = Math.min(0.98, baseSurvival + mathBonus);
        const hitChance = 1 - survivalChance;
        
        if (Math.random() < hitChance) {
          this.removeObstacle(obstacle);
          const survived = helper.takeDamage ? helper.takeDamage(45) : false;
          if (survived) {
            gameManager.showNotification(`🪨 ${helperLabel} bruised by rockfall (${Math.ceil(helper.hp)}/${helper.maxHp} HP left)!`, 'warning');
          } else {
            this.killHelperByObstacle(helper, obstacle, gameManager);
          }
        } else {
          this.removeObstacle(obstacle);
          const bonusText = mathBonus > 0 ? ` (Math bonus: +${(mathBonus * 100).toFixed(0)}%)` : '';
          gameManager.showNotification(`💨 ${helperLabel} dodged a falling rock!${bonusText}`, 'success');
        }
      }
    }
  }

  checkFloodDanger(helper, gameManager) {
    const nearbyFloods = this.floods.filter(flood => {
      const dx = Math.abs(flood.position.x - helper.gridX);
      const dz = Math.abs(flood.position.z - helper.gridZ);
      const dy = Math.abs(flood.depth - helper.gridY);
      return dx < 3 && dz < 3 && dy < 2;
    });
    
    if (nearbyFloods.length > 0) {
      const flood = nearbyFloods[0];
      const helperLabel = helper.displayName || helper.name;
      if (helper.type === CONFIG.HELPER_TYPES.ENGINEER) {
        this.removeFlood(flood);
        gameManager.addScore(CONFIG.FLOOD_DRAINED_POINTS);
        gameManager.showNotification(`🔧 ${helperLabel} pumped out floodwater! +${CONFIG.FLOOD_DRAINED_POINTS}`, 'success');
      } else if (helper.invulnerable) {
        this.removeFlood(flood);
        gameManager.showNotification(`🔰 ${helperLabel}'s SHIELD parted the flood!`, 'success');
      } else {
        let survivalChance = 0.72 + Math.min(0.26, (gameManager.correctAnswerStreak || 0) * 0.07);
        survivalChance = Math.min(0.98, survivalChance);
        
        if (Math.random() > survivalChance) {
          this.removeFlood(flood);
          const survived = helper.takeDamage ? helper.takeDamage(40) : false;
          if (survived) {
            gameManager.showNotification(`🌊 ${helperLabel} weathered floodwater (${Math.ceil(helper.hp)}/${helper.maxHp} HP left)!`, 'warning');
          } else {
            this.killHelperByFlood(helper, gameManager);
          }
        } else {
          this.removeFlood(flood);
          gameManager.showNotification(`🏊 ${helperLabel} swam clear of floodwater!`, 'success');
        }
      }
    }
  }

  killHelperByAnimal(helper, animal, gameManager) {
    if (helper.isDead) return;
    helper.isDead = true;
    this.createDeathEffect(helper.mesh.position, CONFIG.COLORS.animal);
    if (helper.mesh) this.scene.remove(helper.mesh);
    gameManager.showNotification(`💀 ${helper.displayName || helper.name} fell to ${animal?.name || 'an underground creature'}!`, 'danger');
    const index = gameManager.helpers.indexOf(helper);
    if (index > -1) gameManager.helpers.splice(index, 1);
  }

  killHelperByObstacle(helper, obstacle, gameManager) {
    if (helper.isDead) return;
    helper.isDead = true;
    this.createDeathEffect(helper.mesh.position, CONFIG.COLORS.obstacle);
    if (helper.mesh) this.scene.remove(helper.mesh);
    gameManager.showNotification(`💀 ${helper.displayName || helper.name} was crushed by falling rocks!`, 'danger');
    const index = gameManager.helpers.indexOf(helper);
    if (index > -1) gameManager.helpers.splice(index, 1);
  }

  killHelperByFlood(helper, gameManager) {
    if (helper.isDead) return;
    helper.isDead = true;
    this.createDeathEffect(helper.mesh.position, CONFIG.COLORS.flood);
    if (helper.mesh) this.scene.remove(helper.mesh);
    gameManager.showNotification(`💀 ${helper.displayName || helper.name} drowned in floodwater!`, 'danger');
    const index = gameManager.helpers.indexOf(helper);
    if (index > -1) gameManager.helpers.splice(index, 1);
  }

  createDeathEffect(position, color) {
    const particles = [];
    for (let i = 0; i < 10; i++) {
      const geometry = new THREE.BoxGeometry(0.2, 0.2, 0.2);
      const material = new THREE.MeshBasicMaterial({ color: color });
      const particle = new THREE.Mesh(geometry, material);
      particle.position.copy(position);
      
      const velocity = new THREE.Vector3(
        (Math.random() - 0.5) * 3,
        Math.random() * 3,
        (Math.random() - 0.5) * 3
      );
      
      this.scene.add(particle);
      particles.push({ mesh: particle, velocity: velocity });
    }
    
    const startTime = Date.now();
    const animate = () => {
      const elapsed = (Date.now() - startTime) / 1000;
      const progress = Math.min(elapsed / 1.0, 1);
      
      particles.forEach(p => {
        p.mesh.position.add(p.velocity.clone().multiplyScalar(0.016));
        p.velocity.y -= 0.05;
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
  }

  removeAnimal(animal) {
    this.scene.remove(animal.mesh);
    const index = this.animals.indexOf(animal);
    if (index > -1) {
      this.animals.splice(index, 1);
    }
  }

  removeObstacle(obstacle) {
    this.scene.remove(obstacle.mesh);
    const index = this.obstacles.indexOf(obstacle);
    if (index > -1) {
      this.obstacles.splice(index, 1);
    }
  }

  removeFlood(flood) {
    this.scene.remove(flood.mesh);
    const index = this.floods.indexOf(flood);
    if (index > -1) {
      this.floods.splice(index, 1);
    }
  }

  createPsychicCreature(depth, xPos, zPos) {
    // Create neutral/peaceful psychic creature
    const group = new THREE.Group();
    
    // Glowing ethereal body
    const bodyGeometry = new THREE.OctahedronGeometry(0.6, 0);
    const bodyMaterial = new THREE.MeshStandardMaterial({
      color: CONFIG.COLORS.psychicCreature,
      emissive: CONFIG.COLORS.psychicCreature,
      emissiveIntensity: 0.8,
      transparent: true,
      opacity: 0.7
    });
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    group.add(body);
    
    // Psychic aura (rotating ring)
    const auraGeometry = new THREE.TorusGeometry(1.2, 0.1, 8, 16);
    const auraMaterial = new THREE.MeshBasicMaterial({
      color: CONFIG.COLORS.psychicCreature,
      transparent: true,
      opacity: 0.4
    });
    const aura = new THREE.Mesh(auraGeometry, auraMaterial);
    aura.rotation.x = Math.PI / 2;
    group.add(aura);
    
    // Pulsing light
    const light = new THREE.PointLight(CONFIG.COLORS.psychicCreature, 3, 15);
    group.add(light);
    
    const worldX = (xPos - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE;
    const worldY = depth * CONFIG.CELL_SIZE;
    const worldZ = (zPos - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE;
    
    group.position.set(worldX, worldY, worldZ);
    
    this.scene.add(group);
    
    // Pick random creature name
    const name = CONFIG.PSYCHIC_CREATURE_NAMES[
      Math.floor(Math.random() * CONFIG.PSYCHIC_CREATURE_NAMES.length)
    ];
    
    // Random wandering direction and speed
    const wanderAngle = Math.random() * Math.PI * 2;
    const wanderSpeed = 0.5 + Math.random() * 1.5; // 0.5-2.0 km per update
    
    return {
      mesh: group,
      light: light,
      aura: aura,
      body: body,
      depth: depth,
      position: { x: xPos, z: zPos },
      baseX: worldX,
      baseY: worldY,
      baseZ: worldZ,
      wanderAngle: wanderAngle,
      wanderSpeed: wanderSpeed,
      wanderTime: 0,
      name: name,
      spawnTime: Date.now(),
      trail: [] // For particle trail
    };
  }

  checkPsychicCreatureProximity(player, gameManager) {
    const playerPos = player.getGridPosition();
    
    // Check ONLY unabsorbed creatures in range — NEVER splice absorbed creatures out of the network!
    this.psychicCreatures.forEach((creature) => {
      if (creature.absorbed) return;
      const dx = Math.abs(creature.position.x - playerPos.x);
      const dz = Math.abs(creature.position.z - playerPos.z);
      const dy = Math.abs(creature.depth - playerPos.y);
      const distance = Math.sqrt(dx * dx + dz * dz + dy * dy);
      
      // If within psionic range, absorb into Fortunato's persistent psychic network!
      if (distance <= gameManager.recruitmentSystem.currentPsionicRange) {
        this.absorbPsychicCreature(creature, gameManager);
      }
    });
  }

  // Interactive Phase 1 Psionic Pulse ([F] or [Shift+P]): pulls free psychic creatures closer,
  // blasts nearby hostile beasts, and heals/boosts all living helpers!
  triggerPsionicPulse(player, helpers, gameManager) {
    const playerWorld = player.mesh.position.clone();
    let pulled = 0;
    let blasted = 0;

    // Pull free psychic creatures 45% closer to Fortunato's network
    this.psychicCreatures.forEach(c => {
      if (c.absorbed) return;
      c.baseX += (playerWorld.x - c.baseX) * 0.45;
      c.baseY += (playerWorld.y - c.baseY) * 0.45;
      c.baseZ += (playerWorld.z - c.baseZ) * 0.45;
      pulled++;
    });

    // Stun / damage hostile underground beasts across the catacombs
    for (let i = this.animals.length - 1; i >= 0; i--) {
      const a = this.animals[i];
      a.hp = (a.hp || 40) - 35;
      if (a.hpBarFill && a.maxHp) a.hpBarFill.scale.x = Math.max(0.05, a.hp / a.maxHp);
      this.createPsychicAttackVisual(playerWorld, a.mesh.position);
      if (a.hp <= 0) {
        const pts = a.points || CONFIG.CREATURE_DEFEATED_POINTS;
        this.removeAnimal(a);
        gameManager.addScore(pts);
        blasted++;
      }
    }

    // Heal & surge all living helpers
    let healed = 0;
    helpers.forEach(h => {
      if (!h.isDead) {
        if (h.heal) h.heal(25);
        if (h.applyBoost) h.applyBoost(4);
        healed++;
      }
    });

    // Expanding translucent psionic shockwave ring around Fortunato
    const waveGeo = new THREE.SphereGeometry(4, 16, 16);
    const waveMat = new THREE.MeshBasicMaterial({ color: 0x00ffaa, transparent: true, opacity: 0.5, wireframe: true });
    const wave = new THREE.Mesh(waveGeo, waveMat);
    wave.position.copy(playerWorld);
    this.scene.add(wave);
    const t0 = Date.now();
    const animWave = () => {
      const p = Math.min(1, (Date.now() - t0) / 900);
      wave.scale.setScalar(1 + p * 8);
      waveMat.opacity = 0.5 * (1 - p);
      if (p < 1) requestAnimationFrame(animWave);
      else {
        this.scene.remove(wave);
        waveGeo.dispose();
        waveMat.dispose();
      }
    };
    animWave();

    return { pulled, blasted, healed };
  }

  absorbPsychicCreature(creature, gameManager) {
    // Create absorption effect
    this.createAbsorptionEffect(creature.mesh.position, gameManager.player.mesh.position);
    
    // Convert creature to absorbed state (don't remove, keep in network!)
    creature.absorbed = true;
    creature.absorbedTime = Date.now();
    creature.targetCreature = null; // Will seek other creatures
    
    // Make creature smaller and more ethereal when absorbed
    creature.body.scale.setScalar(0.4);
    creature.aura.scale.setScalar(0.6);
    creature.mesh.material = new THREE.MeshBasicMaterial({
      color: CONFIG.COLORS.psychicCreature,
      transparent: true,
      opacity: 0.5,
      wireframe: false
    });
    
    // Boost psionic range (pass gameManager for UI update)
    gameManager.recruitmentSystem.addPsychicCreatureBoost(gameManager, creature);
    
    // Award points
    gameManager.addScore(CONFIG.PSYCHIC_CREATURE_POINTS);
    
    // Show notification
    gameManager.showNotification(
      `🧠 ${creature.name} absorbed! Range +${CONFIG.PSYCHIC_CREATURE_RANGE_BOOST}km! +${CONFIG.PSYCHIC_CREATURE_POINTS} points`,
      'psionic'
    );
  }

  createAbsorptionEffect(creaturePos, playerPos) {
    // Create stream of particles flowing from creature to player
    const particles = [];
    for (let i = 0; i < 20; i++) {
      const geometry = new THREE.SphereGeometry(0.15, 4, 4);
      const material = new THREE.MeshBasicMaterial({
        color: CONFIG.COLORS.psychicCreature,
        transparent: true,
        opacity: 1
      });
      const particle = new THREE.Mesh(geometry, material);
      particle.position.copy(creaturePos);
      
      this.scene.add(particle);
      particles.push({ mesh: particle, progress: i * 0.05 });
    }
    
    const startTime = Date.now();
    const duration = 1500; // 1.5 seconds
    
    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      particles.forEach(p => {
        // Interpolate between creature and player
        const t = Math.min(p.progress + progress, 1);
        p.mesh.position.lerpVectors(creaturePos, playerPos, t);
        
        // Fade out near end
        if (t > 0.8) {
          p.mesh.material.opacity = 1 - ((t - 0.8) / 0.2);
        }
      });
      
      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        particles.forEach(p => this.scene.remove(p.mesh));
      }
    };
    animate();
  }

  removePsychicCreature(creature) {
    this.scene.remove(creature.mesh);
    const index = this.psychicCreatures.indexOf(creature);
    if (index > -1) {
      this.psychicCreatures.splice(index, 1);
    }
  }

  createPsychicAttackVisual(creaturePos, terminatorPos) {
    // Create lightning bolt effect from creature to terminator
    const points = [];
    const segments = 8;
    
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const point = new THREE.Vector3().lerpVectors(creaturePos, terminatorPos, t);
      
      // Add zigzag effect
      if (i > 0 && i < segments) {
        point.x += (Math.random() - 0.5) * 2;
        point.y += (Math.random() - 0.5) * 2;
        point.z += (Math.random() - 0.5) * 2;
      }
      
      points.push(point);
    }
    
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.LineBasicMaterial({
      color: CONFIG.COLORS.psychicCreature,
      linewidth: 3
    });
    
    const lightning = new THREE.Line(geometry, material);
    this.scene.add(lightning);
    
    // Add glow
    const light = new THREE.PointLight(CONFIG.COLORS.psychicCreature, 10, 15);
    light.position.copy(terminatorPos);
    this.scene.add(light);
    
    // Remove after short time
    setTimeout(() => {
      this.scene.remove(lightning);
      this.scene.remove(light);
    }, 200);
  }

  update(deltaTime, helpers, gameManager) {
    const now = Date.now();
    
    // Spawn animals periodically
    if (now - this.lastAnimalCheck > CONFIG.ANIMAL_CHECK_INTERVAL * 1000) {
      this.lastAnimalCheck = now;
      
      helpers.forEach(helper => {
        if (helper.isDead) return;
        
        const helperDepth = Math.abs(helper.gridY);
        if (helperDepth >= CONFIG.ANIMAL_SPAWN_DEPTH && Math.random() < CONFIG.ANIMAL_SPAWN_CHANCE) {
          const animal = this.createAnimal(helper.gridY, helper.gridX, helper.gridZ);
          this.animals.push(animal);
        }
      });
    }
    
    // Spawn hazards
    if (now - this.lastHazardCheck > CONFIG.HAZARD_CHECK_INTERVAL * 1000) {
      this.lastHazardCheck = now;
      
      helpers.forEach(helper => {
        if (helper.isDead) return;
        
        // Random obstacle
        if (Math.random() < CONFIG.OBSTACLE_SPAWN_CHANCE) {
          const obstacle = this.createObstacle(helper.gridY, helper.gridX, helper.gridZ);
          this.obstacles.push(obstacle);
        }
        
        // Random flood
        if (Math.random() < CONFIG.FLOOD_SPAWN_CHANCE) {
          const flood = this.createFlood(helper.gridY, helper.gridX, helper.gridZ);
          this.floods.push(flood);
        }
      });
    }
    
    // Spawn psychic creatures
    if (now - this.lastPsychicCheck > CONFIG.PSYCHIC_CREATURE_CHECK_INTERVAL * 1000) {
      this.lastPsychicCheck = now;
      
      // Calculate dynamic spawn chance based on helper proximity and count
      const playerPos = gameManager.player.getGridPosition();
      const aliveHelpers = helpers.filter(h => !h.isDead);
      
      // Calculate average helper depth and proximity
      let totalDepth = 0;
      let helpersDigging = 0;
      aliveHelpers.forEach(helper => {
        const helperDepth = Math.abs(helper.gridY);
        if (helperDepth > 0) { // Only count helpers who have started digging
          totalDepth += helperDepth;
          helpersDigging++;
        }
      });
      
      let spawnChanceMultiplier = 1.0;
      
      if (helpersDigging > 0) {
        const avgDepth = totalDepth / helpersDigging;
        const depthPercent = avgDepth / CONFIG.PLAYER_DEPTH; // 0.0 at surface, 1.0 at player depth
        
        // Spawn chance increases with depth: 1x at surface → 5x at player depth
        const depthMultiplier = 1 + (depthPercent * 4);
        
        // Spawn chance increases with number of helpers: 1x for 1 helper → 3x for 6 helpers
        const helperMultiplier = 1 + (helpersDigging - 1) * 0.4;
        
        spawnChanceMultiplier = depthMultiplier * helperMultiplier;
      }
      
      const finalSpawnChance = CONFIG.PSYCHIC_CREATURE_BASE_SPAWN_CHANCE * spawnChanceMultiplier;
      
      // Random chance to spawn near player
      if (Math.random() < finalSpawnChance) {
        // Spawn somewhere around player (but outside current range)
        const range = gameManager.recruitmentSystem.currentPsionicRange;
        const angle = Math.random() * Math.PI * 2;
        const distance = range + 5 + Math.random() * 10; // 5-15km beyond current range
        
        const spawnX = Math.floor(playerPos.x + Math.cos(angle) * distance);
        const spawnZ = Math.floor(playerPos.z + Math.sin(angle) * distance);
        const spawnDepth = Math.floor(playerPos.y + (Math.random() - 0.5) * 10);
        
        // Clamp to grid
        const clampedX = Math.max(5, Math.min(CONFIG.GRID_SIZE - 5, spawnX));
        const clampedZ = Math.max(5, Math.min(CONFIG.GRID_SIZE - 5, spawnZ));
        const clampedDepth = Math.max(-CONFIG.GRID_DEPTH + 5, Math.min(-5, spawnDepth));
        
        const creature = this.createPsychicCreature(clampedDepth, clampedX, clampedZ);
        this.psychicCreatures.push(creature);
        
        gameManager.showNotification(
          `🔮 Psychic presence detected: ${creature.name} wandering underground...`,
          'info'
        );
      }
    }
    
    // Update animals (animate + allow Psionic helpers to fire ranged psychic bolts!)
    for (let ai = this.animals.length - 1; ai >= 0; ai--) {
      const animal = this.animals[ai];
      if (!animal || !animal.mesh) continue;
      animal.light.intensity = 2 + Math.sin(now * 0.01) * 1;
      animal.mesh.rotation.y += deltaTime;

      // Active Psionic Helper specialty: ranged psychic arc against nearby underground beasts!
      for (const helper of helpers) {
        if (helper.isDead || helper.type !== CONFIG.HELPER_TYPES.PSIONIC) continue;
        if (helper.lastPsionicBolt && now - helper.lastPsionicBolt < 2500) continue;
        if (!helper.mesh) continue;
        const dist = animal.mesh.position.distanceTo(helper.mesh.position);
        if (dist > 2.5 && dist < 14) {
          helper.lastPsionicBolt = now;
          this.createPsychicAttackVisual(helper.mesh.position, animal.mesh.position);
          animal.hp = (animal.hp || 40) - (helper.damage || 12) * 1.3;
          if (animal.hpBarFill && animal.maxHp) {
            animal.hpBarFill.scale.x = Math.max(0.05, animal.hp / animal.maxHp);
          }
          if (animal.hp <= 0) {
            const pts = animal.points || CONFIG.CREATURE_DEFEATED_POINTS;
            this.removeAnimal(animal);
            gameManager.addScore(pts);
            gameManager.showNotification(`🔮 ${helper.displayName || helper.name} zapped ${animal.name}! +${pts} pts`, 'psionic');
            break;
          }
        }
      }
    }
    
    // Update obstacles (falling)
    this.obstacles.forEach((obstacle, index) => {
      obstacle.mesh.position.y -= obstacle.fallSpeed * deltaTime;
      obstacle.mesh.rotation.x += deltaTime * 2;
      obstacle.mesh.rotation.z += deltaTime * 1.5;
      
      // Remove if fallen too far
      if (obstacle.mesh.position.y < obstacle.targetY - 10) {
        this.removeObstacle(obstacle);
      }
    });
    
    // Update floods (wave animation)
    this.floods.forEach(flood => {
      flood.mesh.position.y += Math.sin(now * 0.003) * 0.02;
      flood.mesh.material.opacity = 0.5 + Math.sin(now * 0.005) * 0.1;
    });
    
    // Update psychic creatures (wander, float, and pulse)
    this.psychicCreatures.forEach(creature => {
      creature.mesh.rotation.y += deltaTime * 0.5;
      creature.aura.rotation.z += deltaTime * 2;
      creature.light.intensity = 2 + Math.sin(now * 0.005) * 1.5;
      
      if (!creature.absorbed) {
        // Free-roaming creatures
        creature.body.scale.setScalar(1 + Math.sin(now * 0.008) * 0.1);
        
        // Check for nearby terminators and attack them!
        if (gameManager.surfaceWar && gameManager.surfaceWar.terminators) {
          gameManager.surfaceWar.terminators.forEach(terminator => {
            if (!terminator.isDead) {
              const terminatorPos = new THREE.Vector3(
                (terminator.gridX - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE,
                terminator.gridY * CONFIG.CELL_SIZE,
                (terminator.gridZ - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE
              );
              
              const distance = creature.mesh.position.distanceTo(terminatorPos);
              
              // If within 10km, attack the terminator!
              if (distance < 10 && (!creature.lastTerminatorAttack || now - creature.lastTerminatorAttack > 2000)) {
                creature.lastTerminatorAttack = now;
                
                // Create psychic attack visual
                this.createPsychicAttackVisual(creature.mesh.position, terminatorPos);
                
                // Attempt to destroy terminator
                if (gameManager.surfaceWar.creatureAttackTerminator(terminator, gameManager)) {
                  gameManager.showNotification(`✨ ${creature.name} destroyed a Terminator bot!`, 'success');
                }
              }
            }
          });
        }
        
        // Wandering movement in random direction
        creature.wanderTime += deltaTime;
        
        // Change direction occasionally
        if (creature.wanderTime > 3) {
          creature.wanderAngle += (Math.random() - 0.5) * Math.PI * 0.5;
          creature.wanderTime = 0;
        }
        
        // Move in wander direction
        const wanderX = Math.cos(creature.wanderAngle) * creature.wanderSpeed * deltaTime;
        const wanderZ = Math.sin(creature.wanderAngle) * creature.wanderSpeed * deltaTime;
        
        creature.baseX += wanderX;
        creature.baseZ += wanderZ;
      } else {
        // Absorbed creatures - seek other free creatures of same type
        const playerPos = gameManager.player.getGridPosition();
        const playerWorldPos = new THREE.Vector3(
          (playerPos.x - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE,
          playerPos.y * CONFIG.CELL_SIZE,
          (playerPos.z - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE
        );
        
        // Find nearest free creature of same type
        let nearestFree = null;
        let nearestDist = Infinity;
        
        this.psychicCreatures.forEach(other => {
          if (!other.absorbed && other.name === creature.name) {
            const dist = creature.mesh.position.distanceTo(other.mesh.position);
            if (dist < nearestDist) {
              nearestDist = dist;
              nearestFree = other;
            }
          }
        });
        
        if (nearestFree) {
          // Move slowly toward nearest free creature
          const direction = new THREE.Vector3()
            .subVectors(nearestFree.mesh.position, creature.mesh.position)
            .normalize();
          
          creature.baseX += direction.x * 0.3 * deltaTime;
          creature.baseZ += direction.z * 0.3 * deltaTime;
          creature.baseY += direction.y * 0.3 * deltaTime;
          
          creature.targetCreature = nearestFree;
        } else {
          // No free creatures, orbit player slowly
          const orbitSpeed = 0.1;
          const orbitRadius = 3;
          const angle = (now * 0.001 * orbitSpeed) + (creature.absorbedTime * 0.001);
          
          creature.baseX = playerWorldPos.x + Math.cos(angle) * orbitRadius;
          creature.baseZ = playerWorldPos.z + Math.sin(angle) * orbitRadius;
          creature.baseY = playerWorldPos.y + Math.sin(angle * 2) * 1;
        }
      }
      
      // Float up and down gently
      const floatOffset = Math.sin(now * 0.003 + creature.spawnTime * 0.001) * 0.3;
      
      creature.mesh.position.x = creature.baseX;
      creature.mesh.position.y = creature.baseY + floatOffset;
      creature.mesh.position.z = creature.baseZ;
      
      // Update grid position for proximity check
      creature.position.x = Math.floor((creature.baseX / CONFIG.CELL_SIZE) + (CONFIG.GRID_SIZE / 2));
      creature.position.z = Math.floor((creature.baseZ / CONFIG.CELL_SIZE) + (CONFIG.GRID_SIZE / 2));
      
      // Create trailing particles every few frames
      if (Math.random() < 0.3) {
        const trailGeometry = new THREE.SphereGeometry(0.15, 4, 4);
        const trailMaterial = new THREE.MeshBasicMaterial({
          color: CONFIG.COLORS.psychicCreature,
          transparent: true,
          opacity: 0.6
        });
        const trailParticle = new THREE.Mesh(trailGeometry, trailMaterial);
        trailParticle.position.copy(creature.mesh.position);
        
        this.scene.add(trailParticle);
        creature.trail.push({ mesh: trailParticle, time: now });
      }
      
      // Remove old trail particles
      creature.trail = creature.trail.filter(particle => {
        const age = now - particle.time;
        if (age > 1000) { // 1 second trail
          this.scene.remove(particle.mesh);
          return false;
        }
        // Fade out
        particle.mesh.material.opacity = 0.6 * (1 - age / 1000);
        return true;
      });
    });
    
    // Check psychic creature proximity
    this.checkPsychicCreatureProximity(gameManager.player, gameManager);
    
    // Check collisions
    helpers.forEach(helper => {
      if (!helper.isDead) {
        this.checkAnimalEncounter(helper, gameManager);
        this.checkObstacleCollision(helper, gameManager);
        this.checkFloodDanger(helper, gameManager);
      }
    });
  }
  
  toRoman(num) {
    const lookup = {M:1000,CM:900,D:500,CD:400,C:100,XC:90,L:50,XL:40,X:10,IX:9,V:5,IV:4,I:1};
    let roman = '';
    for (let i in lookup) {
      while (num >= lookup[i]) {
        roman += i;
        num -= lookup[i];
      }
    }
    return roman;
  }
}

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
    
    this.lastAnimalCheck = Date.now();
    this.lastHazardCheck = Date.now();
    this.lastPsychicCheck = Date.now();
  }

  createAnimal(depth, xPos, zPos) {
    // Create hostile underground creature with variety
    const typeKey = selectCreatureType();
    const rank = selectCreatureRank();
    const stats = getCreatureStats(typeKey, rank);
    const fullName = getCreatureFullName(typeKey, rank);
    
    const group = new THREE.Group();
    
    // Body - size and color vary by type and rank
    const bodyGeometry = new THREE.SphereGeometry(stats.size, 16, 16);
    const bodyMaterial = new THREE.MeshStandardMaterial({
      color: stats.color,
      emissive: stats.color,
      emissiveIntensity: stats.glowIntensity
    });
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    group.add(body);
    
    // Eyes (glowing) - color varies by type
    const eyeGeometry = new THREE.SphereGeometry(stats.size * 0.25, 8, 8);
    const eyeMaterial = new THREE.MeshBasicMaterial({ color: stats.eyeColor });
    
    const eye1 = new THREE.Mesh(eyeGeometry, eyeMaterial);
    eye1.position.set(-stats.size * 0.4, 0, stats.size * 0.8);
    group.add(eye1);
    
    const eye2 = new THREE.Mesh(eyeGeometry, eyeMaterial);
    eye2.position.set(stats.size * 0.4, 0, stats.size * 0.8);
    group.add(eye2);
    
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
        // Defender kills animal
        this.removeAnimal(animal);
        gameManager.addScore(CONFIG.CREATURE_DEFEATED_POINTS);
        gameManager.showNotification(`🛡️ ${helper.name} defended against underground creature! +${CONFIG.CREATURE_DEFEATED_POINTS}`, 'success');
      } else {
        // Helper must stop and fight
        this.startFight(helper, animal, gameManager);
      }
    }
  }

  startFight(helper, animal, gameManager) {
    helper.fighting = true;
    helper.pause();
    
    gameManager.showNotification(`⚔️ ${helper.name} is fighting an underground creature!`, 'warning');
    
    // Fight duration: 5-10 seconds
    const fightDuration = 5000 + Math.random() * 5000;
    
    // Create combat visual effect
    this.createCombatEffect(helper.mesh.position, animal.mesh.position);
    
    setTimeout(() => {
      if (helper.isDead) return;
      
      // Calculate survival chance based on math performance
      // Base 70% survival for all diggers (equal treatment)
      let survivalChance = 0.70;
      
      // Quadrupled effect of correct answers: +7% per correct answer (was ~1.75% before)
      const mathBonus = Math.min(0.28, gameManager.correctAnswerStreak * 0.07); // Max +28% at 4 streak
      survivalChance += mathBonus;
      
      // Cap at 98% (always some risk)
      survivalChance = Math.min(0.98, survivalChance);
      
      if (Math.random() < survivalChance) {
        // Helper wins
        this.removeAnimal(animal);
        helper.fighting = false;
        helper.resume();
        gameManager.addScore(CONFIG.CREATURE_DEFEATED_POINTS);
        const bonusText = mathBonus > 0 ? ` (Math bonus: +${(mathBonus * 100).toFixed(0)}%)` : '';
        gameManager.showNotification(`✓ ${helper.name} defeated the creature! +${CONFIG.CREATURE_DEFEATED_POINTS}${bonusText}`, 'success');
      } else {
        // Helper loses
        this.killHelperByAnimal(helper, animal, gameManager);
        this.removeAnimal(animal);
      }
    }, fightDuration);
  }

  createCombatEffect(pos1, pos2) {
    // Create sparks/particles between helper and animal during fight
    const interval = setInterval(() => {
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
        }, 500);
      }
    }, 200);
    
    // Stop after 10 seconds
    setTimeout(() => {
      clearInterval(interval);
    }, 10000);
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
      
      // Engineer helpers can clear obstacles
      if (helper.type === CONFIG.HELPER_TYPES.ENGINEER) {
        this.removeObstacle(obstacle);
        gameManager.addScore(CONFIG.OBSTACLE_CLEARED_POINTS);
        gameManager.showNotification(`🔧 ${helper.name} cleared a falling obstacle! +${CONFIG.OBSTACLE_CLEARED_POINTS}`, 'success');
      } else {
        // Calculate survival chance - equal base for all diggers
        const helperDepth = Math.abs(helper.gridY);
        const depthPercent = helperDepth / CONFIG.PLAYER_DEPTH; // 0.0 at surface, 1.0 at player
        
        // Base survival: 90% at surface → 50% at player depth (equal for all)
        const baseSurvival = 0.90 - (depthPercent * 0.40);
        
        // Quadrupled math bonus: +8% per correct answer
        const mathBonus = Math.min(0.32, gameManager.correctAnswerStreak * 0.08);
        
        const survivalChance = Math.min(0.98, baseSurvival + mathBonus);
        const hitChance = 1 - survivalChance;
        
        if (Math.random() < hitChance) {
          this.killHelperByObstacle(helper, obstacle, gameManager);
          this.removeObstacle(obstacle);
        } else {
          // Helper dodged it!
          this.removeObstacle(obstacle);
          const bonusText = mathBonus > 0 ? ` (Math bonus: +${(mathBonus * 100).toFixed(0)}%)` : '';
          gameManager.showNotification(`💨 ${helper.name} dodged a falling rock!${bonusText}`, 'success');
        }
      }
    }
  }

  checkFloodDanger(helper, gameManager) {
    // Check if helper is in flooded area
    const nearbyFloods = this.floods.filter(flood => {
      const dx = Math.abs(flood.position.x - helper.gridX);
      const dz = Math.abs(flood.position.z - helper.gridZ);
      const dy = Math.abs(flood.depth - helper.gridY);
      return dx < 3 && dz < 3 && dy < 2;
    });
    
    if (nearbyFloods.length > 0) {
      // Engineer can drain water
      if (helper.type === CONFIG.HELPER_TYPES.ENGINEER) {
        const flood = nearbyFloods[0];
        this.removeFlood(flood);
        gameManager.addScore(CONFIG.FLOOD_DRAINED_POINTS);
        gameManager.showNotification(`🔧 ${helper.name} drained floodwater! +${CONFIG.FLOOD_DRAINED_POINTS}`, 'success');
      } else {
        // Calculate survival chance - equal base for all diggers
        let survivalChance = 0.70; // Base 70% survival
        
        // Quadrupled math bonus: +8% per correct answer
        const mathBonus = Math.min(0.28, gameManager.correctAnswerStreak * 0.07);
        survivalChance = Math.min(0.98, survivalChance + mathBonus);
        
        if (Math.random() > survivalChance) {
          this.killHelperByFlood(helper, gameManager);
        } else {
          const bonusText = mathBonus > 0 ? ` (Math bonus: +${(mathBonus * 100).toFixed(0)}%)` : '';
          gameManager.showNotification(`🏊 ${helper.name} swam to safety!${bonusText}`, 'success');
        }
      }
    }
  }

  killHelperByAnimal(helper, animal, gameManager) {
    if (helper.isDead) return;
    helper.isDead = true;
    
    // Create struggle animation
    this.createDeathEffect(helper.mesh.position, CONFIG.COLORS.animal);
    
    if (helper.mesh) {
      this.scene.remove(helper.mesh);
    }
    
    gameManager.showNotification(`💀 ${helper.name} was killed by an underground creature!`, 'danger');
    
    const index = gameManager.helpers.indexOf(helper);
    if (index > -1) {
      gameManager.helpers.splice(index, 1);
    }
  }

  killHelperByObstacle(helper, obstacle, gameManager) {
    if (helper.isDead) return;
    helper.isDead = true;
    
    this.createDeathEffect(helper.mesh.position, CONFIG.COLORS.obstacle);
    
    if (helper.mesh) {
      this.scene.remove(helper.mesh);
    }
    
    gameManager.showNotification(`💀 ${helper.name} was crushed by falling rocks!`, 'danger');
    
    const index = gameManager.helpers.indexOf(helper);
    if (index > -1) {
      gameManager.helpers.splice(index, 1);
    }
  }

  killHelperByFlood(helper, gameManager) {
    if (helper.isDead) return;
    helper.isDead = true;
    
    this.createDeathEffect(helper.mesh.position, CONFIG.COLORS.flood);
    
    if (helper.mesh) {
      this.scene.remove(helper.mesh);
    }
    
    gameManager.showNotification(`💀 ${helper.name} drowned in floodwater!`, 'danger');
    
    const index = gameManager.helpers.indexOf(helper);
    if (index > -1) {
      gameManager.helpers.splice(index, 1);
    }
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
    
    // Check creatures in range
    this.psychicCreatures.forEach((creature, index) => {
      const dx = Math.abs(creature.position.x - playerPos.x);
      const dz = Math.abs(creature.position.z - playerPos.z);
      const dy = Math.abs(creature.depth - playerPos.y);
      const distance = Math.sqrt(dx * dx + dz * dz + dy * dy);
      
      // If within psionic range, absorb it
      if (distance <= gameManager.recruitmentSystem.currentPsionicRange) {
        this.absorbPsychicCreature(creature, gameManager);
        this.psychicCreatures.splice(index, 1);
      }
    });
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
    
    // Update animals (rotate and check combat with helpers)
    this.animals.forEach((animal, animalIndex) => {
      animal.light.intensity = 2 + Math.sin(now * 0.01) * 1;
      animal.mesh.rotation.y += deltaTime;
      
      // Check proximity to helpers for combat
      helpers.forEach(helper => {
        if (helper.isDead || helper.fighting) return;
        
        const helperPos = new THREE.Vector3(
          (helper.gridX - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE,
          helper.gridY * CONFIG.CELL_SIZE,
          (helper.gridZ - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE
        );
        
        const distance = animal.mesh.position.distanceTo(helperPos);
        
        // Within 5km = combat!
        if (distance < 5) {
          helper.fighting = true;
          
          // Helper deals damage based on combat stats
          const damage = helper.damage || 10;
          animal.hp -= damage * deltaTime;
          
          // Create combat effect
          this.createCombatEffect(helperPos, animal.mesh.position);
          
          if (animal.hp <= 0) {
            // Animal defeated!
            // Calculate points based on Mark/danger level - 2% bonus per level
            const basePoints = animal.points || CONFIG.CREATURE_DEFEATED_POINTS;
            const markLevel = animal.mark || animal.dangerRank || 1;
            const markBonus = (markLevel - 1) * 0.02; // 2% per Mark above I
            const totalPoints = Math.floor(basePoints * (1 + markBonus));
            
            gameManager.addScore(totalPoints);
            
            // Show notification with rank/mark
            const rankDisplay = animal.mark ? `Mark ${this.toRoman(animal.mark)}` : 
                               animal.dangerRank ? `Rank ${animal.dangerRank}` : '';
            const nameDisplay = rankDisplay ? `${animal.name} ${rankDisplay}` : animal.name;
            
            gameManager.showNotification(
              `💀 ${helper.displayName} defeated ${nameDisplay}! +${totalPoints} pts`,
              'success'
            );
            
            this.removeAnimal(animal);
            this.animals.splice(animalIndex, 1);
            helper.fighting = false;
          }
        }
      });
    });
    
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

import * as THREE from 'three';
import { CONFIG } from './config.js';
import { Helper } from './Helper.js';

export class RecruitmentSystem {
  constructor(scene, player) {
    this.scene = scene;
    this.player = player;
    this.psionicRange = CONFIG.INITIAL_PSIONIC_RANGE;
    this.currentPsionicRange = CONFIG.INITIAL_PSIONIC_RANGE; // Tracks total range including boosts
    this.psychicCreatureBoosts = 0; // Track boosts from creatures
    this.absorbedCreatures = []; // Track absorbed creatures for bulge visualization
    this.bulgeMeshes = []; // Visual bulge representations
    this.recruitmentPool = [];
    this.rangeVisualization = null;
    this.rainbowAnimation = null; // Track active rainbow animation
    this.answerRangeBonus = 0; // Range bonus from correct answer streaks
    
    this.createPsionicRangeVisualization();
    this.createRecruitmentPool();
  }

  createPsionicRangeVisualization() {
    // Create a glowing sphere showing psionic range
    const geometry = new THREE.SphereGeometry(this.psionicRange, 32, 32);
    const material = new THREE.MeshBasicMaterial({
      color: CONFIG.COLORS.psionicRange,
      transparent: true,
      opacity: 0.1,
      wireframe: true,
      side: THREE.DoubleSide
    });
    
    this.rangeVisualization = new THREE.Mesh(geometry, material);
    
    // Position at player's location
    const playerPos = this.player.getGridPosition();
    this.rangeVisualization.position.set(
      (playerPos.x - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE,
      playerPos.y * CONFIG.CELL_SIZE,
      (playerPos.z - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE
    );
    
    this.scene.add(this.rangeVisualization);
  }

  updatePsionicRange(newRange) {
    this.psionicRange = newRange;
    
    // Update visualization
    if (this.rangeVisualization) {
      this.scene.remove(this.rangeVisualization);
    }
    
    const geometry = new THREE.SphereGeometry(this.psionicRange, 32, 32);
    const material = new THREE.MeshBasicMaterial({
      color: CONFIG.COLORS.psionicRange,
      transparent: true,
      opacity: 0.15,
      wireframe: true,
      side: THREE.DoubleSide
    });
    
    this.rangeVisualization = new THREE.Mesh(geometry, material);
    const playerPos = this.player.getGridPosition();
    this.rangeVisualization.position.set(
      (playerPos.x - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE,
      playerPos.y * CONFIG.CELL_SIZE,
      (playerPos.z - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE
    );
    
    this.scene.add(this.rangeVisualization);
    
    // Start rainbow animation
    this.startRainbowAnimation();
  }

  startRainbowAnimation() {
    // Cancel any existing animation
    if (this.rainbowAnimation) {
      this.rainbowAnimation.active = false;
    }
    
    const startTime = Date.now();
    const duration = 2000; // 2 second rainbow cycle
    const originalColor = CONFIG.COLORS.psionicRange;
    
    this.rainbowAnimation = {
      active: true,
      startTime: startTime,
      duration: duration
    };
    
    const animate = () => {
      if (!this.rainbowAnimation || !this.rainbowAnimation.active) return;
      if (!this.rangeVisualization) return;
      
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      if (progress < 1) {
        // Rainbow cycle through hue
        const hue = (progress * 360 * 3) % 360; // 3 full rainbow cycles
        const color = new THREE.Color().setHSL(hue / 360, 1.0, 0.5);
        this.rangeVisualization.material.color = color;
        
        // Pulse opacity during animation
        this.rangeVisualization.material.opacity = 0.15 + Math.sin(progress * Math.PI * 6) * 0.1;
        
        requestAnimationFrame(animate);
      } else {
        // Animation complete - return to original color
        this.rangeVisualization.material.color = new THREE.Color(originalColor);
        this.rangeVisualization.material.opacity = 0.15;
        this.rainbowAnimation = null;
      }
    };
    
    animate();
  }

  createRecruitmentPool() {
    // Create potential helpers scattered around the surface
    // They can only be recruited if within psionic range
    
    const helperTypes = [
      CONFIG.HELPER_TYPES.DIGGER,
      CONFIG.HELPER_TYPES.PSIONIC,
      CONFIG.HELPER_TYPES.DEFENDER,
      CONFIG.HELPER_TYPES.ENGINEER,
      CONFIG.HELPER_TYPES.DIGGER,
      CONFIG.HELPER_TYPES.PSIONIC
    ];
    
    for (let i = 0; i < CONFIG.MAX_HELPERS; i++) {
      const angle = (i / CONFIG.MAX_HELPERS) * Math.PI * 2;
      const distance = 20 + Math.random() * 30;
      
      const recruit = {
        id: `recruit_${i}`,
        type: helperTypes[i],
        gridX: Math.floor(CONFIG.GRID_SIZE / 2 + Math.cos(angle) * distance),
        gridY: 0,
        gridZ: Math.floor(CONFIG.GRID_SIZE / 2 + Math.sin(angle) * distance),
        recruited: false,
        mesh: null
      };
      
      this.createRecruitVisualization(recruit);
      this.recruitmentPool.push(recruit);
    }
  }

  createRecruitVisualization(recruit) {
    const group = new THREE.Group();
    
    // Get color based on type
    const color = CONFIG.COLORS[recruit.type];
    
    // Body - smaller, inactive
    const bodyGeometry = new THREE.CapsuleGeometry(0.4, 1.0, 8, 8);
    const bodyMaterial = new THREE.MeshStandardMaterial({
      color: color,
      emissive: color,
      emissiveIntensity: 0.2,
      transparent: true,
      opacity: 0.6
    });
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.position.y = 0.8;
    group.add(body);
    
    // Waiting indicator (question mark or icon)
    const markerGeometry = new THREE.SphereGeometry(0.3, 8, 8);
    const markerMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.8
    });
    const marker = new THREE.Mesh(markerGeometry, markerMaterial);
    marker.position.y = 2;
    group.add(marker);
    
    // Light
    const light = new THREE.PointLight(color, 0.5, 5);
    light.position.y = 2;
    group.add(light);
    
    const worldX = (recruit.gridX - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE;
    const worldY = recruit.gridY * CONFIG.CELL_SIZE;
    const worldZ = (recruit.gridZ - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE;
    
    group.position.set(worldX, worldY, worldZ);
    
    this.scene.add(group);
    recruit.mesh = group;
    recruit.marker = marker;
    recruit.light = light;
  }

  getTypeColor(type) {
    switch (type) {
      case CONFIG.HELPER_TYPES.DIGGER: return CONFIG.COLORS.digger;
      case CONFIG.HELPER_TYPES.PSIONIC: return CONFIG.COLORS.psionic;
      case CONFIG.HELPER_TYPES.DEFENDER: return CONFIG.COLORS.defender;
      case CONFIG.HELPER_TYPES.ENGINEER: return CONFIG.COLORS.engineer;
      default: return CONFIG.COLORS.digger;
    }
  }

  getTypeName(type) {
    switch (type) {
      case CONFIG.HELPER_TYPES.DIGGER: return 'Digger';
      case CONFIG.HELPER_TYPES.PSIONIC: return 'Psionic';
      case CONFIG.HELPER_TYPES.DEFENDER: return 'Defender';
      case CONFIG.HELPER_TYPES.ENGINEER: return 'Engineer';
      default: return 'Helper';
    }
  }

  toRomanNumeral(num) {
    // Convert number to Roman numeral (handles 1-3999)
    const romanMap = [
      ['M', 1000], ['CM', 900], ['D', 500], ['CD', 400],
      ['C', 100], ['XC', 90], ['L', 50], ['XL', 40],
      ['X', 10], ['IX', 9], ['V', 5], ['IV', 4], ['I', 1]
    ];
    
    let result = '';
    for (const [roman, value] of romanMap) {
      while (num >= value) {
        result += roman;
        num -= value;
      }
    }
    return result;
  }

  checkRecruitment(helpers, gameManager) {
    const playerPos = this.player.getGridPosition();
    const playerWorldPos = new THREE.Vector3(
      (playerPos.x - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE,
      playerPos.y * CONFIG.CELL_SIZE,
      (playerPos.z - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE
    );
    
    // Calculate closest helper distance to player for spawn chance boost
    let closestHelperDistance = Infinity;
    helpers.forEach(h => {
      if (h.isDead) return;
      const hPos = h.getGridPosition();
      const dist = Math.abs(hPos.y - playerPos.y); // Focus on depth
      closestHelperDistance = Math.min(closestHelperDistance, dist);
    });
    
    this.recruitmentPool.forEach(recruit => {
      if (recruit.recruited) return;
      
      // Calculate distance from player
      const dx = (recruit.gridX - playerPos.x) * CONFIG.CELL_SIZE;
      const dy = (recruit.gridY - playerPos.y) * CONFIG.CELL_SIZE;
      const dz = (recruit.gridZ - playerPos.z) * CONFIG.CELL_SIZE;
      const distance = Math.sqrt(dx*dx + dy*dy + dz*dz);
      
      // Calculate direction to recruit
      const recruitWorldPos = new THREE.Vector3(
        (recruit.gridX - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE,
        recruit.gridY * CONFIG.CELL_SIZE,
        (recruit.gridZ - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE
      );
      const direction = new THREE.Vector3()
        .subVectors(recruitWorldPos, playerWorldPos)
        .normalize();
      
      // Get effective range in this direction (considering bulges)
      const effectiveRange = this.getEffectiveRangeInDirection(direction);
      
      // Normal recruitment: within effective psionic range
      if (distance <= effectiveRange && helpers.length < CONFIG.MAX_HELPERS) {
        this.recruitHelper(recruit, helpers, gameManager);
        return;
      }
      
      // QUANTUM PSYCHIC TUNNELING: chance to recruit even outside range!
      // Chance improves geometrically with psionic range
      // Also improves dramatically as helpers get closer to player
      if (helpers.length < CONFIG.MAX_HELPERS) {
        const rangeRatio = this.currentPsionicRange / 70; // How close are we to reaching surface?
        const depthRatio = closestHelperDistance === Infinity ? 0 : Math.max(0, 1 - closestHelperDistance / 70); // How close is closest helper?
        
        // Base chance: 0.1% per check
        // Multiplied by range ratio squared (geometric growth)
        // Multiplied by depth ratio squared (dramatic increase as helpers get closer)
        // Cap at 20% per check
        const tunnelingChance = Math.min(0.002 * Math.pow(rangeRatio, 2) * (1 + Math.pow(depthRatio * 5, 2)), 0.2);
        
        if (Math.random() < tunnelingChance) {
          this.recruitHelper(recruit, helpers, gameManager, true); // Pass true for quantum recruit
        }
      }
    });
  }

  recruitHelper(recruit, helpers, gameManager, quantumTunneling = false) {
    recruit.recruited = true;
    
    // Remove visualization
    if (recruit.mesh) {
      this.scene.remove(recruit.mesh);
    }
    
    // Create actual helper with Greek naming
    const helperIndex = helpers.length;
    const greekLetter = CONFIG.GREEK_ALPHABET[helperIndex % CONFIG.GREEK_ALPHABET.length];
    
    // Track incarnations for this Greek letter
    if (!gameManager.greekIncarnations[greekLetter]) {
      gameManager.greekIncarnations[greekLetter] = 0;
    }
    gameManager.greekIncarnations[greekLetter]++;
    
    const incarnation = gameManager.greekIncarnations[greekLetter];
    const romanNumeral = this.toRomanNumeral(incarnation);
    const name = `${greekLetter}-${romanNumeral}`;
    
    const helper = new Helper(
      recruit.gridX,
      recruit.gridZ,
      this.getTypeColor(recruit.type),
      name,
      greekLetter,
      incarnation
    );
    helper.type = recruit.type;
    helper.calculateCombatStats();
    
    this.scene.add(helper.mesh);
    helpers.push(helper);
    
    // Play recruitment sound
    window.sfxManager?.helperRecruit();
    
    // Award points for recruitment
    gameManager.addScore(CONFIG.HELPER_RECRUITED_POINTS);
    
    // Show notification
    const typeName = this.getTypeName(recruit.type);
    const prefix = quantumTunneling ? '✨🌀 QUANTUM TUNNELING! ' : '📡 ';
    gameManager.showNotification(`${prefix}${helper.displayName || name} (${typeName}) recruited! +${CONFIG.HELPER_RECRUITED_POINTS}`, 'success');
    
    // If psionic helper, increase range
    if (recruit.type === CONFIG.HELPER_TYPES.PSIONIC) {
      this.expandPsionicRange(helpers, gameManager);
    }
  }

  expandPsionicRange(helpers, gameManager, silent = false) {
    // Count psionic helpers
    const psionicHelpers = helpers.filter(h => 
      h.type === CONFIG.HELPER_TYPES.PSIONIC && !h.isDead
    );
    
    // Count ANY non-psionic helpers inside psionic range (they boost range too!)
    const playerPos = gameManager.player.getGridPosition();
    const helpersInsideRange = helpers.filter(h => {
      if (h.isDead || h.type === CONFIG.HELPER_TYPES.PSIONIC) return false;
      
      const helperPos = h.getGridPosition();
      const dx = Math.abs(helperPos.x - playerPos.x);
      const dy = Math.abs(helperPos.y - playerPos.y);
      const dz = Math.abs(helperPos.z - playerPos.z);
      const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
      
      return distance <= this.currentPsionicRange;
    }).length;
    
    const newRange = CONFIG.INITIAL_PSIONIC_RANGE + 
      (psionicHelpers.length * CONFIG.PSIONIC_RANGE_INCREASE) +
      (helpersInsideRange * CONFIG.PSIONIC_RANGE_INCREASE) + // Non-psionic helpers inside range boost it!
      (this.psychicCreatureBoosts * CONFIG.PSYCHIC_CREATURE_RANGE_BOOST) +
      this.answerRangeBonus; // Add answer streak bonus!
    
    if (newRange !== this.currentPsionicRange) {
      const oldRange = this.currentPsionicRange;
      this.currentPsionicRange = newRange;
      this.updatePsionicRange(newRange);
      
      // Only show generic notification if not silenced (answer notifications are custom)
      if (!silent && newRange > oldRange) {
        window.sfxManager?.rangeExpand();
        gameManager.showNotification(
          `🧠 Psionic range expanded: ${oldRange}km → ${newRange}km!`,
          'psionic'
        );
      }
      
      // Force UI update
      gameManager.updatePsionicRangeDisplay();
      
      // Check if new helpers are now in range
      setTimeout(() => {
        this.checkRecruitment(helpers, gameManager);
      }, 1000);
    }
  }
  
  addAnswerRangeBonus(bonusAmount) {
    // Set the answer range bonus (replaces previous value)
    this.answerRangeBonus = bonusAmount;
    // Range will be recalculated on next expandPsionicRange call
  }

  addPsychicCreatureBoost(gameManager, creature) {
    this.psychicCreatureBoosts++;
    
    // Add to absorbed creatures list for bulge tracking
    if (creature) {
      this.absorbedCreatures.push(creature);
    }
    
    // Recalculate range with new boost
    const oldRange = this.currentPsionicRange;
    this.currentPsionicRange = oldRange + CONFIG.PSYCHIC_CREATURE_RANGE_BOOST;
    this.updatePsionicRange(this.currentPsionicRange);
    
    // Force UI update
    if (gameManager) {
      gameManager.updatePsionicRangeDisplay();
    }
  }

  createBulgeVisualization(absorbedCreature, targetCreature) {
    // Create a conical bulge from player toward target creature
    const playerPos = this.player.getGridPosition();
    const playerWorldPos = new THREE.Vector3(
      (playerPos.x - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE,
      playerPos.y * CONFIG.CELL_SIZE,
      (playerPos.z - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE
    );
    
    if (!targetCreature || !targetCreature.mesh) return null;
    
    // Direction from player to target
    const direction = new THREE.Vector3()
      .subVectors(targetCreature.mesh.position, playerWorldPos)
      .normalize();
    
    // Create elongated ellipsoid in that direction
    const bulgeLength = 8; // Extra range in that direction
    const bulgeGeometry = new THREE.SphereGeometry(1, 16, 16);
    
    // Scale to create elongated bulge
    bulgeGeometry.scale(bulgeLength, 3, 3);
    
    const bulgeMaterial = new THREE.MeshBasicMaterial({
      color: CONFIG.COLORS.psionicRange,
      transparent: true,
      opacity: 0.08,
      wireframe: true,
      side: THREE.DoubleSide
    });
    
    const bulge = new THREE.Mesh(bulgeGeometry, bulgeMaterial);
    bulge.position.copy(playerWorldPos);
    
    // Orient toward target
    bulge.lookAt(targetCreature.mesh.position);
    
    // Move halfway toward target
    const midpoint = new THREE.Vector3()
      .addVectors(playerWorldPos, targetCreature.mesh.position)
      .multiplyScalar(0.5);
    bulge.position.copy(midpoint);
    
    this.scene.add(bulge);
    
    return {
      mesh: bulge,
      absorbedCreature: absorbedCreature,
      targetCreature: targetCreature,
      createdTime: Date.now()
    };
  }

  updateBulges(hazardSystem) {
    const now = Date.now();
    if (this.lastBulgeUpdate && now - this.lastBulgeUpdate < 300) return;
    this.lastBulgeUpdate = now;

    // Dispose old bulge meshes cleanly (zero GPU leak!)
    this.bulgeMeshes.forEach(bulge => {
      if (bulge.mesh) {
        this.scene.remove(bulge.mesh);
        bulge.mesh.geometry?.dispose();
        bulge.mesh.material?.dispose();
      }
    });
    this.bulgeMeshes = [];
    
    // Create new bulges for absorbed creatures seeking targets
    this.absorbedCreatures.forEach(absorbed => {
      if (absorbed.targetCreature && !absorbed.targetCreature.absorbed) {
        const bulge = this.createBulgeVisualization(absorbed, absorbed.targetCreature);
        if (bulge) {
          this.bulgeMeshes.push(bulge);
        }
      }
    });
  }

  dispose() {
    if (this.rainbowAnimation) this.rainbowAnimation.active = false;
    this.bulgeMeshes.forEach(bulge => {
      if (bulge.mesh) {
        this.scene.remove(bulge.mesh);
        bulge.mesh.geometry?.dispose();
        bulge.mesh.material?.dispose();
      }
    });
    this.bulgeMeshes = [];
  }

  getEffectiveRangeInDirection(direction) {
    // Calculate extended range in a direction based on bulges
    const playerPos = this.player.getGridPosition();
    const playerWorldPos = new THREE.Vector3(
      (playerPos.x - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE,
      playerPos.y * CONFIG.CELL_SIZE,
      (playerPos.z - CONFIG.GRID_SIZE / 2) * CONFIG.CELL_SIZE
    );
    
    let maxRange = this.currentPsionicRange;
    
    // Check if direction aligns with any bulges
    this.bulgeMeshes.forEach(bulge => {
      if (!bulge.targetCreature || !bulge.targetCreature.mesh) return;
      
      const bulgeDirection = new THREE.Vector3()
        .subVectors(bulge.targetCreature.mesh.position, playerWorldPos)
        .normalize();
      
      const alignment = direction.dot(bulgeDirection);
      
      if (alignment > 0.7) { // Within 45 degrees
        maxRange = Math.max(maxRange, this.currentPsionicRange + 8 * alignment);
      }
    });
    
    return maxRange;
  }

  update(deltaTime, helpers, gameManager) {
    // Animate waiting recruits
    const time = Date.now();
    this.recruitmentPool.forEach(recruit => {
      if (!recruit.recruited && recruit.marker) {
        recruit.marker.position.y = 2 + Math.sin(time * 0.003) * 0.3;
        recruit.light.intensity = 0.5 + Math.sin(time * 0.005) * 0.3;
      }
    });
    
    // Pulse psionic range visualization
    if (this.rangeVisualization) {
      this.rangeVisualization.material.opacity = 0.1 + Math.sin(time * 0.002) * 0.05;
      this.rangeVisualization.rotation.y += deltaTime * 0.2;
    }
    
    // Proper timestamp throttling (was firing 60x/s every 2-3s!)
    if (!this.lastRecruitCheck || time - this.lastRecruitCheck >= 2500) {
      this.lastRecruitCheck = time;
      this.checkRecruitment(helpers, gameManager);
    }

    if (!this.lastRangeCheck || time - this.lastRangeCheck >= 2000) {
      this.lastRangeCheck = time;
      this.expandPsionicRange(helpers, gameManager);
    }

    // Throttled bulge visualizations (with clean GPU disposal)
    this.updateBulges(gameManager.hazardSystem);
  }
}

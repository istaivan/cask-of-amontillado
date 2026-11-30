// TacticalCombatSystem.js - Replace "buzzing bees" with real tactical warfare
import * as THREE from 'three';

export class TacticalCombatSystem {
  constructor(phase2System) {
    this.phase2 = phase2System;
    this.scene = phase2System.scene;
    
    // Combat units on planet surface
    this.combatUnits = []; // All units (Fortunato + Montressor)
    this.formations = new Map(); // continent -> formation data
    
    // Combat state
    this.activeBattles = new Map(); // continent -> battle data
    this.lastCombatUpdate = Date.now();
    this.combatUpdateInterval = 100; // Update every 100ms for smooth movement
  }
  
  // Create tactical deployment for a continent
  deployForces(continent, attackingArmy = null) {
    // Clear existing units for this continent
    this.combatUnits = this.combatUnits.filter(u => u.continent !== continent);
    
    // Deploy Fortunato forces (green) - either garrison or attacking army
    if (attackingArmy && attackingArmy.general) {
      // Attacking army provided - deploy it
      this.deployFortunatoFormation(continent, attackingArmy);
    } else if (continent.controlledBy === 'fortunato' && continent.garrisonedArmy) {
      // Garrisoned forces
      this.deployFortunatoFormation(continent, continent.garrisonedArmy);
    }
    
    // Deploy Montressor forces (red)
    if (continent.controlledBy === 'enemy' || continent.controlledBy === 'contested') {
      this.deployMontressorFormation(continent);
    }
    
    // Mark as contested if both sides present
    if (this.combatUnits.some(u => u.side === 'fortunato' && u.continent === continent) &&
        this.combatUnits.some(u => u.side === 'montressor' && u.continent === continent)) {
      continent.controlledBy = 'contested';
    }
  }
  
  deployFortunatoFormation(continent, army) {
    if (!army) return;
    
    // Army strength determines unit count
    const unitCount = Math.min(Math.floor(army.soldiers / 10000), 50); // Max 50 visual units
    
    console.log(`Deploying Fortunato: ${unitCount} units for ${army.soldiers} soldiers`);
    
    // Formation: Defensive line or attack wedge
    const formation = army.status === 'attacking' ? 'wedge' : 'line';
    const positions = this.calculateFormationPositions(
      continent,
      unitCount,
      formation,
      'fortunato'
    );
    
    positions.forEach((pos, index) => {
      const unit = this.createCombatUnit('fortunato', pos, continent);
      unit.formationIndex = index;
      unit.army = army;
      this.combatUnits.push(unit);
    });
    
    this.formations.set(continent, { type: formation, side: 'fortunato', count: unitCount });
  }
  
  deployMontressorFormation(continent) {
    // Enemy strength determines unit count
    const unitCount = Math.min(Math.floor(continent.enemyStrength), 50);
    
    // Formation: Defensive clusters or aggressive spread
    const formation = continent.isUnderAttack ? 'defensive_cluster' : 'spread';
    const positions = this.calculateFormationPositions(
      continent,
      unitCount,
      formation,
      'montressor'
    );
    
    positions.forEach((pos, index) => {
      const unit = this.createCombatUnit('montressor', pos, continent);
      unit.formationIndex = index;
      this.combatUnits.push(unit);
    });
    
    this.formations.set(continent, { type: formation, side: 'montressor', count: unitCount });
  }
  
  calculateFormationPositions(continent, count, formationType, side) {
    const positions = [];
    const continentPos = continent.mesh ? continent.mesh.position.clone() : new THREE.Vector3(0, -100, 0);
    const radius = 2; // Formation spread radius
    
    switch (formationType) {
      case 'line': // Defensive line
        for (let i = 0; i < count; i++) {
          const angle = (i / count - 0.5) * Math.PI * 0.5; // 90° arc
          const x = Math.cos(angle) * radius;
          const z = Math.sin(angle) * radius;
          positions.push(new THREE.Vector3(
            continentPos.x + x,
            continentPos.y + 0.2,
            continentPos.z + z
          ));
        }
        break;
        
      case 'wedge': // Attack formation
        const rows = Math.ceil(Math.sqrt(count));
        for (let i = 0; i < count; i++) {
          const row = Math.floor(i / rows);
          const col = i % rows;
          const rowWidth = rows - row * 0.3; // Narrows at front
          const x = (col - rowWidth / 2) * 0.3;
          const z = row * -0.3; // Forward direction
          positions.push(new THREE.Vector3(
            continentPos.x + x,
            continentPos.y + 0.2,
            continentPos.z + z
          ));
        }
        break;
        
      case 'defensive_cluster': // Clustered defense
        for (let i = 0; i < count; i++) {
          const angle = (i / count) * Math.PI * 2;
          const dist = 0.5 + Math.random() * 1.0; // Tight cluster
          const x = Math.cos(angle) * dist;
          const z = Math.sin(angle) * dist;
          positions.push(new THREE.Vector3(
            continentPos.x + x,
            continentPos.y + 0.2,
            continentPos.z + z
          ));
        }
        break;
        
      case 'spread': // Patrol spread
        for (let i = 0; i < count; i++) {
          const angle = (i / count) * Math.PI * 2;
          const dist = 1.0 + Math.random() * 1.5; // Wide spread
          const x = Math.cos(angle) * dist;
          const z = Math.sin(angle) * dist;
          positions.push(new THREE.Vector3(
            continentPos.x + x,
            continentPos.y + 0.2,
            continentPos.z + z
          ));
        }
        break;
    }
    
    return positions;
  }
  
  createCombatUnit(side, position, continent) {
    // Visual representation of combat unit
    const geometry = new THREE.SphereGeometry(0.15, 8, 8);
    const material = new THREE.MeshBasicMaterial({
      color: side === 'fortunato' ? 0x00ff00 : 0xff0000,
      emissive: side === 'fortunato' ? 0x00ff00 : 0xff0000,
      emissiveIntensity: 0.8,
      transparent: true,
      opacity: 0.9
    });
    
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.copy(position);
    this.scene.add(mesh);
    
    return {
      mesh: mesh,
      side: side,
      continent: continent,
      position: position.clone(),
      targetPosition: position.clone(),
      velocity: new THREE.Vector3(),
      health: 100,
      formationIndex: 0,
      isMoving: false
    };
  }
  
  update(deltaTime) {
    const now = Date.now();
    if (now - this.lastCombatUpdate < this.combatUpdateInterval) return;
    
    const dt = (now - this.lastCombatUpdate) / 1000;
    this.lastCombatUpdate = now;
    
    // Update unit positions (tactical movement)
    this.updateUnitMovement(dt);
    
    // Process active battles
    this.processCombat(dt);
    
    // Cleanup dead units
    this.cleanupDeadUnits();
  }
  
  updateUnitMovement(deltaTime) {
    this.combatUnits.forEach(unit => {
      if (!unit.isMoving) return;
      
      // Move toward target position
      const direction = new THREE.Vector3().subVectors(unit.targetPosition, unit.position);
      const distance = direction.length();
      
      if (distance > 0.05) {
        direction.normalize();
        const speed = 2.0; // units per second
        const movement = direction.multiplyScalar(speed * deltaTime);
        
        unit.position.add(movement);
        unit.mesh.position.copy(unit.position);
      } else {
        unit.isMoving = false;
        unit.position.copy(unit.targetPosition);
        unit.mesh.position.copy(unit.position);
      }
    });
  }
  
  processCombat(deltaTime) {
    // Find engagements (Fortunato units near Montressor units on same continent)
    const contested = new Map();
    
    this.combatUnits.forEach(unit => {
      if (unit.continent.controlledBy === 'contested') {
        if (!contested.has(unit.continent)) {
          contested.set(unit.continent, { fortunato: [], montressor: [] });
        }
        const sides = contested.get(unit.continent);
        sides[unit.side].push(unit);
      }
    });
    
    // Resolve combat in contested areas
    contested.forEach((sides, continent) => {
      if (sides.fortunato.length > 0 && sides.montressor.length > 0) {
        this.resolveBattle(sides.fortunato, sides.montressor, deltaTime);
      } else if (sides.fortunato.length > 0 && sides.montressor.length === 0) {
        // Fortunato won - capture region!
        this.onBattleWon(continent, 'fortunato');
      } else if (sides.montressor.length > 0 && sides.fortunato.length === 0) {
        // Montressor won - capture region!
        this.onBattleWon(continent, 'enemy');
      }
    });
  }
  
  onBattleWon(continent, winner) {
    // Battle concluded - determine which region was being fought over
    // For simplicity, pick a random contested/enemy region
    if (!continent.nations || continent.nations.length === 0) {
      // No regions - just flip continent
      continent.controlledBy = winner;
      return;
    }
    
    // Find contestable regions (enemy-held if Fortunato won, vice versa)
    const targetRegions = continent.nations.filter(n => {
      if (winner === 'fortunato') {
        return n.controlledBy === 'enemy' || n.controlledBy === 'contested';
      } else {
        return n.controlledBy === 'fortunato' || n.controlledBy === 'contested';
      }
    });
    
    if (targetRegions.length === 0) return;
    
    // Capture random region
    const region = targetRegions[Math.floor(Math.random() * targetRegions.length)];
    const oldController = region.controlledBy;
    region.controlledBy = winner;
    
    // Establish garrison
    region.garrison = 30000 + Math.random() * 20000; // 30K-50K
    
    // Notify Phase2System of region capture
    if (this.phase2 && this.phase2.onRegionCaptured) {
      this.phase2.onRegionCaptured(region, continent, winner);
    }
    
    // Clear contested status if all enemies eliminated
    continent.controlledBy = 'contested'; // Will be recalculated by Phase2System
  }
  
  resolveBattle(fortunatoUnits, montressorUnits, deltaTime) {
    // Increased damage for actual casualties
    const fortunatoDamage = fortunatoUnits.length * 50 * deltaTime; // 10x increase
    const montressorDamage = montressorUnits.length * 50 * deltaTime; // 10x increase
    
    // Distribute damage
    fortunatoUnits.forEach(unit => {
      unit.health -= montressorDamage / fortunatoUnits.length;
    });
    
    montressorUnits.forEach(unit => {
      unit.health -= fortunatoDamage / montressorUnits.length;
    });
  }
  
  cleanupDeadUnits() {
    let fortunatoLosses = 0;
    let montressorLosses = 0;
    
    this.combatUnits = this.combatUnits.filter(unit => {
      if (unit.health <= 0) {
        // Count casualties
        if (unit.side === 'fortunato') {
          fortunatoLosses++;
        } else {
          montressorLosses++;
        }
        
        this.scene.remove(unit.mesh);
        unit.mesh.geometry.dispose();
        unit.mesh.material.dispose();
        return false;
      }
      return true;
    });
    
    // Update Phase2 force strengths if casualties occurred
    if ((fortunatoLosses > 0 || montressorLosses > 0) && this.phase2) {
      // Each visual unit represents ~10K soldiers
      const fortunatoSoldierLoss = fortunatoLosses * 10;
      const montressorSoldierLoss = montressorLosses * 10;
      
      if (this.phase2.fortunatoSoldiers) {
        this.phase2.fortunatoSoldiers = Math.max(0, this.phase2.fortunatoSoldiers - fortunatoSoldierLoss);
      }
      if (this.phase2.montressorSoldiers) {
        this.phase2.montressorSoldiers = Math.max(0, this.phase2.montressorSoldiers - montressorSoldierLoss);
      }
      
      // Show battle report with proper numbers
      if (fortunatoLosses > 0 && montressorLosses > 0) {
        // Both sides took losses
        this.phase2.gameManager.showNotification(
          `⚔️ Battle casualties: Fortunato ${fortunatoSoldierLoss}K, Montressor ${montressorSoldierLoss}K`,
          'warning'
        );
      } else if (fortunatoLosses > 0) {
        this.phase2.gameManager.showNotification(
          `💀 Fortunato losses: ${fortunatoSoldierLoss}K soldiers`,
          'danger'
        );
      } else if (montressorLosses > 0) {
        this.phase2.gameManager.showNotification(
          `💀 Montressor losses: ${montressorSoldierLoss}K soldiers`,
          'success'
        );
      }
    }
  }
  
  // Order army to attack adjacent continent
  orderAttack(army, targetContinent) {
    if (!army || !targetContinent) return;
    
    // Set army status
    army.status = 'attacking';
    army.destination = targetContinent;
    
    // Move units toward target
    const sourceUnits = this.combatUnits.filter(u => u.army === army);
    const targetPos = targetContinent.mesh ? targetContinent.mesh.position : new THREE.Vector3(0, -100, 0);
    
    sourceUnits.forEach(unit => {
      unit.targetPosition = targetPos.clone().add(new THREE.Vector3(
        (Math.random() - 0.5) * 2,
        0.2,
        (Math.random() - 0.5) * 2
      ));
      unit.isMoving = true;
    });
    
    // Mark target as contested
    targetContinent.controlledBy = 'contested';
    targetContinent.isUnderAttack = true;
    
    // Deploy defenders if not already deployed
    this.deployForces(targetContinent);
  }
  
  cleanup() {
    this.combatUnits.forEach(unit => {
      this.scene.remove(unit.mesh);
      unit.mesh.geometry.dispose();
      unit.mesh.material.dispose();
    });
    this.combatUnits = [];
    this.formations.clear();
    this.activeBattles.clear();
  }
}

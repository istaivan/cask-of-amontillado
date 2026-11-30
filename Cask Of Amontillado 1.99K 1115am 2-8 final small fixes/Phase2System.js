import * as THREE from 'three';
import { CONFIG } from './config.js';
import { ArmyGeneralSystem } from './ArmyGeneralSystem.js';
import { TacticalCombatSystem } from './TacticalCombatSystem.js';

export class Phase2System {
  constructor(scene, gameManager) {
    this.scene = scene;
    this.gameManager = gameManager;
    this.isActive = false;
    this.combatEffectiveness = 1.0; // Base effectiveness from Phase 1
    this.victoryProgress = 0; // 0 to 100 (percentage of planet conquered)
    this.difficultyBias = 0; // Increases as player gets closer to winning
    this.phase2StartScore = 0; // Score carried from Phase 1
    
    // Planet
    this.planet = null;
    this.continents = [];
    this.selectedContinent = null;
    this.exitPoint = null; // Where player army emerged from underground
    
    // Forces
    this.playerMechas = []; // Converted helpers
    this.playerTanks = [];
    this.battleCreatures = []; // Converted psychic creatures
    this.enemyForces = [];
    
    // Combat state
    this.activeBattles = [];
    this.lastSpawnCheck = Date.now();
    this.lastEventCheck = Date.now();
    this.lastMovementUpdate = Date.now();
    
    // Camera for Phase 2
    this.phase2Camera = null;
    this.cameraRotation = 0;
    
    // Phase 2 minimap
    this.minimap = null;
    
    // Mouse controls for planet rotation
    this.mouseControls = {
      isDragging: false,
      lastX: 0,
      lastY: 0,
      planetRotationX: 0, // Latitude rotation
      planetRotationY: 0, // Longitude rotation
      minimapRotation: 0,  // Minimap viewing angle
      cameraDistance: 80  // Distance from planet
    };
    
    // Wine (Amontillado) system
    this.wineProduction = 0; // Wine units accumulated
    this.wineProductionRate = 1; // Wine per second from vineyards
    this.lastWineUpdate = Date.now();
    this.vineyardContinents = []; // Continents with vineyards
    this.wineDisplay = null;
    
    // Wine scales animation
    this.scalesAnimation = {
      currentTiltAngle: 0,      // Current animated tilt angle
      targetTiltAngle: 0,       // Target tilt angle based on forces
      velocity: 0,              // Angular velocity for physics
      damping: 0.15,            // How much velocity dampens (0-1, lower = more swing)
      stiffness: 0.08           // Spring force strength (0-1, higher = faster return)
    };
    
    // Phase 2 question system
    this.phase2QuestionTimer = 0;
    this.phase2QuestionInterval = 30; // Ask question every 30 seconds (same frequency as Phase 1 digging)
    this.lastPhase2QuestionTime = 0;
    
    // Soldier system (ordinary troops in 100K increments)
    this.fortunatoSoldiers = 0; // Player's cult soldiers in 100K units
    this.montressorSoldiers = 0; // Montressor's soldiers in 100K units
    this.psionicRange = 0;      // Carried from Phase 1
    this.lastPsionicWave = Date.now();
    this.psionicCooldownRemaining = 0; // Countdown timer for next psionic wave
    this.psionicBaseCooldown = 60; // Base 60 second cooldown
    
    // Montressor creature system (they don't have creatures until later)
    this.fortunatoCreatureRate = 1.0; // Base creature emergence rate
    this.montressorCreatureRate = 0;  // Starts at 0 (no creatures)
    this.montressorCreaturesEnabled = false; // Enabled when they're down to 25%
    this.montressorStartForces = 0; // Total forces at Phase 2 start
    this.lastCreatureSpawn = Date.now();
    
    // Combat statistics for dashboard
    this.combatStats = {
      totalPlayerMechas: 0,
      totalPlayerTanks: 0,
      totalPlayerSoldiers: 0,
      totalMontressorMechas: 0,
      totalMontressorTanks: 0,
      totalMontressorSoldiers: 0,
      conqueredRegions: 0,
      totalRegions: 0
    };
    
    // Army & General System (NEW v5)
    this.armySystem = new ArmyGeneralSystem(this);
    this.generals = [];
    this.fortunato = null;
    
    // Tactical Combat System (NEW v6)
    this.tacticalCombat = new TacticalCombatSystem(this);
    
    // Visual combat effects
    this.projectiles = [];      // Active projectiles
    this.explosions = [];       // Active explosion effects
    this.screenShakeIntensity = 0; // Camera shake intensity
    this.damageNumbers = [];    // Floating damage text
    
    // Creature emergence system
    this.creaturesEmerged = false;
    this.creatureEmergenceStart = 0;
    this.creatureEmergenceDuration = 15000; // 15 seconds for creatures to emerge
    this.creaturesEmergingCount = 0;
  }

  // Start Phase 2 after rescue
  startPhase2(rescuedHelpers, psychicCreatures, mathStats, fortunatoStrength = 0, montressorStrength = 500) {
    console.log('🌍 PHASE 2: PLANETARY CONQUEST INITIATED!');
    console.log(`House forces from Phase 1 - Fortunato: ${fortunatoStrength}, Montressor: ${montressorStrength}`);
    
    this.isActive = true;
    this.phase2StartTime = Date.now(); // Track when Phase 2 started
    
    // === RANDOMIZED AI STRATEGY (Different each game!) ===
    this.aiStrategy = this.selectRandomStrategy();
    console.log(`🎯 AI Strategy: ${this.aiStrategy.name}`);
    
    // === FORCE QUALITY: Fortunato elite, Montressor numerous ===
    // Make Fortunato forces 3x more effective to balance smaller numbers
    this.fortunatoQualityMultiplier = 3.0;
    this.montressorQualityMultiplier = 0.5;
    
    // Music handling - let Turn of the Screw finish naturally
    if (window.musicManager) {
      const audio = window.musicManager.audio;
      
      // Check if Turn of the Screw is currently playing
      if (audio && !audio.paused && !audio.ended && window.musicManager.currentPhase === 'cutscene') {
        // Turn of the Screw still playing - DON'T touch it, just add ended listener
        console.log('Turn of the Screw playing - will auto-transition to Phase 2 when complete');
        
        // Add one-time listener to switch to Phase 2 music when it ends
        const switchToPhase2 = () => {
          console.log('Turn of the Screw finished, now switching to Phase 2 music');
          window.musicManager.setPhase('phase2');
        };
        
        // Remove any existing listeners to avoid duplicates
        audio.removeEventListener('ended', switchToPhase2);
        audio.addEventListener('ended', switchToPhase2, { once: true });
      } else {
        // Not playing cutscene music - immediately start Phase 2 music
        console.log('No cutscene music playing, starting Phase 2 music now');
        window.musicManager.setPhase('phase2');
      }
    }
    
    // === CREATURE ARRIVAL SYSTEM ===
    // Phase 1 creatures gradually emerge from underground
    this.phase1Creatures = psychicCreatures || [];
    this.arrivingCreatures = []; // Creatures currently surfacing
    this.surfacedCreatures = []; // Creatures that have surfaced
    this.creatureArrivalQueue = [...this.phase1Creatures]; // Queue of creatures to arrive
    
    console.log(`${this.creatureArrivalQueue.length} Phase 1 creatures will gradually surface`);
    
    // Start creature arrival process
    if (this.creatureArrivalQueue.length > 0) {
      this.scheduleNextCreatureArrival();
    }
    
    // Store house forces from Phase 1
    this.fortunatoStartStrength = fortunatoStrength;
    this.montressorStartStrength = montressorStrength;
    
    // Hide Phase 1 underground terrain and minimap
    if (this.gameManager.underground) {
      this.gameManager.underground.hide();
    }
    
    // CRITICAL: Remove all Phase 1 helper meshes from scene
    if (this.gameManager.helpers) {
      this.gameManager.helpers.forEach(helper => {
        if (helper.mesh && helper.mesh.parent) {
          this.scene.remove(helper.mesh);
          console.log(`Removed helper mesh: ${helper.name}`);
        }
        // Also remove smoke particles
        if (helper.smokeParticles) {
          helper.smokeParticles.forEach(smoke => {
            if (smoke.parent) {
              this.scene.remove(smoke);
            }
          });
        }
      });
      
      // Convert helpers to generals (NEW v5)
      this.armySystem.convertHelpersToGenerals(this.gameManager.helpers);
    }
    
    // CRITICAL: Remove player mesh from scene
    if (this.gameManager.player && this.gameManager.player.mesh) {
      this.scene.remove(this.gameManager.player.mesh);
      console.log('Removed player mesh');
    }
    
    // Remove surface war entities (tanks, enemies, terminators)
    if (this.gameManager.surfaceWar) {
      if (this.gameManager.surfaceWar.tanks) {
        this.gameManager.surfaceWar.tanks.forEach(tank => {
          if (tank.mesh) this.scene.remove(tank.mesh);
        });
      }
      if (this.gameManager.surfaceWar.enemies) {
        this.gameManager.surfaceWar.enemies.forEach(enemy => {
          if (enemy.mesh) this.scene.remove(enemy.mesh);
        });
      }
      if (this.gameManager.surfaceWar.terminators) {
        this.gameManager.surfaceWar.terminators.forEach(term => {
          if (term.mesh) this.scene.remove(term.mesh);
        });
      }
    }
    
    // Remove hazard system creatures
    if (this.gameManager.hazardSystem) {
      if (this.gameManager.hazardSystem.animals) {
        this.gameManager.hazardSystem.animals.forEach(animal => {
          if (animal.mesh) this.scene.remove(animal.mesh);
        });
      }
      if (this.gameManager.hazardSystem.obstacles) {
        this.gameManager.hazardSystem.obstacles.forEach(obs => {
          if (obs.mesh) this.scene.remove(obs.mesh);
        });
      }
      if (this.gameManager.hazardSystem.floods) {
        this.gameManager.hazardSystem.floods.forEach(flood => {
          if (flood.mesh) this.scene.remove(flood.mesh);
        });
      }
    }
    
    // Remove recruitment system visualization
    if (this.gameManager.recruitmentSystem && this.gameManager.recruitmentSystem.rangeVisualization) {
      this.scene.remove(this.gameManager.recruitmentSystem.rangeVisualization);
    }
    
    console.log('Phase 1 scene cleanup complete - all meshes removed');
    
    // Hide Phase 1 minimap (it shows the depth grid which doesn't make sense in Phase 2)
    if (window.gameInstance && window.gameInstance.minimap) {
      window.gameInstance.minimap.hide();
    }
    
    // Hide Phase 1 diagram
    if (this.gameManager.diagramGen) {
      this.gameManager.diagramGen.hide();
    }
    
    // Calculate combat effectiveness from Phase 1 math performance
    const correctPercentage = mathStats.percentage / 100; // 0.0 to 1.0
    this.combatEffectiveness = 1.0 + correctPercentage; // 1.0 to 2.0
    
    // Calculate soldier forces from Phase 1 performance
    this.calculateSoldiersFromPhase1(mathStats, this.gameManager.recruitmentSystem?.psionicRange || 15);
    
    // Carry over score from Phase 1
    this.phase2StartScore = Math.floor(this.gameManager.score + this.gameManager.bonus);
    console.log(`Phase 1 score carried over: ${this.phase2StartScore}`);
    
    // Convert helpers to mechas/tanks
    this.convertHelpersToWarMachines(rescuedHelpers);
    
    // Convert psychic creatures to battle creatures
    this.convertCreaturesToWarriors(psychicCreatures);
    
    // Create planet
    this.createPlanet();
    
    // Generate random exit point (where army emerged from underground)
    this.generateExitPoint();
    
    // Position forces on planet surface at exit point
    this.deployForcesOnPlanet();
    
    // Initialize tactical AI - assign roles and strategies (varies each game!)
    this.initializeTacticalAI();
    
    // Fix creature positioning (move them near surface, not deep underground)
    this.fixCreaturePositioning();
    
    // Start creature emergence sequence
    this.startCreatureEmergence();
    
    // Setup Phase 2 camera
    this.setupPhase2Camera();
    
    // Create Phase 2 minimap
    this.createPhase2Minimap();
    
    // Setup mouse controls for planet rotation
    this.setupMouseControls();
    
    // Setup wine system
    this.setupWineSystem();
    
    // Announce vineyards after delay
    setTimeout(() => {
      const vines = this.continents.filter(c => c.isVineyard);
      if (vines.length > 0) {
        this.gameManager.showNotification(
          `🍷 ${vines.map(c => c.originalName).join(', ')} (purple = wine!)`,
          'success'
        );
      }
    }, 4000);
    
    // Show Phase 2 UI
    this.showPhase2UI();
    
    // Start with dramatic entry
    this.playPhase2Introduction();
    
    this.gameManager.showNotification(
      `🌍 PHASE 2: Planetary Liberation! Combat Effectiveness: ${(this.combatEffectiveness * 100).toFixed(0)}%`,
      'success'
    );
    
    this.gameManager.showNotification(
      `⚔️ Your forces: ${this.playerMechas.length} Mechas, ${this.playerTanks.length} Tanks, ${this.battleCreatures.length} Battle Creatures`,
      'info'
    );
  }

  convertHelpersToWarMachines(helpers) {
    helpers.forEach((helper, index) => {
      if (helper.isDead) return;
      
      // Decide if mecha or tank (60% mecha, 40% tank)
      const isMecha = Math.random() < 0.6;
      
      if (isMecha) {
        const mecha = this.createMecha(helper);
        this.playerMechas.push(mecha);
      } else {
        const tank = this.createPlayerTank(helper);
        this.playerTanks.push(tank);
      }
    });
    
    // Add bonus units based on Fortunato strength from Phase 1
    // Every 10 Fortunato strength = 1 bonus unit
    const bonusUnits = Math.floor((this.fortunatoStartStrength || 0) / 10);
    
    for (let i = 0; i < bonusUnits; i++) {
      // Create generic helper-like object for bonus units
      const bonusHelper = {
        name: `Recruit-${i + 1}`,
        color: 0x00ff00,
        type: 'DIGGER',
        greekLetter: null,
        incarnation: 1
      };
      
      // 50/50 mecha or tank
      if (Math.random() < 0.5) {
        const mecha = this.createMecha(bonusHelper);
        this.playerMechas.push(mecha);
      } else {
        const tank = this.createPlayerTank(bonusHelper);
        this.playerTanks.push(tank);
      }
    }
    
    if (bonusUnits > 0) {
      console.log(`🎖️ Fortunato Bonus: +${bonusUnits} units from Phase 1 performance!`);
    }
  }

  convertCreaturesToWarriors(creatures) {
    if (!creatures || creatures.length === 0) return;
    
    creatures.forEach(creature => {
      const battleCreature = this.createBattleCreature(creature);
      this.battleCreatures.push(battleCreature);
    });
  }

  createMecha(helper) {
    // Large bipedal mecha
    const group = new THREE.Group();
    
    // Body - tall and imposing
    const bodyGeometry = new THREE.BoxGeometry(2, 4, 2);
    const bodyMaterial = new THREE.MeshStandardMaterial({
      color: helper.color || CONFIG.COLORS.digger,
      metalness: 0.9,
      roughness: 0.2,
      emissive: helper.color || CONFIG.COLORS.digger,
      emissiveIntensity: 0.3
    });
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.position.y = 2;
    group.add(body);
    
    // Head/Cockpit
    const headGeometry = new THREE.SphereGeometry(0.8, 8, 8);
    const head = new THREE.Mesh(headGeometry, bodyMaterial);
    head.position.y = 4.5;
    group.add(head);
    
    // Arms with weapons
    const armGeometry = new THREE.BoxGeometry(0.6, 2.5, 0.6);
    const leftArm = new THREE.Mesh(armGeometry, bodyMaterial);
    leftArm.position.set(-1.5, 2, 0);
    group.add(leftArm);
    
    const rightArm = new THREE.Mesh(armGeometry, bodyMaterial);
    rightArm.position.set(1.5, 2, 0);
    group.add(rightArm);
    
    // Weapons (cannons on arms)
    const weaponGeometry = new THREE.CylinderGeometry(0.2, 0.3, 1.5, 8);
    const weaponMaterial = new THREE.MeshStandardMaterial({ color: 0x444444, metalness: 0.9 });
    
    const leftCannon = new THREE.Mesh(weaponGeometry, weaponMaterial);
    leftCannon.rotation.z = Math.PI / 2;
    leftCannon.position.set(-2.3, 2, 0.5);
    group.add(leftCannon);
    
    const rightCannon = new THREE.Mesh(weaponGeometry, weaponMaterial);
    rightCannon.rotation.z = -Math.PI / 2;
    rightCannon.position.set(2.3, 2, 0.5);
    group.add(rightCannon);
    
    // Legs
    const legGeometry = new THREE.BoxGeometry(0.8, 2, 0.8);
    const leftLeg = new THREE.Mesh(legGeometry, bodyMaterial);
    leftLeg.position.set(-0.7, -1, 0);
    group.add(leftLeg);
    
    const rightLeg = new THREE.Mesh(legGeometry, bodyMaterial);
    rightLeg.position.set(0.7, -1, 0);
    group.add(rightLeg);
    
    // Glowing visor
    const visorGeometry = new THREE.BoxGeometry(1.2, 0.3, 0.1);
    const visorMaterial = new THREE.MeshBasicMaterial({ 
      color: 0x00ffff, 
      emissive: 0x00ffff,
      emissiveIntensity: 1 
    });
    const visor = new THREE.Mesh(visorGeometry, visorMaterial);
    visor.position.set(0, 4.5, 0.8);
    group.add(visor);
    
    // Ground indicator shadow (so units are clearly on surface)
    const shadowGeometry = new THREE.CircleGeometry(2, 16);
    const shadowMaterial = new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.3,
      side: THREE.DoubleSide
    });
    const shadow = new THREE.Mesh(shadowGeometry, shadowMaterial);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -2.2; // At feet level
    group.add(shadow);
    
    // Point light
    const light = new THREE.PointLight(helper.color || CONFIG.COLORS.digger, 4, 15);
    light.position.y = 5;
    group.add(light);
    
    // Position will be set by deployForcesOnPlanet()
    
    this.scene.add(group);
    
    return {
      mesh: group,
      body: body,
      head: head,
      leftArm: leftArm,
      rightArm: rightArm,
      leftCannon: leftCannon,
      rightCannon: rightCannon,
      visor: visor,
      light: light,
      type: 'mecha',
      name: helper.name,
      greekLetter: helper.greekLetter || null,
      incarnation: helper.incarnation || 1,
      originalType: helper.type,
      health: 100,
      maxHealth: 100,
      attack: 25,
      defense: 20,
      range: 15,
      speed: 5,
      lastShot: Date.now(),
      target: null,
      continent: null,
      // Rock-paper-scissors strengths
      strongAgainst: ['infantry', 'artillery'], // Mechas beat ground troops
      weakAgainst: ['air', 'naval'] // Weak against air/naval
    };
  }

  createPlayerTank(helper) {
    const group = new THREE.Group();
    
    // Tank body
    const bodyGeometry = new THREE.BoxGeometry(3, 1.5, 4);
    const bodyMaterial = new THREE.MeshStandardMaterial({
      color: helper.color || CONFIG.COLORS.defender,
      metalness: 0.8,
      roughness: 0.3,
      emissive: helper.color || CONFIG.COLORS.defender,
      emissiveIntensity: 0.2
    });
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.position.y = 1;
    group.add(body);
    
    // Turret
    const turretGeometry = new THREE.CylinderGeometry(1, 1.2, 1.2, 8);
    const turret = new THREE.Mesh(turretGeometry, bodyMaterial);
    turret.position.y = 2.3;
    group.add(turret);
    
    // Main cannon
    const cannonGeometry = new THREE.CylinderGeometry(0.3, 0.3, 3, 8);
    const cannonMaterial = new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.9 });
    const cannon = new THREE.Mesh(cannonGeometry, cannonMaterial);
    cannon.rotation.z = Math.PI / 2;
    cannon.position.set(1.5, 2.3, 0);
    group.add(cannon);
    
    // Ground shadow
    const shadowGeometry = new THREE.CircleGeometry(2.5, 16);
    const shadowMaterial = new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.3,
      side: THREE.DoubleSide
    });
    const shadow = new THREE.Mesh(shadowGeometry, shadowMaterial);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -0.8; // At base level
    group.add(shadow);
    
    // Light
    const light = new THREE.PointLight(helper.color || CONFIG.COLORS.defender, 3, 12);
    light.position.y = 3;
    group.add(light);
    
    // Position will be set by deployForcesOnPlanet()
    this.scene.add(group);
    
    return {
      mesh: group,
      body: body,
      turret: turret,
      cannon: cannon,
      light: light,
      type: 'tank',
      name: helper.name,
      greekLetter: helper.greekLetter || null,
      incarnation: helper.incarnation || 1,
      originalType: helper.type,
      health: 80,
      maxHealth: 80,
      attack: 30,
      defense: 30,
      range: 20,
      speed: 3,
      lastShot: Date.now(),
      target: null,
      continent: null,
      strongAgainst: ['mecha', 'ground'], // Tanks beat mechas and ground
      weakAgainst: ['air', 'creatures'] // Weak against air and fast creatures
    };
  }

  createBattleCreature(psychicCreature) {
    // Armored version of psychic creature - like Metroid Zoomers/Geemers
    const group = new THREE.Group();
    
    // Determine creature archetype based on name
    const creatureType = this.determineCreatureType(psychicCreature.name);
    
    // Core body with armor plating
    const bodyGeometry = new THREE.SphereGeometry(1.2, 8, 8);
    const armorMaterial = new THREE.MeshStandardMaterial({
      color: CONFIG.COLORS.psychicCreature,
      metalness: 0.6,
      roughness: 0.4,
      emissive: CONFIG.COLORS.psychicCreature,
      emissiveIntensity: 0.5
    });
    const body = new THREE.Mesh(bodyGeometry, armorMaterial);
    group.add(body);
    
    // Armor plates
    for (let i = 0; i < 6; i++) {
      const plateGeometry = new THREE.BoxGeometry(0.8, 0.8, 0.2);
      const plate = new THREE.Mesh(plateGeometry, armorMaterial);
      const angle = (i / 6) * Math.PI * 2;
      plate.position.set(Math.cos(angle) * 1.3, 0, Math.sin(angle) * 1.3);
      plate.lookAt(0, 0, 0);
      group.add(plate);
    }
    
    // Glowing energy core
    const coreGeometry = new THREE.SphereGeometry(0.4, 8, 8);
    const coreMaterial = new THREE.MeshBasicMaterial({
      color: 0xff00ff,
      emissive: 0xff00ff,
      emissiveIntensity: 1
    });
    const core = new THREE.Mesh(coreGeometry, coreMaterial);
    group.add(core);
    
    // Legs/appendages (different per type)
    const appendages = this.createCreatureAppendages(creatureType, armorMaterial);
    appendages.forEach(app => group.add(app));
    
    // Ground shadow
    const shadowGeometry = new THREE.CircleGeometry(1.5, 16);
    const shadowMaterial = new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.3,
      side: THREE.DoubleSide
    });
    const shadow = new THREE.Mesh(shadowGeometry, shadowMaterial);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -1.5; // At base level
    group.add(shadow);
    
    // Light
    const light = new THREE.PointLight(CONFIG.COLORS.psychicCreature, 4, 12);
    light.position.y = 2;
    group.add(light);
    
    // Position will be set by deployForcesOnPlanet()
    this.scene.add(group);
    
    return {
      mesh: group,
      body: body,
      core: core,
      light: light,
      appendages: appendages,
      type: 'creature',
      subType: creatureType,
      name: psychicCreature.name,
      health: 60,
      maxHealth: 60,
      attack: 20,
      defense: 15,
      range: 10,
      speed: 8,
      lastAttack: Date.now(),
      target: null,
      continent: null,
      // Unique strengths per creature type
      strongAgainst: this.getCreatureStrengths(creatureType),
      weakAgainst: this.getCreatureWeaknesses(creatureType)
    };
  }

  determineCreatureType(name) {
    const types = {
      'Memory Moss': 'support',
      'Thoughtmole': 'burrower',
      'Dreamslug': 'tank',
      'Whispergrub': 'scout',
      'Mindshroom': 'artillery',
      'Echorat': 'skirmisher',
      'Visionbat': 'flyer',
      'Psyworm': 'assault'
    };
    return types[name] || 'assault';
  }

  createCreatureAppendages(type, material) {
    const appendages = [];
    const legGeometry = new THREE.CylinderGeometry(0.15, 0.1, 1, 6);
    
    switch (type) {
      case 'burrower':
      case 'assault':
        // 6 legs, spider-like
        for (let i = 0; i < 6; i++) {
          const leg = new THREE.Mesh(legGeometry, material);
          const angle = (i / 6) * Math.PI * 2;
          leg.position.set(Math.cos(angle) * 0.8, -0.8, Math.sin(angle) * 0.8);
          leg.rotation.z = Math.PI / 4;
          appendages.push(leg);
        }
        break;
      case 'flyer':
        // Wings
        const wingGeometry = new THREE.BoxGeometry(2, 0.1, 1);
        const leftWing = new THREE.Mesh(wingGeometry, material);
        leftWing.position.set(-1.5, 0, 0);
        appendages.push(leftWing);
        const rightWing = new THREE.Mesh(wingGeometry, material);
        rightWing.position.set(1.5, 0, 0);
        appendages.push(rightWing);
        break;
      case 'tank':
        // Heavy base
        const baseGeometry = new THREE.CylinderGeometry(1.5, 1.8, 0.5, 8);
        const base = new THREE.Mesh(baseGeometry, material);
        base.position.y = -1;
        appendages.push(base);
        break;
      default:
        // 4 legs
        for (let i = 0; i < 4; i++) {
          const leg = new THREE.Mesh(legGeometry, material);
          const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
          leg.position.set(Math.cos(angle) * 0.9, -0.8, Math.sin(angle) * 0.9);
          leg.rotation.z = Math.PI / 3;
          appendages.push(leg);
        }
    }
    
    return appendages;
  }

  getCreatureStrengths(type) {
    const strengths = {
      'support': ['mecha', 'tank'],      // Buffs allies, strong vs vehicles
      'burrower': ['artillery', 'base'],  // Can attack from underground
      'tank': ['infantry', 'creature'],   // Heavily armored
      'scout': ['air', 'stealth'],        // Fast, detects hidden
      'artillery': ['base', 'fortified'], // Long range
      'skirmisher': ['infantry', 'scout'],// Hit and run
      'flyer': ['ground', 'artillery'],   // Air superiority
      'assault': ['infantry', 'mecha']    // Direct combat
    };
    return strengths[type] || ['infantry'];
  }

  getCreatureWeaknesses(type) {
    const weaknesses = {
      'support': ['assault', 'skirmisher'],
      'burrower': ['flyer', 'detection'],
      'tank': ['artillery', 'flanking'],
      'scout': ['assault', 'ambush'],
      'artillery': ['flyer', 'assault'],
      'skirmisher': ['tank', 'fortified'],
      'flyer': ['anti-air', 'artillery'],
      'assault': ['tank', 'fortified']
    };
    return weaknesses[type] || ['tank'];
  }

  createPlanet() {
    // Large spherical planet
    const planetGeometry = new THREE.SphereGeometry(40, 64, 64);
    const planetMaterial = new THREE.MeshStandardMaterial({
      color: 0x4488ff,
      roughness: 0.8,
      metalness: 0.1
    });
    
    this.planet = new THREE.Mesh(planetGeometry, planetMaterial);
    this.planet.position.set(0, -100, 0); // Below underground
    this.scene.add(this.planet);
    
    // Create force dot visualization group (sits on planet surface)
    this.forceDots = new THREE.Group();
    this.planet.add(this.forceDots); // Parent to planet so they rotate together
    
    // Create attack lines group (curved movement paths)
    this.attackLines = new THREE.Group();
    this.planet.add(this.attackLines);
    
    // Create vector continents (like Never Say Never Again)
    this.createContinents();
    
    // Add atmosphere glow
    const atmosphereGeometry = new THREE.SphereGeometry(42, 32, 32);
    const atmosphereMaterial = new THREE.MeshBasicMaterial({
      color: 0x88ccff,
      transparent: true,
      opacity: 0.2,
      side: THREE.BackSide
    });
    const atmosphere = new THREE.Mesh(atmosphereGeometry, atmosphereMaterial);
    this.planet.add(atmosphere);
  }

  createContinents() {
    // Create Earth-like continents with procedural variations
    const earthContinents = this.getEarthContinentTemplates();
    
    earthContinents.forEach((template, i) => {
      const continent = this.createEarthLikeContinent(template, i);
      this.continents.push(continent);
      this.planet.add(continent.mesh);
    });
    
    // Create nations from continents
    this.createNations();
    
    // Create continent-level labels (visible at far zoom)
    this.createContinentLabels();
    
    // Apply map-style textures to continents
    this.applyMapTextures();
    
    // Create Montressor mobile armies (3-5 armies)
    this.createMontressorArmies();
  }
  
  applyMapTextures() {
    // Create procedural map-style textures for each continent showing regions
    this.continents.forEach(continent => {
      if (!continent.nations || continent.nations.length === 0) return;
      
      const canvas = document.createElement('canvas');
      canvas.width = 1024;
      canvas.height = 1024;
      const ctx = canvas.getContext('2d');
      
      // Base terrain color
      const baseColor = continent.isVineyard ? '#664488' : '#88aa66';
      ctx.fillStyle = baseColor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      // Draw Voronoi-style regions
      const regionCount = continent.nations.length;
      const seeds = [];
      
      // Generate random seed points for each region
      for (let i = 0; i < regionCount; i++) {
        seeds.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          region: continent.nations[i]
        });
      }
      
      // Color each pixel based on nearest seed (Voronoi diagram)
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;
      
      for (let y = 0; y < canvas.height; y += 2) { // Skip pixels for performance
        for (let x = 0; x < canvas.width; x += 2) {
          let minDist = Infinity;
          let nearestRegion = null;
          
          // Find nearest seed
          for (const seed of seeds) {
            const dist = Math.sqrt((x - seed.x) ** 2 + (y - seed.y) ** 2);
            if (dist < minDist) {
              minDist = dist;
              nearestRegion = seed.region;
            }
          }
          
          // Color based on control
          let r, g, b;
          if (nearestRegion.controlledBy === 'fortunato') {
            r = 0; g = 180; b = 0; // Green
          } else if (nearestRegion.controlledBy === 'enemy') {
            r = 180; g = 0; b = 0; // Red
          } else {
            r = 180; g = 180; b = 0; // Yellow (contested)
          }
          
          const idx = (y * canvas.width + x) * 4;
          data[idx] = r;
          data[idx + 1] = g;
          data[idx + 2] = b;
          data[idx + 3] = 255;
        }
      }
      
      ctx.putImageData(imageData, 0, 0);
      
      // Draw region borders (darker lines)
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.4)';
      ctx.lineWidth = 2;
      seeds.forEach(seed => {
        ctx.beginPath();
        ctx.arc(seed.x, seed.y, 3, 0, Math.PI * 2);
        ctx.stroke();
      });
      
      // Create texture from canvas
      const texture = new THREE.CanvasTexture(canvas);
      texture.needsUpdate = true;
      
      // Apply to continent mesh
      if (continent.mesh && continent.mesh.material) {
        continent.mesh.material.map = texture;
        continent.mesh.material.needsUpdate = true;
      }
      
      // Store for updates
      continent.mapCanvas = canvas;
      continent.mapContext = ctx;
      continent.mapTexture = texture;
      continent.mapSeeds = seeds;
    });
  }
  
  createContinentLabels() {
    // Create large labels for continents (visible when zoomed out)
    this.continents.forEach(continent => {
      const canvas = document.createElement('canvas');
      canvas.width = 1024;
      canvas.height = 256;
      const ctx = canvas.getContext('2d');
      
      // Transparent background for map-style label
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      // Text
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 72px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(continent.originalName || continent.name, canvas.width / 2, canvas.height / 2);
      
      // Create sprite
      const texture = new THREE.CanvasTexture(canvas);
      const spriteMaterial = new THREE.SpriteMaterial({
        map: texture,
        transparent: true,
        depthTest: false
      });
      
      const sprite = new THREE.Sprite(spriteMaterial);
      sprite.position.set(0, 2, 0); // Higher up than region labels
      sprite.scale.set(16, 4, 1); // Larger than region labels
      
      // Mark as continent-level label
      sprite.userData.isContinentLabel = true;
      sprite.userData.continent = continent;
      
      continent.mesh.add(sprite);
      continent.continentLabel = sprite;
    });
  }
  
  createMontressorArmies() {
    // Initialize enemy armies array
    this.montressorArmies = [];
    
    // Create 3-5 mobile armies for Montressor
    const armyCount = 3 + Math.floor(Math.random() * 3);
    
    const enemyContinents = this.continents.filter(c => c.controlledBy === 'enemy');
    if (enemyContinents.length === 0) return;
    
    for (let i = 0; i < armyCount; i++) {
      // Pick random enemy continent as starting location
      const startContinent = enemyContinents[Math.floor(Math.random() * enemyContinents.length)];
      
      // Create army
      const army = {
        id: `montressor-${i}`,
        name: this.generateMontressorCommanderName(),
        continent: startContinent,
        strength: 30000 + Math.random() * 40000, // 30K-70K
        status: 'patrolling',
        lastAction: Date.now()
      };
      
      this.montressorArmies.push(army);
      
      // Create red marker on planet
      this.createEnemyArmyMarker(army);
    }
    
    console.log(`Created ${armyCount} Montressor mobile armies`);
  }
  
  // === POLITICAL CONTROL SYSTEM ===
  
  getContinentControl(continent) {
    // Calculate who controls continent based on region ownership
    if (!continent.nations || continent.nations.length === 0) {
      return { controller: continent.controlledBy, percentage: 100 };
    }
    
    const fortunatoRegions = continent.nations.filter(n => n.controlledBy === 'fortunato').length;
    const montressorRegions = continent.nations.filter(n => n.controlledBy === 'enemy').length;
    const contestedRegions = continent.nations.filter(n => n.controlledBy === 'contested').length;
    const total = continent.nations.length;
    
    const fortunatoPercent = (fortunatoRegions / total) * 100;
    const montressorPercent = (montressorRegions / total) * 100;
    
    // Majority control (51%+)
    let controller = 'contested';
    let percentage = 0;
    
    if (fortunatoPercent >= 51) {
      controller = 'fortunato';
      percentage = fortunatoPercent;
    } else if (montressorPercent >= 51) {
      controller = 'enemy';
      percentage = montressorPercent;
    } else if (fortunatoPercent > montressorPercent) {
      controller = 'fortunato-contested';
      percentage = fortunatoPercent;
    } else if (montressorPercent > fortunatoPercent) {
      controller = 'enemy-contested';
      percentage = montressorPercent;
    }
    
    return {
      controller: controller,
      percentage: percentage,
      fortunatoRegions: fortunatoRegions,
      montressorRegions: montressorRegions,
      contestedRegions: contestedRegions,
      total: total
    };
  }
  
  updateContinentControl(continent) {
    // Update continent-level control based on region ownership
    const control = this.getContinentControl(continent);
    const oldController = continent.controlledBy;
    
    // Update continent controller
    if (control.controller === 'fortunato' || control.controller === 'fortunato-contested') {
      continent.controlledBy = control.percentage >= 51 ? 'fortunato' : 'contested';
    } else if (control.controller === 'enemy' || control.controller === 'enemy-contested') {
      continent.controlledBy = control.percentage >= 51 ? 'enemy' : 'contested';
    } else {
      continent.controlledBy = 'contested';
    }
    
    // Check for continent flip (majority control gained)
    if (oldController !== continent.controlledBy && continent.controlledBy !== 'contested') {
      this.onContinentCaptured(continent, continent.controlledBy, control);
    }
    
    // Update continent visual
    this.updateContinentVisual(continent, control);
    
    return control;
  }
  
  onContinentCaptured(continent, newController, control) {
    // Continent majority control achieved!
    const controllerName = newController === 'fortunato' ? 'House Fortunato' : 'House Montressor';
    
    this.gameManager.showNotification(
      `🏆 ${controllerName} gains control of ${continent.originalName}! (${control.fortunatoRegions}/${control.total} regions)`,
      newController === 'fortunato' ? 'success' : 'danger'
    );
    
    // Award points for continent control
    if (newController === 'fortunato') {
      this.gameManager.addScore(10000);
      
      // Play victory sound
      window.sfxManager?.victorySound();
    }
    
    // Check for planet liberation (4+ continents)
    const fortunatoContinents = this.continents.filter(c => c.controlledBy === 'fortunato').length;
    if (fortunatoContinents >= 4) {
      this.onPlanetLiberated();
    }
  }
  
  onPlanetLiberated() {
    // Victory! Planet liberated!
    if (this.victoryTriggered) return; // Prevent multiple calls
    this.victoryTriggered = true;
    
    console.log('🎉 PLANET LIBERATED! VICTORY!');
    
    // Stop game systems
    this.isActive = false;
    
    // Calculate final score with victory bonus
    const finalScore = Math.floor(this.gameManager.score + 50000); // Huge victory bonus!
    const elapsed = Math.floor((Date.now() - this.gameManager.gameStartTime) / 1000);
    const minutes = Math.floor(elapsed / 60);
    const seconds = elapsed % 60;
    const timeString = `${minutes}:${seconds.toString().padStart(2, '0')}`;
    
    // Show victory message
    this.gameManager.showNotification(
      `🎉 PLANET LIBERATED! House Fortunato victorious!`,
      'success'
    );
    
    setTimeout(() => {
      this.gameManager.showNotification(
        `🏆 TOTAL VICTORY! Score: ${finalScore} (+50K Victory Bonus!)`,
        'success'
      );
    }, 1000);
    
    // Wait for player to appreciate victory
    setTimeout(() => {
      this.gameManager.showNotification(
        `Press ANY KEY to continue...`,
        'info'
      );
      
      const anyKeyHandler = (e) => {
        window.removeEventListener('keydown', anyKeyHandler);
        
        // Check if high score
        const isHighScore = this.gameManager.highScoreSystem.isHighScore(finalScore);
        
        if (isHighScore) {
          // Show initials entry
          const stats = this.gameManager.questionGen.getStats();
          const maxHelpersUsed = this.gameManager.helpers.reduce((max, h, i) => Math.max(max, i + 1), 1);
          this.gameManager.showInitialsEntry(finalScore, elapsed, timeString, stats, maxHelpersUsed);
        } else {
          // Rare case: won but not high score - go to high scores
          this.gameManager.showNotification(
            `Final Score: ${finalScore}. Press H to view High Scores`,
            'info'
          );
          
          const viewScoresHandler = (e) => {
            if (e.key === 'h' || e.key === 'H') {
              window.removeEventListener('keydown', viewScoresHandler);
              this.gameManager.highScoreSystem.showHighScores();
            }
          };
          window.addEventListener('keydown', viewScoresHandler);
        }
      };
      
      window.addEventListener('keydown', anyKeyHandler);
    }, 2000);
  }
  
  onRegionCaptured(region, continent, newController) {
    // Single region captured
    const controllerName = newController === 'fortunato' ? 'Fortunato' : 'Montressor';
    
    // Only show notification if this is a meaningful capture:
    // 1. Fortunato captures (always show - player cares)
    // 2. Montressor captures but we previously held some regions (territory loss - show)
    // 3. Montressor captures continent we never held (don't spam - silent)
    
    const shouldNotify = newController === 'fortunato' || 
      (continent.nations && continent.nations.some(n => n.controlledBy === 'fortunato'));
    
    if (shouldNotify) {
      this.gameManager.showNotification(
        `✓ ${controllerName} captures ${region.name}!`,
        newController === 'fortunato' ? 'success' : 'warning'
      );
    }
    
    // Award points
    if (newController === 'fortunato') {
      this.gameManager.addScore(1000);
    }
    
    // Update continent control
    this.updateContinentControl(continent);
    
    // Update region visual
    this.updateRegionVisual(region, continent);
  }
  
  updateContinentVisual(continent, control) {
    // Update continent color based on control
    if (!continent.mesh || !continent.mesh.material) return;
    
    let color;
    if (continent.controlledBy === 'fortunato') {
      color = 0x00ff00; // Green
    } else if (continent.controlledBy === 'enemy') {
      color = 0xff0000; // Red  
    } else {
      color = 0xffff00; // Yellow (contested)
    }
    
    // Update material color
    if (Array.isArray(continent.mesh.material)) {
      continent.mesh.material.forEach(mat => {
        mat.color.setHex(color);
      });
    } else {
      continent.mesh.material.color.setHex(color);
    }
  }
  
  updateRegionVisual(region, continent) {
    // Redraw map texture to show new region ownership
    if (!continent.mapCanvas || !continent.mapContext || !continent.mapSeeds) return;
    
    const canvas = continent.mapCanvas;
    const ctx = continent.mapContext;
    const seeds = continent.mapSeeds;
    
    // Redraw Voronoi regions with updated colors
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    
    for (let y = 0; y < canvas.height; y += 2) {
      for (let x = 0; x < canvas.width; x += 2) {
        let minDist = Infinity;
        let nearestRegion = null;
        
        for (const seed of seeds) {
          const dist = Math.sqrt((x - seed.x) ** 2 + (y - seed.y) ** 2);
          if (dist < minDist) {
            minDist = dist;
            nearestRegion = seed.region;
          }
        }
        
        // Color based on current control
        let r, g, b;
        if (nearestRegion.controlledBy === 'fortunato') {
          r = 0; g = 180; b = 0;
        } else if (nearestRegion.controlledBy === 'enemy') {
          r = 180; g = 0; b = 0;
        } else {
          r = 180; g = 180; b = 0;
        }
        
        const idx = (y * canvas.width + x) * 4;
        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
        data[idx + 3] = 255;
      }
    }
    
    ctx.putImageData(imageData, 0, 0);
    
    // Update texture
    if (continent.mapTexture) {
      continent.mapTexture.needsUpdate = true;
    }
  }
  
  generateMontressorCommanderName() {
    const ranks = ['General', 'Colonel', 'Commander', 'Marshal'];
    const names = ['Blackwell', 'Grimshaw', 'Ashford', 'Thornton', 'Redgrave', 'Darkwood', 'Ironside', 'Bloodworth'];
    const rank = ranks[Math.floor(Math.random() * ranks.length)];
    const name = names[Math.floor(Math.random() * names.length)];
    return `${rank} ${name}`;
  }
  
  createEnemyArmyMarker(army) {
    // Red sphere for enemy army
    const geometry = new THREE.SphereGeometry(0.5, 16, 16);
    const material = new THREE.MeshBasicMaterial({
      color: 0xff0000,
      emissive: 0xff0000,
      emissiveIntensity: 1.0,
      transparent: true,
      opacity: 0.9
    });
    const marker = new THREE.Mesh(geometry, material);
    
    // Position on continent surface
    if (army.continent && army.continent.mesh) {
      const continent = army.continent;
      const pos = continent.mesh.position.clone();
      
      // Offset above surface
      const normal = pos.clone().normalize();
      pos.add(normal.multiplyScalar(0.8));
      
      marker.position.copy(pos);
    }
    
    // Pulsing glow
    marker.userData.pulseTime = 0;
    
    this.planet.add(marker);
    army.marker = marker;
  }

  getEarthContinentTemplates() {
    // Base templates for Earth-like continents (approximate lat/lon and shapes)
    return [
      {
        name: 'NorthAmerica',
        baseLat: 0.7, // ~40°N
        baseLon: -1.7, // ~-100°W
        baseShape: 'north_america',
        size: 'large',
        originalName: 'North America'
      },
      {
        name: 'SouthAmerica',
        baseLat: -0.3, // ~-15°S
        baseLon: -1.1, // ~-60°W
        baseShape: 'south_america',
        size: 'medium',
        originalName: 'South America'
      },
      {
        name: 'Europe',
        baseLat: 0.9, // ~50°N
        baseLon: 0.3, // ~15°E
        baseShape: 'europe',
        size: 'medium',
        originalName: 'Europe'
      },
      {
        name: 'Africa',
        baseLat: 0.0, // ~0° (equator)
        baseLon: 0.3, // ~20°E
        baseShape: 'africa',
        size: 'large',
        originalName: 'Africa'
      },
      {
        name: 'Asia',
        baseLat: 0.7, // ~40°N
        baseLon: 1.7, // ~100°E
        baseShape: 'asia',
        size: 'huge',
        originalName: 'Asia'
      },
      {
        name: 'Australia',
        baseLat: -0.45, // ~-25°S
        baseLon: 2.4, // ~135°E
        baseShape: 'australia',
        size: 'medium',
        originalName: 'Australia'
      },
      {
        name: 'Antarctica',
        baseLat: -1.3, // ~-75°S
        baseLon: 0, // any longitude (circumpolar)
        baseShape: 'antarctica',
        size: 'large',
        originalName: 'Antarctica'
      }
    ];
  }

  createEarthLikeContinent(template, index) {
    // Apply procedural variations to Earth-like base shape
    const variation = 0.15; // 15% variation in position
    const lat = template.baseLat + (Math.random() - 0.5) * variation;
    const lon = template.baseLon + (Math.random() - 0.5) * variation;
    
    // Generate shape based on template with coastal variations
    const points = this.generateContinentShape(template.baseShape);
    
    // Apply coastal variations (slight modifications to coastline)
    const variedPoints = points.map(point => {
      const coastalVariation = 0.9 + Math.random() * 0.2; // ±10% variation
      return new THREE.Vector2(
        point.x * coastalVariation,
        point.y * coastalVariation
      );
    });
    
    // Create extruded shape (flatter for map-like appearance)
    const shape = new THREE.Shape(variedPoints);
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: 0.15,  // Much flatter (was 0.5)
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.05,
      bevelSegments: 2
    });
    
    // Determine if this is a vineyard continent (35% chance - higher for more provinces)
    const isVineyard = Math.random() < 0.35;
    
    // Continent color - PURPLE for vineyards, varied earth tones for others
    let color;
    if (isVineyard) {
      // Purple/violet hues for wine-producing regions
      color = 0x8844aa; // Rich purple
    } else {
      const continentColors = [0x88aa44, 0xaa9944, 0x996644, 0x778844];
      color = continentColors[Math.floor(Math.random() * continentColors.length)];
    }
    
    const material = new THREE.MeshStandardMaterial({
      color: color,
      roughness: 0.9,
      metalness: 0.1,
      emissive: isVineyard ? 0x442288 : 0x000000,
      emissiveIntensity: isVineyard ? 0.2 : 0
    });
    
    const mesh = new THREE.Mesh(geometry, material);
    
    // Add dynamic border (color changes with control)
    const edges = new THREE.EdgesGeometry(geometry);
    const border = new THREE.LineSegments(
      edges,
      new THREE.LineBasicMaterial({ color: 0xff4444, transparent: true, opacity: 0.8 })
    );
    mesh.add(border);
    
    // Position on sphere surface
    const radius = 40.3;
    mesh.position.set(
      radius * Math.cos(lat) * Math.cos(lon),
      radius * Math.sin(lat),
      radius * Math.cos(lat) * Math.sin(lon)
    );
    
    // Orient to follow sphere curvature (point away from center, lie flat on surface)
    mesh.lookAt(0, 0, 0); // Point toward center
    // Rotate 180° so extrusion faces AWAY from center (outward)
    mesh.rotateX(Math.PI);
    
    // Calculate enemy strength based on Phase 1 performance
    // Distribute Montressor strength across continents
    const baseStrength = this.montressorStartStrength || 500;
    const totalContinents = 7; // Earth continents
    const continentStrength = (baseStrength / totalContinents) * (0.8 + Math.random() * 0.4); // ±20% variation
    
    return {
      mesh: mesh,
      index: index,
      name: template.name,
      originalName: template.originalName,
      controlledBy: 'enemy',
      controlProgress: 0,
      enemyStrength: Math.max(20, continentStrength), // Min 20 per continent
      fortificationLevel: Math.floor(Math.random() * 3),
      position: { lat, lon },
      color: color,
      template: template,
      nations: [], // Will be populated by createNations()
      isVineyard: isVineyard, // Some continents produce Amontillado wine!
      wineProduction: isVineyard ? 0.5 + Math.random() * 1.5 : 0 // 0.5-2 wine/sec
    };
  }

  generateContinentShape(shapeType) {
    // Generate detailed complex shapes for each continent (more vertices)
    const shapes = {
      north_america: [
        { x: -8, y: 10 }, { x: -6, y: 11.5 }, { x: -4, y: 12 }, { x: -2, y: 11.5 }, { x: 0, y: 11 },
        { x: 2, y: 10 }, { x: 4, y: 9 }, { x: 5, y: 7.5 }, { x: 6, y: 6 }, { x: 6.5, y: 4 }, 
        { x: 7, y: 2 }, { x: 6.5, y: 0 }, { x: 5, y: -2 }, { x: 3.5, y: -3.5 }, { x: 2, y: -5 },
        { x: 0, y: -5.5 }, { x: -2, y: -6 }, { x: -4, y: -5.5 }, { x: -6, y: -4 }, { x: -7.5, y: -2 },
        { x: -9, y: 0 }, { x: -9.5, y: 2.5 }, { x: -10, y: 5 }, { x: -9.5, y: 7.5 }
      ],
      south_america: [
        { x: -3, y: 6 }, { x: -1.5, y: 6.5 }, { x: 0, y: 7 }, { x: 1.5, y: 6.5 }, { x: 3, y: 5 },
        { x: 3.5, y: 3.5 }, { x: 4, y: 2 }, { x: 3.8, y: 0 }, { x: 3, y: -2 }, { x: 2, y: -4 },
        { x: 1, y: -6 }, { x: 0, y: -7 }, { x: -1, y: -8 }, { x: -1.5, y: -7 }, { x: -2, y: -6 },
        { x: -2.5, y: -4 }, { x: -3, y: -2 }, { x: -3.5, y: 0 }, { x: -4, y: 2 }, { x: -3.5, y: 4 }
      ],
      europe: [
        { x: -4, y: 6 }, { x: -2, y: 6.5 }, { x: 0, y: 7 }, { x: 2, y: 6.8 }, { x: 4, y: 6 },
        { x: 4.5, y: 4.5 }, { x: 5, y: 3 }, { x: 4.8, y: 1.5 }, { x: 4, y: 0 }, { x: 3, y: -1 },
        { x: 2, y: -2 }, { x: 0, y: -2.5 }, { x: -1, y: -3 }, { x: -2, y: -2 }, { x: -3, y: -1 },
        { x: -4, y: 0 }, { x: -5, y: 2 }, { x: -4.5, y: 4 }
      ],
      africa: [
        { x: -5, y: 10 }, { x: -2, y: 10.5 }, { x: 2, y: 11 }, { x: 4, y: 10 }, { x: 6, y: 8 },
        { x: 6.5, y: 5.5 }, { x: 7, y: 3 }, { x: 6.5, y: 0 }, { x: 6, y: -3 }, { x: 4.5, y: -5.5 },
        { x: 3, y: -8 }, { x: 0.5, y: -9 }, { x: -2, y: -10 }, { x: -3.5, y: -9 }, { x: -5, y: -8 },
        { x: -5.5, y: -5 }, { x: -6, y: -2 }, { x: -6, y: 1.5 }, { x: -6, y: 5 }, { x: -5.5, y: 7.5 }
      ],
      asia: [
        { x: -10, y: 10 }, { x: -7, y: 11 }, { x: -4, y: 12 }, { x: 0, y: 11.5 }, { x: 4, y: 11 },
        { x: 7, y: 10 }, { x: 10, y: 9 }, { x: 11, y: 7 }, { x: 12, y: 5 }, { x: 11.5, y: 2.5 },
        { x: 11, y: 0 }, { x: 9.5, y: -2 }, { x: 8, y: -4 }, { x: 6, y: -5 }, { x: 4, y: -6 },
        { x: 2, y: -5.5 }, { x: 0, y: -5 }, { x: -2, y: -4 }, { x: -4, y: -3 }, { x: -6, y: -1 },
        { x: -8, y: 0 }, { x: -9.5, y: 2.5 }, { x: -11, y: 5 }, { x: -10.5, y: 7.5 }
      ],
      australia: [
        { x: -4, y: 4 }, { x: -2, y: 4.5 }, { x: 0, y: 5 }, { x: 2, y: 4.5 }, { x: 4, y: 4 },
        { x: 4.5, y: 2 }, { x: 5, y: 0 }, { x: 4.5, y: -2 }, { x: 4, y: -4 }, { x: 2, y: -4.5 },
        { x: 0, y: -5 }, { x: -2, y: -4.5 }, { x: -4, y: -4 }, { x: -4.5, y: -2 }, { x: -5, y: 0 },
        { x: -4.5, y: 2 }
      ],
      antarctica: [
        // Antarctica (circular/irregular)
        { x: -8, y: 6 }, { x: -4, y: 8 }, { x: 4, y: 8 },
        { x: 8, y: 6 }, { x: 10, y: 0 }, { x: 8, y: -6 },
        { x: 4, y: -8 }, { x: -4, y: -8 }, { x: -8, y: -6 },
        { x: -10, y: 0 }
      ]
    };
    
    return shapes[shapeType] || shapes.africa;
  }

  createNations() {
    // Create nations (regions) within continents - 12x more provinces
    this.nations = [];
    
    this.continents.forEach((continent, continentIndex) => {
      // Number of nations per continent based on size (12x multiplier)
      let nationCount;
      switch(continent.template.size) {
        case 'huge': nationCount = 36 + Math.floor(Math.random() * 36); break; // 36-72 (was 3-6)
        case 'large': nationCount = 24 + Math.floor(Math.random() * 24); break; // 24-48 (was 2-4)
        case 'medium': nationCount = 12 + Math.floor(Math.random() * 24); break; // 12-36 (was 1-3)
        default: nationCount = 12;
      }
      
      for (let i = 0; i < nationCount; i++) {
        const nation = {
          name: this.generateFuturisticNationName(continent.originalName, i, nationCount),
          continent: continent.name,
          continentIndex: continentIndex,
          regionIndex: i,
          controlledBy: 'enemy',
          strength: 30 + Math.random() * 40,
          fortificationLevel: Math.floor(Math.random() * 3),
          culture: this.determineCulture(continent.originalName),
          governmentType: this.randomGovernmentType()
        };
        
        this.nations.push(nation);
        continent.nations.push(nation);
      }
    });
    
    console.log(`Generated ${this.nations.length} nations across ${this.continents.length} continents`);
    
    // Create visual borders and labels for nations
    this.createNationBordersAndLabels();
  }

  createNationBordersAndLabels() {
    // Add borders and labels to each continent based on its nations
    this.continents.forEach(continent => {
      if (continent.nations.length <= 1) {
        // Single nation - just add a label at continent center
        this.createNationLabel(continent, continent.nations[0], { x: 0, y: 0 });
        return;
      }
      
      // Multiple nations - divide continent and create borders
      this.divideAndLabelContinent(continent);
    });
  }

  divideAndLabelContinent(continent) {
    // Create territorial divisions for multi-nation continents
    const nationCount = continent.nations.length;
    
    // Calculate division angles (radial division from center)
    const angleStep = (Math.PI * 2) / nationCount;
    
    continent.nations.forEach((nation, index) => {
      const startAngle = index * angleStep;
      const endAngle = (index + 1) * angleStep;
      const midAngle = (startAngle + endAngle) / 2;
      
      // Store territory info
      nation.territoryAngle = { start: startAngle, end: endAngle, mid: midAngle };
      
      // Create border line
      this.createNationBorder(continent, startAngle, endAngle);
      
      // Create label at sector midpoint
      const labelRadius = 5; // Distance from continent center
      const labelPos = {
        x: Math.cos(midAngle) * labelRadius,
        y: Math.sin(midAngle) * labelRadius
      };
      
      this.createNationLabel(continent, nation, labelPos);
    });
  }

  createNationBorder(continent, startAngle, endAngle) {
    // Create a line from continent center to edge along the border angle
    const points = [];
    
    // Start from center
    points.push(new THREE.Vector3(0, 0, 0));
    
    // Extend to edge of continent
    const borderLength = 15; // Approximate continent radius
    points.push(new THREE.Vector3(
      Math.cos(endAngle) * borderLength,
      0.6, // Slightly above continent surface
      Math.sin(endAngle) * borderLength
    ));
    
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.LineBasicMaterial({
      color: 0xffff00,
      linewidth: 2,
      transparent: true,
      opacity: 0.6
    });
    
    const borderLine = new THREE.Line(geometry, material);
    continent.mesh.add(borderLine);
  }

  createNationLabel(continent, nation, localPos) {
    // DISABLED: Replaced with map-style rendering
    // Region labels were too cluttered - now using procedural map textures
    // Labels will be part of the continent texture instead
    return;
  }

  generateFuturisticNationName(baseContinentName, regionIndex, totalRegions) {
    // Generate futuristic nation names based on Earth regions
    const prefixes = {
      'North America': ['Neo', 'New', 'United', 'Greater', 'Pan', 'Atlantic'],
      'South America': ['Sur', 'Nueva', 'Amazon', 'Andean', 'Pacific', 'Southern'],
      'Europe': ['Euro', 'Nordic', 'Baltic', 'Mediterranean', 'Alpine', 'Celtic'],
      'Africa': ['Saharan', 'Equatorial', 'Nile', 'Congo', 'Kalahari', 'Atlas'],
      'Asia': ['East', 'Central', 'Pacific', 'Himalayan', 'Steppe', 'Indo'],
      'Australia': ['Oceanic', 'Southern', 'Pacific', 'Outback', 'Coral', 'Greater'],
      'Antarctica': ['Polar', 'South', 'Ice', 'Aurora', 'Ross', 'Weddell']
    };
    
    const suffixes = {
      'North America': ['States', 'Federation', 'Union', 'Alliance', 'Confederacy', 'Republic'],
      'South America': ['Republica', 'Commonwealth', 'Alliance', 'Federation', 'Estados', 'Union'],
      'Europe': ['Union', 'Confederation', 'Alliance', 'Federation', 'League', 'Coalition'],
      'Africa': ['Federation', 'Union', 'Republic', 'Coalition', 'States', 'Alliance'],
      'Asia': ['Collective', 'Dynasty', 'Empire', 'Federation', 'Coalition', 'Dominion'],
      'Australia': ['Commonwealth', 'Dominion', 'Union', 'Federation', 'Territories', 'League'],
      'Antarctica': ['Compact', 'Treaty Zone', 'Territories', 'Coalition', 'Protectorate', 'Collective']
    };
    
    const directions = ['North', 'South', 'East', 'West', 'Central', 'Upper', 'Lower', 'Outer', 'Inner'];
    
    const prefixList = prefixes[baseContinentName] || prefixes['Africa'];
    const suffixList = suffixes[baseContinentName] || suffixes['Africa'];
    
    let prefix = prefixList[Math.floor(Math.random() * prefixList.length)];
    let suffix = suffixList[Math.floor(Math.random() * suffixList.length)];
    
    // Add directional prefix for multi-region continents
    if (totalRegions > 1) {
      const direction = directions[regionIndex % directions.length];
      prefix = `${direction} ${prefix}`;
    }
    
    // Add year suffixes occasionally (24th century feel)
    const addYear = Math.random() < 0.15;
    if (addYear) {
      const year = 2300 + Math.floor(Math.random() * 200); // 2300-2500
      return `${prefix} ${suffix} (${year})`;
    }
    
    return `${prefix} ${suffix}`;
  }

  determineCulture(continentName) {
    const cultures = {
      'North America': 'Western',
      'South America': 'Latin',
      'Europe': 'European',
      'Africa': 'African',
      'Asia': 'Eastern',
      'Australia': 'Oceanic',
      'Antarctica': 'Polar'
    };
    return cultures[continentName] || 'Mixed';
  }

  randomGovernmentType() {
    const types = [
      'Federation', 'Republic', 'Alliance', 'Collective',
      'Coalition', 'Confederation', 'Union', 'Dominion',
      'Syndicate', 'Technocracy', 'Corporate State'
    ];
    return types[Math.floor(Math.random() * types.length)];
  }

  createVectorContinent(index, total) {
    // Legacy method - keeping for compatibility
    // Create continent with angular vector shape (James Bond style)
    const points = [];
    const numPoints = 8 + Math.floor(Math.random() * 8); // 8-15 points
    const baseRadius = 5 + Math.random() * 8;
    
    for (let i = 0; i < numPoints; i++) {
      const angle = (i / numPoints) * Math.PI * 2;
      const radius = baseRadius * (0.7 + Math.random() * 0.6);
      points.push(new THREE.Vector2(
        Math.cos(angle) * radius,
        Math.sin(angle) * radius
      ));
    }
    
    // Create extruded shape
    const shape = new THREE.Shape(points);
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: 0.5,
      bevelEnabled: false
    });
    
    // Random continent color (land)
    const continentColors = [0x88aa44, 0xaa9944, 0x996644, 0x778844];
    const color = continentColors[Math.floor(Math.random() * continentColors.length)];
    
    const material = new THREE.MeshStandardMaterial({
      color: color,
      roughness: 0.9,
      metalness: 0.1
    });
    
    const mesh = new THREE.Mesh(geometry, material);
    
    // Position on sphere surface
    const lat = (Math.random() - 0.5) * Math.PI;  // -90° to 90°
    const lon = (index / total) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
    
    // Convert spherical to Cartesian
    const radius = 40.3; // Slightly above planet surface
    mesh.position.set(
      radius * Math.cos(lat) * Math.cos(lon),
      radius * Math.sin(lat),
      radius * Math.cos(lat) * Math.sin(lon)
    );
    
    // Orient to face outward from planet center
    mesh.lookAt(0, 0, 0);
    mesh.rotateX(Math.PI / 2);
    
    return {
      mesh: mesh,
      index: index,
      name: this.generateContinentName(),
      controlledBy: 'enemy', // Start as enemy controlled
      controlProgress: 0, // 0-100%
      enemyStrength: 50 + Math.random() * 50,
      fortificationLevel: Math.floor(Math.random() * 3), // 0-2
      position: { lat, lon },
      color: color
    };
  }

  generateContinentName() {
    const prefixes = ['North', 'South', 'East', 'West', 'Central', 'Greater', 'Lesser'];
    const roots = ['terra', 'land', 'realm', 'territory', 'zone', 'region', 'sector'];
    const suffixes = ['ia', 'ica', 'is', 'us', 'um', 'or', 'ar'];
    
    const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
    const root = roots[Math.floor(Math.random() * roots.length)];
    const suffix = suffixes[Math.floor(Math.random() * suffixes.length)];
    
    return `${prefix} ${root.charAt(0).toUpperCase() + root.slice(1)}${suffix}`;
  }

  generateExitPoint() {
    // Random point on planet surface where army emerged
    const lat = (Math.random() - 0.5) * Math.PI * 0.8; // Avoid poles
    const lon = Math.random() * Math.PI * 2;
    
    this.exitPoint = {
      lat: lat,
      lon: lon,
      position: this.sphericalToCartesian(40, lat, lon)
    };
    
    // Create visual marker at exit point
    const markerGeometry = new THREE.CylinderGeometry(0.5, 1, 2, 8);
    const markerMaterial = new THREE.MeshStandardMaterial({
      color: 0x00ff00,
      emissive: 0x00ff00,
      emissiveIntensity: 0.8
    });
    const marker = new THREE.Mesh(markerGeometry, markerMaterial);
    marker.position.copy(this.exitPoint.position);
    
    // Orient marker to point outward from planet
    marker.lookAt(0, -100, 0);
    marker.rotateX(Math.PI / 2);
    
    this.planet.add(marker);
    
    console.log(`Exit point: lat=${(lat * 180 / Math.PI).toFixed(1)}°, lon=${(lon * 180 / Math.PI).toFixed(1)}°`);
  }

  sphericalToCartesian(radius, lat, lon) {
    return new THREE.Vector3(
      radius * Math.cos(lat) * Math.cos(lon),
      radius * Math.sin(lat),
      radius * Math.cos(lat) * Math.sin(lon)
    );
  }

  deployForcesOnPlanet() {
    // Position all player forces near the exit point on planet surface
    const radius = 40.5; // Just above planet surface
    const spreadRadius = 3; // Units spread in 3km radius
    
    // Deploy mechas
    this.playerMechas.forEach((mecha, i) => {
      const angle = (i / this.playerMechas.length) * Math.PI * 2;
      const distance = 1 + Math.random() * spreadRadius;
      const offsetLat = this.exitPoint.lat + (Math.sin(angle) * distance / radius);
      const offsetLon = this.exitPoint.lon + (Math.cos(angle) * distance / radius);
      
      const position = this.sphericalToCartesian(radius, offsetLat, offsetLon);
      mecha.mesh.position.copy(position);
      
      // Orient to stand on surface
      mecha.mesh.lookAt(0, -100, 0);
      mecha.mesh.rotateX(Math.PI / 2);
      
      mecha.surfacePosition = { lat: offsetLat, lon: offsetLon, radius };
    });
    
    // Deploy tanks
    this.playerTanks.forEach((tank, i) => {
      const angle = (i / this.playerTanks.length) * Math.PI * 2 + Math.PI; // Offset from mechas
      const distance = 1 + Math.random() * spreadRadius;
      const offsetLat = this.exitPoint.lat + (Math.sin(angle) * distance / radius);
      const offsetLon = this.exitPoint.lon + (Math.cos(angle) * distance / radius);
      
      const position = this.sphericalToCartesian(radius, offsetLat, offsetLon);
      tank.mesh.position.copy(position);
      
      tank.mesh.lookAt(0, -100, 0);
      tank.mesh.rotateX(Math.PI / 2);
      
      tank.surfacePosition = { lat: offsetLat, lon: offsetLon, radius };
    });
    
    // Deploy battle creatures
    this.battleCreatures.forEach((creature, i) => {
      const angle = (i / this.battleCreatures.length) * Math.PI * 2 + Math.PI / 2;
      const distance = 0.5 + Math.random() * spreadRadius * 0.8;
      const offsetLat = this.exitPoint.lat + (Math.sin(angle) * distance / radius);
      const offsetLon = this.exitPoint.lon + (Math.cos(angle) * distance / radius);
      
      const position = this.sphericalToCartesian(radius, offsetLat, offsetLon);
      creature.mesh.position.copy(position);
      
      creature.mesh.lookAt(0, -100, 0);
      creature.mesh.rotateX(Math.PI / 2);
      
      creature.surfacePosition = { lat: offsetLat, lon: offsetLon, radius };
    });
  }

  initializeTacticalAI() {
    // Assign tactical roles - creates varied strategies each game!
    // Like late WW2 German forces: quality, aggression, combined arms
    
    console.log('🎯 Initializing Tactical AI...');
    
    // Choose overall strategy (randomized each game)
    const strategies = ['blitzkrieg', 'schwerpunkt', 'kesselschlacht', 'bewegungskrieg'];
    this.tacticalStrategy = strategies[Math.floor(Math.random() * strategies.length)];
    console.log(`Strategy: ${this.tacticalStrategy}`);
    
    const allForces = [...this.playerMechas, ...this.playerTanks, ...this.battleCreatures];
    
    if (this.tacticalStrategy === 'blitzkrieg') {
      // Fast multi-pronged attack - 30% vanguard, 40% flankers, 30% support
      allForces.forEach(unit => {
        const roll = Math.random();
        unit.tacticalRole = roll < 0.3 ? 'vanguard' : roll < 0.7 ? 'flanker' : 'support';
      });
    }
    else if (this.tacticalStrategy === 'schwerpunkt') {
      // Concentrated spearhead - 60% spearhead, 20% flankers, 20% reserve
      allForces.forEach(unit => {
        const roll = Math.random();
        unit.tacticalRole = roll < 0.6 ? 'spearhead' : roll < 0.8 ? 'flanker' : 'reserve';
      });
    }
    else if (this.tacticalStrategy === 'kesselschlacht') {
      // Pincer - 40% left, 40% right, 20% center
      allForces.forEach(unit => {
        const roll = Math.random();
        unit.tacticalRole = roll < 0.4 ? 'left_pincer' : roll < 0.8 ? 'right_pincer' : 'anvil';
      });
    }
    else { // bewegungskrieg
      // Independent hunters
      allForces.forEach(unit => {
        unit.tacticalRole = 'independent';
      });
    }
    
    this.gameManager.showNotification(
      `🎖️ Tactical Doctrine: ${this.tacticalStrategy.toUpperCase()}`,
      'info'
    );
  }

  setupPhase2Camera() {
    // Create dedicated camera for Phase 2 orbital view
    this.phase2Camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );
    
    // Position camera to view exit point
    const cameraDistance = 80;
    const cameraPos = this.sphericalToCartesian(
      cameraDistance,
      this.exitPoint.lat,
      this.exitPoint.lon + Math.PI / 4 // Slightly offset
    );
    cameraPos.y += -100; // Adjust for planet Y position
    
    this.phase2Camera.position.copy(cameraPos);
    this.phase2Camera.lookAt(this.exitPoint.position.x, this.exitPoint.position.y - 100, this.exitPoint.position.z);
  }

  showPhase2UI() {
    // Create Phase 2 HUD overlay
    const phase2HUD = document.getElementById('phase2-hud');
    if (phase2HUD) {
      phase2HUD.style.display = 'block';
    }
    
    // Hide Phase 1 UI elements
    const phase1UI = document.getElementById('game-ui');
    if (phase1UI) {
      phase1UI.style.display = 'none';
    }
    
    // Explicitly hide individual Phase 1 elements (score, bonus, depth indicators)
    const scoreDisplay = document.getElementById('score-display');
    if (scoreDisplay) {
      scoreDisplay.style.display = 'none';
    }
    
    // Hide helper progress bars (depth tracking not relevant in Phase 2)
    const helpersProgress = document.getElementById('helpers-progress');
    if (helpersProgress) {
      helpersProgress.style.display = 'none';
    }
    
    // Set cursor to grab to indicate planet is draggable
    document.body.style.cursor = 'grab';
  }

  createPhase2Minimap() {
    // Create tactical minimap in same position as Phase 1 minimap
    const minimapContainer = document.getElementById('minimap');
    if (!minimapContainer) return;
    
    // Clear any existing minimap content
    minimapContainer.innerHTML = '<div class="minimap-header">TACTICAL MAP</div>';
    
    // Create canvas for 2D tactical view
    const canvas = document.createElement('canvas');
    canvas.width = 300;
    canvas.height = 260;
    canvas.style.display = 'block';
    minimapContainer.appendChild(canvas);
    
    const ctx = canvas.getContext('2d');
    
    // Create wine scales balance diagram
    const scalesDiv = document.createElement('div');
    scalesDiv.style.cssText = 'background: rgba(0,0,0,0.8); border-top: 2px solid #00ffff; padding: 10px;';
    scalesDiv.innerHTML = '<div style="color: #00ffff; font-size: 12px; text-align: center; margin-bottom: 5px;">BALANCE OF POWER</div>';
    
    const scalesCanvas = document.createElement('canvas');
    scalesCanvas.width = 280;
    scalesCanvas.height = 120;
    scalesCanvas.style.display = 'block';
    scalesCanvas.style.margin = '0 auto';
    scalesDiv.appendChild(scalesCanvas);
    minimapContainer.appendChild(scalesDiv);
    
    // Create Dune-style force histogram
    const histogramDiv = document.createElement('div');
    histogramDiv.style.cssText = 'background: rgba(0,0,0,0.8); border-top: 2px solid #00ffff; padding: 10px;';
    histogramDiv.innerHTML = `
      <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
        <div style="color: #00ff00; font-size: 11px; font-weight: bold;">HOUSE FORTUNATO</div>
        <div style="color: #ff0000; font-size: 11px; font-weight: bold;">HOUSE MONTRESSOR</div>
      </div>
    `;
    
    const histogramCanvas = document.createElement('canvas');
    histogramCanvas.width = 280;
    histogramCanvas.height = 100;
    histogramCanvas.style.display = 'block';
    histogramCanvas.style.margin = '0 auto';
    histogramDiv.appendChild(histogramCanvas);
    minimapContainer.appendChild(histogramDiv);
    
    // Create Generals Staff Panel (lower left)
    const generalsDiv = document.createElement('div');
    generalsDiv.id = 'generals-staff-panel';
    generalsDiv.style.cssText = `
      background: rgba(0,0,0,0.9);
      border-top: 2px solid #00ff00;
      padding: 10px;
      max-height: 180px;
      overflow-y: auto;
      font-family: 'Orbitron', monospace;
    `;
    generalsDiv.innerHTML = `
      <div style="color: #00ff00; font-size: 12px; font-weight: bold; margin-bottom: 8px; text-align: center;">
        ⚔️ GENERAL STAFF ⚔️
      </div>
      <div id="generals-list" style="font-size: 10px; line-height: 1.4;"></div>
    `;
    minimapContainer.appendChild(generalsDiv);
    
    this.minimap = {
      canvas: canvas,
      ctx: ctx,
      container: minimapContainer,
      centerX: 150,
      centerY: 130,
      planetRadius: 100,
      scalesCanvas: scalesCanvas,
      scalesCtx: scalesCanvas.getContext('2d'),
      histogramCanvas: histogramCanvas,
      histogramCtx: histogramCanvas.getContext('2d'),
      generalsPanel: generalsDiv,
      generalsList: document.getElementById('generals-list')
    };
    
    // Show minimap
    minimapContainer.style.display = 'block';
    
    // Initial render
    this.renderMinimap();
    this.renderBalanceDiagrams();
  }

  renderMinimap() {
    if (!this.minimap) return;
    
    const { ctx, centerX, centerY, planetRadius } = this.minimap;
    
    // Get current planet rotation
    const rotX = this.mouseControls.planetRotationX;
    const rotY = this.mouseControls.planetRotationY;
    
    // Clear
    ctx.fillStyle = '#0a0a0a';
    ctx.fillRect(0, 0, 300, 260);
    
    // Draw planet circle
    ctx.strokeStyle = '#4488ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(centerX, centerY, planetRadius, 0, Math.PI * 2);
    ctx.stroke();
    
    // Fill planet
    ctx.fillStyle = '#224488';
    ctx.fill();
    
    // Draw continents (with rotation applied)
    this.continents.forEach(continent => {
      // Apply planet rotation to continent position for minimap view
      const rotatedPos = this.rotateSphericalCoordinates(
        continent.position.lat, 
        continent.position.lon, 
        rotX, 
        rotY
      );
      
      // Only draw if facing towards viewer (z > 0)
      if (rotatedPos.z > 0) {
        const x = centerX + rotatedPos.x * planetRadius;
        const y = centerY - rotatedPos.y * planetRadius;
      
        // Color based on control
        if (continent.controlledBy === 'player') {
          ctx.fillStyle = '#00ff00';
        } else if (continent.controlledBy === 'enemy') {
          ctx.fillStyle = '#ff0000';
        } else {
          ctx.fillStyle = '#888888';
        }
        
        ctx.beginPath();
        ctx.arc(x, y, 8, 0, Math.PI * 2);
        ctx.fill();
        
        // Control progress indicator
        if (continent.controlProgress > 0 && continent.controlProgress < 100) {
          ctx.strokeStyle = '#ffff00';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(x, y, 10, 0, (continent.controlProgress / 100) * Math.PI * 2);
          ctx.stroke();
        }
      }
    });
    
    // Draw exit point marker (with rotation)
    if (this.exitPoint) {
      const rotatedPos = this.rotateSphericalCoordinates(
        this.exitPoint.lat,
        this.exitPoint.lon,
        rotX,
        rotY
      );
      
      if (rotatedPos.z > 0) {
        const x = centerX + rotatedPos.x * planetRadius;
        const y = centerY - rotatedPos.y * planetRadius;
        
        ctx.strokeStyle = '#00ff00';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x - 5, y);
        ctx.lineTo(x + 5, y);
        ctx.moveTo(x, y - 5);
        ctx.lineTo(x, y + 5);
        ctx.stroke();
        
        // Draw player forces count near exit
        const totalForces = this.playerMechas.length + this.playerTanks.length + this.battleCreatures.length;
        if (totalForces > 0) {
          ctx.fillStyle = '#00ffff';
          ctx.font = '12px monospace';
          ctx.fillText(totalForces.toString(), x + 10, y - 10);
        }
      }
    }
    
    // Draw legend
    ctx.font = '10px monospace';
    ctx.fillStyle = '#00ff00';
    ctx.fillText('● Allied', 10, 240);
    ctx.fillStyle = '#ff0000';
    ctx.fillText('● Enemy', 10, 252);
    ctx.fillStyle = '#00ffff';
    ctx.fillText('+ Exit Point', 80, 240);
    ctx.fillStyle = '#ffff00';
    ctx.fillText('○ In Progress', 80, 252);
  }

  rotateSphericalCoordinates(lat, lon, rotX, rotY) {
    // Convert spherical to Cartesian
    const x = Math.cos(lat) * Math.cos(lon);
    const y = Math.sin(lat);
    const z = Math.cos(lat) * Math.sin(lon);
    
    // Apply Y-axis rotation (longitude)
    let x1 = x * Math.cos(rotY) - z * Math.sin(rotY);
    let z1 = x * Math.sin(rotY) + z * Math.cos(rotY);
    let y1 = y;
    
    // Apply X-axis rotation (latitude)
    let y2 = y1 * Math.cos(rotX) - z1 * Math.sin(rotX);
    let z2 = y1 * Math.sin(rotX) + z1 * Math.cos(rotX);
    let x2 = x1;
    
    return { x: x2, y: y2, z: z2 };
  }

  renderBalanceDiagrams() {
    if (!this.minimap) return;
    
    this.renderWineScales();
    this.renderForceHistogram();
  }
  
  updateForceDots() {
    // Show forces with visual distinction: MOBILE units vs STATIC garrisons
    if (!this.forceDots) return;
    
    // Clear existing dots
    while (this.forceDots.children.length > 0) {
      const dot = this.forceDots.children[0];
      dot.geometry?.dispose();
      dot.material?.dispose();
      this.forceDots.remove(dot);
    }
    
    // === FORTUNATO MOBILE FORCES (Bright green, larger, moving) ===
    const allForces = [...this.playerMechas, ...this.playerTanks, ...this.battleCreatures];
    allForces.forEach(unit => {
      if (unit.health <= 0) return;
      if (!unit.surfacePosition) return;
      
      // Bright green, larger dots for elite mobile forces
      const dot = this.createForceDot(
        unit.surfacePosition.lat, 
        unit.surfacePosition.lon, 
        0x00ff00, 
        0.5,  // Larger
        0.95  // Brighter
      );
      // Add pulsing effect for moving units
      if (unit.isMovingToTarget) {
        dot.userData.isPulsing = true;
        dot.userData.pulsePhase = Math.random() * Math.PI * 2;
      }
      this.forceDots.add(dot);
    });
    
    // === MONTRESSOR GARRISON FORCES (Dim red, smaller, static) ===
    this.continents.forEach(continent => {
      if (continent.controlledBy === 'enemy' && continent.enemyStrength > 0) {
        // Show garrison as cluster of SMALL dim red dots
        const dotCount = Math.min(Math.ceil(continent.enemyStrength / 15), 8);
        for (let i = 0; i < dotCount; i++) {
          // Spread dots around continent center
          const offsetLat = (Math.random() - 0.5) * 8;
          const offsetLon = (Math.random() - 0.5) * 8;
          const dot = this.createForceDot(
            continent.position.lat + offsetLat, 
            continent.position.lon + offsetLon, 
            0xff0000, 
            0.25,  // Smaller
            0.4    // Dimmer - garrison static forces
          );
          dot.userData.isGarrison = true;
          this.forceDots.add(dot);
        }
      }
      // Contested: Bright yellow (active combat)
      else if (continent.controlledBy === 'contested') {
        const dot = this.createForceDot(
          continent.position.lat, 
          continent.position.lon, 
          0xffff00, 
          0.6,  // Large
          1.0   // Very bright
        );
        dot.userData.isCombat = true;
        dot.userData.pulsePhase = 0;
        this.forceDots.add(dot);
      }
    });
  }
  
  createForceDot(lat, lon, color, size, opacity = 0.9) {
    // Create dot with specified properties
    const dotGeometry = new THREE.SphereGeometry(size, 6, 6);
    const dotMaterial = new THREE.MeshBasicMaterial({
      color: color,
      transparent: true,
      opacity: opacity
    });
    const dot = new THREE.Mesh(dotGeometry, dotMaterial);
    
    // Position on planet surface (radius 40 + 0.1 to sit just above)
    const phi = (90 - lat) * (Math.PI / 180);
    const theta = (lon + 180) * (Math.PI / 180);
    const radius = 40.1;
    
    dot.position.x = -radius * Math.sin(phi) * Math.cos(theta);
    dot.position.y = radius * Math.cos(phi);
    dot.position.z = radius * Math.sin(phi) * Math.sin(theta);
    
    return dot;
  }
  
  animateForceDots() {
    // Pulse moving units and combat zones
    if (!this.forceDots) return;
    
    const time = Date.now() * 0.002;
    
    this.forceDots.children.forEach(dot => {
      if (dot.userData.isPulsing) {
        // Mobile units pulse gently
        const phase = dot.userData.pulsePhase || 0;
        const pulse = 0.8 + Math.sin(time + phase) * 0.2;
        dot.material.opacity = pulse;
      } else if (dot.userData.isCombat) {
        // Combat zones pulse rapidly
        const pulse = 0.7 + Math.sin(time * 3) * 0.3;
        dot.material.opacity = pulse;
        dot.scale.setScalar(1 + Math.sin(time * 3) * 0.1);
      }
    });
  }
  
  updateAttackLines() {
    // Draw curved attack paths from units to targets
    if (!this.attackLines) return;
    
    // Clear old lines
    while (this.attackLines.children.length > 0) {
      const line = this.attackLines.children[0];
      line.geometry?.dispose();
      line.material?.dispose();
      this.attackLines.remove(line);
    }
    
    // Draw lines for moving units
    const allForces = [...this.playerMechas, ...this.playerTanks, ...this.battleCreatures];
    let lineCount = 0;
    
    allForces.forEach(unit => {
      if (unit.health <= 0 || !unit.isMovingToTarget || !unit.targetContinent) return;
      if (lineCount >= 15) return; // Limit to 15 lines for performance
      
      const start = unit.surfacePosition;
      const end = unit.targetContinent.position;
      if (!start || !end) return;
      
      // Create curved path on sphere surface
      const curve = this.createSphericalCurve(start, end);
      const points = curve.getPoints(20);
      const geometry = new THREE.BufferGeometry().setFromPoints(points);
      
      // Dashed line material
      const material = new THREE.LineDashedMaterial({
        color: 0x00ff88,
        dashSize: 0.5,
        gapSize: 0.3,
        linewidth: 1,
        opacity: 0.6,
        transparent: true
      });
      
      const line = new THREE.Line(geometry, material);
      line.computeLineDistances(); // Required for dashed lines
      this.attackLines.add(line);
      lineCount++;
    });
  }
  
  createSphericalCurve(start, end) {
    // Create curved path on sphere surface between two lat/lon points
    const startVec = this.latLonToVector(start.lat, start.lon, 40.2);
    const endVec = this.latLonToVector(end.lat, end.lon, 40.2);
    
    // Midpoint raised for arc effect
    const mid = new THREE.Vector3().lerpVectors(startVec, endVec, 0.5);
    mid.normalize().multiplyScalar(41.5); // Raise above surface
    
    // Quadratic curve
    return new THREE.QuadraticBezierCurve3(startVec, mid, endVec);
  }
  
  latLonToVector(lat, lon, radius) {
    const phi = (90 - lat) * (Math.PI / 180);
    const theta = (lon + 180) * (Math.PI / 180);
    
    return new THREE.Vector3(
      -radius * Math.sin(phi) * Math.cos(theta),
      radius * Math.cos(phi),
      radius * Math.sin(phi) * Math.sin(theta)
    );
  }

  renderWineScales() {
    // 19th century wine scales showing balance of power
    const ctx = this.minimap.scalesCtx;
    const w = 280;
    const h = 120;
    
    // Clear with elegant background
    ctx.fillStyle = '#0a0a0a';
    ctx.fillRect(0, 0, w, h);
    
    // Draw subtle parchment texture background
    ctx.fillStyle = 'rgba(139, 115, 85, 0.05)';
    ctx.fillRect(0, 0, w, h);
    
    // Calculate forces - include BOTH units AND soldiers
    const allyUnits = this.playerMechas.filter(m => m.health > 0).length +
                      this.playerTanks.filter(t => t.health > 0).length +
                      this.battleCreatures.filter(c => c.health > 0).length;
    
    const allyForces = allyUnits + (this.fortunatoSoldiers || 0);
    
    const enemyUnits = this.continents.reduce((sum, c) => {
      return sum + (c.controlledBy === 'enemy' || c.controlledBy === 'contested' ? c.enemyStrength : 0);
    }, 0);
    
    const enemyForces = enemyUnits + (this.montressorSoldiers || 0);
    
    const totalForces = allyForces + Math.max(1, enemyForces);
    const allyRatio = allyForces / totalForces;
    
    // Draw ornate scales
    const centerX = w / 2;
    const centerY = 35;
    
    // Ornate pedestal base (Victorian style)
    ctx.fillStyle = '#5C4033'; // Dark wood
    ctx.strokeStyle = '#8B7355';
    ctx.lineWidth = 1;
    
    // Base platform
    ctx.fillRect(centerX - 20, h - 12, 40, 12);
    ctx.strokeRect(centerX - 20, h - 12, 40, 12);
    
    // Pedestal column with taper
    ctx.beginPath();
    ctx.moveTo(centerX - 12, h - 12);
    ctx.lineTo(centerX - 8, centerY + 25);
    ctx.lineTo(centerX + 8, centerY + 25);
    ctx.lineTo(centerX + 12, h - 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    
    // Decorative capital
    ctx.fillStyle = '#C9A35B'; // Brass/gold
    ctx.fillRect(centerX - 10, centerY + 20, 20, 6);
    ctx.strokeRect(centerX - 10, centerY + 20, 20, 6);
    
    // Center fulcrum point
    ctx.beginPath();
    ctx.arc(centerX, centerY + 20, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    
    // Balance beam (tilts based on ratio)
    // Negative so heavier side goes DOWN (correct physics)
    this.scalesAnimation.targetTiltAngle = -(allyRatio - 0.5) * 0.6; // Max ±0.3 radians for more dramatic tilt
    
    // Use animated tilt angle (updated in update loop with spring physics)
    const tiltAngle = this.scalesAnimation.currentTiltAngle;
    
    ctx.save();
    ctx.translate(centerX, centerY + 20);
    ctx.rotate(tiltAngle);
    
    // Ornate balance beam
    const gradient = ctx.createLinearGradient(-100, -2, -100, 2);
    gradient.addColorStop(0, '#F4E5C2');
    gradient.addColorStop(0.5, '#C9A35B');
    gradient.addColorStop(1, '#8B7355');
    
    ctx.fillStyle = gradient;
    ctx.fillRect(-105, -3, 210, 6);
    
    // Beam outline
    ctx.strokeStyle = '#5C4033';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-105, -3, 210, 6);
    
    // Decorative end caps
    ctx.fillStyle = '#C9A35B';
    ctx.beginPath();
    ctx.arc(-105, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(105, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    
    // Iron chains (more detailed)
    ctx.strokeStyle = '#444444';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    
    // Left chain with links
    for (let i = 0; i < 3; i++) {
      const linkY = i * 10;
      ctx.strokeStyle = i % 2 === 0 ? '#555555' : '#333333';
      ctx.beginPath();
      ctx.moveTo(-85, linkY);
      ctx.lineTo(-85, linkY + 8);
      ctx.stroke();
    }
    ctx.strokeStyle = '#444444';
    ctx.beginPath();
    ctx.moveTo(-85, 0);
    ctx.lineTo(-85, 32);
    ctx.stroke();
    
    // Right chain with links
    for (let i = 0; i < 3; i++) {
      const linkY = i * 10;
      ctx.strokeStyle = i % 2 === 0 ? '#555555' : '#333333';
      ctx.beginPath();
      ctx.moveTo(85, linkY);
      ctx.lineTo(85, linkY + 8);
      ctx.stroke();
    }
    ctx.strokeStyle = '#444444';
    ctx.beginPath();
    ctx.moveTo(85, 0);
    ctx.lineTo(85, 32);
    ctx.stroke();
    
    // Chain hooks
    ctx.strokeStyle = '#666666';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(-85, 0, 3, 0, Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(85, 0, 3, 0, Math.PI);
    ctx.stroke();
    
    ctx.restore();
    
    // Wine casks on scales (with tilt effect)
    const leftCaskY = centerY + 20 + Math.sin(tiltAngle) * -85 + 35;
    const rightCaskY = centerY + 20 + Math.sin(tiltAngle) * 85 + 35;
    
    // Shadow beneath casks
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.beginPath();
    ctx.ellipse(centerX - 85, leftCaskY + 42, 18, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(centerX + 85, rightCaskY + 42, 18, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Left cask (Allied - Fortunato green) - ROUND TO INTEGER
    this.drawWineCask(ctx, centerX - 85, leftCaskY, 32, 38, '#00ff00', Math.floor(allyForces), 'FORTUNATO');
    
    // Right cask (Enemy - Montressor red)
    this.drawWineCask(ctx, centerX + 85, rightCaskY, 32, 38, '#ff0000', Math.floor(enemyForces), 'MONTRESSOR');
    
    // Ornate labels with heraldic style
    ctx.font = 'bold 9px Orbitron';
    ctx.textAlign = 'center';
    
    // Fortunato label (green house)
    ctx.fillStyle = '#003300';
    ctx.fillRect(centerX - 105, h - 15, 40, 13);
    ctx.strokeStyle = '#00ff00';
    ctx.lineWidth = 2;
    ctx.strokeRect(centerX - 105, h - 15, 40, 13);
    ctx.fillStyle = '#00ff00';
    ctx.fillText('HOUSE', centerX - 85, h - 8);
    ctx.font = 'bold 8px Orbitron';
    ctx.fillText('FORTUNATO', centerX - 85, h - 1);
    
    // Montressor label (red house)
    ctx.font = 'bold 9px Orbitron';
    ctx.fillStyle = '#330000';
    ctx.fillRect(centerX + 65, h - 15, 40, 13);
    ctx.strokeStyle = '#ff0000';
    ctx.lineWidth = 2;
    ctx.strokeRect(centerX + 65, h - 15, 40, 13);
    ctx.fillStyle = '#ff0000';
    ctx.fillText('HOUSE', centerX + 85, h - 8);
    ctx.font = 'bold 8px Orbitron';
    ctx.fillText('MONTRESSOR', centerX + 85, h - 1);
  }

  drawWineCask(ctx, x, y, width, height, color, count, houseName) {
    // Draw authentic 19th century wine cask/barrel
    
    // Wooden barrel body with curved sides (barrel shape)
    const barrelGradient = ctx.createLinearGradient(x - width/2, y, x + width/2, y);
    barrelGradient.addColorStop(0, '#6B4423');
    barrelGradient.addColorStop(0.3, '#8B5A2B');
    barrelGradient.addColorStop(0.5, '#A0694D');
    barrelGradient.addColorStop(0.7, '#8B5A2B');
    barrelGradient.addColorStop(1, '#6B4423');
    
    // Barrel body with bulge
    ctx.fillStyle = barrelGradient;
    ctx.beginPath();
    const bulge = 4;
    ctx.moveTo(x - width/2, y);
    ctx.quadraticCurveTo(x - width/2 - bulge, y + height/2, x - width/2, y + height);
    ctx.lineTo(x + width/2, y + height);
    ctx.quadraticCurveTo(x + width/2 + bulge, y + height/2, x + width/2, y);
    ctx.closePath();
    ctx.fill();
    
    // Wood grain texture (vertical lines)
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 5; i++) {
      const grainX = x - width/2 + (i * width/5) + 2;
      ctx.beginPath();
      ctx.moveTo(grainX, y + 2);
      ctx.lineTo(grainX, y + height - 2);
      ctx.stroke();
    }
    
    // Iron barrel bands (hoops)
    ctx.strokeStyle = '#2C2C2C';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    
    const bandPositions = [0.15, 0.5, 0.85];
    bandPositions.forEach(pos => {
      const bandY = y + height * pos;
      
      // Dark shadow under band
      ctx.strokeStyle = '#1a1a1a';
      ctx.beginPath();
      ctx.moveTo(x - width/2 - (pos === 0.5 ? bulge : bulge * 0.5), bandY + 1);
      ctx.lineTo(x + width/2 + (pos === 0.5 ? bulge : bulge * 0.5), bandY + 1);
      ctx.stroke();
      
      // Main band
      ctx.strokeStyle = '#444444';
      ctx.beginPath();
      ctx.moveTo(x - width/2 - (pos === 0.5 ? bulge : bulge * 0.5), bandY);
      ctx.lineTo(x + width/2 + (pos === 0.5 ? bulge : bulge * 0.5), bandY);
      ctx.stroke();
      
      // Highlight on band
      ctx.strokeStyle = '#666666';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x - width/2 - (pos === 0.5 ? bulge : bulge * 0.5), bandY - 1);
      ctx.lineTo(x + width/2 + (pos === 0.5 ? bulge : bulge * 0.5), bandY - 1);
      ctx.stroke();
      
      ctx.lineWidth = 3;
    });
    
    // House color banner/flag on barrel
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    
    // Vertical color stripe (house colors)
    const stripeWidth = 6;
    ctx.fillRect(x - stripeWidth/2, y + 5, stripeWidth, height - 10);
    
    // Decorative borders on stripe
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x - stripeWidth/2, y + 5, stripeWidth, height - 10);
    
    // Wax seal with house initial
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y + height * 0.35, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();
    
    // House initial on seal
    ctx.font = 'bold 9px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#000000';
    const initial = houseName ? houseName[0] : '?';
    ctx.fillText(initial, x, y + height * 0.35);
    
    // Count on decorative plaque
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    const plaqueW = 20;
    const plaqueH = 14;
    const plaqueY = y + height * 0.65;
    ctx.fillRect(x - plaqueW/2, plaqueY - plaqueH/2, plaqueW, plaqueH);
    
    // Plaque border
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x - plaqueW/2, plaqueY - plaqueH/2, plaqueW, plaqueH);
    
    // Count text
    ctx.font = 'bold 10px Orbitron';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(count.toString(), x, plaqueY);
    
    // Top bung/spigot detail
    ctx.fillStyle = '#5C4033';
    ctx.beginPath();
    ctx.arc(x, y + 3, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3a2920';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  renderForceHistogram() {
    // Dune 1992 style force comparison (Atreides vs Harkonnen inspired)
    const ctx = this.minimap.histogramCtx;
    const w = 280;
    const h = 100;
    
    // Clear with strategic display background
    ctx.fillStyle = '#0a0a0a';
    ctx.fillRect(0, 0, w, h);
    
    // Tactical grid background (subtle)
    ctx.strokeStyle = 'rgba(0, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    for (let i = 0; i < w; i += 20) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, h);
      ctx.stroke();
    }
    for (let i = 0; i < h; i += 20) {
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(w, i);
      ctx.stroke();
    }
    
    // Center dividing line (like Dune's display)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w/2, 0);
    ctx.lineTo(w/2, h - 20);
    ctx.stroke();
    
    // Get unit counts
    const allyMechas = this.playerMechas.filter(m => m.health > 0).length;
    const allyTanks = this.playerTanks.filter(t => t.health > 0).length;
    const allyCreatures = this.battleCreatures.filter(c => c.health > 0).length;
    
    // Enemy forces (estimate from continents)
    const enemyTotal = this.continents.reduce((sum, c) => {
      return sum + (c.controlledBy === 'enemy' || c.controlledBy === 'contested' ? c.enemyStrength : 0);
    }, 0);
    
    // Draw unit icons in rows (Dune style)
    const iconSize = 7;
    const gap = 2;
    const leftStart = 8;
    const rightStart = w - 8;
    const unitsPerRow = 11;
    
    let leftY = 8;
    let rightY = 8;
    
    // === HOUSE FORTUNATO (Allied forces - left side, green) ===
    
    // Section label for Mechas
    if (allyMechas > 0) {
      ctx.font = 'bold 8px Orbitron';
      ctx.fillStyle = 'rgba(0, 255, 0, 0.5)';
      ctx.textAlign = 'left';
      ctx.fillText('MECHAS', leftStart, leftY);
      leftY += 10;
    }
    
    // Mechas (squares with inner detail)
    ctx.fillStyle = '#00ff00';
    ctx.strokeStyle = '#003300';
    ctx.lineWidth = 1;
    for (let i = 0; i < allyMechas; i++) {
      const x = leftStart + (i % unitsPerRow) * (iconSize + gap);
      const y = leftY + Math.floor(i / unitsPerRow) * (iconSize + gap);
      
      // Main square
      ctx.fillRect(x, y, iconSize, iconSize);
      ctx.strokeRect(x, y, iconSize, iconSize);
      
      // Inner detail (cockpit)
      ctx.fillStyle = '#00aa00';
      ctx.fillRect(x + 2, y + 2, 3, 3);
      ctx.fillStyle = '#00ff00';
    }
    if (allyMechas > 0) {
      leftY += Math.ceil(allyMechas / unitsPerRow) * (iconSize + gap) + 4;
    }
    
    // Section label for Tanks
    if (allyTanks > 0) {
      ctx.font = 'bold 8px Orbitron';
      ctx.fillStyle = 'rgba(0, 255, 0, 0.5)';
      ctx.fillText('TANKS', leftStart, leftY);
      leftY += 10;
    }
    
    // Tanks (circles with turret)
    for (let i = 0; i < allyTanks; i++) {
      const x = leftStart + (i % unitsPerRow) * (iconSize + gap) + iconSize/2;
      const y = leftY + Math.floor(i / unitsPerRow) * (iconSize + gap) + iconSize/2;
      
      // Tank body (circle)
      ctx.fillStyle = '#00ff00';
      ctx.beginPath();
      ctx.arc(x, y, iconSize/2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#003300';
      ctx.stroke();
      
      // Turret indicator
      ctx.fillStyle = '#00aa00';
      ctx.fillRect(x - 1, y - 1, 2, 2);
    }
    if (allyTanks > 0) {
      leftY += Math.ceil(allyTanks / unitsPerRow) * (iconSize + gap) + 4;
    }
    
    // Section label for Creatures
    if (allyCreatures > 0) {
      ctx.font = 'bold 8px Orbitron';
      ctx.fillStyle = 'rgba(0, 255, 0, 0.5)';
      ctx.fillText('CREATURES', leftStart, leftY);
      leftY += 10;
    }
    
    // Creatures (triangles with detail)
    for (let i = 0; i < allyCreatures; i++) {
      const x = leftStart + (i % unitsPerRow) * (iconSize + gap);
      const y = leftY + Math.floor(i / unitsPerRow) * (iconSize + gap);
      
      // Triangle body
      ctx.fillStyle = '#00ff00';
      ctx.beginPath();
      ctx.moveTo(x + iconSize/2, y);
      ctx.lineTo(x, y + iconSize);
      ctx.lineTo(x + iconSize, y + iconSize);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#003300';
      ctx.stroke();
      
      // Inner eye/detail
      ctx.fillStyle = '#00aa00';
      ctx.fillRect(x + 3, y + 4, 1, 1);
    }
    
    // === HOUSE MONTRESSOR (Enemy forces - right side, red) ===
    
    const enemyUnits = Math.floor(enemyTotal / 10); // Scale down for display
    const maxEnemyDisplay = 80; // Max icons to prevent overflow
    
    // Section label
    ctx.font = 'bold 8px Orbitron';
    ctx.fillStyle = 'rgba(255, 0, 0, 0.5)';
    ctx.textAlign = 'right';
    ctx.fillText('FORCES', rightStart, rightY);
    rightY += 10;
    
    // Enemy forces (diamonds - mysterious/unknown)
    ctx.fillStyle = '#ff0000';
    ctx.strokeStyle = '#330000';
    ctx.lineWidth = 1;
    
    for (let i = 0; i < Math.min(enemyUnits, maxEnemyDisplay); i++) {
      const col = i % unitsPerRow;
      const row = Math.floor(i / unitsPerRow);
      const x = rightStart - (col + 1) * (iconSize + gap) + iconSize/2;
      const y = rightY + row * (iconSize + gap) + iconSize/2;
      
      // Diamond shape
      ctx.beginPath();
      ctx.moveTo(x, y - iconSize/2);
      ctx.lineTo(x + iconSize/2, y);
      ctx.lineTo(x, y + iconSize/2);
      ctx.lineTo(x - iconSize/2, y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      
      // Inner hostile indicator
      ctx.fillStyle = '#aa0000';
      ctx.fillRect(x - 1, y - 1, 2, 2);
      ctx.fillStyle = '#ff0000';
    }
    
    // === SOLDIERS AS DOTS (Below main units) ===
    // Add soldier representation - 1 dot per 100K soldiers
    const soldierY = Math.max(leftY, rightY) + 8;
    
    // Fortunato soldiers (green dots)
    const fortunatoSoldierDots = Math.ceil(this.fortunatoSoldiers); // Each dot = 100K
    if (fortunatoSoldierDots > 0) {
      ctx.font = 'bold 7px Orbitron';
      ctx.fillStyle = 'rgba(0, 255, 0, 0.6)';
      ctx.textAlign = 'left';
      ctx.fillText('SOLDIERS', leftStart, soldierY);
      
      // Draw dots
      ctx.fillStyle = '#00ff00';
      for (let i = 0; i < Math.min(fortunatoSoldierDots, 15); i++) { // Max 15 for display
        const dotX = leftStart + (i % unitsPerRow) * (iconSize + gap) + iconSize/2;
        const dotY = soldierY + 4 + Math.floor(i / unitsPerRow) * (iconSize + gap);
        ctx.beginPath();
        ctx.arc(dotX, dotY, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      
      // Overflow indicator
      if (fortunatoSoldierDots > 15) {
        ctx.font = '7px Orbitron';
        ctx.fillStyle = 'rgba(0, 255, 0, 0.6)';
        ctx.fillText(`+${fortunatoSoldierDots - 15}`, leftStart + 100, soldierY + 4);
      }
    }
    
    // Montressor soldiers (red dots)
    const montressorSoldierDots = Math.ceil(this.montressorSoldiers); // Each dot = 100K
    if (montressorSoldierDots > 0) {
      ctx.font = 'bold 7px Orbitron';
      ctx.fillStyle = 'rgba(255, 0, 0, 0.6)';
      ctx.textAlign = 'right';
      ctx.fillText('SOLDIERS', rightStart, soldierY);
      
      // Draw dots (right-aligned)
      ctx.fillStyle = '#ff0000';
      for (let i = 0; i < Math.min(montressorSoldierDots, 15); i++) {
        const dotX = rightStart - (i % unitsPerRow) * (iconSize + gap) - iconSize/2;
        const dotY = soldierY + 4 + Math.floor(i / unitsPerRow) * (iconSize + gap);
        ctx.beginPath();
        ctx.arc(dotX, dotY, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      
      // Overflow indicator
      if (montressorSoldierDots > 15) {
        ctx.font = '7px Orbitron';
        ctx.fillStyle = 'rgba(255, 0, 0, 0.6)';
        ctx.textAlign = 'right';
        ctx.fillText(`+${montressorSoldierDots - 15}`, rightStart - 100, soldierY + 4);
      }
    }
    
    // === TOTALS SECTION (Bottom bar - Dune style) ===
    
    // Background bar for totals
    ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
    ctx.fillRect(0, h - 18, w, 18);
    
    // Divider line above totals
    ctx.strokeStyle = 'rgba(0, 255, 255, 0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, h - 18);
    ctx.lineTo(w, h - 18);
    ctx.stroke();
    
    // Allied total
    ctx.font = 'bold 11px Orbitron';
    ctx.fillStyle = '#00ff00';
    ctx.textAlign = 'left';
    const allyTotal = allyMechas + allyTanks + allyCreatures;
    ctx.fillText(`FORTUNATO: ${allyTotal}`, leftStart, h - 5);
    
    // Allied force breakdown (smaller text)
    ctx.font = '8px Orbitron';
    ctx.fillStyle = 'rgba(0, 255, 0, 0.7)';
    ctx.fillText(`${allyMechas}M ${allyTanks}T ${allyCreatures}C`, leftStart, h - 5 + 10);
    
    // Enemy total
    ctx.font = 'bold 11px Orbitron';
    ctx.fillStyle = '#ff0000';
    ctx.textAlign = 'right';
    ctx.fillText(`MONTRESSOR: ${enemyUnits * 10}`, rightStart, h - 5);
    
    // Enemy overflow indicator
    if (enemyUnits > maxEnemyDisplay) {
      ctx.font = '8px Orbitron';
      ctx.fillStyle = 'rgba(255, 0, 0, 0.7)';
      ctx.fillText(`+${(enemyUnits - maxEnemyDisplay) * 10} more`, rightStart, h - 5 + 10);
    }
    
    // Power comparison bar (center)
    const totalCombined = allyTotal + Math.max(1, enemyTotal / 10);
    const allyRatio = allyTotal / totalCombined;
    const barY = h - 9;
    const barWidth = 60;
    const barHeight = 4;
    const barX = w/2 - barWidth/2;
    
    // Bar background
    ctx.fillStyle = '#222222';
    ctx.fillRect(barX, barY, barWidth, barHeight);
    
    // Allied side (green from left)
    ctx.fillStyle = '#00ff00';
    ctx.fillRect(barX, barY, barWidth * allyRatio, barHeight);
    
    // Enemy side (red from right)
    ctx.fillStyle = '#ff0000';
    ctx.fillRect(barX + barWidth * allyRatio, barY, barWidth * (1 - allyRatio), barHeight);
  }

  setupWineSystem() {
    // Setup W key for feeding wine to creatures
    const onWineKey = (e) => {
      if (!this.isActive) return;
      if (e.key === 'w' || e.key === 'W') {
        this.feedWineToCreatures();
      }
    };
    
    window.addEventListener('keydown', onWineKey);
    this.wineKeyHandler = onWineKey;
    
    // Track vineyard continents
    this.vineyardContinents = this.continents.filter(c => c.isVineyard);
    
    if (this.vineyardContinents.length > 0) {
      const vineyardNames = this.vineyardContinents.map(c => c.originalName).join(', ');
      this.gameManager.showNotification(`🍷 Vineyard regions: ${vineyardNames} (Produce Amontillado!)`, 'info');
    }
    
    console.log(`Wine system initialized: ${this.vineyardContinents.length} vineyards`);
  }
  
  selectRandomStrategy() {
    // Different AI strategies for each game session
    const strategies = [
      {
        name: 'Blitzkrieg',
        description: 'Fast concentrated assault on nearest targets',
        splitChance: 0.1, // Rarely splits
        speedBonus: 1.5,
        targetPreference: 'nearest'
      },
      {
        name: 'Hammer and Anvil',
        description: 'Split into two groups, pincer attacks',
        splitChance: 0.8, // Almost always splits into 2 groups
        speedBonus: 1.0,
        targetPreference: 'flank',
        splitCount: 2
      },
      {
        name: 'Three-Prong Offensive',
        description: 'Divide into three strike forces',
        splitChance: 0.9,
        speedBonus: 0.8,
        targetPreference: 'spread',
        splitCount: 3
      },
      {
        name: 'Reserve Defense',
        description: 'Split forces, keep reserves at base',
        splitChance: 0.7,
        speedBonus: 1.2,
        targetPreference: 'defensive',
        reservePercentage: 0.3 // Keep 30% in reserve
      },
      {
        name: 'Asymmetric Warfare',
        description: 'Small harassment units, main force waits',
        splitChance: 0.85,
        speedBonus: 1.3,
        targetPreference: 'harass',
        harassPercentage: 0.25 // 25% harass, 75% main force
      }
    ];
    
    return strategies[Math.floor(Math.random() * strategies.length)];
  }

  feedWineToCreatures() {
    // Feed wine to ALL battle creatures for army-wide berserker frenzy
    if (this.battleCreatures.length === 0) {
      this.gameManager.showNotification('No battle creatures to feed!', 'warning');
      return;
    }
    
    const wineRequired = 5; // Reduced cost since it affects all creatures
    
    if (this.wineProduction < wineRequired) {
      this.gameManager.showNotification(`Not enough wine! Need ${wineRequired}, have ${this.wineProduction.toFixed(1)}`, 'warning');
      return;
    }
    
    // Consume wine
    this.wineProduction -= wineRequired;
    
    // Apply to ALL alive creatures
    const aliveCreatures = this.battleCreatures.filter(c => c.health > 0);
    if (aliveCreatures.length === 0) {
      this.gameManager.showNotification('All creatures are dead!', 'danger');
      return;
    }
    
    let affectedCount = 0;
    aliveCreatures.forEach(creature => {
      // Apply berserker frenzy buff
      if (!creature.originalAttack) creature.originalAttack = creature.attack;
      if (!creature.originalSpeed) creature.originalSpeed = creature.speed;
      
      creature.attack = creature.originalAttack * 3; // 3x attack!
      creature.speed = creature.originalSpeed * 2; // 2x speed!
      creature.isBerserking = true;
      creature.berserkEndTime = Date.now() + 15000; // 15 second buff
      
      // Visual feedback - red glow
      if (creature.light) {
        creature.light.intensity *= 4;
        creature.light.color.setHex(0xff0000);
      }
      
      affectedCount++;
    });
    
    // Create dramatic visual effect
    this.createWineFrenzyEffect();
    
    window.sfxManager?.powerUp();
    
    this.gameManager.showNotification(
      `🍷 WINE FRENZY! ${affectedCount} creatures: 3x attack, 2x speed for 15s!`,
      'success'
    );
  }
  
  createWineFrenzyEffect() {
    // Dramatic red wave across planet
    const waveGeometry = new THREE.SphereGeometry(42, 32, 32);
    const waveMaterial = new THREE.MeshBasicMaterial({
      color: 0xff0000,
      transparent: true,
      opacity: 0.7,
      wireframe: true
    });
    const wave = new THREE.Mesh(waveGeometry, waveMaterial);
    wave.position.copy(this.planet.position);
    this.scene.add(wave);
    
    const startTime = Date.now();
    const duration = 1500;
    
    const animateWave = () => {
      const elapsed = Date.now() - startTime;
      const progress = elapsed / duration;
      
      if (progress < 1) {
        const scale = 1 + progress * 0.5;
        wave.scale.set(scale, scale, scale);
        wave.material.opacity = 0.7 * (1 - progress);
        wave.rotation.y += 0.05;
        requestAnimationFrame(animateWave);
      } else {
        this.scene.remove(wave);
        wave.geometry.dispose();
        wave.material.dispose();
      }
    };
    
    animateWave();
  }
  
  updateWineBuffs() {
    // Check and expire wine berserker buffs
    const now = Date.now();
    let expiredCount = 0;
    
    this.battleCreatures.forEach(creature => {
      if (creature.isBerserking && creature.berserkEndTime && now >= creature.berserkEndTime) {
        // Buff expired - restore original stats
        if (creature.originalAttack) {
          creature.attack = creature.originalAttack;
          delete creature.originalAttack;
        }
        if (creature.originalSpeed) {
          creature.speed = creature.originalSpeed;
          delete creature.originalSpeed;
        }
        
        creature.isBerserking = false;
        delete creature.berserkEndTime;
        
        // Restore normal glow
        if (creature.light) {
          creature.light.intensity /= 4;
          creature.light.color.setHex(0xff00ff);
        }
        
        expiredCount++;
      }
    });
    
    if (expiredCount > 0) {
      this.gameManager.showNotification(
        `🍷 Wine frenzy ended for ${expiredCount} creature${expiredCount > 1 ? 's' : ''}`,
        'info'
      );
    }
  }

  setupMouseControls() {
    // Mouse control for rotating planet and zooming
    
    // Mouse down - start dragging
    // KEYBOARD-ONLY CONTROLS: Arrow keys or WASD to rotate, Q/E to zoom
    const onKeyDown = (e) => {
      if (!this.isActive) return;
      
      const rotationSpeed = 0.05;
      const zoomSpeed = 2;
      
      // Check if any menu is active - if so, don't allow camera controls
      const menuActive = this.generalSelectionState || this.attackState;
      
      // Arrow keys or WASD - rotate planet (only if no menu active)
      if (!menuActive && (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A')) {
        this.mouseControls.planetRotationY -= rotationSpeed;
        if (this.planet) this.planet.rotation.y = this.mouseControls.planetRotationY;
        e.preventDefault();
      }
      if (!menuActive && (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D')) {
        this.mouseControls.planetRotationY += rotationSpeed;
        if (this.planet) this.planet.rotation.y = this.mouseControls.planetRotationY;
        e.preventDefault();
      }
      if (!menuActive && (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W')) {
        this.mouseControls.planetRotationX -= rotationSpeed;
        this.mouseControls.planetRotationX = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, this.mouseControls.planetRotationX));
        if (this.planet) this.planet.rotation.x = this.mouseControls.planetRotationX;
        e.preventDefault();
      }
      if (!menuActive && (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S')) {
        this.mouseControls.planetRotationX += rotationSpeed;
        this.mouseControls.planetRotationX = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, this.mouseControls.planetRotationX));
        if (this.planet) this.planet.rotation.x = this.mouseControls.planetRotationX;
        e.preventDefault();
      }
      
      // Q/E - zoom in/out (only if no menu active)
      if (!menuActive && (e.key === 'q' || e.key === 'Q')) {
        this.mouseControls.cameraDistance = Math.max(50, this.mouseControls.cameraDistance - zoomSpeed);
        if (this.phase2Camera) {
          const direction = new THREE.Vector3();
          this.phase2Camera.getWorldDirection(direction);
          direction.negate();
          const targetPos = new THREE.Vector3(0, -100, 0);
          const cameraPos = targetPos.clone().add(direction.multiplyScalar(this.mouseControls.cameraDistance));
          this.phase2Camera.position.copy(cameraPos);
        }
        e.preventDefault();
      }
      if (!menuActive && (e.key === 'e' || e.key === 'E')) {
        this.mouseControls.cameraDistance = Math.min(150, this.mouseControls.cameraDistance + zoomSpeed);
        if (this.phase2Camera) {
          const direction = new THREE.Vector3();
          this.phase2Camera.getWorldDirection(direction);
          direction.negate();
          const targetPos = new THREE.Vector3(0, -100, 0);
          const cameraPos = targetPos.clone().add(direction.multiplyScalar(this.mouseControls.cameraDistance));
          this.phase2Camera.position.copy(cameraPos);
        }
        e.preventDefault();
      }
      
      // B - Assign General to Continent / Launch Attack
      if (e.key === 'b' || e.key === 'B') {
        e.preventDefault();
        
        // Check if we have available generals
        const available = this.armySystem.getAvailableGenerals();
        
        if (available.length === 0) {
          this.gameManager.showNotification('❌ No generals available for assignment!', 'danger');
          return;
        }
        
        // Show general selection menu
        this.showGeneralSelectionMenu(available);
        return;
      }
      
      // A - Attack (same as B-key: select general then target)
      if (e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        
        // Check if we have available generals
        const available = this.armySystem.getAvailableGenerals();
        
        if (available.length === 0) {
          this.gameManager.showNotification('❌ No generals available for attack!', 'danger');
          return;
        }
        
        // Show general selection menu (same as B-key)
        this.showGeneralSelectionMenu(available);
        return;
      }
      
      // U - Unorthodox deployment to distant weak continent
      if (e.key === 'u' || e.key === 'U') {
        e.preventDefault();
        
        const available = this.armySystem.getAvailableGenerals();
        if (available.length === 0) {
          this.gameManager.showNotification('❌ No generals available!', 'danger');
          return;
        }
        
        // Select general then target weakest distant continent
        this.showUnorthodoxDeployment(available);
        return;
      }
      
      // ESC - End game and check for high score
      if (e.key === 'Escape') {
        e.preventDefault();
        this.handleEscapeKey();
        return;
      }
      
      // M - Shuffle music to next Phase 2 track
      if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        if (window.musicManager) {
          window.musicManager.skipToNextTrack();
          this.gameManager.showNotification('🎵 Music shuffled', 'info');
        }
        return;
      }
      
      // Shift+P - trigger psionic wave (avoiding Ctrl+P which triggers print preview)
      if (e.shiftKey && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        this.triggerPsionicWave();
      }
    };
    
    window.addEventListener('keydown', onKeyDown);
    
    // Store for cleanup
    this.mouseEventHandlers = { onKeyDown };
    
    console.log('KEYBOARD-ONLY CONTROLS:');
    console.log('Arrow Keys / WASD: Rotate planet');
    console.log('Q/E: Zoom in/out');
    console.log('B: Force decisive battle');
    console.log('Shift+P: Psionic Wave | M: Shuffle music | ESC: End game');
  }
  
  handleEscapeKey() {
    // ESC pressed during Phase 2 - End game and check for high scores
    console.log('ESC pressed in Phase 2: Ending game');
    
    this.isActive = false;
    
    // CRITICAL: Remove all Phase 2 keyboard listeners immediately
    this.cleanupMouseControls();
    
    // Use GameManager's ESC flow which handles initials properly
    this.gameManager.handleEscapeKey();
  }

  cleanupMouseControls() {
    if (this.mouseEventHandlers) {
      if (this.mouseEventHandlers.onKeyDown) {
        window.removeEventListener('keydown', this.mouseEventHandlers.onKeyDown);
      }
      this.mouseEventHandlers = null;
    }
    
    if (this.wineKeyHandler) {
      window.removeEventListener('keydown', this.wineKeyHandler);
      this.wineKeyHandler = null;
    }
    
    document.body.style.cursor = 'default';
  }

  playPhase2Introduction() {
    // Dramatic camera zoom from underground to planet view
    // (Animation would go here)
    this.gameManager.showNotification('🚀 ASCENDING TO ORBIT...', 'info');
    
    setTimeout(() => {
      this.gameManager.showNotification('🌍 PLANETARY LIBERATION BEGINS!', 'success');
    }, 2000);
  }

  update(deltaTime) {
    if (!this.isActive) return;
    
    // Update wine production
    this.updateWineProduction(deltaTime);
    
    // Update psionic cooldown timer
    if (this.psionicCooldownRemaining > 0) {
      this.psionicCooldownRemaining -= deltaTime;
      // Clamp to 0
      if (this.psionicCooldownRemaining < 0) {
        this.psionicCooldownRemaining = 0;
      }
    }
    
    // Update creature emergence (first 15 seconds of Phase 2)
    this.updateCreatureEmergence(deltaTime);
    
    // Check wine buff expirations
    this.updateWineBuffs();
    
    // Check if Montressor should unlock creatures (at 25% forces remaining)
    this.checkMontressorCreatureTrigger();
    
    // Update soldier dynamics (recruitment, attrition, events)
    this.updateSoldierDynamics(deltaTime);
    
    // Update wine scales animation (spring physics for smooth swinging)
    this.updateScalesAnimation(deltaTime);
    
    // Update Montressor mobile armies
    this.updateMontressorArmies(deltaTime);
    
    // Update label visibility based on zoom
    this.updateLabelVisibility();
    
    // Update force calculations (every 1 second for synchronized display)
    const now = Date.now();
    if (!this.lastForceUpdate || now - this.lastForceUpdate >= 1000) {
      this.lastForceUpdate = now;
      this.updateCentralizedForces();
    }
    
    // Update difficulty bias (gets harder as player wins)
    this.difficultyBias = (this.victoryProgress / 100) * CONFIG.PHASE2_MAX_DIFFICULTY_BIAS;
    
    // Update army markers (NEW v5)
    this.updateArmyMarkers(deltaTime);
    
    // Update tactical combat (NEW v6)
    if (this.tacticalCombat) {
      this.tacticalCombat.update(deltaTime);
    }
    
    // Move forces to enemy continents (idle game progression)
    this.updateForceMovement(deltaTime);
    
    // Update battles on contested continents
    this.updateBattles(deltaTime);
    
    // Update visual combat effects
    this.updateVisualEffects(deltaTime);
    
    // Spawn new allies (reduced chance)
    this.checkAllySpawns(deltaTime);
    
    // Random events
    this.checkRandomEvents(deltaTime);
    
    // Check for math questions (same frequency as Phase 1)
    this.checkPhase2Questions(deltaTime);
    
    // Update camera position based on current distance
    this.updateCameraPosition();
    
    // Update UI
    this.updatePhase2UI();
    
    // Update minimap and diagrams
    this.renderMinimap();
    this.renderBalanceDiagrams();
    
    // Update force dots on planet surface
    this.updateForceDots();
    
    // Draw attack lines showing force movement
    this.updateAttackLines();
    
    // Animate force dots (pulsing)
    this.animateForceDots();
    
    // Check victory conditions
    // Win if: 100% conquest OR Montressor forces reduced to zero
    const conquestPercent = (this.continents.filter(c => c.controlledBy === 'player').length / this.continents.length) * 100;
    const totalMontressorForces = this.getTotalMontressorForces();
    
    if (conquestPercent >= 100) {
      this.achieveVictory('conquest');
    } else if (totalMontressorForces <= 0) {
      this.achieveVictory('annihilation');
    } else if (this.getTotalFortunatoForces() <= 0) {
      this.achieveDefeat();
    }
  }
  
  getTotalFortunatoForces() {
    // Count all living player forces
    const livingMechas = this.playerMechas.filter(m => m.health > 0 && !m.isDead).length;
    const livingTanks = this.playerTanks.filter(t => t.health > 0 && !t.isDead).length;
    const livingCreatures = this.battleCreatures.filter(c => c.health > 0 && !c.isDead).length;
    const totalHeroUnits = livingMechas + livingTanks + livingCreatures;
    
    // Soldiers in 100K units - convert to equivalent
    const soldierEquivalent = this.fortunatoSoldiers;
    
    return totalHeroUnits + soldierEquivalent;
  }
  
  getTotalMontressorForces() {
    // Count enemy forces: soldiers + continent strength
    const totalContinentStrength = this.continents
      .filter(c => c.controlledBy === 'enemy')
      .reduce((sum, c) => sum + c.enemyStrength, 0);
    
    // Soldiers in 100K units
    const soldierEquivalent = this.montressorSoldiers;
    
    return soldierEquivalent + (totalContinentStrength / 100); // Scale continent strength
  }

  updateWineProduction(deltaTime) {
    // Wine is produced from captured vineyard continents
    const now = Date.now();
    const deltaSeconds = (now - this.lastWineUpdate) / 1000;
    this.lastWineUpdate = now;
    
    // Only captured vineyards produce wine
    const capturedVineyards = this.continents.filter(c => c.isVineyard && c.controlledBy === 'player');
    
    if (capturedVineyards.length > 0) {
      const totalProduction = capturedVineyards.reduce((sum, c) => sum + c.wineProduction, 0);
      this.wineProduction += totalProduction * deltaSeconds;
    }
  }

  updateScalesAnimation(deltaTime) {
    // Spring-mass-damper physics for smooth pendulum-like motion
    const anim = this.scalesAnimation;
    
    // Calculate spring force (Hooke's law)
    const displacement = anim.targetTiltAngle - anim.currentTiltAngle;
    const springForce = displacement * anim.stiffness;
    
    // Apply spring force to velocity
    anim.velocity += springForce;
    
    // Apply damping to velocity (energy loss)
    anim.velocity *= (1 - anim.damping);
    
    // Update position based on velocity
    anim.currentTiltAngle += anim.velocity;
    
    // Clamp to prevent extreme swings
    anim.currentTiltAngle = Math.max(-0.5, Math.min(0.5, anim.currentTiltAngle));
  }
  
  updateCentralizedForces() {
    // SINGLE SOURCE OF TRUTH - updated every 1 second
    // Ensures scales, histogram, and dashboard all show same numbers
    
    const playerUnits = this.playerMechas.filter(m => m.health > 0).length +
                        this.playerTanks.filter(t => t.health > 0).length +
                        this.battleCreatures.filter(c => c.health > 0).length;
    
    // Add mecha combat strength (generals are 4X, Fortunato is 8X)
    let mechaStrength = 0;
    if (this.generals) {
      this.generals.forEach(gen => {
        if (!gen.isDead && !gen.isInOrbit) {
          mechaStrength += gen.mecha.strength; // 4.0-6.0 for generals, 8.0 for Fortunato
        }
      });
    }
    
    this.cachedFortunatoForces = playerUnits + Math.floor(this.fortunatoSoldiers || 0) + Math.floor(mechaStrength);
    
    const enemyStrength = this.continents.reduce((sum, c) => {
      return sum + (c.controlledBy === 'enemy' || c.controlledBy === 'contested' ? c.enemyStrength : 0);
    }, 0);
    
    this.cachedMontressorForces = Math.floor(enemyStrength) + Math.floor(this.montressorSoldiers || 0);
    
    // Update scales angle
    const total = this.cachedFortunatoForces + Math.max(1, this.cachedMontressorForces);
    const ratio = this.cachedFortunatoForces / total;
    this.scalesAnimation.targetTiltAngle = -(ratio - 0.5) * 0.6;
    
    // Update generals panel
    this.updateGeneralsPanel();
  }
  
  updateGeneralsPanel() {
    if (!this.minimap || !this.minimap.generalsList) return;
    if (!this.generals || this.generals.length === 0) return;
    
    let html = '';
    
    this.generals.forEach(gen => {
      const status = gen.isDead ? '💀 KIA' : 
                     gen.isInOrbit ? `🛰️ Orbit (${gen.position.altitude.toFixed(0)}km)` :
                     gen.assignedArmy ? `📍 ${gen.assignedContinent.name}` :
                     '⏸️ Available';
      
      const statusColor = gen.isDead ? '#666' :
                          gen.isInOrbit ? '#ffaa00' :
                          gen.assignedArmy ? '#00ff00' :
                          '#aaaaaa';
      
      const hp = gen.mecha ? `${Math.floor(gen.mecha.hitpoints)}/${gen.mecha.maxHitpoints}` : 'N/A';
      const hpColor = gen.mecha && gen.mecha.hitpoints < gen.mecha.maxHitpoints * 0.3 ? '#ff0000' :
                      gen.mecha && gen.mecha.hitpoints < gen.mecha.maxHitpoints * 0.6 ? '#ffaa00' :
                      '#00ff00';
      
      html += `
        <div style="margin-bottom: 6px; padding: 4px; background: rgba(0,255,0,0.05); border-left: 2px solid ${statusColor};">
          <div style="color: #00ff00; font-weight: bold;">${gen.displayName || gen.name}</div>
          <div style="color: #aaa; font-size: 9px;">${gen.militaryRank} • ${gen.helperType || 'SUPREME'}</div>
          <div style="color: ${statusColor}; font-size: 9px;">${status}</div>
          <div style="color: ${hpColor}; font-size: 9px;">HP: ${hp} | Str: ${gen.mecha ? gen.mecha.strength.toFixed(1) : 'N/A'}X</div>
        </div>
      `;
    });
    
    this.minimap.generalsList.innerHTML = html;
  }

  updateCameraPosition() {
    // Update camera position based on current zoom distance
    // Maintains viewing angle while allowing smooth zoom
    if (!this.phase2Camera || !this.planet) return;
    
    // Camera orbits around planet at current distance
    // Always looks at planet center (0, -100, 0)
    const targetPos = new THREE.Vector3(0, -100, 0);
    
    // Calculate camera position based on distance and current view direction
    const direction = new THREE.Vector3();
    this.phase2Camera.getWorldDirection(direction);
    direction.negate(); // Point from planet to camera
    direction.normalize();
    
    // Set camera at specified distance along viewing direction
    const cameraPos = targetPos.clone().add(
      direction.multiplyScalar(this.mouseControls.cameraDistance)
    );
    
    this.phase2Camera.position.copy(cameraPos);
    this.phase2Camera.lookAt(targetPos);
  }

  checkPhase2Questions(deltaTime) {
    // Ask math questions at regular intervals in Phase 2
    // Same frequency as Phase 1 for consistency
    
    const now = Date.now();
    const timeSincePhase2Start = (now - this.phase2StartTime) / 1000; // seconds
    
    // Wait 5 seconds before first question (let player orient themselves)
    if (timeSincePhase2Start < 5) return;
    
    const timeSinceLastQuestion = (now - this.lastPhase2QuestionTime) / 1000; // seconds
    
    // Ask question every 30 seconds
    if (timeSinceLastQuestion >= this.phase2QuestionInterval && !this.gameManager.currentQuestion) {
      this.lastPhase2QuestionTime = now;
      
      // Ask question through game manager (same system as Phase 1)
      // Create a dummy helper object for the question system
      const dummyHelper = {
        name: 'Strategic Command',
        pause: () => {},
        resume: () => {},
        applyBoost: () => {},
        applySlow: () => {},
        gridY: -70, // At surface
        gridX: 0,
        gridZ: 0,
        getGridPosition: () => ({ x: 0, y: -70, z: 0 })
      };
      
      this.gameManager.askQuestion(dummyHelper);
    }
  }

  updateForceMovement(deltaTime) {
    // INTELLIGENT RTS AI: Fortunato forces use sophisticated tactics
    const now = Date.now();
    if (now - this.lastMovementUpdate < 200) return;
    this.lastMovementUpdate = now;
    
    // === FORTUNATO FORCES: ELITE TACTICAL AI ===
    const enemyContinents = this.continents.filter(c => c.controlledBy === 'enemy');
    if (enemyContinents.length === 0) return; // Victory!
    
    const allForces = [...this.playerMechas, ...this.playerTanks, ...this.battleCreatures];
    const aliveForces = allForces.filter(u => u.health > 0);
    
    // Assign units to tactical groups if not already assigned
    if (!this.tacticalGroupsInitialized || now - this.lastGroupReassignment > 30000) {
      this.assignTacticalGroups(aliveForces);
      this.lastGroupReassignment = now;
    }
    
    // Move each unit according to its tactical group assignment
    aliveForces.forEach(unit => {
      // Determine target based on tactical group
      if (!unit.tacticalGroup || !unit.targetContinent) {
        this.assignUnitTarget(unit, enemyContinents);
      }
      
      // Check if target is still valid
      if (unit.targetContinent && unit.targetContinent.controlledBy === 'player') {
        // Target captured! Find new target
        this.assignUnitTarget(unit, enemyContinents);
      }
      
      // Move toward target
      if (unit.targetContinent) {
        const arrived = this.moveUnitToContinent(unit, deltaTime * (this.aiStrategy.speedBonus || 1.0));
        
        // Mark continent contested when forces arrive
        if (arrived && unit.targetContinent.controlledBy === 'enemy') {
          unit.targetContinent.controlledBy = 'contested';
          unit.targetContinent.controlProgress = 0;
          
          // Update border to yellow
          if (unit.targetContinent.mesh.children[0]) {
            unit.targetContinent.mesh.children[0].material.color.setHex(0xffff00);
            unit.targetContinent.mesh.children[0].material.opacity = 1.0;
          }
          
          this.gameManager.showNotification(
            `⚔️ ${unit.tacticalGroup} attacks ${unit.targetContinent.originalName}!`,
            'info'
          );
        }
      }
    });
    
    // === ENEMY COUNTER-ATTACKS (Swarm behavior) ===
    const playerContinents = this.continents.filter(c => c.controlledBy === 'player');
    if (playerContinents.length > 0 && Math.random() < 0.02) {
      const targetContinent = playerContinents[Math.floor(Math.random() * playerContinents.length)];
      
      const nearbyEnemies = enemyContinents.filter(ec => {
        const dist = this.getSphericalDistance(ec.position, targetContinent.position);
        return dist < 1.0 && ec.enemyStrength > 20;
      });
      
      if (nearbyEnemies.length > 0) {
        targetContinent.controlledBy = 'contested';
        targetContinent.underAttack = true;
        targetContinent.controlProgress = 50;
        
        this.gameManager.showNotification(
          `🔥 ${targetContinent.originalName} under attack by Montressor swarm!`,
          'danger'
        );
        
        window.sfxManager?.alarm();
      }
    }
  }
  
  assignTacticalGroups(units) {
    // Assign units to tactical groups based on AI strategy
    console.log(`Assigning tactical groups: ${this.aiStrategy.name}`);
    this.tacticalGroupsInitialized = true;
    
    const strategy = this.aiStrategy;
    
    if (strategy.reservePercentage) {
      // Reserve Defense strategy
      const reserveCount = Math.floor(units.length * strategy.reservePercentage);
      units.slice(0, reserveCount).forEach(u => u.tacticalGroup = 'Reserve');
      units.slice(reserveCount).forEach(u => u.tacticalGroup = 'Strike Force');
    } else if (strategy.harassPercentage) {
      // Asymmetric Warfare
      const harassCount = Math.floor(units.length * strategy.harassPercentage);
      units.slice(0, harassCount).forEach(u => u.tacticalGroup = 'Raiders');
      units.slice(harassCount).forEach(u => u.tacticalGroup = 'Main Army');
    } else if (strategy.splitCount) {
      // Multi-prong attack
      const groupSize = Math.floor(units.length / strategy.splitCount);
      units.forEach((u, i) => {
        const groupNum = Math.min(Math.floor(i / groupSize), strategy.splitCount - 1);
        u.tacticalGroup = ['Alpha', 'Bravo', 'Charlie', 'Delta'][groupNum] + ' Group';
      });
    } else {
      // Default: single concentrated force
      units.forEach(u => u.tacticalGroup = 'Main Force');
    }
    
    this.gameManager.showNotification(
      `🎯 Tactical doctrine: ${strategy.name}`,
      'info'
    );
  }
  
  assignUnitTarget(unit, enemyContinents) {
    // Assign target based on tactical group and strategy
    const strategy = this.aiStrategy;
    let target = null;
    
    if (unit.tacticalGroup === 'Reserve') {
      // Reserves stay near exit point until needed
      return; // No target, stay defensive
    }
    
    if (unit.tacticalGroup === 'Raiders') {
      // Harassment units pick weakest targets
      const sorted = enemyContinents.sort((a, b) => a.enemyStrength - b.enemyStrength);
      target = sorted[0];
    } else if (strategy.targetPreference === 'nearest') {
      // Blitzkrieg: nearest target
      target = this.findNearestEnemyContinent(unit);
    } else if (strategy.targetPreference === 'flank') {
      // Hammer & Anvil: opposite sides of planet
      if (unit.tacticalGroup === 'Alpha Group') {
        target = this.findNorthernTarget(enemyContinents);
      } else {
        target = this.findSouthernTarget(enemyContinents);
      }
    } else if (strategy.targetPreference === 'spread') {
      // Three-prong: distribute across planet
      const groupTargets = this.distributeTargets(enemyContinents, 3);
      const groupIndex = ['Alpha', 'Bravo', 'Charlie'].indexOf(unit.tacticalGroup.split(' ')[0]);
      target = groupTargets[groupIndex] || this.findNearestEnemyContinent(unit);
    } else {
      // Default: nearest
      target = this.findNearestEnemyContinent(unit);
    }
    
    unit.targetContinent = target;
    unit.isMovingToTarget = true;
  }
  
  findNorthernTarget(continents) {
    // Find continent with highest latitude
    return continents.reduce((north, c) => {
      return !north || c.position.lat > north.position.lat ? c : north;
    }, null);
  }
  
  findSouthernTarget(continents) {
    // Find continent with lowest latitude
    return continents.reduce((south, c) => {
      return !south || c.position.lat < south.position.lat ? c : south;
    }, null);
  }
  
  distributeTargets(continents, count) {
    // Distribute targets evenly across planet
    const sorted = [...continents].sort((a, b) => a.position.lon - b.position.lon);
    const step = Math.floor(sorted.length / count);
    return Array.from({ length: count }, (_, i) => sorted[i * step] || sorted[0]);
  }

  findNearestEnemyContinent(unit) {
    // Find closest enemy-controlled continent
    const enemyContinents = this.continents.filter(c => c.controlledBy === 'enemy' || c.controlledBy === 'contested');
    if (enemyContinents.length === 0) return null;
    
    // Use exit point as reference for player forces (or unit's current position)
    let unitPos = unit.surfacePosition;
    
    // If unit has no surface position, initialize it from exit point
    if (!unitPos || !unitPos.lat || !unitPos.lon) {
      unitPos = {
        lat: this.exitPoint.lat,
        lon: this.exitPoint.lon,
        radius: 40.5
      };
      unit.surfacePosition = unitPos;
    }
    
    let nearest = null;
    let minDistance = Infinity;
    
    enemyContinents.forEach(continent => {
      const distance = this.getSphericalDistance(unitPos, continent.position);
      if (distance < minDistance) {
        minDistance = distance;
        nearest = continent;
      }
    });
    
    return nearest;
  }

  getSphericalDistance(pos1, pos2) {
    // Calculate angular distance on sphere
    if (!pos1 || !pos2) return Infinity;
    
    const lat1 = pos1.lat;
    const lon1 = pos1.lon;
    const lat2 = pos2.lat;
    const lon2 = pos2.lon;
    
    // Haversine formula
    const dLat = lat2 - lat1;
    const dLon = lon2 - lon1;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1) * Math.cos(lat2) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return c; // Angular distance
  }

  moveUnitToContinent(unit, deltaTime) {
    // Smoothly move unit towards continent on sphere surface
    const target = unit.targetContinent || unit.continent;
    if (!target) return false;
    
    const targetPos = target.position;
    const current = unit.surfacePosition;
    
    // Safety check
    if (!current || !targetPos) {
      unit.isMovingToTarget = false;
      return false;
    }
    
    // Calculate direction
    const distance = this.getSphericalDistance(current, targetPos);
    
    if (distance < 0.05) {
      // Arrived at continent
      unit.isMovingToTarget = false;
      return true; // Signal arrival
    }
    
    // Move towards target (speed varies by unit type and quality)
    const baseSpeed = (unit.speed || 5) * 0.001;
    const qualitySpeed = baseSpeed * (this.fortunatoQualityMultiplier || 1.0);
    const moveSpeed = qualitySpeed * deltaTime;
    const t = Math.min(1, moveSpeed / distance);
    
    // Spherical interpolation
    const newLat = current.lat + (targetPos.lat - current.lat) * t;
    const newLon = current.lon + (targetPos.lon - current.lon) * t;
    
    unit.surfacePosition = { lat: newLat, lon: newLon, radius: 40.5 };
    
    // Update mesh position
    const newPos = this.sphericalToCartesian(40.5, newLat, newLon);
    unit.mesh.position.copy(newPos);
    unit.mesh.lookAt(0, -100, 0);
    unit.mesh.rotateX(Math.PI / 2);
    
    return false; // Still moving
  }

  updateBattles(deltaTime) {
    // Process active combat on contested continents (idle game style)
    this.continents.forEach(continent => {
      if (continent.controlledBy === 'contested') {
        this.processCombat(continent, deltaTime);
      }
    });
  }

  processCombat(continent, deltaTime) {
    // Calculate forces on continent
    const playerForces = this.getPlayerForcesOnContinent(continent);
    const enemyForces = continent.enemyStrength;
    
    if (playerForces.length === 0) {
      // No player forces - enemy reclaims
      continent.controlProgress -= 5 * deltaTime;
      if (continent.controlProgress <= 0) {
        this.loseContinent(continent);
      }
      return;
    }
    
    // Calculate combat intensity for screen shake
    const combatIntensity = (playerForces.length * enemyForces) / 100;
    if (combatIntensity > 5 && Math.random() < 0.05) {
      // Screen shake during intense combat
      this.screenShake(combatIntensity / 50);
    }
    
    // ===== ENHANCED COMBAT VISUALS =====
    // Create visible combat effects frequently for RTS excitement
    const now = Date.now();
    if (!continent.lastBattleEffect) continent.lastBattleEffect = 0;
    
    // More frequent combat effects (every 0.5-1 second instead of 2-3)
    if (now - continent.lastBattleEffect > 500 + Math.random() * 500) {
      continent.lastBattleEffect = now;
      
      // Create projectiles from player units
      playerForces.forEach((unit, index) => {
        if (unit.health <= 0) return;
        
        setTimeout(() => {
          // Target position on continent
          const targetPos = continent.mesh.position.clone();
          targetPos.x += (Math.random() - 0.5) * 10;
          targetPos.y += (Math.random() - 0.5) * 10;
          targetPos.z += (Math.random() - 0.5) * 10;
          
          // Create projectile
          this.createProjectile(unit.mesh.position, targetPos, unit.light?.color || 0xff0000);
          
          // More explosions for visual feedback
          if (Math.random() < 0.5) { // 50% chance instead of 30%
            setTimeout(() => {
              this.createExplosion(targetPos);
            }, 200);
          }
        }, index * 50); // Faster stagger (50ms instead of 100ms)
      });
    }
    // ===== END ENHANCED VISUALS =====
    
    // Calculate combat effectiveness with bias
    const baseEffectiveness = this.combatEffectiveness;
    const biasedEffectiveness = baseEffectiveness * (1 - this.difficultyBias);
    
    // Calculate total power
    const playerPower = this.calculateForcePower(playerForces);
    const enemyPower = enemyForces * (1 + this.difficultyBias);
    
    const combatRatio = (playerPower * biasedEffectiveness) / enemyPower;
    
    // Apply damage to both sides (idle game style attrition)
    const damageRate = 1 * deltaTime; // Base damage per second
    
    // Damage to player forces (distributed)
    if (enemyPower > 0) {
      const totalPlayerDamage = enemyPower * damageRate * 0.1;
      this.distributeDamageToForces(playerForces, totalPlayerDamage);
      
      // Show damage numbers occasionally
      if (Math.random() < 0.1 && playerForces.length > 0) {
        const randomUnit = playerForces[Math.floor(Math.random() * playerForces.length)];
        this.createDamageNumber(randomUnit.mesh.position, totalPlayerDamage / playerForces.length);
      }
    }
    
    // Damage to enemy (reduces continent strength)
    if (playerPower > 0) {
      const totalEnemyDamage = playerPower * biasedEffectiveness * damageRate * 0.1;
      continent.enemyStrength = Math.max(0, continent.enemyStrength - totalEnemyDamage);
      
      // Show damage numbers on continent
      if (Math.random() < 0.1) {
        this.createDamageNumber(continent.mesh.position, totalEnemyDamage, '#00ff00');
      }
    }
    
    // Progress based on ratio (visual indicator)
    let progressChange = 0;
    if (combatRatio > 1.5) {
      progressChange = 3 * deltaTime; // Fast advance
    } else if (combatRatio > 1.0) {
      progressChange = 1.5 * deltaTime; // Steady advance
    } else if (combatRatio > 0.7) {
      progressChange = 0.5 * deltaTime; // Slow advance
    } else {
      progressChange = -1 * deltaTime; // Losing ground
    }
    
    continent.controlProgress = Math.max(0, Math.min(100, continent.controlProgress + progressChange));
    
    // Check if continent captured (when enemy strength depleted)
    if (continent.enemyStrength <= 0 || continent.controlProgress >= 100) {
      this.captureContinent(continent);
    } else if (continent.controlProgress <= 0) {
      this.loseContinent(continent);
    }
  }

  distributeDamageToForces(forces, totalDamage) {
    // Distribute damage evenly across all forces
    if (forces.length === 0) return;
    
    const damagePerUnit = totalDamage / forces.length;
    
    forces.forEach(unit => {
      unit.health = Math.max(0, unit.health - damagePerUnit);
      
      // Remove dead units from scene
      if (unit.health <= 0 && !unit.isDead) {
        unit.isDead = true;
        unit.mesh.visible = false;
        
        // Visual death effect
        if (unit.light) {
          unit.light.intensity = 0;
        }
      }
    });
  }

  calculateForcePower(forces) {
    let totalPower = 0;
    
    forces.forEach(unit => {
      if (unit.health <= 0) return;
      
      // Base power from attack and health percentage
      let power = unit.attack * (unit.health / unit.maxHealth);
      
      // ELITE QUALITY: Fortunato forces are 3x more effective
      power *= (this.fortunatoQualityMultiplier || 1.0);
      
      // Berserker bonus (stacks with quality)
      if (unit.isBerserking) {
        power *= 2.5;
      }
      
      totalPower += power;
    });
    
    return totalPower;
  }

  getPlayerForcesOnContinent(continent) {
    const forces = [];
    
    this.playerMechas.forEach(m => {
      if (m.continent === continent && m.health > 0 && !m.isMovingToTarget) {
        forces.push(m);
      }
    });
    
    this.playerTanks.forEach(t => {
      if (t.continent === continent && t.health > 0 && !t.isMovingToTarget) {
        forces.push(t);
      }
    });
    
    this.battleCreatures.forEach(c => {
      if (c.continent === continent && c.health > 0 && !c.isMovingToTarget) {
        forces.push(c);
      }
    });
    
    return forces;
  }

  captureContinent(continent) {
    const wasEnemy = continent.controlledBy === 'enemy';
    
    continent.controlledBy = 'player';
    continent.controlProgress = 100;
    
    // Update border color to green
    if (continent.mesh.children[0]) {
      continent.mesh.children[0].material.color.setHex(0x00ff00);
      continent.mesh.children[0].material.opacity = 0.9;
    }
    
    // Capture all nations on continent
    continent.nations.forEach(nation => {
      nation.controlledBy = 'player';
      this.updateNationLabelColor(nation, 'player');
    });
    
    // Update victory progress
    this.victoryProgress = (this.continents.filter(c => c.controlledBy === 'player').length / this.continents.length) * 100;
    
    // Visual feedback
    continent.mesh.material.emissive.setHex(0x00ff00);
    continent.mesh.material.emissiveIntensity = 0.3;
    
    // Award points (adds to Phase 1 score)
    this.gameManager.addScore(CONFIG.CONTINENT_CAPTURED_POINTS);
    
    // If vineyard continent, celebrate wine production increase
    let wineMessage = '';
    if (continent.isVineyard) {
      wineMessage = ` 🍷 +${continent.wineProduction.toFixed(1)} wine/sec!`;
    }
    
    // Show notification with nation names
    const nationNames = continent.nations.map(n => n.name).join(', ');
    const nationText = continent.nations.length > 0 ? ` (${nationNames})` : '';
    this.gameManager.showNotification(
      `✅ ${continent.originalName} LIBERATED${nationText}! +${CONFIG.CONTINENT_CAPTURED_POINTS}${wineMessage}`,
      'success'
    );
    
    // Create capture animation effect on planet surface
    this.createCaptureEffect(continent);
  }

  loseContinent(continent) {
    const wasPlayer = continent.controlledBy === 'player';
    
    continent.controlledBy = 'enemy';
    continent.controlProgress = 0;
    
    // Update border color to red
    if (continent.mesh.children[0]) {
      continent.mesh.children[0].material.color.setHex(0xff4444);
      continent.mesh.children[0].material.opacity = 0.8;
    }
    
    // Enemy recaptures all nations
    continent.nations.forEach(nation => {
      nation.controlledBy = 'enemy';
      this.updateNationLabelColor(nation, 'enemy');
    });
    
    // Update victory progress
    this.victoryProgress = (this.continents.filter(c => c.controlledBy === 'player').length / this.continents.length) * 100;
    
    continent.mesh.material.emissive.setHex(0xff0000);
    continent.mesh.material.emissiveIntensity = 0.3;
    
    // If vineyard continent, warn about wine production loss
    let wineMessage = '';
    if (continent.isVineyard) {
      wineMessage = ` 🍷 -${continent.wineProduction.toFixed(1)} wine/sec!`;
    }
    
    const nationNames = continent.nations.map(n => n.name).join(', ');
    const nationText = continent.nations.length > 0 ? ` (${nationNames})` : '';
    this.gameManager.showNotification(
      `❌ ${continent.originalName} LOST${nationText}!${wineMessage}`,
      'danger'
    );
    
    // Create loss animation effect on planet surface
    this.createLossEffect(continent);
  }

  updateNationLabelColor(nation, controlledBy) {
    // Update label border color when control changes
    if (!nation.labels) return;
    
    nation.labels.forEach(sprite => {
      // Recreate canvas with new color
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 128;
      const ctx = canvas.getContext('2d');
      
      // Background
      ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      // Border - color based on control
      ctx.strokeStyle = controlledBy === 'player' ? '#00ff00' : '#ff0000';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, canvas.width - 4, canvas.height - 4);
      
      // Text
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 32px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      
      // Wrap text
      const maxWidth = 480;
      const words = nation.name.split(' ');
      let line = '';
      let lines = [];
      
      words.forEach(word => {
        const testLine = line + word + ' ';
        const metrics = ctx.measureText(testLine);
        if (metrics.width > maxWidth && line.length > 0) {
          lines.push(line);
          line = word + ' ';
        } else {
          line = testLine;
        }
      });
      lines.push(line);
      
      // Draw lines
      const lineHeight = 40;
      const startY = (canvas.height - (lines.length * lineHeight)) / 2 + lineHeight / 2;
      lines.forEach((line, i) => {
        ctx.fillText(line, canvas.width / 2, startY + i * lineHeight);
      });
      
      // Update texture
      const texture = new THREE.CanvasTexture(canvas);
      sprite.material.map = texture;
      sprite.material.needsUpdate = true;
    });
  }

  checkAllySpawns(deltaTime) {
    const now = Date.now();
    if (now - this.lastSpawnCheck < CONFIG.PHASE2_ALLY_SPAWN_INTERVAL * 1000) return;
    
    this.lastSpawnCheck = now;
    
    // 20% chance (1/5 of Phase 1)
    if (Math.random() < CONFIG.PHASE2_ALLY_SPAWN_CHANCE) {
      const spawnType = Math.random();
      
      if (spawnType < 0.4) {
        // Spawn mecha
        const mecha = this.createReinforcementMecha();
        this.playerMechas.push(mecha);
        this.gameManager.showNotification(`🤖 Reinforcement Mecha deployed!`, 'success');
      } else if (spawnType < 0.7) {
        // Spawn tank
        const tank = this.createReinforcementTank();
        this.playerTanks.push(tank);
        this.gameManager.showNotification(`🚜 Reinforcement Tank deployed!`, 'success');
      } else {
        // Spawn battle creature
        const creature = this.createReinforcementCreature();
        this.battleCreatures.push(creature);
        this.gameManager.showNotification(`👾 Battle Creature recruited!`, 'success');
      }
    }
  }

  createReinforcementMecha() {
    // Create mecha with Greek naming system
    const name = this.getNextGreekName();
    const helper = { 
      name: name.fullName,
      greekLetter: name.letter,
      incarnation: name.incarnation,
      color: 0xff00ff,
      type: CONFIG.HELPER_TYPES.DIGGER
    };
    const mecha = this.createMecha(helper);
    
    // Place near exit point
    this.placeReinforcementUnit(mecha);
    
    return mecha;
  }

  createReinforcementTank() {
    const name = this.getNextGreekName();
    const helper = {
      name: name.fullName,
      greekLetter: name.letter,
      incarnation: name.incarnation,
      color: 0xff0000,
      type: CONFIG.HELPER_TYPES.DEFENDER
    };
    const tank = this.createPlayerTank(helper);
    
    // Place near exit point
    this.placeReinforcementUnit(tank);
    
    return tank;
  }
  
  placeReinforcementUnit(unit) {
    // Place reinforcement near exit point
    const radius = 40.5;
    const angle = Math.random() * Math.PI * 2;
    const distance = 1 + Math.random() * 2;
    
    const offsetLat = this.exitPoint.lat + (Math.sin(angle) * distance / radius);
    const offsetLon = this.exitPoint.lon + (Math.cos(angle) * distance / radius);
    
    const position = this.sphericalToCartesian(radius, offsetLat, offsetLon);
    unit.mesh.position.copy(position);
    unit.mesh.lookAt(0, -100, 0);
    unit.mesh.rotateX(Math.PI / 2);
    
    unit.surfacePosition = { lat: offsetLat, lon: offsetLon, radius };
  }

  getNextGreekName() {
    // Get next Greek letter from alphabet (cycling through)
    const totalUnits = this.playerMechas.length + this.playerTanks.length;
    const letterIndex = totalUnits % CONFIG.GREEK_ALPHABET.length;
    const greekLetter = CONFIG.GREEK_ALPHABET[letterIndex];
    
    // Track incarnations for this letter
    if (!this.gameManager.greekIncarnations[greekLetter]) {
      this.gameManager.greekIncarnations[greekLetter] = 0;
    }
    this.gameManager.greekIncarnations[greekLetter]++;
    
    const incarnation = this.gameManager.greekIncarnations[greekLetter];
    const romanNumeral = this.toRomanNumeral(incarnation);
    
    return {
      letter: greekLetter,
      incarnation: incarnation,
      fullName: `${greekLetter}-${romanNumeral}`
    };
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

  createReinforcementCreature() {
    const names = CONFIG.PSYCHIC_CREATURE_NAMES;
    const creature = {
      name: names[Math.floor(Math.random() * names.length)]
    };
    const battleCreature = this.createBattleCreature(creature);
    
    // Place near exit point
    this.placeReinforcementUnit(battleCreature);
    
    return battleCreature;
  }

  checkRandomEvents(deltaTime) {
    const now = Date.now();
    if (now - this.lastEventCheck < CONFIG.PHASE2_EVENT_INTERVAL * 1000) return;
    
    this.lastEventCheck = now;
    
    // More frequent battles (60% chance instead of event)
    if (Math.random() < 0.6) {
      this.triggerRandomBattle();
      return;
    }
    
    // Random event chance
    if (Math.random() < CONFIG.PHASE2_EVENT_CHANCE) {
      this.triggerRandomEvent();
    }
  }

  triggerRandomEvent() {
    const events = [
      // Positive events
      {
        type: 'positive',
        name: 'Solar Flare Boost',
        description: 'Solar radiation empowers your forces!',
        effect: () => {
          this.playerMechas.forEach(m => m.attack *= 1.3);
          this.playerTanks.forEach(t => t.attack *= 1.3);
          setTimeout(() => {
            this.playerMechas.forEach(m => m.attack /= 1.3);
            this.playerTanks.forEach(t => t.attack /= 1.3);
          }, 30000);
        }
      },
      {
        type: 'positive',
        name: 'Sympathizers Uprising',
        description: 'Local population supports your cause!',
        effect: () => {
          const contested = this.continents.filter(c => c.controlledBy === 'contested');
          if (contested.length > 0) {
            const continent = contested[Math.floor(Math.random() * contested.length)];
            continent.enemyStrength *= 0.7;
          }
        }
      },
      {
        type: 'positive',
        name: 'Supply Drop',
        description: 'Emergency supplies heal your units!',
        effect: () => {
          [...this.playerMechas, ...this.playerTanks, ...this.battleCreatures].forEach(unit => {
            unit.health = Math.min(unit.maxHealth, unit.health + 30);
          });
        }
      },
      // Negative events
      {
        type: 'negative',
        name: 'Ion Storm',
        description: 'Magnetic interference disrupts sensors!',
        effect: () => {
          this.playerMechas.forEach(m => m.range *= 0.5);
          setTimeout(() => {
            this.playerMechas.forEach(m => m.range *= 2);
          }, 20000);
        }
      },
      {
        type: 'negative',
        name: 'Enemy Reinforcements',
        description: 'Fresh enemy troops arrive!',
        effect: () => {
          this.continents.forEach(c => {
            if (c.controlledBy === 'enemy') {
              c.enemyStrength += 20;
            }
          });
        }
      },
      {
        type: 'negative',
        name: 'Equipment Malfunction',
        description: 'Technical failures reduce effectiveness!',
        effect: () => {
          const allUnits = [...this.playerMechas, ...this.playerTanks, ...this.battleCreatures];
          const affected = allUnits[Math.floor(Math.random() * allUnits.length)];
          if (affected) {
            affected.health = Math.max(1, affected.health - 20);
            this.gameManager.showNotification(`⚠️ ${affected.name} damaged by malfunction!`, 'warning');
          }
        }
      },
      // Neutral/mixed events
      {
        type: 'mixed',
        name: 'Diplomatic Incident',
        description: 'Political tensions shift battlefield dynamics!',
        effect: () => {
          const roll = Math.random();
          if (roll < 0.5) {
            this.combatEffectiveness *= 1.1;
            setTimeout(() => this.combatEffectiveness /= 1.1, 40000);
          } else {
            this.difficultyBias += 0.1;
            setTimeout(() => this.difficultyBias -= 0.1, 40000);
          }
        }
      }
    ];
    
    const event = events[Math.floor(Math.random() * events.length)];
    
    const notificationType = event.type === 'positive' ? 'success' : 
                             event.type === 'negative' ? 'danger' : 'info';
    
    this.gameManager.showNotification(`🎲 ${event.name}: ${event.description}`, notificationType);
    event.effect();
  }

  updatePhase2UI() {
    // Update HUD with current stats
    const progressDisplay = document.getElementById('conquest-progress');
    if (progressDisplay) {
      const captured = this.continents.filter(c => c.controlledBy === 'player').length;
      const total = this.continents.length;
      progressDisplay.textContent = `Conquest: ${this.victoryProgress.toFixed(1)}% (${captured}/${total} regions)`;
    }
    
    const effectivenessDisplay = document.getElementById('combat-effectiveness');
    if (effectivenessDisplay) {
      const biasedEffectiveness = this.combatEffectiveness * (1 - this.difficultyBias);
      effectivenessDisplay.textContent = `Combat Power: ${(biasedEffectiveness * 100).toFixed(0)}%`;
    }
    
    const forcesDisplay = document.getElementById('forces-count');
    if (forcesDisplay) {
      const alive = {
        mechas: this.playerMechas.filter(m => m.health > 0).length,
        tanks: this.playerTanks.filter(t => t.health > 0).length,
        creatures: this.battleCreatures.filter(c => c.health > 0).length
      };
      forcesDisplay.textContent = `Forces: ${alive.mechas}M ${alive.tanks}T ${alive.creatures}C`;
    }
    
    // Update soldier count display with frequent updates (in 100K units)
    const soldiersDisplay = document.getElementById('soldiers-count');
    if (soldiersDisplay) {
      // Format with color coding based on advantage
      const playerAdvantage = this.fortunatoSoldiers > this.montressorSoldiers;
      const ratio = this.fortunatoSoldiers / Math.max(0.1, this.montressorSoldiers);
      
      let statusColor = '#88ff88';
      let statusText = '';
      
      if (ratio > 1.5) {
        statusColor = '#00ff00';
        statusText = ' ⬆️';  // Winning
      } else if (ratio > 1.0) {
        statusColor = '#88ff88';
        statusText = ' ↗️'; // Ahead
      } else if (ratio > 0.7) {
        statusColor = '#ffff88';
        statusText = ' ↔️'; // Even
      } else {
        statusColor = '#ff8888';
        statusText = ' ⚠️'; // Losing
      }
      
      // Display in 100K units
      const fortunatoDisplay = (this.fortunatoSoldiers * 100).toFixed(0);
      const montressorDisplay = (this.montressorSoldiers * 100).toFixed(0);
      
      soldiersDisplay.innerHTML = `
        <span style="color: ${statusColor};">🪖 ${fortunatoDisplay}K${statusText}</span>
        <span style="color: #888;"> | </span>
        <span style="color: #ff8888;">💀 ${montressorDisplay}K</span>
      `;
    }
    
    // Update comprehensive dashboard stats
    this.updateCombatStats();
    
    // Update score display (Phase 1 score + Phase 2 earnings)
    const scoreDisplay = document.getElementById('phase2-score');
    if (scoreDisplay) {
      const currentScore = Math.floor(this.gameManager.score + this.gameManager.bonus);
      scoreDisplay.textContent = `Score: ${currentScore}`;
    }
    
    // Update wine display
    const wineDisplay = document.getElementById('wine-display');
    if (wineDisplay) {
      const capturedVineyards = this.continents.filter(c => c.isVineyard && c.controlledBy === 'player').length;
      wineDisplay.textContent = `🍷 Wine: ${this.wineProduction.toFixed(1)} (${capturedVineyards} vineyards) [W to feed]`;
    }
    
    // Update psionic cooldown timer display
    const psionicDisplay = document.getElementById('psionic-cooldown');
    if (psionicDisplay) {
      if (this.psionicCooldownRemaining > 0) {
        psionicDisplay.innerHTML = `⏱️ Psionic Wave: <span style="color: #ffaa00;">${this.psionicCooldownRemaining.toFixed(1)}s</span>`;
      } else {
        psionicDisplay.innerHTML = `🧠 Psionic Wave: <span style="color: #00ff00; font-weight: bold;">READY! [Shift+P]</span>`;
      }
    }
  }

  achieveVictory(victoryType = 'conquest') {
    this.isActive = false;
    
    // Clean up mouse controls
    this.cleanupMouseControls();
    
    // Play victory sound
    window.sfxManager?.victory();
    
    let victoryMessage = '';
    let bonusMultiplier = 0.5;
    
    if (victoryType === 'conquest') {
      victoryMessage = '🌍 TOTAL PLANETARY CONQUEST! All regions liberated!';
      bonusMultiplier = 0.5;
    } else if (victoryType === 'annihilation') {
      victoryMessage = '⚔️ TOTAL VICTORY! Enemy forces completely destroyed!';
      bonusMultiplier = 0.75; // Bigger bonus for total annihilation
    }
    
    this.gameManager.showNotification(victoryMessage, 'success');
    
    // Calculate final score with Phase 2 bonus
    const phase2Bonus = Math.floor(this.gameManager.score * bonusMultiplier);
    this.gameManager.addScore(phase2Bonus);
    
    // Show victory screen
    this.showVictoryScreen(victoryType);
  }
  
  achieveDefeat() {
    this.isActive = false;
    
    // Clean up mouse controls
    this.cleanupMouseControls();
    
    this.gameManager.showNotification('💀 DEFEAT! Fortunato\'s forces have been crushed!', 'danger');
    
    // Show defeat screen
    setTimeout(() => {
      const defeatDiv = document.createElement('div');
      defeatDiv.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: linear-gradient(135deg, #2e1a1a 0%, #3e1616 100%);
        border: 4px solid #ff0000;
        padding: 40px;
        border-radius: 20px;
        z-index: 10000;
        text-align: center;
        color: white;
        font-family: 'Courier New', monospace;
        box-shadow: 0 0 50px rgba(255, 0, 0, 0.5);
      `;
      
      const totalScore = Math.floor(this.gameManager.score + this.gameManager.bonus);
      
      defeatDiv.innerHTML = `
        <h1 style="color: #ff0000; font-size: 48px; margin-bottom: 20px; text-shadow: 0 0 20px #ff0000;">
          💀 DEFEAT 💀
        </h1>
        <h2 style="color: #ff8800; font-size: 28px; margin-bottom: 30px;">
          House Montressor Prevails!
        </h2>
        <div style="font-size: 20px; line-height: 2;">
          <p>Your forces were overwhelmed...</p>
          <p><strong>Final Score:</strong> ${totalScore.toLocaleString()}</p>
        </div>
        <button id="retryBtn" style="
          margin-top: 30px;
          padding: 15px 40px;
          font-size: 20px;
          background: #ff0000;
          color: white;
          border: none;
          border-radius: 10px;
          cursor: pointer;
          font-weight: bold;
        ">Try Again</button>
      `;
      
      document.body.appendChild(defeatDiv);
      
      document.getElementById('retryBtn').addEventListener('click', () => {
        location.reload();
      });
    }, 2000);
  }

  showVictoryScreen(victoryType = 'conquest') {
    // Create epic victory screen
    const victoryScreen = document.getElementById('phase2-victory');
    if (victoryScreen) {
      victoryScreen.style.display = 'flex';
      
      document.getElementById('phase2-final-score').textContent = 
        `FINAL SCORE: ${Math.floor(this.gameManager.score + this.gameManager.bonus)}`;
      
      const victoryTypeText = victoryType === 'annihilation' ? 
        'Enemy Forces Annihilated!' : 
        'All Continents Liberated!';
      
      if (document.getElementById('phase2-victory-type')) {
        document.getElementById('phase2-victory-type').textContent = victoryTypeText;
      }
      
      document.getElementById('phase2-continents').textContent = 
        `Continents Liberated: ${this.continents.filter(c => c.controlledBy === 'player').length}`;
      
      document.getElementById('phase2-forces').textContent = 
        `Surviving Forces: ${this.playerMechas.filter(m => m.health > 0).length + 
                            this.playerTanks.filter(t => t.health > 0).length + 
                            this.battleCreatures.filter(c => c.health > 0).length}`;
    }
  }

  // Helper method to get camera for rendering
  getCamera() {
    return this.phase2Camera || this.gameManager.camera;
  }

  // ================================================================================
  // SOLDIER SYSTEM METHODS
  // ================================================================================

  calculateSoldiersFromPhase1(mathStats, psionicRange) {
    // Calculate initial soldier count based on Phase 1 performance
    // Using 100K units instead of 1K for more epic scale
    this.psionicRange = psionicRange || 15;
    
    // Player soldiers (Fortunato's cult) - base 100K units
    const baseForces = 1; // 100K minimum (1 unit = 100K soldiers)
    const correctBonus = mathStats.correct * 0.1; // 10K per correct answer
    const accuracyBonus = (mathStats.percentage / 100) * 0.5; // Up to 50K for perfect
    const psionicBonus = (this.psionicRange / 10) * 0.1; // Psionic range bonus
    
    this.fortunatoSoldiers = baseForces + correctBonus + accuracyBonus + psionicBonus;
    
    // Calculate Montressor soldiers based on Phase 1 house strength ratio
    // If Montressor had stronger house in Phase 1, they should have proportionally more soldiers
    const houseStrengthRatio = this.montressorStartStrength / Math.max(1, this.fortunatoStartStrength);
    
    // Base enemy forces scaled by house ratio
    const baseEnemyForces = this.fortunatoSoldiers * houseStrengthRatio;
    
    // Apply random variation ±33%
    const variationFactor = 0.67 + (Math.random() * 0.66); // Range: 0.67 to 1.33
    this.montressorSoldiers = baseEnemyForces * variationFactor;
    
    // Ensure minimum of 100K
    this.montressorSoldiers = Math.max(1, this.montressorSoldiers);
    
    // Record starting forces for Montressor creature trigger (at 25%)
    this.montressorStartForces = this.montressorSoldiers + (this.montressorStartStrength / 100);
    
    console.log(`🪖 Fortunato's Cult: ${(this.fortunatoSoldiers * 100).toFixed(0)}K soldiers (${this.fortunatoSoldiers.toFixed(2)} units)`);
    console.log(`💀 Montressor Forces: ${(this.montressorSoldiers * 100).toFixed(0)}K soldiers (${this.montressorSoldiers.toFixed(2)} units)`);
    console.log(`⚖️ House strength ratio from Phase 1: ${houseStrengthRatio.toFixed(2)}x`);
    console.log(`🔴 Montressor will unlock creatures at 25% (${(this.montressorStartForces * 0.25 * 100).toFixed(0)}K forces)`);
    
    this.gameManager.showNotification(
      `🪖 Fortunato's Cult: ${(this.fortunatoSoldiers * 100).toFixed(0)}K loyal soldiers!`,
      'success'
    );
    
    this.gameManager.showNotification(
      `💀 Montressor Forces: ${(this.montressorSoldiers * 100).toFixed(0)}K troops mobilized!`,
      'danger'
    );
  }

  triggerPsionicWave() {
    // Check cooldown timer
    if (this.psionicCooldownRemaining > 0) {
      this.gameManager.showNotification(
        `🧠 Psionic Wave cooldown: ${this.psionicCooldownRemaining.toFixed(1)}s`,
        'warning'
      );
      return;
    }
    
    // Reset cooldown
    this.psionicCooldownRemaining = this.psionicBaseCooldown;
    
    const conversionAmount = (this.psionicRange / 10) * 0.5;
    const actualConversion = Math.min(conversionAmount, this.montressorSoldiers);
    
    if (actualConversion > 0) {
      this.montressorSoldiers -= actualConversion;
      this.fortunatoSoldiers += actualConversion;
      
      this.createPsionicWaveEffect();
      window.sfxManager?.rangeExpand();
      
      this.gameManager.showNotification(
        `🧠 Psionic Wave: +${(actualConversion * 100).toFixed(0)}K soldiers defected!`,
        'psionic'
      );
      
      this.gameManager.addScore(Math.floor(actualConversion * 1000));
      
      // 60% chance to alarm Montressor forces into attacking!
      if (Math.random() < 0.6) {
        this.gameManager.showNotification(
          `⚠️ Psionic Wave detected! Montressor forces alarmed!`,
          'warning'
        );
        
        // Trigger 1-2 immediate attacks
        const attackCount = 1 + Math.floor(Math.random() * 2);
        for (let i = 0; i < attackCount; i++) {
          setTimeout(() => {
            if (this.isActive && this.montressorArmies) {
              // Pick random army to attack
              const availableArmies = this.montressorArmies.filter(a => a.status === 'patrolling');
              if (availableArmies.length > 0) {
                const army = availableArmies[Math.floor(Math.random() * availableArmies.length)];
                this.montressorAttackAttempt(army);
              }
            }
          }, i * 2000); // Stagger attacks by 2 seconds
        }
      }
    }
  }
  
  onMathAnswer(isCorrect) {
    // Called from GameManager when player answers a question in Phase 2
    
    // 1. AFFECT PSIONIC COOLDOWN
    if (isCorrect) {
      // Reduce cooldown by 5 seconds per correct answer
      this.psionicCooldownRemaining = Math.max(0, this.psionicCooldownRemaining - 5);
      
      // Streak bonus: additional 2 seconds per streak level
      const streakBonus = this.gameManager.correctAnswerStreak * 2;
      this.psionicCooldownRemaining = Math.max(0, this.psionicCooldownRemaining - streakBonus);
      
      if (streakBonus > 0) {
        this.gameManager.showNotification(
          `⚡ Streak x${this.gameManager.correctAnswerStreak}! -${5 + streakBonus}s psionic cooldown`,
          'psionic'
        );
      }
    } else {
      // Increase cooldown by 10 seconds for wrong answer
      this.psionicCooldownRemaining += 10;
      
      // Additional penalty for wrong streak (if implemented)
      if (this.gameManager.wrongAnswerStreak) {
        const penalty = this.gameManager.wrongAnswerStreak * 5;
        this.psionicCooldownRemaining += penalty;
        
        this.gameManager.showNotification(
          `❌ Wrong streak! +${10 + penalty}s psionic cooldown`,
          'danger'
        );
      }
    }
    
    // 2. TRIGGER BATTLES BASED ON MATH ANSWERS
    const baseChance = 0.25; // 25% base chance
    const streak = isCorrect ? 
      (this.gameManager.correctAnswerStreak || 0) : 
      (this.gameManager.wrongAnswerStreak || 0);
    const streakMultiplier = 1 + (streak * 0.3); // +30% per streak level
    const battleChance = Math.min(0.95, baseChance * streakMultiplier);
    
    if (Math.random() < battleChance) {
      // Trigger battle within 1-3 seconds
      const delay = 1000 + Math.random() * 2000;
      setTimeout(() => {
        if (this.isActive) {
          this.triggerRandomBattle();
        }
      }, delay);
      
      this.gameManager.showNotification(
        `⚔️ Your answer provokes a battle! (${(battleChance * 100).toFixed(0)}% chance)`,
        'info'
      );
    }
  }
  
  triggerRandomBattle() {
    // Find enemy or contested continents
    const targets = this.continents.filter(c => 
      c.controlledBy === 'enemy' || c.controlledBy === 'contested'
    );
    
    if (targets.length === 0) return;
    
    const target = targets[Math.floor(Math.random() * targets.length)];
    
    // Force units to attack this continent
    const availableForces = [
      ...this.playerMechas.filter(m => m.health > 0 && !m.continent),
      ...this.playerTanks.filter(t => t.health > 0 && !t.continent)
    ].slice(0, 3); // Send up to 3 units
    
    availableForces.forEach(unit => {
      unit.continent = target;
      unit.isMovingToTarget = true;
      
      if (target.controlledBy !== 'contested') {
        target.controlledBy = 'contested';
        target.controlProgress = 0;
      }
    });
    
    if (availableForces.length > 0) {
      this.gameManager.showNotification(
        `⚔️ Battle at ${target.originalName}! ${availableForces.length} units deployed`,
        'info'
      );
    }
  }
  
  checkMontressorCreatureTrigger() {
    if (this.montressorCreaturesEnabled) return; // Already triggered
    
    const currentForces = this.getTotalMontressorForces();
    const forcePercent = currentForces / Math.max(1, this.montressorStartForces);
    
    if (forcePercent <= 0.25) {
      this.montressorCreaturesEnabled = true;
      
      // Montressor creatures spawn 1.5x faster than Fortunato's base rate
      this.montressorCreatureRate = this.fortunatoCreatureRate * 1.5;
      
      // Fortunato's creature recruitment slows significantly (70% reduction)
      this.fortunatoCreatureRate *= 0.3;
      
      this.gameManager.showNotification(
        '⚠️ MONTRESSOR ADAPTS! Enemy forces now spawning battle creatures!',
        'danger'
      );
      
      window.sfxManager?.hazardAlert();
      
      console.log(`🔴 Montressor creatures enabled! Forces at ${(forcePercent * 100).toFixed(1)}%`);
    }
  }
  
  spawnMontressorCreature() {
    // Spawn an enemy creature (similar to Fortunato's but for Montressor)
    const creature = {
      name: `Enemy Creature ${this.montressorCreatureCount || 1}`,
      health: 100,
      maxHealth: 100,
      attack: 15 * (1 + this.difficultyBias), // Scales with difficulty
      speed: 8,
      isEnemy: true, // Mark as enemy creature
      isDead: false,
      continent: null,
      isMovingToTarget: false
    };
    
    // Create mesh (red coloring for enemy)
    const creatureGroup = new THREE.Group();
    
    // Creature body (triangle/alien shape)
    const bodyGeo = new THREE.ConeGeometry(1.5, 3, 3);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0xff0000,
      emissive: 0x880000,
      emissiveIntensity: 0.6,
      metalness: 0.5,
      roughness: 0.5
    });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.rotation.x = Math.PI;
    creatureGroup.add(body);
    
    // Enemy creature light (red)
    const light = new THREE.PointLight(0xff0000, 3, 10);
    light.position.y = 2;
    creatureGroup.add(light);
    creature.light = light;
    
    creature.mesh = creatureGroup;
    
    // Position near a Montressor-controlled continent
    const enemyContinents = this.continents.filter(c => c.controlledBy === 'enemy');
    if (enemyContinents.length > 0) {
      const targetContinent = enemyContinents[Math.floor(Math.random() * enemyContinents.length)];
      const pos = this.sphericalToCartesian(40.5, targetContinent.position.lat, targetContinent.position.lon);
      creature.mesh.position.copy(pos);
      creature.mesh.lookAt(0, -100, 0);
      
      creature.surfacePosition = {
        lat: targetContinent.position.lat,
        lon: targetContinent.position.lon,
        radius: 40.5
      };
    }
    
    this.scene.add(creature.mesh);
    
    // Add to a Montressor creatures array (we'll need to create this)
    if (!this.montressorCreatures) {
      this.montressorCreatures = [];
    }
    this.montressorCreatures.push(creature);
    
    this.montressorCreatureCount = (this.montressorCreatureCount || 0) + 1;
    
    this.gameManager.showNotification(
      `🔴 Montressor spawned ${creature.name}!`,
      'danger'
    );
  }



  createPsionicWaveEffect() {
    // Create expanding wave effect
    const waveGeometry = new THREE.SphereGeometry(30, 32, 32);
    const waveMaterial = new THREE.MeshBasicMaterial({
      color: 0x00ff00,
      transparent: true,
      opacity: 0.5,
      wireframe: true
    });
    const wave = new THREE.Mesh(waveGeometry, waveMaterial);
    wave.position.copy(this.planet.position);
    this.scene.add(wave);
    
    // Create range indicator on planet surface
    const rangeRadius = 40 + (this.psionicRange / 100); // Scale with range
    const rangeGeometry = new THREE.RingGeometry(rangeRadius, rangeRadius + 0.5, 64);
    const rangeMaterial = new THREE.MeshBasicMaterial({
      color: 0x00ffff,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide
    });
    const rangeRing = new THREE.Mesh(rangeGeometry, rangeMaterial);
    rangeRing.rotation.x = -Math.PI / 2;
    rangeRing.position.copy(this.planet.position);
    rangeRing.position.y += 0.5; // Slightly above planet
    this.scene.add(rangeRing);
    
    const startTime = Date.now();
    const duration = 2000;
    
    const animateWave = () => {
      const elapsed = Date.now() - startTime;
      const progress = elapsed / duration;
      
      if (progress < 1) {
        // Wave expands
        const scale = 1 + progress * 2;
        wave.scale.set(scale, scale, scale);
        wave.material.opacity = 0.5 * (1 - progress);
        
        // Ring pulses
        rangeRing.scale.set(1 + Math.sin(progress * Math.PI * 4) * 0.1, 1 + Math.sin(progress * Math.PI * 4) * 0.1, 1);
        rangeRing.material.opacity = 0.8 * (1 - progress);
        
        requestAnimationFrame(animateWave);
      } else {
        this.scene.remove(wave);
        this.scene.remove(rangeRing);
        wave.geometry.dispose();
        wave.material.dispose();
        rangeRing.geometry.dispose();
        rangeRing.material.dispose();
      }
    };
    
    animateWave();
  }

  // ================================================================================
  // ENHANCED COMBAT VISUALS
  // ================================================================================

  createProjectile(from, to, color = 0xff0000) {
    const geometry = new THREE.CylinderGeometry(0.2, 0.2, 1, 8);
    const material = new THREE.MeshBasicMaterial({
      color: color,
      emissive: color,
      emissiveIntensity: 1
    });
    const projectile = new THREE.Mesh(geometry, material);
    
    projectile.position.copy(from);
    const direction = new THREE.Vector3().subVectors(to, from);
    const distance = direction.length();
    
    projectile.scale.y = distance;
    projectile.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      direction.normalize()
    );
    projectile.position.add(direction.clone().multiplyScalar(0.5));
    
    this.scene.add(projectile);
    
    this.projectiles.push({
      mesh: projectile,
      createdAt: Date.now(),
      lifetime: 200
    });
    
    // Muzzle flash
    const flashGeometry = new THREE.SphereGeometry(0.5, 8, 8);
    const flashMaterial = new THREE.MeshBasicMaterial({
      color: color,
      transparent: true,
      opacity: 1
    });
    const flash = new THREE.Mesh(flashGeometry, flashMaterial);
    flash.position.copy(from);
    this.scene.add(flash);
    
    setTimeout(() => {
      this.scene.remove(flash);
      flash.geometry.dispose();
      flash.material.dispose();
    }, 100);
  }

  createExplosion(position, size = 2, color = 0xff6600) {
    const particleCount = 20;
    
    for (let i = 0; i < particleCount; i++) {
      const geometry = new THREE.SphereGeometry(0.3, 6, 6);
      const material = new THREE.MeshBasicMaterial({
        color: color,
        emissive: color,
        emissiveIntensity: 1
      });
      const particle = new THREE.Mesh(geometry, material);
      
      particle.position.copy(position);
      
      const velocity = new THREE.Vector3(
        (Math.random() - 0.5) * 10,
        (Math.random() - 0.5) * 10,
        (Math.random() - 0.5) * 10
      );
      
      this.scene.add(particle);
      
      this.explosions.push({
        mesh: particle,
        velocity: velocity,
        createdAt: Date.now(),
        lifetime: 500
      });
    }
    
    // Screen flash on large explosions
    if (size >= 2) {
      this.createScreenFlash(color, 0.2);
    }
    
    window.sfxManager?.explosion();
  }
  
  createScreenFlash(color = 0xff6600, intensity = 0.3) {
    // Create fullscreen flash overlay
    const flashDiv = document.createElement('div');
    flashDiv.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background-color: #${color.toString(16).padStart(6, '0')};
      opacity: ${intensity};
      pointer-events: none;
      z-index: 9998;
      transition: opacity 0.3s ease-out;
    `;
    document.body.appendChild(flashDiv);
    
    // Fade out quickly
    requestAnimationFrame(() => {
      flashDiv.style.opacity = '0';
    });
    
    setTimeout(() => {
      flashDiv.remove();
    }, 300);
  }

  createDamageNumber(position, damage, color = '#ff0000') {
    const damageDiv = document.createElement('div');
    damageDiv.style.cssText = `
      position: fixed;
      color: ${color};
      font-family: 'Orbitron', sans-serif;
      font-size: 24px;
      font-weight: bold;
      text-shadow: 0 0 10px ${color}, 0 0 20px ${color};
      pointer-events: none;
      z-index: 9999;
      transition: all 1s ease-out;
    `;
    damageDiv.textContent = `-${damage.toFixed(0)}`;
    
    const camera = this.phase2Camera || this.gameManager.camera;
    if (!camera) return;
    
    const vector = position.clone();
    vector.project(camera);
    
    const x = (vector.x * 0.5 + 0.5) * window.innerWidth;
    const y = (vector.y * -0.5 + 0.5) * window.innerHeight;
    
    damageDiv.style.left = `${x}px`;
    damageDiv.style.top = `${y}px`;
    
    document.body.appendChild(damageDiv);
    
    requestAnimationFrame(() => {
      damageDiv.style.transform = 'translateY(-50px)';
      damageDiv.style.opacity = '0';
    });
    
    setTimeout(() => {
      damageDiv.remove();
    }, 1000);
  }

  updateVisualEffects(deltaTime) {
    const now = Date.now();
    
    // Update projectiles
    this.projectiles = this.projectiles.filter(proj => {
      const age = now - proj.createdAt;
      if (age > proj.lifetime) {
        this.scene.remove(proj.mesh);
        proj.mesh.geometry.dispose();
        proj.mesh.material.dispose();
        return false;
      }
      return true;
    });
    
    // Update explosion particles
    this.explosions = this.explosions.filter(particle => {
      const age = now - particle.createdAt;
      if (age > particle.lifetime) {
        this.scene.remove(particle.mesh);
        particle.mesh.geometry.dispose();
        particle.mesh.material.dispose();
        return false;
      }
      
      particle.mesh.position.add(particle.velocity.clone().multiplyScalar(deltaTime));
      particle.velocity.y -= 20 * deltaTime;
      
      const progress = age / particle.lifetime;
      if (particle.mesh.material.opacity !== undefined) {
        particle.mesh.material.opacity = 1 - progress;
      }
      
      return true;
    });
    
    // Update screen shake
    if (this.screenShakeIntensity > 0) {
      this.screenShakeIntensity *= 0.9; // Decay
      if (this.screenShakeIntensity < 0.001) {
        this.screenShakeIntensity = 0;
        // Reset camera position
        if (this.phase2Camera) {
          this.updateCameraPosition();
        }
      }
    }
  }
  
  screenShake(intensity = 0.5) {
    // Trigger screen shake effect
    this.screenShakeIntensity = Math.min(intensity, 2.0); // Cap intensity
    
    if (this.phase2Camera) {
      const shake = {
        x: (Math.random() - 0.5) * intensity * 2,
        y: (Math.random() - 0.5) * intensity * 2,
        z: (Math.random() - 0.5) * intensity * 2
      };
      
      this.phase2Camera.position.x += shake.x;
      this.phase2Camera.position.y += shake.y;
      this.phase2Camera.position.z += shake.z;
    }
  }

  fixCreaturePositioning() {
    // Position creatures near planet surface
    this.battleCreatures.forEach(creature => {
      if (!creature.mesh) return;
      
      const exitPos = this.exitPoint || { lat: 0, lon: 0 };
      
      const radius = CONFIG.PLANET_RADIUS + 5;
      const phi = (90 - exitPos.lat) * Math.PI / 180;
      const theta = exitPos.lon * Math.PI / 180;
      
      creature.mesh.position.x = radius * Math.sin(phi) * Math.cos(theta);
      creature.mesh.position.y = -100 + radius * Math.cos(phi);
      creature.mesh.position.z = radius * Math.sin(phi) * Math.sin(theta);
      
      creature.mesh.position.x += (Math.random() - 0.5) * 10;
      creature.mesh.position.z += (Math.random() - 0.5) * 10;
      
      // Initially hide creatures underground
      creature.mesh.visible = false;
      creature.hasSurfaced = false;
      creature.originalPosition = creature.mesh.position.clone();
    });
  }

  startCreatureEmergence() {
    // Creatures will emerge over 15 seconds
    this.creatureEmergenceStart = Date.now();
    this.creaturesEmergingCount = 0;
    
    if (this.battleCreatures.length === 0) {
      this.creaturesEmerged = true;
      return;
    }
    
    this.gameManager.showNotification(
      `🌋 Subterranean allies detected! Burrowing to surface...`,
      'info'
    );
    
    // Play rumbling sound
    window.sfxManager?.notification();
  }

  updateCreatureEmergence(deltaTime) {
    if (this.creaturesEmerged) return;
    if (this.battleCreatures.length === 0) {
      this.creaturesEmerged = true;
      return;
    }
    
    const elapsed = Date.now() - this.creatureEmergenceStart;
    const progress = Math.min(1, elapsed / this.creatureEmergenceDuration);
    
    // Gradually emerge creatures
    const targetEmerged = Math.floor(progress * this.battleCreatures.length);
    
    while (this.creaturesEmergingCount < targetEmerged) {
      const creature = this.battleCreatures[this.creaturesEmergingCount];
      
      if (creature && !creature.hasSurfaced) {
        // Make visible with burst effect
        creature.mesh.visible = true;
        creature.hasSurfaced = true;
        
        // Emergence particle effect
        this.createExplosion(creature.mesh.position, 1.5, 0x8B4513); // Brown dust
        
        // Notification for creature type
        this.gameManager.showNotification(
          `🦎 ${creature.name} has emerged to assist!`,
          'success'
        );
        
        // Play emergence sound
        window.sfxManager?.notification();
      }
      
      this.creaturesEmergingCount++;
    }
    
    // All emerged
    if (progress >= 1 && this.creaturesEmergingCount >= this.battleCreatures.length) {
      this.creaturesEmerged = true;
      
      this.gameManager.showNotification(
        `✅ All ${this.battleCreatures.length} subterranean allies have surfaced!`,
        'success'
      );
      
      // Victory sound
      window.sfxManager?.victory();
    }
  }

  updateSoldierDynamics(deltaTime) {
    // Soldiers change based on combat, conversions, and events
    // This makes the soldier count update frequently and feel dynamic
    
    // Natural attrition in battle (small amounts)
    const battleAttrition = deltaTime * 0.02; // 0.02k per second = 20 soldiers/sec
    
    // Check if any contested continents
    const contestedContinents = this.continents.filter(c => c.controlledBy === 'contested');
    
    if (contestedContinents.length > 0) {
      // Active combat - both sides lose soldiers
      const montressorLoss = battleAttrition * 1.5;
      const fortunatoLoss = battleAttrition * 0.5;
      
      this.montressorSoldiers = Math.max(0, this.montressorSoldiers - montressorLoss);
      this.fortunatoSoldiers = Math.max(0, this.fortunatoSoldiers - fortunatoLoss);
      
      // Show losses every few seconds
      if (!this.lastSoldierLossNotification) this.lastSoldierLossNotification = 0;
      const now = Date.now();
      if (now - this.lastSoldierLossNotification > 3000) {
        this.lastSoldierLossNotification = now;
        
        // Show casualties from contested battles
        const contestedInfo = contestedContinents.map(c => c.name).join(', ');
        this.gameManager.showNotification(
          `⚔️ Battle casualties: -${Math.floor(fortunatoLoss * 1000)} yours, -${Math.floor(montressorLoss * 1000)} theirs (${contestedInfo})`,
          'info'
        );
      }
      
      // Random recruitment events (militia joining)
      if (Math.random() < 0.01) { // 1% chance per update
        const militiaJoin = 0.1 + Math.random() * 0.3; // 100-400 soldiers
        this.fortunatoSoldiers += militiaJoin;
        
        this.gameManager.showNotification(
          `🪖 Local militia joined: +${(militiaJoin * 1000).toFixed(0)} soldiers`,
          'success'
        );
      }
      
      // Enemy reinforcements
      if (Math.random() < 0.005) { // 0.5% chance
        const reinforcements = 0.2 + Math.random() * 0.4; // 200-600 soldiers
        this.montressorSoldiers += reinforcements;
        
        this.gameManager.showNotification(
          `💀 Enemy reinforcements: +${(reinforcements * 1000).toFixed(0)} soldiers`,
          'danger'
        );
      }
    }
    
    // Desertion during losses (low morale)
    const playerForcesAlive = this.playerMechas.filter(m => m.health > 0).length +
                              this.playerTanks.filter(t => t.health > 0).length +
                              this.battleCreatures.filter(c => c.health > 0).length;
    
    if (playerForcesAlive < 3 && this.fortunatoSoldiers > 5) {
      // Low morale - soldiers desert
      if (Math.random() < 0.02) {
        const desertions = 0.1 + Math.random() * 0.2;
        this.fortunatoSoldiers = Math.max(0, this.fortunatoSoldiers - desertions);
        
        this.gameManager.showNotification(
          `⚠️ Soldiers deserting due to losses: -${(desertions * 1000).toFixed(0)}`,
          'warning'
        );
      }
    }
    
    // Continent capture bonuses
    const playerContinents = this.continents.filter(c => c.controlledBy === 'player');
    if (playerContinents.length > 0) {
      // Slow recruitment from controlled territories
      const recruitmentRate = playerContinents.length * 0.001 * deltaTime; // ~1 soldier per continent per second
      this.fortunatoSoldiers += recruitmentRate;
    }
  }
  
  updateCombatStats() {
    // Update combat statistics - USE SAME CALCULATIONS AS HISTOGRAM
    // Get unit counts (EXACT SAME as renderForceHistogram)
    this.combatStats.totalPlayerMechas = this.playerMechas.filter(m => m.health > 0).length;
    this.combatStats.totalPlayerTanks = this.playerTanks.filter(t => t.health > 0).length;
    this.combatStats.totalPlayerSoldiers = Math.floor(this.fortunatoSoldiers * 100); // Convert to K
    
    // Enemy forces (EXACT SAME as renderForceHistogram)
    const enemyTotal = this.continents.reduce((sum, c) => {
      return sum + (c.controlledBy === 'enemy' || c.controlledBy === 'contested' ? c.enemyStrength : 0);
    }, 0);
    
    this.combatStats.totalMontressorMechas = 0; // Montressor uses generic continent strength
    this.combatStats.totalMontressorTanks = 0;
    this.combatStats.totalMontressorSoldiers = Math.floor(this.montressorSoldiers * 100); // Convert to K
    this.combatStats.enemyContinentStrength = Math.floor(enemyTotal);
    
    // Count REGIONS (nations), not continents
    let fortunatoRegions = 0;
    let totalRegions = 0;
    this.continents.forEach(continent => {
      if (continent.nations) {
        totalRegions += continent.nations.length;
        fortunatoRegions += continent.nations.filter(n => n.controlledBy === 'fortunato').length;
      }
    });
    
    // Count CONTINENTS
    const fortunatoContinents = this.continents.filter(c => c.controlledBy === 'fortunato').length;
    const totalContinents = this.continents.length;
    
    this.combatStats.conqueredRegions = fortunatoRegions;
    this.combatStats.totalRegions = totalRegions;
    this.combatStats.conqueredContinents = fortunatoContinents;
    this.combatStats.totalContinents = totalContinents;
    
    // Calculate wine production from vineyard continents
    let wineProduction = 0;
    this.continents.forEach(continent => {
      if (continent.controlledBy === 'fortunato' && continent.isVineyard) {
        wineProduction += continent.wineProduction || 0;
      }
    });
    this.combatStats.wineProduction = wineProduction;
    
    // Update dashboard display if it exists
    const dashboardEl = document.getElementById('phase2-dashboard');
    if (dashboardEl) {
      // Create soldier dots visualization (1 dot = 100K soldiers)
      const fortunatoDots = '●'.repeat(Math.min(Math.ceil(this.fortunatoSoldiers), 10)); // Max 10 dots for display
      const montressorDots = '●'.repeat(Math.min(Math.ceil(this.montressorSoldiers), 10));
      
      dashboardEl.innerHTML = `
        <div style="background: rgba(0,0,0,0.8); padding: 15px; border-radius: 10px; border: 2px solid #00ff00;">
          <h3 style="color: #00ff00; margin: 0 0 10px 0;">⚔️ COMBAT DASHBOARD</h3>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; font-size: 14px;">
            <div>
              <strong style="color: #00ff00;">FORTUNATO FORCES</strong><br>
              🤖 Mechas: ${this.combatStats.totalPlayerMechas}<br>
              🚜 Tanks: ${this.combatStats.totalPlayerTanks}<br>
              🪖 Soldiers: ${this.combatStats.totalPlayerSoldiers}K<br>
              <span style="color: #00ff00; font-size: 10px;">${fortunatoDots}</span>
            </div>
            <div>
              <strong style="color: #ff0000;">MONTRESSOR FORCES</strong><br>
              🏰 Continent: ${this.combatStats.enemyContinentStrength}<br>
              💀 Soldiers: ${this.combatStats.totalMontressorSoldiers}K<br>
              <span style="color: #ff0000; font-size: 10px;">${montressorDots}</span>
            </div>
          </div>
          <div style="margin-top: 10px; padding-top: 10px; border-top: 1px solid #00ff00;">
            🌍 Continents: ${fortunatoContinents}/${totalContinents} 
            (${((fortunatoContinents/totalContinents)*100).toFixed(0)}%)<br>
            🗺️ Regions: ${fortunatoRegions}/${totalRegions} 
            (${((fortunatoRegions/totalRegions)*100).toFixed(1)}%)
            ${wineProduction > 0 ? `<br>🍷 Wine: ${wineProduction.toFixed(1)}/sec` : ''}
          </div>
          <div style="margin-top: 5px; font-size: 11px; color: #888;">
            <em>Each dot = 100K soldiers</em>
          </div>
        </div>
      `;
    }
  }
  
  createCaptureEffect(continent) {
    // Create green pulse effect on captured continent
    if (!continent || !continent.mesh) return;
    
    const position = continent.mesh.position.clone();
    
    // Create expanding ring effect
    const geometry = new THREE.RingGeometry(5, 6, 32);
    const material = new THREE.MeshBasicMaterial({
      color: 0x00ff00,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide
    });
    const ring = new THREE.Mesh(geometry, material);
    ring.position.copy(position);
    ring.lookAt(0, -100, 0); // Face outward from planet
    this.scene.add(ring);
    
    // Animate ring expanding and fading
    const startTime = Date.now();
    const duration = 1500; // 1.5 seconds
    
    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = elapsed / duration;
      
      if (progress < 1) {
        ring.scale.set(1 + progress * 2, 1 + progress * 2, 1);
        ring.material.opacity = 0.8 * (1 - progress);
        requestAnimationFrame(animate);
      } else {
        this.scene.remove(ring);
        ring.geometry.dispose();
        ring.material.dispose();
      }
    };
    
    animate();
  }
  
  createLossEffect(continent) {
    // Create red pulse effect on lost continent
    if (!continent || !continent.mesh) return;
    
    const position = continent.mesh.position.clone();
    
    // Create expanding ring effect
    const geometry = new THREE.RingGeometry(5, 6, 32);
    const material = new THREE.MeshBasicMaterial({
      color: 0xff0000,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide
    });
    const ring = new THREE.Mesh(geometry, material);
    ring.position.copy(position);
    ring.lookAt(0, -100, 0); // Face outward from planet
    this.scene.add(ring);
    
    // Animate ring expanding and fading
    const startTime = Date.now();
    const duration = 1500; // 1.5 seconds
    
    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = elapsed / duration;
      
      if (progress < 1) {
        ring.scale.set(1 + progress * 2, 1 + progress * 2, 1);
        ring.material.opacity = 0.8 * (1 - progress);
        requestAnimationFrame(animate);
      } else {
        this.scene.remove(ring);
        ring.geometry.dispose();
        ring.material.dispose();
      }
    };
    
    animate();
  }
  
  // === ARMY ASSIGNMENT SYSTEM (v5) ===
  
  showGeneralSelectionMenu(generals) {
    // Simple selection: cycle through with arrow keys
    if (!this.generalSelectionState) {
      this.generalSelectionState = {
        generals: generals,
        currentIndex: 0,
        mode: 'selecting_general'
      };
    }
    
    const general = generals[this.generalSelectionState.currentIndex];
    
    this.gameManager.showNotification(
      `Select General: ${general.militaryRank} ${general.baseName} [←→ cycle, Enter confirm, ESC cancel]`,
      'info'
    );
    
    // Add temporary keyboard handler for selection
    if (!this.generalSelectHandler) {
      this.generalSelectHandler = (e) => {
        if (!this.generalSelectionState) return;
        
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          
          if (this.generalSelectionState.mode === 'selecting_general') {
            this.generalSelectionState.currentIndex--;
            if (this.generalSelectionState.currentIndex < 0) {
              this.generalSelectionState.currentIndex = this.generalSelectionState.generals.length - 1;
            }
            const g = this.generalSelectionState.generals[this.generalSelectionState.currentIndex];
            this.gameManager.showNotification(
              `Select: ${g.militaryRank} ${g.baseName} [←→ cycle, Enter confirm]`,
              'info'
            );
          } else if (this.generalSelectionState.mode === 'selecting_target') {
            this.generalSelectionState.continentIndex--;
            if (this.generalSelectionState.continentIndex < 0) {
              this.generalSelectionState.continentIndex = this.generalSelectionState.continents.length - 1;
            }
            const c = this.generalSelectionState.continents[this.generalSelectionState.continentIndex];
            const targetName = c.originalName || c.name || 'Unknown';
            this.gameManager.showNotification(
              `Attack target: ${targetName} [←→ cycle, Enter attack]`,
              'info'
            );
          } else if (this.generalSelectionState.mode === 'selecting_continent') {
            this.generalSelectionState.continentIndex--;
            if (this.generalSelectionState.continentIndex < 0) {
              this.generalSelectionState.continentIndex = this.generalSelectionState.continents.length - 1;
            }
            const c = this.generalSelectionState.continents[this.generalSelectionState.continentIndex];
            const targetName = c.originalName || c.name || 'Unknown';
            this.gameManager.showNotification(
              `Assign to: ${targetName} [←→ cycle, Enter confirm]`,
              'info'
            );
          }
        }
        
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          
          if (this.generalSelectionState.mode === 'selecting_general') {
            this.generalSelectionState.currentIndex++;
            if (this.generalSelectionState.currentIndex >= this.generalSelectionState.generals.length) {
              this.generalSelectionState.currentIndex = 0;
            }
            const g = this.generalSelectionState.generals[this.generalSelectionState.currentIndex];
            this.gameManager.showNotification(
              `Select: ${g.militaryRank} ${g.baseName} [←→ cycle, Enter confirm]`,
              'info'
            );
          } else if (this.generalSelectionState.mode === 'selecting_target') {
            this.generalSelectionState.continentIndex++;
            if (this.generalSelectionState.continentIndex >= this.generalSelectionState.continents.length) {
              this.generalSelectionState.continentIndex = 0;
            }
            const c = this.generalSelectionState.continents[this.generalSelectionState.continentIndex];
            const targetName = c.originalName || c.name || 'Unknown';
            this.gameManager.showNotification(
              `Attack target: ${targetName} [←→ cycle, Enter attack]`,
              'info'
            );
          } else if (this.generalSelectionState.mode === 'selecting_continent') {
            this.generalSelectionState.continentIndex++;
            if (this.generalSelectionState.continentIndex >= this.generalSelectionState.continents.length) {
              this.generalSelectionState.continentIndex = 0;
            }
            const c = this.generalSelectionState.continents[this.generalSelectionState.continentIndex];
            const targetName = c.originalName || c.name || 'Unknown';
            this.gameManager.showNotification(
              `Assign to: ${targetName} [←→ cycle, Enter confirm]`,
              'info'
            );
          }
        }
        
        if (e.key === 'Enter') {
          e.preventDefault();
          
          if (this.generalSelectionState.mode === 'selecting_general') {
            const selected = this.generalSelectionState.generals[this.generalSelectionState.currentIndex];
            this.showContinentSelection(selected);
          } else if (this.generalSelectionState.mode === 'selecting_target') {
            // Execute attack on selected target
            const general = this.generalSelectionState.selectedGeneral;
            const army = this.generalSelectionState.selectedArmy;
            const target = this.generalSelectionState.continents[this.generalSelectionState.continentIndex];
            
            // Execute attack (same as automated attacks)
            army.continent = target;
            const targetName = target.originalName || target.name || 'Unknown';
            
            // Show attack with army details
            const armySize = army.soldiers ? Math.floor(army.soldiers/1000) : 100;
            this.gameManager.showNotification(
              `⚔️ ${general.displayName} attacks ${targetName} with ${armySize}K soldiers!`,
              'success'
            );
            
            // Deploy forces and start battle
            this.tacticalCombat.orderAttack(army, target);
            this.tacticalCombat.deployForces(target, army); // Pass army!
            
            this.cancelSelection(false);
          } else if (this.generalSelectionState.mode === 'selecting_continent') {
            // OLD CODE - should not reach here anymore
            const general = this.generalSelectionState.selectedGeneral;
            const continent = this.generalSelectionState.continents[this.generalSelectionState.continentIndex];
            
            const army = this.armySystem.assignGeneralToContinent(general, continent);
            if (army) {
              this.createArmyMarker(army);
              this.gameManager.showNotification(
                `✓ ${general.displayName} deployed to ${continent.originalName || continent.name}`,
                'success'
              );
            }
            
            this.cancelSelection(false);
          }
        }
        
        if (e.key === 'Escape') {
          e.preventDefault();
          this.cancelSelection();
        }
      };
      
      window.addEventListener('keydown', this.generalSelectHandler);
    }
  }
  
  showContinentSelection(general) {
    // Create mobile army immediately (like automated attacks do)
    const army = this.armySystem.createMobileArmy(general);
    
    if (!army) {
      this.gameManager.showNotification(
        `❌ Failed to create army for ${general.displayName}`,
        'danger'
      );
      this.cancelSelection(false);
      return;
    }
    
    general.assignedArmy = army;
    
    // Now show enemy territories to attack
    const enemyTargets = this.continents.filter(c => c.controlledBy === 'enemy');
    
    if (enemyTargets.length === 0) {
      this.gameManager.showNotification(
        `✓ ${general.displayName} ready, but no enemy territories to attack!`,
        'warning'
      );
      this.cancelSelection(false);
      return;
    }
    
    // Switch to target selection mode
    this.generalSelectionState.mode = 'selecting_target';
    this.generalSelectionState.selectedGeneral = general;
    this.generalSelectionState.selectedArmy = army;
    this.generalSelectionState.continents = enemyTargets;
    this.generalSelectionState.continentIndex = 0;
    
    const targetName = enemyTargets[0].originalName || enemyTargets[0].name || 'Unknown';
    this.gameManager.showNotification(
      `${general.displayName} ready! Select target: ${targetName} [←→ cycle, Enter attack, ESC cancel]`,
      'info'
    );
  }
  
  cancelSelection(showMessage = true) {
    if (this.generalSelectHandler) {
      window.removeEventListener('keydown', this.generalSelectHandler);
      this.generalSelectHandler = null;
    }
    this.generalSelectionState = null;
    if (showMessage) {
      this.gameManager.showNotification('Selection cancelled', 'info');
    }
  }
  
  createArmyMarker(army) {
    // Blue dot for Fortunato armies
    const geometry = new THREE.SphereGeometry(0.4, 16, 16);
    const material = new THREE.MeshBasicMaterial({
      color: 0x0044ff,
      emissive: 0x0044ff,
      emissiveIntensity: 1.0,
      transparent: true,
      opacity: 0.9
    });
    const marker = new THREE.Mesh(geometry, material);
    
    // Position on continent surface
    if (army.continent && army.continent.mesh) {
      const continent = army.continent;
      const pos = continent.mesh.position.clone();
      
      // Offset slightly above surface
      const normal = pos.clone().normalize();
      pos.add(normal.multiplyScalar(0.6));
      
      marker.position.copy(pos);
    }
    
    // Pulsing glow effect
    marker.userData.pulseTime = 0;
    
    this.scene.add(marker);
    army.marker = marker;
    
    return marker;
  }
  
  updateArmyMarkers(deltaTime) {
    // Pulse army markers
    this.armySystem.getAllArmies().forEach(army => {
      if (army.marker) {
        army.marker.userData.pulseTime += deltaTime;
        const pulse = 0.8 + Math.sin(army.marker.userData.pulseTime * 3) * 0.2;
        army.marker.scale.set(pulse, pulse, pulse);
      }
    });
  }
  
  updateMontressorArmies(deltaTime) {
    if (!this.montressorArmies) return;
    
    const now = Date.now();
    
    this.montressorArmies.forEach(army => {
      // Pulse marker
      if (army.marker) {
        army.marker.userData.pulseTime += deltaTime;
        const pulse = 1 + Math.sin(army.marker.userData.pulseTime * 3) * 0.15;
        army.marker.scale.setScalar(pulse);
      }
      
      // Attack attempt every 60-90 seconds
      const attackInterval = 60000 + Math.random() * 30000;
      if (now - army.lastAction > attackInterval) {
        army.lastAction = now;
        this.montressorAttackAttempt(army);
      }
      
      // Move army between continents occasionally
      if (army.status === 'patrolling' && Math.random() < 0.01 * deltaTime) {
        this.moveEnemyArmy(army);
      }
    });
  }
  
  updateLabelVisibility() {
    // Control label visibility based on camera distance
    if (!this.phase2Camera) return;
    
    const cameraDistance = this.mouseControls.cameraDistance || 100;
    
    // Zoomed out (distance > 100): Show only continent labels
    // Mid zoom (70-100): Show both
    // Zoomed in (< 70): Show only region/nation labels
    
    this.continents.forEach(continent => {
      // Continent-level label (visible when far)
      if (continent.continentLabel) {
        continent.continentLabel.visible = cameraDistance > 80;
      }
      
      // Region/nation labels (visible when close)
      if (continent.nations) {
        continent.nations.forEach(nation => {
          if (nation.labels) {
            nation.labels.forEach(label => {
              label.visible = cameraDistance < 100;
            });
          }
        });
      }
    });
  }
  
  montressorAttackAttempt(army) {
    // Find adjacent Fortunato-controlled continents
    const adjacent = this.getAdjacentContinents(army.continent);
    const fortunatoTargets = adjacent.filter(c => c.controlledBy === 'fortunato');
    
    if (fortunatoTargets.length === 0) return;
    
    const target = fortunatoTargets[Math.floor(Math.random() * fortunatoTargets.length)];
    
    // Show notification
    this.gameManager.showNotification(
      `⚠️ ${army.name} attacks ${target.name}! Defending automatically...`,
      'danger'
    );
    
    // Auto-defend: find available general
    const availableGenerals = this.armySystem.getAvailableGenerals();
    if (availableGenerals.length > 0) {
      const defender = availableGenerals[0];
      const defenderArmy = this.armySystem.createMobileArmy(defender);
      if (defenderArmy) {
        defenderArmy.continent = target;
        this.gameManager.showNotification(
          `✓ ${defender.displayName} deploys to defend ${target.name}!`,
          'success'
        );
        
        // Execute defense
        this.tacticalCombat.orderAttack(defenderArmy, target);
        this.tacticalCombat.deployForces(target, defenderArmy); // Pass army!
      }
    } else {
      // No defenders available - territory vulnerable!
      this.gameManager.showNotification(
        `⚠️ No generals available to defend ${target.name}!`,
        'warning'
      );
    }
  }
  
  moveEnemyArmy(army) {
    // Move to random adjacent enemy continent
    const adjacent = this.getAdjacentContinents(army.continent);
    const enemyAdjacent = adjacent.filter(c => c.controlledBy === 'enemy');
    
    if (enemyAdjacent.length > 0) {
      const newContinent = enemyAdjacent[Math.floor(Math.random() * enemyAdjacent.length)];
      army.continent = newContinent;
      
      // Move marker
      if (army.marker && newContinent.mesh) {
        const pos = newContinent.mesh.position.clone();
        const normal = pos.clone().normalize();
        pos.add(normal.multiplyScalar(0.8));
        army.marker.position.copy(pos);
      }
    }
  }
  
  // === ATTACK SYSTEM (v6) ===
  
  showAttackMenu() {
    // Get armies that can attack
    const armies = this.armySystem.getAllArmies();
    
    if (armies.length === 0) {
      this.gameManager.showNotification('No armies deployed yet!', 'danger');
      return;
    }
    
    // Simple: select first army, then select target
    this.attackState = {
      mode: 'selecting_army',
      armies: armies,
      currentIndex: 0
    };
    
    const army = armies[0];
    const generalName = army.general.displayName || army.general.baseName || army.general.name;
    const location = army.continent ? army.continent.name : 'Mobile';
    this.gameManager.showNotification(
      `Select Army: ${generalName} at ${location} [←→ cycle, Enter confirm, ESC cancel]`,
      'info'
    );
    
    if (!this.attackKeyHandler) {
      this.attackKeyHandler = (e) => {
        if (!this.attackState) return;
        
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          if (this.attackState.mode === 'selecting_army') {
            this.attackState.currentIndex--;
            if (this.attackState.currentIndex < 0) {
              this.attackState.currentIndex = this.attackState.armies.length - 1;
            }
            const a = this.attackState.armies[this.attackState.currentIndex];
            const gName = a.general.displayName || a.general.baseName || a.general.name;
            const loc = a.continent ? a.continent.name : 'Mobile';
            this.gameManager.showNotification(
              `Select Army: ${gName} at ${loc} [←→ cycle, Enter confirm]`,
              'info'
            );
          } else if (this.attackState.mode === 'selecting_target') {
            this.attackState.targetIndex--;
            if (this.attackState.targetIndex < 0) {
              this.attackState.targetIndex = this.attackState.targets.length - 1;
            }
            const t = this.attackState.targets[this.attackState.targetIndex];
            const targetName = t.originalName || t.name || 'Unknown Territory';
            this.gameManager.showNotification(
              `Attack: ${targetName} [←→ cycle, Enter confirm]`,
              'info'
            );
          }
        }
        
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          if (this.attackState.mode === 'selecting_army') {
            this.attackState.currentIndex++;
            if (this.attackState.currentIndex >= this.attackState.armies.length) {
              this.attackState.currentIndex = 0;
            }
            const a = this.attackState.armies[this.attackState.currentIndex];
            const gName = a.general.displayName || a.general.baseName || a.general.name;
            const loc = a.continent ? a.continent.name : 'Mobile';
            this.gameManager.showNotification(
              `Select Army: ${gName} at ${loc} [←→ cycle, Enter confirm]`,
              'info'
            );
          } else if (this.attackState.mode === 'selecting_target') {
            this.attackState.targetIndex++;
            if (this.attackState.targetIndex >= this.attackState.targets.length) {
              this.attackState.targetIndex = 0;
            }
            const t = this.attackState.targets[this.attackState.targetIndex];
            const targetName = t.originalName || t.name || 'Unknown Territory';
            this.gameManager.showNotification(
              `Attack: ${targetName} [←→ cycle, Enter confirm]`,
              'info'
            );
          }
        }
        
        if (e.key === 'Enter') {
          e.preventDefault();
          if (this.attackState.mode === 'selecting_army') {
            const army = this.attackState.armies[this.attackState.currentIndex];
            this.showAttackTargets(army);
          } else if (this.attackState.mode === 'selecting_target') {
            const army = this.attackState.selectedArmy;
            const target = this.attackState.targets[this.attackState.targetIndex];
            this.executeAttack(army, target);
            // Clear state but don't show "cancelled" message
            if (this.attackKeyHandler) {
              window.removeEventListener('keydown', this.attackKeyHandler);
              this.attackKeyHandler = null;
            }
            this.attackState = null;
          }
        }
        
        if (e.key === 'Escape') {
          e.preventDefault();
          this.cancelAttack();
        }
      };
      
      window.addEventListener('keydown', this.attackKeyHandler);
    }
  }
  
  showAttackTargets(army) {
    // Find adjacent enemy continents
    const adjacent = this.getAdjacentContinents(army.continent);
    const targets = adjacent.filter(c => c.controlledBy === 'enemy');
    
    if (targets.length === 0) {
      this.gameManager.showNotification('No adjacent enemy territories!', 'danger');
      this.cancelAttack();
      return;
    }
    
    this.attackState.mode = 'selecting_target';
    this.attackState.selectedArmy = army;
    this.attackState.targets = targets;
    this.attackState.targetIndex = 0;
    
    const targetName = targets[0].originalName || targets[0].name || 'Unknown Territory';
    this.gameManager.showNotification(
      `Attack: ${targetName} [←→ cycle, Enter confirm, ESC cancel]`,
      'info'
    );
  }
  
  getAdjacentContinents(continent) {
    // Simple adjacency: close geographic proximity
    const adjacent = [];
    const pos1 = continent.mesh ? continent.mesh.position : new THREE.Vector3(0, -100, 0);
    
    this.continents.forEach(other => {
      if (other === continent) return;
      const pos2 = other.mesh ? other.mesh.position : new THREE.Vector3(0, -100, 0);
      const distance = pos1.distanceTo(pos2);
      
      // Adjacent if within ~20 units
      if (distance < 20) {
        adjacent.push(other);
      }
    });
    
    return adjacent;
  }
  
  executeAttack(army, targetContinent) {
    // Guard against duplicate attacks
    if (army.status === 'attacking' && army.destination === targetContinent) {
      return; // Already attacking this target
    }
    
    const generalName = army.general.displayName || army.general.name;
    const continentName = targetContinent.originalName || targetContinent.name || 'Unknown Territory';
    this.gameManager.showNotification(
      `⚔️ ${generalName} attacks ${continentName}!`,
      'success'
    );
    
    // Use tactical combat system
    this.tacticalCombat.orderAttack(army, targetContinent);
    
    // Deploy forces to continent
    this.tacticalCombat.deployForces(targetContinent, army); // Pass army!
    if (army.continent) {
      this.tacticalCombat.deployForces(army.continent);
    }
  }
  
  cancelAttack() {
    if (this.attackKeyHandler) {
      window.removeEventListener('keydown', this.attackKeyHandler);
      this.attackKeyHandler = null;
    }
    this.attackState = null;
  }
  
  showUnorthodoxDeployment(generals) {
    // Simple: pick first available general
    const general = generals[0];
    const generalName = general.displayName || general.name;
    
    // Find enemy continents, sort by strength
    const enemies = this.continents.filter(c => c.controlledBy === 'enemy');
    if (enemies.length === 0) {
      this.gameManager.showNotification('No enemy territories!', 'danger');
      return;
    }
    
    enemies.sort((a, b) => a.enemyStrength - b.enemyStrength);
    
    // Miscalculation chance based on talent rank
    const miscalcChance = Math.max(0.02, 0.30 - (general.talentRank - 1) * 0.031);
    
    let target;
    if (Math.random() < miscalcChance) {
      // MISCALCULATION - pick stronger target
      const badTargets = enemies.slice(Math.floor(enemies.length / 2));
      target = badTargets[Math.floor(Math.random() * badTargets.length)];
      const targetName = target.originalName || target.name || 'Unknown';
      this.gameManager.showNotification(
        `⚠️ ${generalName} MISCALCULATED! Deploying to ${targetName} (Strength: ${Math.floor(target.enemyStrength/1000)}K)`,
        'warning'
      );
    } else {
      // Correct - target weakest
      target = enemies[0];
      const targetName = target.originalName || target.name || 'Unknown';
      const strength = Math.floor(target.enemyStrength/1000);
      
      // If displayed strength is 0K (< 1000), auto-capture
      if (target.enemyStrength < 1000) {
        this.gameManager.showNotification(
          `✓ ${generalName} captures undefended ${targetName}! +10000 pts`,
          'success'
        );
        
        // Capture all regions immediately
        if (target.nations) {
          target.nations.forEach(region => {
            region.controlledBy = 'fortunato';
            region.garrison = 30000;
          });
        }
        
        target.controlledBy = 'fortunato';
        this.updateContinentControl(target);
        this.gameManager.addScore(10000);
        return;
      }
      
      this.gameManager.showNotification(
        `✓ ${generalName} deploying to weakest: ${targetName} (Strength: ${strength}K)`,
        'success'
      );
    }
    
    // Create mobile army and attack
    const army = this.armySystem.createMobileArmy(general);
    if (army) {
      army.continent = target;
      
      // Show army size
      this.gameManager.showNotification(
        `⚔️ ${generalName} attacks with ${Math.floor(army.soldiers/1000)}K soldiers!`,
        'info'
      );
      
      // Deploy forces and start battle immediately
      this.tacticalCombat.orderAttack(army, target);
      this.tacticalCombat.deployForces(target, army); // Pass army!
    }
  }
  
  // === CREATURE ARRIVAL SYSTEM ===
  
  scheduleNextCreatureArrival() {
    if (!this.isActive || this.creatureArrivalQueue.length === 0) return;
    
    // Creatures arrive every 30-60 seconds
    const delay = 30000 + Math.random() * 30000;
    
    setTimeout(() => {
      if (this.isActive && this.creatureArrivalQueue.length > 0) {
        this.surfaceCreature();
        this.scheduleNextCreatureArrival();
      }
    }, delay);
  }
  
  surfaceCreature() {
    if (this.creatureArrivalQueue.length === 0) return;
    
    const creature = this.creatureArrivalQueue.shift();
    
    // Random location on globe
    const lat = (Math.random() - 0.5) * Math.PI;
    const lon = Math.random() * Math.PI * 2;
    const radius = 41; // Just above planet surface
    
    creature.surfacePosition = {
      x: radius * Math.cos(lat) * Math.cos(lon),
      y: radius * Math.sin(lat),
      z: radius * Math.cos(lat) * Math.sin(lon)
    };
    
    // 70% chance to attack Montressor, 30% join Fortunato
    if (Math.random() < 0.7) {
      // Attack nearby enemy territory
      this.creatureAttacksMontressor(creature);
    } else {
      // Join Fortunato forces
      this.creatureJoinsForces(creature);
    }
    
    this.surfacedCreatures.push(creature);
  }
  
  creatureAttacksMontressor(creature) {
    // Find nearest enemy continent
    let nearest = null;
    let minDist = Infinity;
    
    this.continents.forEach(continent => {
      if (continent.controlledBy === 'enemy' && continent.mesh) {
        const dist = Math.sqrt(
          Math.pow(creature.surfacePosition.x - continent.mesh.position.x, 2) +
          Math.pow(creature.surfacePosition.y - continent.mesh.position.y, 2) +
          Math.pow(creature.surfacePosition.z - continent.mesh.position.z, 2)
        );
        if (dist < minDist) {
          minDist = dist;
          nearest = continent;
        }
      }
    });
    
    if (nearest) {
      const damage = 5 + Math.random() * 15; // 5-20K casualties
      nearest.enemyStrength = Math.max(0, nearest.enemyStrength - damage);
      
      this.gameManager.showNotification(
        `🐉 ${creature.name} surfaces and attacks ${nearest.originalName}! -${Math.floor(damage)}K enemy`,
        'psionic'
      );
    }
  }
  
  creatureJoinsForces(creature) {
    // Add to Fortunato forces after delay
    const joinDelay = 5000 + Math.random() * 10000; // 5-15 seconds
    
    this.gameManager.showNotification(
      `🐉 ${creature.name} surfaces and approaches friendly forces...`,
      'success'
    );
    
    setTimeout(() => {
      if (this.isActive) {
        // Add creature strength to Fortunato
        const bonus = 2 + Math.random() * 3; // 2-5K equivalent
        this.fortunatoSoldiers += bonus;
        
        this.gameManager.showNotification(
          `✓ ${creature.name} joins House Fortunato! +${Math.floor(bonus)}K strength`,
          'success'
        );
      }
    }, joinDelay);
  }
}

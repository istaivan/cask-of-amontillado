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

    // Strategy & Deferred Systems State (v5.20 overhaul)
    this.headquarters = null;
    this.hqMarker = null;
    this.beaconGroup = null;
    this.effectsLayer = null;
    this.retreatArcs = [];
    this.marmadukeTriggered = false;
    this.marmadukeActive = false;
    this.marmadukeGeneral = null;
    this.marmadukeDirigible = null;
    this.marmadukeOrbitAngle = 0;
    this.garrisonSelectionState = null;
    this.garrisonKeyHandler = null;
    this.victoryTriggered = false;
    this.lastForceDotsRebuild = 0;
    this.lastFortunatoAIUpdate = 0;
    this.lastGarrisonUpdate = 0;

    // Explicit Earth-geography Continent Adjacency Graph (replaces broken distance < 20 check)
    this.CONTINENT_ADJACENCY = {
      NorthAmerica: ['SouthAmerica', 'Europe', 'Asia'],
      SouthAmerica: ['NorthAmerica', 'Africa', 'Antarctica'],
      Europe: ['NorthAmerica', 'Africa', 'Asia'],
      Africa: ['SouthAmerica', 'Europe', 'Asia', 'Antarctica'],
      Asia: ['Europe', 'Africa', 'NorthAmerica', 'Australia'],
      Australia: ['Asia', 'Antarctica'],
      Antarctica: ['SouthAmerica', 'Africa', 'Australia']
    };
  }

  // Start Phase 2 after rescue (re-entry guarded so a completed run can NEVER spawn a corrupt extra round!)
  startPhase2(rescuedHelpers, psychicCreatures, mathStats, fortunatoStrength = 0, montressorStrength = 500) {
    if (this.isActive || this.victoryTriggered) {
      console.warn('startPhase2 ignored: already active or victory already triggered');
      return;
    }
    if (this.gameManager && this.gameManager._phase2TransitionTimer) {
      clearTimeout(this.gameManager._phase2TransitionTimer);
      this.gameManager._phase2TransitionTimer = null;
    }
    console.log('🌍 PHASE 2: PLANETARY CONQUEST INITIATED!');
    console.log(`House forces from Phase 1 - Fortunato: ${fortunatoStrength}, Montressor: ${montressorStrength}`);
    
    this.isActive = true;
    this.victoryTriggered = false;
    this.phase2StartTime = Date.now(); // Track when Phase 2 started

    // Ensure any lingering Phase 1 modal or HUD panel is closed before Phase 2 renders
    if (this.gameManager && typeof this.gameManager.closeQuestion === 'function') {
      this.gameManager.closeQuestion();
    }
    const infoPanel = document.getElementById('info-panel');
    const psionicPanel = document.getElementById('psionic-panel');
    if (infoPanel) infoPanel.style.display = 'none';
    if (psionicPanel) psionicPanel.style.display = 'none';
    
    // === RANDOMIZED AI STRATEGY (Different each game!) ===
    this.aiStrategy = this.selectRandomStrategy();
    console.log(`🎯 AI Strategy: ${this.aiStrategy.name}`);
    
    // === FORCE QUALITY: Fortunato elite, Montressor numerous ===
    this.fortunatoQualityMultiplier = 3.0;
    this.montressorQualityMultiplier = 0.5;
    
    // Music handling: unlock M key and transition cleanly to Phase 2 music
    if (window.musicManager) {
      window.musicManager.disableSkip = false;
      window.musicManager.setPhase('phase2');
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
    
    // Create planet (with continents, Voronoi maps, Montressor armies, beacon & effects layers)
    this.createPlanet();
    
    // Generate exit point & initial strategic HQ beachhead on nearest continent
    this.generateExitPoint();
    this.initializeHeadquartersAndBeachhead();

    // Sync initial general coordinates to headquarters beachhead
    if (this.generals && this.exitPoint) {
      this.generals.forEach((g, idx) => {
        if (g.position) {
          g.position.lat = this.exitPoint.lat + Math.cos(idx * 1.4) * 0.08;
          g.position.lon = this.exitPoint.lon + Math.sin(idx * 1.4) * 0.08;
          g.position.altitude = 0;
        }
      });
    }
    
    // Position forces directly onto planet local space (parented to this.planet!)
    this.deployForcesOnPlanet();
    
    // Initialize tactical AI - assign roles and strategies (varies each game!)
    this.initializeTacticalAI();
    
    // Position subterranean creatures cleanly on planet surface for emergence
    this.fixCreaturePositioning();
    
    // Start creature emergence sequence
    this.startCreatureEmergence();
    
    // Setup Phase 2 camera
    this.setupPhase2Camera();
    
    // Create Phase 2 minimap & dedicated Right-Side Tactical Command / Dialogue Box
    this.createPhase2Minimap();
    this.createRightPaneCommandBox();

    // Reposition toast feed cleanly to the left of the right sidebar & above #music-panel
    const notifEl = document.getElementById('notifications');
    if (notifEl) {
      notifEl.style.top = 'auto';
      notifEl.style.bottom = '112px';
      notifEl.style.right = '312px';
      notifEl.style.width = '310px';
    }
    
    // Setup dual mouse drag + wheel + keyboard controls
    this.setupMouseControls();
    
    // Setup wine system
    this.setupWineSystem();

    // Wire Phase 2 victory button cleanly to THIS instance's Victory -> Initials -> Title flow!
    const p2HsBtn = document.getElementById('phase2-highscores-btn');
    if (p2HsBtn) {
      p2HsBtn.onclick = () => this.proceedAfterVictory();
    }

    // Seed initial visual beacons & force indicators immediately
    this.updateVisualBeacons(0);
    this.updateForceDots(true);
    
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
      name: helper.displayName || helper.name,
      displayName: helper.displayName || helper.name,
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
      name: helper.displayName || helper.name,
      displayName: helper.displayName || helper.name,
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

    // Visual position beacons group (generals, Fortunato, orbital satellites, HQ, Marmaduke)
    this.beaconGroup = new THREE.Group();
    this.planet.add(this.beaconGroup);

    // Combat visual effects layer (projectiles, explosions, capture rings, orbit retreat arcs)
    this.effectsLayer = new THREE.Group();
    this.planet.add(this.effectsLayer);

    // Ensure TacticalCombatSystem layer attaches to this.planet
    if (this.tacticalCombat) {
      this.tacticalCombat.layer = null;
      this.tacticalCombat.ensureLayer();
    }
    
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
      `🏆 ${controllerName} gains control of ${continent.originalName || continent.name}! (${control.fortunatoRegions}/${control.total} regions)`,
      newController === 'fortunato' ? 'success' : 'danger'
    );

    // Update continent border & visual tint
    this.updateContinentVisual(continent, control);
    if (continent.mesh && continent.mesh.children[0] && continent.mesh.children[0].material) {
      continent.mesh.children[0].material.color.setHex(newController === 'fortunato' ? 0x00ff00 : 0xff4444);
    }

    if (newController === 'fortunato') {
      continent.capturedAt = continent.capturedAt || Date.now();
      continent.localGarrison = Math.max(continent.localGarrison || 0, 25);
      this.gameManager.addScore(CONFIG.CONTINENT_CAPTURED_POINTS);
      this.createCaptureEffect(continent);
      window.sfxManager?.victory?.();
      this.maybeRelocateHeadquarters();
    } else {
      this.createLossEffect(continent);
    }

    // Recompute unified victoryProgress
    const fortunatoContinents = this.continents.filter(c => c.controlledBy === 'fortunato').length;
    this.victoryProgress = (fortunatoContinents / Math.max(1, this.continents.length)) * 100;

    // Trigger Marmaduke Hammerhead Balloon Hoax event at 50%+ liberation
    this.checkMarmadukeTrigger();

    // Unified victory check: all 7 continents liberated!
    if (fortunatoContinents >= this.continents.length) {
      this.achieveVictory('conquest');
    }
  }
  
  onPlanetLiberated() {
    this.achieveVictory('conquest');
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
      marmadukeStrength: 0,
      localGarrison: 0,
      capturedAt: null,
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
    // Draw subtle radial region divider strictly inside the continent's flat XY surface
    // (continent.mesh is extruded in local XY and oriented via lookAt(0,0,0), so Z is radial!)
    const r = Math.min((continent.size || 8) * 0.44, 4.4);
    const points = [
      new THREE.Vector3(0, 0, -0.18),
      new THREE.Vector3(Math.cos(endAngle) * r, Math.sin(endAngle) * r, -0.18)
    ];

    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.LineBasicMaterial({
      color: 0xffee88,
      transparent: true,
      opacity: 0.28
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

  orientOnPlanetSurface(mesh, localPos) {
    if (!mesh || !localPos) return;
    mesh.position.copy(localPos);
    const up = localPos.clone().normalize();
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up);
  }

  generateExitPoint() {
    // Pick a dramatic starting beachhead near one of the continents (or randomized polar shaft)
    const startContinent = this.continents && this.continents.length > 0
      ? this.continents[Math.floor(Math.random() * this.continents.length)]
      : null;
    const lat = startContinent ? startContinent.position.lat : (Math.random() - 0.5) * Math.PI * 0.7;
    const lon = startContinent ? startContinent.position.lon : (Math.random() * Math.PI * 2 - Math.PI);

    this.exitPoint = {
      lat: lat,
      lon: lon,
      continent: startContinent,
      position: this.sphericalToCartesian(40.4, lat, lon)
    };

    // Subterranean Emergence Shaft / HQ Beacon (parented to planet in local coordinates!)
    const hqGroup = new THREE.Group();
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.6, 1.1, 2.2, 10),
      new THREE.MeshStandardMaterial({ color: 0x00ff66, emissive: 0x00ff66, emissiveIntensity: 0.9 })
    );
    shaft.position.y = 1.0;
    hqGroup.add(shaft);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.6, 0.12, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0x00ffff, transparent: true, opacity: 0.85 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.25;
    hqGroup.add(ring);
    this.orientOnPlanetSurface(hqGroup, this.exitPoint.position);
    this.planet.add(hqGroup);
    this.hqMarker = hqGroup;
    this.hqRing = ring;

    console.log(`Exit/HQ shaft at ${startContinent?.originalName || 'surface'}: lat=${(lat * 180 / Math.PI).toFixed(1)}°, lon=${(lon * 180 / Math.PI).toFixed(1)}°`);
  }

  initializeHeadquartersAndBeachhead() {
    if (!this.continents || this.continents.length === 0) return;
    const hq = this.exitPoint?.continent || this.continents[0];
    this.headquarters = hq;

    // Liberate starting HQ continent as House Fortunato's initial beachhead
    hq.controlledBy = 'fortunato';
    hq.enemyStrength = 0;
    hq.controlProgress = 100;
    hq.capturedAt = Date.now();
    hq.localGarrison = 35;
    if (hq.nations) {
      hq.nations.forEach(n => {
        n.controlledBy = 'fortunato';
        n.garrison = 35000;
      });
    }
    this.updateContinentVisual(hq, this.getContinentControl(hq));
    this.updateRegionVisual(null, hq);
    if (hq.mesh && hq.mesh.children[0] && hq.mesh.children[0].material) {
      hq.mesh.children[0].material.color.setHex(0x00ff00);
    }

    // Seed initial wine reserve so player can test W / R immediately
    this.wineProduction = Math.max(this.wineProduction || 0, 15);
    this.victoryProgress = (1 / this.continents.length) * 100;

    // Immediately open an active tactical vanguard front on an adjacent enemy continent
    // so live battles are visible on the globe right away!
    const neighbors = this.getAdjacentContinents(hq).filter(c => c.controlledBy === 'enemy');
    const firstFront = neighbors[0] || this.continents.find(c => c !== hq);
    if (firstFront && this.armySystem && this.tacticalCombat) {
      const avail = this.armySystem.getAvailableGenerals().filter(g => !g.isFortunato);
      const vanguardGen = avail[0];
      if (vanguardGen) {
        const vanguardArmy = this.armySystem.createMobileArmy(vanguardGen, hq);
        this.tacticalCombat.orderAttack(vanguardArmy, firstFront);
      }
    }

    this.gameManager.showNotification(
      `🏰 HQ Beachhead established on ${hq.originalName}! Vanguard advancing on ${firstFront?.originalName || 'adjacent front'}.`,
      'success'
    );
  }

  maybeRelocateHeadquarters() {
    const held = this.continents.filter(c => c.controlledBy === 'fortunato');
    if (held.length < 2) return;
    // Choose held continent with most adjacent enemy frontiers as forward HQ
    let best = this.headquarters;
    let bestFronts = -1;
    for (const c of held) {
      const fronts = this.getAdjacentContinents(c).filter(a => a.controlledBy !== 'fortunato').length;
      if (fronts > bestFronts) {
        bestFronts = fronts;
        best = c;
      }
    }
    if (best && best !== this.headquarters) {
      this.headquarters = best;
      if (this.hqMarker && best.position) {
        const pos = this.sphericalToCartesian(40.4, best.position.lat, best.position.lon);
        this.orientOnPlanetSurface(this.hqMarker, pos);
      }
      this.gameManager.showNotification(
        `🏰 Strategic HQ relocated forward to ${best.originalName}!`,
        'info'
      );
    }
  }

  sphericalToCartesian(radius, lat, lon) {
    return new THREE.Vector3(
      radius * Math.cos(lat) * Math.cos(lon),
      radius * Math.sin(lat),
      radius * Math.cos(lat) * Math.sin(lon)
    );
  }

  deployForcesOnPlanet() {
    // Parent ALL surface war machines directly to this.planet so they rotate cleanly with the globe!
    const radius = 40.55;
    const spreadRad = 0.08;
    const baseLat = this.exitPoint?.lat ?? 0;
    const baseLon = this.exitPoint?.lon ?? 0;

    const placeUnit = (unit, i, total, angleOffset, scaleFactor) => {
      if (!unit.mesh) return;
      if (unit.mesh.parent !== this.planet) {
        if (unit.mesh.parent) unit.mesh.parent.remove(unit.mesh);
        this.planet.add(unit.mesh);
      }
      unit.mesh.scale.setScalar(scaleFactor);
      const angle = (i / Math.max(1, total)) * Math.PI * 2 + angleOffset;
      const dist = 0.03 + Math.random() * spreadRad;
      const offsetLat = Math.max(-1.45, Math.min(1.45, baseLat + Math.sin(angle) * dist));
      const offsetLon = baseLon + Math.cos(angle) * dist;
      const position = this.sphericalToCartesian(radius, offsetLat, offsetLon);
      this.orientOnPlanetSurface(unit.mesh, position);
      unit.surfacePosition = { lat: offsetLat, lon: offsetLon, radius };
    };

    this.playerMechas.forEach((m, i) => placeUnit(m, i, this.playerMechas.length, 0, 0.38));
    this.playerTanks.forEach((t, i) => placeUnit(t, i, this.playerTanks.length, Math.PI, 0.35));
    this.battleCreatures.forEach((c, i) => placeUnit(c, i, this.battleCreatures.length, Math.PI / 2, 0.38));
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
    // Create tactical minimap in same position as Phase 1 minimap (sized to stay cleanly above #music-panel at 720p+)
    const minimapContainer = document.getElementById('minimap');
    if (!minimapContainer) return;

    minimapContainer.style.maxHeight = 'calc(100vh - 114px)';
    minimapContainer.style.overflowY = 'auto';
    minimapContainer.style.width = '280px';
    minimapContainer.innerHTML = '<div class="minimap-header" style="padding: 4px 8px; font-size: 11px;">TACTICAL MAP</div>';

    // Create canvas for 2D tactical view (compact 280x168 so General Staff fits cleanly above music HUD)
    const canvas = document.createElement('canvas');
    canvas.width = 280;
    canvas.height = 168;
    canvas.style.display = 'block';
    minimapContainer.appendChild(canvas);

    const ctx = canvas.getContext('2d');

    // Create wine scales balance diagram
    const scalesDiv = document.createElement('div');
    scalesDiv.style.cssText = 'background: rgba(0,0,0,0.85); border-top: 2px solid #00ffff; padding: 4px 8px;';
    scalesDiv.innerHTML = '<div style="color: #00ffff; font-size: 10px; text-align: center; margin-bottom: 2px;">BALANCE OF POWER</div>';

    const scalesCanvas = document.createElement('canvas');
    scalesCanvas.width = 280;
    scalesCanvas.height = 120;
    scalesCanvas.style.cssText = 'display: block; margin: 0 auto; width: 224px; height: 96px;';
    scalesDiv.appendChild(scalesCanvas);
    minimapContainer.appendChild(scalesDiv);

    // Create Dune-style force histogram
    const histogramDiv = document.createElement('div');
    histogramDiv.style.cssText = 'background: rgba(0,0,0,0.85); border-top: 2px solid #00ffff; padding: 4px 8px;';
    histogramDiv.innerHTML = `
      <div style="display: flex; justify-content: space-between; margin-bottom: 3px;">
        <div style="color: #00ff00; font-size: 10px; font-weight: bold;">HOUSE FORTUNATO</div>
        <div style="color: #ff0000; font-size: 10px; font-weight: bold;">HOUSE MONTRESSOR</div>
      </div>
    `;

    const histogramCanvas = document.createElement('canvas');
    histogramCanvas.width = 280;
    histogramCanvas.height = 100;
    histogramCanvas.style.cssText = 'display: block; margin: 0 auto; width: 230px; height: 80px;';
    histogramDiv.appendChild(histogramCanvas);
    minimapContainer.appendChild(histogramDiv);

    // Create Generals Staff Panel (cleanly above #music-panel)
    const generalsDiv = document.createElement('div');
    generalsDiv.id = 'generals-staff-panel';
    generalsDiv.style.cssText = `
      background: rgba(0,0,0,0.92);
      border-top: 2px solid #00ff00;
      padding: 6px 8px;
      max-height: 120px;
      overflow-y: auto;
      font-family: 'Orbitron', monospace;
    `;
    generalsDiv.innerHTML = `
      <div style="color: #00ff00; font-size: 11px; font-weight: bold; margin-bottom: 4px; text-align: center;">
        ⚔️ GENERAL STAFF ⚔️
      </div>
      <div id="generals-list" style="font-size: 9px; line-height: 1.35;"></div>
    `;
    minimapContainer.appendChild(generalsDiv);

    this.minimap = {
      canvas: canvas,
      ctx: ctx,
      container: minimapContainer,
      centerX: 140,
      centerY: 84,
      planetRadius: 68,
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

    const { ctx, canvas, centerX, centerY, planetRadius } = this.minimap;

    // Get current planet rotation
    const rotX = this.mouseControls.planetRotationX;
    const rotY = this.mouseControls.planetRotationY;

    // Clear
    ctx.fillStyle = '#080c14';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw planet globe fill + subtle lat/lon wireframe
    ctx.fillStyle = '#183668';
    ctx.beginPath();
    ctx.arc(centerX, centerY, planetRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#4488ff';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(100, 180, 255, 0.18)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(centerX - planetRadius, centerY);
    ctx.lineTo(centerX + planetRadius, centerY);
    ctx.moveTo(centerX, centerY - planetRadius);
    ctx.lineTo(centerX, centerY + planetRadius);
    ctx.stroke();

    // Draw continents (back hemisphere muted first, then front hemisphere crisp & labeled!)
    const projected = this.continents.map(continent => ({
      continent,
      pos: this.rotateSphericalCoordinates(continent.position.lat, continent.position.lon, rotX, rotY)
    }));
    projected.sort((a, b) => a.pos.z - b.pos.z);

    const shortCode = (name) => {
      const n = String(name || '');
      if (/North America/i.test(n)) return 'NA';
      if (/South America/i.test(n)) return 'SA';
      if (/Europe/i.test(n)) return 'EU';
      if (/Africa/i.test(n)) return 'AF';
      if (/Asia/i.test(n)) return 'AS';
      if (/Australia/i.test(n)) return 'AU';
      if (/Antarctica/i.test(n)) return 'AN';
      return n.slice(0, 2).toUpperCase();
    };

    projected.forEach(({ continent, pos }) => {
      const x = centerX + pos.x * (planetRadius - 6);
      const y = centerY - pos.y * (planetRadius - 6);
      const front = pos.z > 0;

      let fill = '#ffff00';
      if (continent.controlledBy === 'fortunato') fill = '#00ff55';
      else if (continent.controlledBy === 'enemy') fill = (continent.marmadukeStrength > 0) ? '#3399ff' : '#ff3333';

      ctx.save();
      ctx.globalAlpha = front ? 1.0 : 0.30;
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(x, y, front ? 7 : 5, 0, Math.PI * 2);
      ctx.fill();

      if (front) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 8px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(shortCode(continent.originalName || continent.name), x, y - 9);
      }

      // Control progress indicator
      if (front && continent.controlProgress > 0 && continent.controlProgress < 100) {
        ctx.strokeStyle = '#ffff00';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, 9, 0, (continent.controlProgress / 100) * Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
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
    
    // Draw compact bottom legend inside canvas bounds
    const ly1 = canvas.height - 15;
    const ly2 = canvas.height - 4;
    ctx.font = '9px monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#00ff55';
    ctx.fillText('● Ally', 6, ly1);
    ctx.fillStyle = '#ff3333';
    ctx.fillText('● Enemy', 6, ly2);
    ctx.fillStyle = '#3399ff';
    ctx.fillText('● Blue', 64, ly1);
    ctx.fillStyle = '#00ffff';
    ctx.fillText('+ Exit', 64, ly2);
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
  
  updateForceDots(forceRebuild = false) {
    // FIXED: Steady, deterministic, radian-space garrison & front markers distributed across ALL 7 continents!
    // Eliminates the old 60-FPS random-jitter radian-as-degree collapse that buzzed in one spot.
    if (!this.forceDots) return;
    const now = Date.now();
    if (!forceRebuild && now - (this.lastForceDotsRebuild || 0) < 500) return;
    this.lastForceDotsRebuild = now;

    while (this.forceDots.children.length > 0) {
      const dot = this.forceDots.children[0];
      dot.geometry?.dispose();
      dot.material?.dispose();
      this.forceDots.remove(dot);
    }

    // 1. Fortunato mobile forces (bright emerald pips at true radian surfacePosition)
    const allForces = [...this.playerMechas, ...this.playerTanks, ...this.battleCreatures];
    allForces.forEach((unit, idx) => {
      if (unit.health <= 0 || !unit.surfacePosition) return;
      const dot = this.createForceDot(
        unit.surfacePosition.lat,
        unit.surfacePosition.lon,
        0x00ff66,
        0.38,
        0.92
      );
      dot.userData.isPulsing = !!unit.isMovingToTarget;
      dot.userData.pulsePhase = idx * 0.7;
      this.forceDots.add(dot);
    });

    // 2. Continent garrisons & contested battle rings (deterministic radial spread in RADIANS!)
    this.continents.forEach((continent, cIdx) => {
      const cLat = continent.position.lat;
      const cLon = continent.position.lon;

      if (continent.controlledBy === 'enemy') {
        // Montressor crimson garrison perimeter around continent
        const redCount = Math.min(Math.max(2, Math.ceil((continent.enemyStrength || 0) / 18)), 6);
        for (let i = 0; i < redCount; i++) {
          const angle = (i / redCount) * Math.PI * 2 + cIdx * 0.4;
          const rOff = 0.085;
          const dot = this.createForceDot(
            Math.max(-1.48, Math.min(1.48, cLat + Math.sin(angle) * rOff)),
            cLon + Math.cos(angle) * rOff,
            0xff3333,
            0.32,
            0.75
          );
          dot.userData.isGarrison = true;
          this.forceDots.add(dot);
        }
        // Marmaduke blue cosmic corps pips if reinforced
        if ((continent.marmadukeStrength || 0) > 0) {
          const blueCount = Math.min(5, Math.max(2, Math.ceil(continent.marmadukeStrength / 15)));
          for (let i = 0; i < blueCount; i++) {
            const angle = (i / blueCount) * Math.PI * 2 + 0.5;
            const rOff = 0.115;
            const dot = this.createForceDot(
              Math.max(-1.48, Math.min(1.48, cLat + Math.sin(angle) * rOff)),
              cLon + Math.cos(angle) * rOff,
              0x3399ff,
              0.38,
              0.9
            );
            dot.userData.isPulsing = true;
            dot.userData.pulsePhase = i * 0.9;
            this.forceDots.add(dot);
          }
        }
      } else if (continent.controlledBy === 'fortunato') {
        // Fortunato garrison shield perimeter (emerald pips proportional to localGarrison)
        const garCount = Math.min(5, Math.max(2, Math.ceil((continent.localGarrison || 20) / 22)));
        for (let i = 0; i < garCount; i++) {
          const angle = (i / garCount) * Math.PI * 2 + cIdx * 0.3;
          const rOff = 0.075;
          const dot = this.createForceDot(
            Math.max(-1.48, Math.min(1.48, cLat + Math.sin(angle) * rOff)),
            cLon + Math.cos(angle) * rOff,
            0x00ee88,
            0.30,
            0.8
          );
          this.forceDots.add(dot);
        }
      } else if (continent.controlledBy === 'contested') {
        // Active front: crisp pulsing golden battle beacon ring around the continent
        const pos = this.sphericalToCartesian(40.52, cLat, cLon);
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(2.6, 0.16, 8, 28),
          new THREE.MeshBasicMaterial({ color: 0xffdd00, transparent: true, opacity: 0.92 })
        );
        ring.position.copy(pos);
        const up = pos.clone().normalize();
        ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), up);
        ring.userData.isCombat = true;
        ring.userData.pulsePhase = cIdx;
        this.forceDots.add(ring);
      }
    });
  }
  
  createForceDot(lat, lon, color, size, opacity = 0.9) {
    // Unified RADIAN spherical coordinates matching continents & planet local space
    const dotGeometry = new THREE.SphereGeometry(size, 8, 8);
    const dotMaterial = new THREE.MeshBasicMaterial({
      color: color,
      transparent: true,
      opacity: opacity
    });
    const dot = new THREE.Mesh(dotGeometry, dotMaterial);
    dot.position.copy(this.sphericalToCartesian(40.48, lat, lon));
    return dot;
  }
  
  animateForceDots() {
    if (!this.forceDots) return;
    const time = Date.now() * 0.003;
    this.forceDots.children.forEach(dot => {
      if (dot.userData.isPulsing) {
        const phase = dot.userData.pulsePhase || 0;
        dot.material.opacity = 0.72 + Math.sin(time + phase) * 0.25;
      } else if (dot.userData.isCombat) {
        const phase = dot.userData.pulsePhase || 0;
        dot.material.opacity = 0.65 + Math.sin(time * 2.2 + phase) * 0.3;
        dot.scale.setScalar(1.0 + Math.sin(time * 2.2 + phase) * 0.12);
      }
    });
  }
  
  updateAttackLines() {
    // Draw clean great-circle curved attack arcs in RADIAN planet-local coordinates
    if (!this.attackLines) return;
    while (this.attackLines.children.length > 0) {
      const line = this.attackLines.children[0];
      line.geometry?.dispose();
      line.material?.dispose();
      this.attackLines.remove(line);
    }

    let lineCount = 0;

    // 1. Active general army attack arcs (originContinent -> targetContinent)
    if (this.armySystem) {
      for (const army of this.armySystem.getAllArmies()) {
        if (army.status !== 'attacking' || !army.destination || !army.originContinent || army.originContinent === army.destination) continue;
        if (lineCount >= 12) break;
        const curve = this.createSphericalCurve(army.originContinent.position, army.destination.position);
        const geometry = new THREE.BufferGeometry().setFromPoints(curve.getPoints(24));
        const material = new THREE.LineDashedMaterial({
          color: 0x00ffaa,
          dashSize: 0.9,
          gapSize: 0.45,
          opacity: 0.85,
          transparent: true
        });
        const line = new THREE.Line(geometry, material);
        line.computeLineDistances();
        this.attackLines.add(line);
        lineCount++;
      }
    }

    // 2. Moving war machine unit paths
    const allForces = [...this.playerMechas, ...this.playerTanks, ...this.battleCreatures];
    for (const unit of allForces) {
      if (unit.health <= 0 || !unit.isMovingToTarget || !unit.targetContinent) continue;
      if (lineCount >= 18) break;
      const start = unit.surfacePosition;
      const end = unit.targetContinent.position;
      if (!start || !end) continue;
      const curve = this.createSphericalCurve(start, end);
      const geometry = new THREE.BufferGeometry().setFromPoints(curve.getPoints(20));
      const material = new THREE.LineDashedMaterial({
        color: 0x00ff88,
        dashSize: 0.6,
        gapSize: 0.35,
        opacity: 0.55,
        transparent: true
      });
      const line = new THREE.Line(geometry, material);
      line.computeLineDistances();
      this.attackLines.add(line);
      lineCount++;
    }
  }
  
  createSphericalCurve(start, end) {
    // Great-circle arc using unified RADIAN sphericalToCartesian (planet-local space)
    const startVec = this.latLonToVector(start.lat, start.lon, 40.5);
    const endVec = this.latLonToVector(end.lat, end.lon, 40.5);
    const chord = startVec.distanceTo(endVec);
    const arcHeight = Math.min(50.0, 42.5 + chord * 0.14);
    const mid = new THREE.Vector3().addVectors(startVec, endVec);
    if (mid.lengthSq() < 0.001) mid.set(0, 1, 0);
    mid.normalize().multiplyScalar(arcHeight);
    return new THREE.QuadraticBezierCurve3(startVec, mid, endVec);
  }
  
  latLonToVector(lat, lon, radius) {
    // FIXED: lat and lon are RADIANS everywhere in Phase2System!
    return this.sphericalToCartesian(radius, lat, lon);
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
    
    // Use unified centralized force balance (synced with Histogram & Dashboard, incl. Marmaduke & mobile armies)
    const allyForces = this.cachedFortunatoForces != null
      ? this.cachedFortunatoForces
      : (this.playerMechas.filter(m => m.health > 0).length +
         this.playerTanks.filter(t => t.health > 0).length +
         this.battleCreatures.filter(c => c.health > 0).length +
         (this.fortunatoSoldiers || 0));

    const enemyForces = this.cachedMontressorForces != null
      ? this.cachedMontressorForces
      : this.continents.reduce((sum, c) => sum + (c.controlledBy !== 'fortunato' ? ((c.enemyStrength || 0) + (c.marmadukeStrength || 0)) : 0), 0) + (this.montressorSoldiers || 0);
    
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
    
    // Enemy forces (Montressor continents + mobile armies + Marmaduke blue corps)
    const enemyTotal = this.continents.reduce((sum, c) => {
      return sum + (c.controlledBy === 'enemy' || c.controlledBy === 'contested'
        ? ((c.enemyStrength || 0) + (c.marmadukeStrength || 0))
        : 0);
    }, 0) + (this.montressorArmies || []).reduce((s, a) => s + ((a.strength || 0) / 1000), 0);
    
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
    // Wine frenzy key ('W') is handled centrally inside setupMouseControls() so there are zero duplicate/conflicting listeners!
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
    // RESTORED Dual Controls (Mouse Drag + Wheel Zoom from v4.13 + Full Conflict-Free Keyboard Suite!)
    const canvas = window.gameInstance?.renderer?.domElement;

    const onMouseDown = (e) => {
      if (!this.isActive || e.button !== 0) return;
      this.mouseControls.isDragging = true;
      this.mouseControls.lastX = e.clientX;
      this.mouseControls.lastY = e.clientY;
      document.body.style.cursor = 'grabbing';
    };

    const onMouseMove = (e) => {
      if (!this.isActive || !this.mouseControls.isDragging) return;
      const dx = e.clientX - this.mouseControls.lastX;
      const dy = e.clientY - this.mouseControls.lastY;
      this.mouseControls.lastX = e.clientX;
      this.mouseControls.lastY = e.clientY;

      this.mouseControls.planetRotationY += dx * 0.006;
      this.mouseControls.planetRotationX = Math.max(
        -Math.PI / 2,
        Math.min(Math.PI / 2, this.mouseControls.planetRotationX + dy * 0.006)
      );
      if (this.planet) {
        this.planet.rotation.y = this.mouseControls.planetRotationY;
        this.planet.rotation.x = this.mouseControls.planetRotationX;
      }
    };

    const onMouseUp = () => {
      if (this.mouseControls.isDragging) {
        this.mouseControls.isDragging = false;
        if (this.isActive) document.body.style.cursor = 'grab';
      }
    };

    const onWheel = (e) => {
      if (!this.isActive) return;
      if (e.target && e.target.closest && (e.target.closest('#minimap') || e.target.closest('#question-modal'))) return;
      e.preventDefault();
      const zoomDelta = Math.sign(e.deltaY) * 4;
      this.mouseControls.cameraDistance = Math.max(50, Math.min(150, this.mouseControls.cameraDistance + zoomDelta));
    };

    if (canvas) {
      canvas.addEventListener('mousedown', onMouseDown);
      canvas.addEventListener('wheel', onWheel, { passive: false });
    }
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);

    const onKeyDown = (e) => {
      if (!this.isActive) return;
      if (this.gameManager && this.gameManager.currentQuestion) return; // Don't hijack math question keys
      if (document.getElementById('balloon-hoax-modal')) return; // Cutscene modal handles its own dismiss

      const rotationSpeed = 0.07;
      const zoomSpeed = 4;

      // Check if any tactical selection menu is active
      const menuActive = !!(this.generalSelectionState || this.attackState || this.garrisonSelectionState);

      // Arrow keys rotate planet (no conflict with W=Wine Frenzy or A=Attack!)
      if (!menuActive && e.key === 'ArrowLeft') {
        this.mouseControls.planetRotationY -= rotationSpeed;
        if (this.planet) this.planet.rotation.y = this.mouseControls.planetRotationY;
        e.preventDefault();
        return;
      }
      if (!menuActive && e.key === 'ArrowRight') {
        this.mouseControls.planetRotationY += rotationSpeed;
        if (this.planet) this.planet.rotation.y = this.mouseControls.planetRotationY;
        e.preventDefault();
        return;
      }
      if (!menuActive && e.key === 'ArrowUp') {
        this.mouseControls.planetRotationX = Math.max(-Math.PI / 2, this.mouseControls.planetRotationX - rotationSpeed);
        if (this.planet) this.planet.rotation.x = this.mouseControls.planetRotationX;
        e.preventDefault();
        return;
      }
      if (!menuActive && e.key === 'ArrowDown') {
        this.mouseControls.planetRotationX = Math.min(Math.PI / 2, this.mouseControls.planetRotationX + rotationSpeed);
        if (this.planet) this.planet.rotation.x = this.mouseControls.planetRotationX;
        e.preventDefault();
        return;
      }

      // Q/E - zoom in/out
      if (!menuActive && (e.key === 'q' || e.key === 'Q')) {
        this.mouseControls.cameraDistance = Math.max(50, this.mouseControls.cameraDistance - zoomSpeed);
        e.preventDefault();
        return;
      }
      if (!menuActive && (e.key === 'e' || e.key === 'E')) {
        this.mouseControls.cameraDistance = Math.min(150, this.mouseControls.cameraDistance + zoomSpeed);
        e.preventDefault();
        return;
      }

      // W - Feed Wine to Battle Creatures (Frenzy boost — conflict-free!)
      if (!menuActive && (e.key === 'w' || e.key === 'W')) {
        e.preventDefault();
        this.feedWineToCreatures();
        return;
      }

      // G - Garrison Manager (assign/recall generals defending held continents)
      if (!menuActive && (e.key === 'g' || e.key === 'G')) {
        e.preventDefault();
        this.showGarrisonMenu();
        return;
      }

      // B, A, or Shift+A - Assign General / Launch Attack (opens Right-Pane Decision Dialogue!)
      if (!menuActive && (e.key === 'b' || e.key === 'B' || e.key === 'a' || e.key === 'A')) {
        e.preventDefault();
        this.triggerAttackCommand();
        return;
      }

      // T - Cycle Tactical Doctrine (Blitzkrieg / Schwerpunkt / Kesselschlacht)
      if (!menuActive && (e.key === 't' || e.key === 'T')) {
        e.preventDefault();
        this.cycleTacticalDoctrine();
        return;
      }

      // R - Recall general(s) from orbit (kernel wine cost)
      if (!menuActive && (e.key === 'r' || e.key === 'R')) {
        e.preventDefault();
        this.recallOrbitalGeneral();
        return;
      }

      // U - Unorthodox deployment to weakest distant enemy continent (with rank miscalculation)
      if (!menuActive && (e.key === 'u' || e.key === 'U')) {
        e.preventDefault();
        const available = this.armySystem.getAvailableGenerals();
        if (available.length === 0) {
          const orbital = this.armySystem.getOrbitalGenerals();
          if (orbital.length > 0) {
            this.gameManager.showNotification(
              `🛰️ ${orbital.length} general(s) in orbit — press R to recall (costs wine)`,
              'warning'
            );
          } else {
            this.gameManager.showNotification('❌ No generals available for unorthodox deployment!', 'danger');
          }
          return;
        }
        this.showUnorthodoxDeployment(available);
        return;
      }

      // ESC - Close active menu FIRST; only exit game when no menu is open!
      if (e.key === 'Escape') {
        if (menuActive) {
          e.preventDefault();
          e.stopImmediatePropagation();
          this.cancelSelection(false);
          this.cancelAttack();
          this.cancelGarrisonSelection(false);
          return;
        }
        e.preventDefault();
        this.handleEscapeKey();
        return;
      }

      // M - Shuffle music (handled via MusicManager.skipToNextTrack)
      if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        if (window.musicManager) {
          window.musicManager.skipToNextTrack();
          this.gameManager.showNotification('🎵 Music shuffled', 'info');
        }
        return;
      }

      // Shift+P - Psionic Wave
      if (e.shiftKey && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        this.triggerPsionicWave();
      }
    };

    window.addEventListener('keydown', onKeyDown);

    this.mouseEventHandlers = {
      onKeyDown,
      onMouseDown,
      onMouseMove,
      onMouseUp,
      onWheel,
      canvas
    };
  }

  /**
   * R key: land one orbital general on the nearest friendly soil for wine.
   * Cycles highest-altitude (most stranded) first. Full interaction of the
   * deferred "Recall Generals from Orbit" feature.
   */
  recallOrbitalGeneral() {
    if (!this.armySystem) {
      this.gameManager.showNotification('Army system not ready', 'danger');
      return;
    }
    const orbital = this.armySystem.getOrbitalGenerals();
    if (orbital.length === 0) {
      this.gameManager.showNotification('No generals in orbit to recall.', 'info');
      return;
    }
    // Highest altitude first (most expensive / most stranded)
    orbital.sort((a, b) => (b.position?.altitude || 0) - (a.position?.altitude || 0));
    const pick = orbital[0];
    const result = this.armySystem.recallFromOrbit(pick);
    if (!result.ok) {
      if (result.reason === 'wine') {
        this.gameManager.showNotification(
          `🍷 Need ${result.cost} wine to recall ${pick.displayName || pick.name} (have ${(result.have || 0).toFixed(1)})`,
          'warning'
        );
      } else {
        this.gameManager.showNotification(`Cannot recall: ${result.reason}`, 'danger');
      }
      return;
    }
    const where = result.continent
      ? (result.continent.originalName || result.continent.name || 'friendly soil')
      : 'open ground (no held continents)';
    this.gameManager.showNotification(
      `🛬 ${result.general.militaryRank} ${result.general.displayName || result.general.name} recalled to ${where} (−${result.cost} wine). Mecha repairing.`,
      'success'
    );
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
      const h = this.mouseEventHandlers;
      if (h.onKeyDown) window.removeEventListener('keydown', h.onKeyDown);
      if (h.onMouseMove) window.removeEventListener('mousemove', h.onMouseMove);
      if (h.onMouseUp) window.removeEventListener('mouseup', h.onMouseUp);
      if (h.canvas) {
        if (h.onMouseDown) h.canvas.removeEventListener('mousedown', h.onMouseDown);
        if (h.onWheel) h.canvas.removeEventListener('wheel', h.onWheel);
      }
      this.mouseEventHandlers = null;
    }

    if (this.wineKeyHandler) {
      window.removeEventListener('keydown', this.wineKeyHandler);
      this.wineKeyHandler = null;
    }

    this.cancelSelection(false);
    this.cancelAttack();
    this.cancelGarrisonSelection(false);

    const hoaxModal = document.getElementById('balloon-hoax-modal');
    if (hoaxModal) hoaxModal.remove();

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

    // Mecha repair for surface / post-recall generals
    if (this.armySystem && typeof this.armySystem.updateRepairs === 'function') {
      this.armySystem.updateRepairs(deltaTime);
    }
    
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
    
    // Update tactical combat (distributed on planet continents)
    if (this.tacticalCombat) {
      this.tacticalCombat.update(deltaTime);
    }

    // Update local population garrisons (asymptotic growth via CASK kernel)
    this.updateLocalGarrisons(deltaTime);

    // Update Fortunato Supreme Generalissimo smart positioning AI
    this.updateFortunatoAI(deltaTime);

    // Update Marmaduke's 3D Cosmic Dirigible orbital patrol
    this.updateCosmicDirigible(deltaTime);

    // Update surface & orbital position beacons (generals, Fortunato, satellites, HQ)
    this.updateVisualBeacons(deltaTime);

    // Update 3D retreat-to-orbit launch trajectories
    this.updateRetreatArcs(deltaTime);
    
    // Move forces to enemy continents (idle + tactical progression)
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
    
    // Update UI (throttled to 5 Hz so DOM & GC stay silky smooth during intense battles)
    if (!this.lastUiUpdate || now - this.lastUiUpdate >= 200) {
      this.lastUiUpdate = now;
      this.updatePhase2UI();
    }

    // Update minimap and diagrams (throttled to 10 Hz)
    if (!this.lastCanvasUpdate || now - this.lastCanvasUpdate >= 100) {
      this.lastCanvasUpdate = now;
      this.renderMinimap();
      this.renderBalanceDiagrams();
    }

    // Update steady distributed continent markers & great-circle attack arcs (throttled to 2 Hz)
    this.updateForceDots(false);
    if (!this.lastAttackLinesUpdate || now - this.lastAttackLinesUpdate >= 500) {
      this.lastAttackLinesUpdate = now;
      this.updateAttackLines();
    }
    this.animateForceDots();
    
    // Unified victory & Marmaduke 50% milestone checks ('fortunato' everywhere!)
    const capturedCount = this.continents.filter(c => c.controlledBy === 'fortunato').length;
    const conquestPercent = (capturedCount / Math.max(1, this.continents.length)) * 100;
    this.victoryProgress = conquestPercent;
    this.checkMarmadukeTrigger();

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
    const livingMechas = this.playerMechas.filter(m => m.health > 0 && !m.isDead).length;
    const livingTanks = this.playerTanks.filter(t => t.health > 0 && !t.isDead).length;
    const livingCreatures = this.battleCreatures.filter(c => c.health > 0 && !c.isDead).length;
    const livingGenerals = (this.generals || []).filter(g => !g.isDead).length;
    const totalHeroUnits = livingMechas + livingTanks + livingCreatures + livingGenerals;
    return totalHeroUnits + (this.fortunatoSoldiers || 0);
  }
  
  getTotalMontressorForces() {
    const totalContinentStrength = this.continents
      .filter(c => c.controlledBy !== 'fortunato')
      .reduce((sum, c) => sum + (c.enemyStrength || 0) + (c.marmadukeStrength || 0), 0);
    const mobileArmyStrength = (this.montressorArmies || [])
      .reduce((sum, a) => sum + ((a.strength || 0) / 100000), 0);
    return (this.montressorSoldiers || 0) + (totalContinentStrength / 100) + mobileArmyStrength;
  }

  updateWineProduction(deltaTime) {
    // Wine is produced from liberated Fortunato vineyard continents!
    const now = Date.now();
    const deltaSeconds = Math.min(2.0, (now - this.lastWineUpdate) / 1000);
    this.lastWineUpdate = now;
    
    const capturedVineyards = this.continents.filter(c => c.isVineyard && c.controlledBy === 'fortunato');
    if (capturedVineyards.length > 0) {
      const totalProduction = capturedVineyards.reduce((sum, c) => sum + (c.wineProduction || 0), 0);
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
      return sum + (c.controlledBy === 'enemy' || c.controlledBy === 'contested'
        ? ((c.enemyStrength || 0) + (c.marmadukeStrength || 0))
        : 0);
    }, 0);
    const mobileEnemyEq = (this.montressorArmies || []).reduce((sum, a) => sum + Math.floor((a.strength || 0) / 1000), 0);

    this.cachedMontressorForces = Math.floor(enemyStrength + mobileEnemyEq) + Math.floor(this.montressorSoldiers || 0);
    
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
      const whereName = gen.assignedContinent
        ? (gen.assignedContinent.originalName || gen.assignedContinent.name)
        : (gen.assignedArmy?.destination?.originalName || 'Mobile Strike');
      const status = gen.isDead ? '💀 KIA' : 
                     gen.isInOrbit ? `🛰️ Orbit (${(gen.position?.altitude || 150).toFixed(0)}km) [R]` :
                     gen.isFortunato && gen.interceptingContinent ? `⚡ Intercepting ${gen.interceptingContinent.originalName}` :
                     gen.assignedArmy ? `${gen.assignedArmy.type === 'garrison' ? '🛡️' : '⚔️'} ${whereName}` :
                     '⏸️ Reserve [B/G]';
      
      const statusColor = gen.isDead ? '#666' :
                          gen.isInOrbit ? '#ffaa00' :
                          gen.isFortunato && gen.interceptingContinent ? '#ffd700' :
                          gen.assignedArmy ? '#00ff00' :
                          '#aaaaaa';
      
      const hp = gen.mecha ? `${Math.floor(gen.mecha.hitpoints)}/${Math.floor(gen.mecha.maxHitpoints)}` : 'N/A';
      const hpColor = gen.mecha && gen.mecha.hitpoints < gen.mecha.maxHitpoints * 0.35 ? '#ff3333' :
                      gen.mecha && gen.mecha.hitpoints < gen.mecha.maxHitpoints * 0.70 ? '#ffaa00' :
                      '#00ff66';
      
      html += `
        <div style="margin-bottom: 6px; padding: 4px; background: rgba(0,255,0,0.06); border-left: 2px solid ${statusColor};">
          <div style="color: ${gen.isFortunato ? '#ffd700' : '#00ff66'}; font-weight: bold;">${gen.displayName || gen.name}</div>
          <div style="color: #aaa; font-size: 9px;">${gen.militaryRank} • ${gen.helperType || 'SUPREME'} (Rk ${gen.talentRank})</div>
          <div style="color: ${statusColor}; font-size: 9px;">${status}</div>
          <div style="color: ${hpColor}; font-size: 9px;">HP: ${hp} | Str: ${gen.mecha ? gen.mecha.strength.toFixed(1) : 'N/A'}X</div>
        </div>
      `;
    });

    if (this.marmadukeActive && this.marmadukeGeneral) {
      const blueSum = Math.floor(this.continents.reduce((s, c) => s + (c.marmadukeStrength || 0), 0));
      html += `
        <div style="margin-top: 6px; padding: 5px; background: rgba(30,100,255,0.16); border-left: 3px solid #3399ff;">
          <div style="color: #66ccff; font-weight: bold;">🎈 ${this.marmadukeGeneral.name}</div>
          <div style="color: #99ddff; font-size: 9px;">Cosmic Dirigible Active • Blue Corps: ${blueSum}K (75% eff)</div>
        </div>
      `;
    }
    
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
      
      // Check if target is still valid (unified 'fortunato' ownership)
      if (unit.targetContinent && unit.targetContinent.controlledBy === 'fortunato') {
        unit.continent = null;
        this.assignUnitTarget(unit, enemyContinents);
      }
      
      // Move toward target
      if (unit.targetContinent) {
        const arrived = this.moveUnitToContinent(unit, deltaTime * (this.aiStrategy.speedBonus || 1.0));
        
        // Set unit.continent on arrival & engage via unified TacticalCombatSystem!
        if (arrived) {
          unit.continent = unit.targetContinent;
          if (unit.targetContinent.controlledBy === 'enemy') {
            unit.targetContinent.controlledBy = 'contested';
            unit.targetContinent.controlProgress = Math.max(10, unit.targetContinent.controlProgress || 10);
            if (unit.targetContinent.mesh && unit.targetContinent.mesh.children[0]) {
              unit.targetContinent.mesh.children[0].material.color.setHex(0xffff00);
              unit.targetContinent.mesh.children[0].material.opacity = 1.0;
            }
            if (this.tacticalCombat && !this.tacticalCombat.activeBattles.has(unit.targetContinent)) {
              const reserve = this.armySystem?.getAvailableGenerals().filter(g => !g.isFortunato) || [];
              const autoArmy = reserve.length > 0 ? this.armySystem.createMobileArmy(reserve[0], this.headquarters) : null;
              this.tacticalCombat.deployForces(unit.targetContinent, autoArmy);
            }
            this.gameManager.showNotification(
              `⚔️ ${unit.tacticalGroup || 'Strike Force'} engages ${unit.targetContinent.originalName}!`,
              'info'
            );
          }
        }
      }
    });
    
    // === ENEMY COUNTER-ATTACKS (Using explicit Earth Adjacency Graph!) ===
    const fortunatoContinents = this.continents.filter(c => c.controlledBy === 'fortunato');
    if (fortunatoContinents.length > 0 && Math.random() < 0.015) {
      const targetContinent = fortunatoContinents[Math.floor(Math.random() * fortunatoContinents.length)];
      const nearbyEnemies = this.getAdjacentContinents(targetContinent).filter(ec =>
        ec.controlledBy === 'enemy' && ((ec.enemyStrength || 0) + (ec.marmadukeStrength || 0)) > 20
      );
      
      if (nearbyEnemies.length > 0 && !this.tacticalCombat?.activeBattles.has(targetContinent)) {
        targetContinent.controlledBy = 'contested';
        targetContinent.underAttack = true;
        targetContinent.controlProgress = 55;
        targetContinent.enemyStrength = Math.max(targetContinent.enemyStrength || 0, 22);
        if (this.tacticalCombat) {
          this.tacticalCombat.deployForces(targetContinent, targetContinent.garrisonedArmy || null);
        }
        
        this.gameManager.showNotification(
          `🔥 ${targetContinent.originalName} under counter-attack from ${nearbyEnemies[0].originalName}!`,
          'danger'
        );
        
        window.sfxManager?.alarm?.();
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
    
    if (distance < 0.06) {
      // Arrived at continent — bind unit.continent so combat sees it!
      unit.isMovingToTarget = false;
      unit.continent = target;
      return true;
    }
    
    // Move towards target (smooth glide across sphere surface in planet-local coordinates)
    const baseSpeed = (unit.speed || 5) * 0.012;
    const qualitySpeed = baseSpeed * Math.min(2.0, this.fortunatoQualityMultiplier || 1.0);
    const moveSpeed = qualitySpeed * deltaTime;
    const t = Math.min(1, moveSpeed / Math.max(0.001, distance));
    
    const newLat = current.lat + (targetPos.lat - current.lat) * t;
    const newLon = current.lon + (targetPos.lon - current.lon) * t;
    
    unit.surfacePosition = { lat: newLat, lon: newLon, radius: 40.55 };
    
    const newPos = this.sphericalToCartesian(40.55, newLat, newLon);
    this.orientOnPlanetSurface(unit.mesh, newPos);
    
    return false;
  }

  updateBattles(deltaTime) {
    // Delegate active tactical battles to TacticalCombatSystem if present; handle legacy hero units cleanly
    this.continents.forEach(continent => {
      if (continent.controlledBy === 'contested') {
        if (this.tacticalCombat && this.tacticalCombat.activeBattles.has(continent)) {
          return; // Resolved authoritatively by TacticalCombatSystem with full strategy bonuses!
        }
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
    continent.controlledBy = 'fortunato';
    continent.controlProgress = 100;
    continent.enemyStrength = 0;
    continent.marmadukeStrength = 0;
    continent.capturedAt = continent.capturedAt || Date.now();
    continent.localGarrison = Math.max(continent.localGarrison || 0, 25);
    
    if (continent.mesh && continent.mesh.children[0]) {
      continent.mesh.children[0].material.color.setHex(0x00ff00);
      continent.mesh.children[0].material.opacity = 0.9;
    }
    
    // Capture all nations on continent ('fortunato' unified everywhere!)
    if (continent.nations) {
      continent.nations.forEach(nation => {
        nation.controlledBy = 'fortunato';
        nation.garrison = 35000;
        this.updateNationLabelColor(nation, 'fortunato');
      });
    }
    this.updateContinentVisual(continent, this.getContinentControl(continent));
    this.updateRegionVisual(null, continent);
    
    this.victoryProgress = (this.continents.filter(c => c.controlledBy === 'fortunato').length / Math.max(1, this.continents.length)) * 100;
    this.gameManager.addScore(CONFIG.CONTINENT_CAPTURED_POINTS);
    
    let wineMessage = '';
    if (continent.isVineyard) {
      wineMessage = ` 🍷 +${(continent.wineProduction || 1).toFixed(1)} wine/sec!`;
    }
    
    this.gameManager.showNotification(
      `✅ ${continent.originalName || continent.name} LIBERATED! +${CONFIG.CONTINENT_CAPTURED_POINTS}${wineMessage}`,
      'success'
    );
    
    this.createCaptureEffect(continent);
    this.maybeRelocateHeadquarters();
    this.checkMarmadukeTrigger();
  }

  loseContinent(continent) {
    continent.controlledBy = 'enemy';
    continent.controlProgress = 0;
    continent.localGarrison = 0;
    continent.enemyStrength = Math.max(25, continent.enemyStrength || 30);
    
    if (continent.mesh && continent.mesh.children[0]) {
      continent.mesh.children[0].material.color.setHex(0xff4444);
      continent.mesh.children[0].material.opacity = 0.8;
    }
    
    if (continent.nations) {
      continent.nations.forEach(nation => {
        nation.controlledBy = 'enemy';
        this.updateNationLabelColor(nation, 'enemy');
      });
    }
    this.updateContinentVisual(continent, this.getContinentControl(continent));
    this.updateRegionVisual(null, continent);
    
    this.victoryProgress = (this.continents.filter(c => c.controlledBy === 'fortunato').length / Math.max(1, this.continents.length)) * 100;
    
    let wineMessage = '';
    if (continent.isVineyard) {
      wineMessage = ` 🍷 -${(continent.wineProduction || 1).toFixed(1)} wine/sec!`;
    }
    
    this.gameManager.showNotification(
      `❌ ${continent.originalName || continent.name} LOST to Montressor!${wineMessage}`,
      'danger'
    );
    
    this.createLossEffect(continent);
  }

  updateNationLabelColor(nation, controlledBy) {
    if (!nation.labels) return;
    const isOurs = controlledBy === 'fortunato' || controlledBy === 'player';
    
    nation.labels.forEach(sprite => {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 128;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = isOurs ? '#00ff00' : '#ff0000';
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
    // Place reinforcement directly onto this.planet near forward HQ in radian coordinates!
    const radius = 40.55;
    const origin = this.headquarters?.position || this.exitPoint || { lat: 0, lon: 0 };
    const angle = Math.random() * Math.PI * 2;
    const dist = 0.04 + Math.random() * 0.06;
    const offsetLat = Math.max(-1.45, Math.min(1.45, origin.lat + Math.sin(angle) * dist));
    const offsetLon = origin.lon + Math.cos(angle) * dist;

    if (unit.mesh) {
      if (unit.mesh.parent !== this.planet) {
        if (unit.mesh.parent) unit.mesh.parent.remove(unit.mesh);
        this.planet.add(unit.mesh);
      }
      unit.mesh.scale.setScalar(0.38);
      const position = this.sphericalToCartesian(radius, offsetLat, offsetLon);
      this.orientOnPlanetSurface(unit.mesh, position);
    }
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
    // Update HUD with unified 'fortunato' conquest stats
    const progressDisplay = document.getElementById('conquest-progress');
    if (progressDisplay) {
      const captured = this.continents.filter(c => c.controlledBy === 'fortunato').length;
      const total = this.continents.length;
      const activeFronts = this.continents.filter(c => c.controlledBy === 'contested').length;
      progressDisplay.textContent = `Conquest: ${this.victoryProgress.toFixed(1)}% (${captured}/${total} continents · ${activeFronts} active front${activeFronts === 1 ? '' : 's'})`;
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
    
    // Update wine display (unified 'fortunato' vineyards!)
    const wineDisplay = document.getElementById('wine-display');
    if (wineDisplay) {
      const capturedVineyards = this.continents.filter(c => c.isVineyard && c.controlledBy === 'fortunato').length;
      wineDisplay.textContent = `🍷 Wine: ${this.wineProduction.toFixed(1)} (${capturedVineyards} vineyard${capturedVineyards === 1 ? '' : 's'}) [W feed · R recall]`;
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
    // Refresh idle right-pane command dock counts cleanly (never clobbers an open decision dialog!)
    if (!this.generalSelectionState && !this.garrisonSelectionState && !this.attackState) {
      this.renderCommandBox();
    }
  }

  achieveVictory(victoryType = 'conquest') {
    if (this.victoryTriggered) return;
    this.victoryTriggered = true;
    this.isActive = false;
    this.gameManager.isGameOver = true;
    this.gameManager.phase1Completed = true;

    // Clean up all Phase 2 controls, active menus, and overlays immediately
    this.cancelSelection(false);
    this.cancelAttack();
    this.cancelGarrisonSelection(false);
    this.cleanupMouseControls();
    const cmdBox = document.getElementById('phase2-command-box');
    if (cmdBox) cmdBox.style.display = 'none';
    const hoax = document.getElementById('balloon-hoax-modal');
    if (hoax) hoax.remove();
    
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
    if (this.victoryTriggered) return;
    this.victoryTriggered = true;
    this.isActive = false;
    this.gameManager.isGameOver = true;
    this.gameManager.phase1Completed = true;

    this.cancelSelection(false);
    this.cancelAttack();
    this.cancelGarrisonSelection(false);
    this.cleanupMouseControls();
    const cmdBox = document.getElementById('phase2-command-box');
    if (cmdBox) cmdBox.style.display = 'none';
    
    this.gameManager.showNotification("💀 DEFEAT! Fortunato's forces have been crushed!", 'danger');
    
    setTimeout(() => {
      const existing = document.getElementById('phase2-defeat-overlay');
      if (existing) existing.remove();
      const defeatDiv = document.createElement('div');
      defeatDiv.id = 'phase2-defeat-overlay';
      defeatDiv.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: linear-gradient(135deg, #2e1a1a 0%, #3e1616 100%);
        border: 4px solid #ff0000;
        padding: 40px;
        border-radius: 20px;
        z-index: 15000;
        text-align: center;
        color: white;
        font-family: 'Orbitron', monospace;
        box-shadow: 0 0 50px rgba(255, 0, 0, 0.5);
      `;
      
      const totalScore = Math.floor(this.gameManager.score + this.gameManager.bonus);
      
      defeatDiv.innerHTML = `
        <h1 style="color: #ff0000; font-size: 44px; margin-bottom: 16px; text-shadow: 0 0 20px #ff0000;">
          💀 DEFEAT 💀
        </h1>
        <h2 style="color: #ff8800; font-size: 24px; margin-bottom: 24px;">
          House Montressor Prevails!
        </h2>
        <div style="font-size: 18px; line-height: 1.8;">
          <p>Your forces were overwhelmed...</p>
          <p><strong>Final Score:</strong> ${totalScore.toLocaleString()}</p>
        </div>
        <button id="retryBtn" style="
          margin-top: 24px;
          padding: 14px 36px;
          font-size: 18px;
          background: #cc2222;
          color: white;
          border: 2px solid #ff8888;
          border-radius: 10px;
          cursor: pointer;
          font-weight: bold;
          font-family: 'Orbitron', sans-serif;
        ">Continue [Enter / Space]</button>
      `;
      
      document.body.appendChild(defeatDiv);
      const go = () => {
        if (defeatDiv.parentNode) defeatDiv.remove();
        this.proceedAfterVictory();
      };
      document.getElementById('retryBtn').addEventListener('click', go);
      this.victoryKeyHandler = (e) => {
        if (e.key === 'Enter' || e.code === 'Space' || e.key === 'Escape') {
          e.preventDefault();
          go();
        }
      };
      window.addEventListener('keydown', this.victoryKeyHandler);
    }, 1500);
  }

  showVictoryScreen(victoryType = 'conquest') {
    this.isActive = false;
    this.gameManager.isGameOver = true;
    this.gameManager.phase1Completed = true;
    this.cleanupMouseControls();
    const cmdBox = document.getElementById('phase2-command-box');
    if (cmdBox) cmdBox.style.display = 'none';

    const victoryScreen = document.getElementById('phase2-victory');
    if (victoryScreen) {
      victoryScreen.style.display = 'block';
      
      document.getElementById('phase2-final-score').textContent = 
        `FINAL SCORE: ${Math.floor(this.gameManager.score + this.gameManager.bonus).toLocaleString()}`;
      
      const victoryTypeText = victoryType === 'annihilation' ? 
        'Enemy Forces Annihilated!' : 
        'All Continents Liberated!';
      
      if (document.getElementById('phase2-victory-type')) {
        document.getElementById('phase2-victory-type').textContent = victoryTypeText;
      }
      
      document.getElementById('phase2-continents').textContent = 
        `Continents Liberated: ${this.continents.filter(c => c.controlledBy === 'fortunato').length}/${this.continents.length}`;
      
      document.getElementById('phase2-forces').textContent = 
        `Surviving Forces: ${this.playerMechas.filter(m => m.health > 0).length + 
                            this.playerTanks.filter(t => t.health > 0).length + 
                            this.battleCreatures.filter(c => c.health > 0).length}`;

      const btn = document.getElementById('phase2-highscores-btn');
      if (btn) btn.onclick = () => this.proceedAfterVictory();

      if (this.victoryKeyHandler) {
        window.removeEventListener('keydown', this.victoryKeyHandler);
      }
      this.victoryKeyHandler = (e) => {
        if (e.key === 'Enter' || e.code === 'Space' || e.key === 'Escape') {
          e.preventDefault();
          this.proceedAfterVictory();
        }
      };
      window.addEventListener('keydown', this.victoryKeyHandler);
    }
  }

  proceedAfterVictory() {
    if (this._proceededAfterVictory) return;
    this._proceededAfterVictory = true;

    if (this.victoryKeyHandler) {
      window.removeEventListener('keydown', this.victoryKeyHandler);
      this.victoryKeyHandler = null;
    }

    const vs = document.getElementById('phase2-victory');
    if (vs) vs.style.display = 'none';
    const p2Hud = document.getElementById('phase2-hud');
    if (p2Hud) p2Hud.style.display = 'none';
    const minimap = document.getElementById('minimap');
    if (minimap) minimap.style.display = 'none';
    const cmdBox = document.getElementById('phase2-command-box');
    if (cmdBox) cmdBox.remove();

    const gm = this.gameManager;
    const finalScore = Math.floor((gm.score || 0) + (gm.bonus || 0));
    const elapsed = Math.floor((Date.now() - gm.gameStartTime) / 1000);
    const timeString = `${Math.floor(elapsed / 60)}:${(elapsed % 60).toString().padStart(2, '0')}`;
    const stats = gm.questionGen.getStats();
    const maxHelpersUsed = Math.max(1, (gm.helpers || []).length);

    if (gm.highScoreSystem.isHighScore(finalScore)) {
      if (window.musicManager) window.musicManager.playHighScoreMusic();
      gm.showInitialsEntry(finalScore, elapsed, timeString, stats, maxHelpersUsed);
    } else if (window.gameInstance && window.gameInstance.returnToTitle) {
      window.gameInstance.returnToTitle();
    }
  }

  dispose() {
    this.isActive = false;
    this.cancelSelection(false);
    this.cancelAttack();
    this.cancelGarrisonSelection(false);
    this.cleanupMouseControls();
    if (this.victoryKeyHandler) {
      window.removeEventListener('keydown', this.victoryKeyHandler);
      this.victoryKeyHandler = null;
    }
    const cmdBox = document.getElementById('phase2-command-box');
    if (cmdBox) cmdBox.remove();
    const hoax = document.getElementById('balloon-hoax-modal');
    if (hoax) hoax.remove();
    const defeat = document.getElementById('phase2-defeat-overlay');
    if (defeat) defeat.remove();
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
  
  onMathAnswer(isCorrect, correctStreak = 0) {
    // Called from GameManager when player answers a question in Phase 2
    const activeStreak = correctStreak || this.gameManager.correctAnswerStreak || 0;
    
    // 1. AFFECT PSIONIC COOLDOWN
    if (isCorrect) {
      this.psionicCooldownRemaining = Math.max(0, this.psionicCooldownRemaining - 5);
      const streakBonus = activeStreak * 2;
      this.psionicCooldownRemaining = Math.max(0, this.psionicCooldownRemaining - streakBonus);
      
      if (streakBonus > 0) {
        this.gameManager.showNotification(
          `⚡ Streak x${activeStreak}! -${5 + streakBonus}s psionic cooldown`,
          'psionic'
        );
      }

      // Deferred Feature (V17 #2): Auto-execute coordinated attack on math streak >= 3!
      if (activeStreak >= 3 && this.armySystem && this.tacticalCombat) {
        const available = this.armySystem.getAvailableGenerals().filter(g => !g.isFortunato);
        const enemyTargets = this.continents
          .filter(c => c.controlledBy === 'enemy')
          .sort((a, b) => (a.enemyStrength || 0) - (b.enemyStrength || 0));
        if (available.length > 0 && enemyTargets.length > 0) {
          const gen = available[0];
          const target = enemyTargets[0];
          const army = this.armySystem.createMobileArmy(gen, this.headquarters);
          this.tacticalCombat.orderAttack(army, target);
          this.gameManager.showNotification(
            `🔥 MATH STREAK x${activeStreak} AUTO-OFFENSIVE! ${gen.displayName} launches assault on ${target.originalName}!`,
            'success'
          );
        }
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
    
    // Position near a Montressor-controlled continent in planet-local radian space!
    const enemyContinents = this.continents.filter(c => c.controlledBy === 'enemy');
    if (enemyContinents.length > 0) {
      const targetContinent = enemyContinents[Math.floor(Math.random() * enemyContinents.length)];
      const pos = this.sphericalToCartesian(40.55, targetContinent.position.lat, targetContinent.position.lon);
      creature.mesh.scale.setScalar(0.4);
      this.orientOnPlanetSurface(creature.mesh, pos);
      creature.surfacePosition = {
        lat: targetContinent.position.lat,
        lon: targetContinent.position.lon,
        radius: 40.55
      };
    }
    
    if (this.planet) this.planet.add(creature.mesh);
    else this.scene.add(creature.mesh);
    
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

  createProjectile(from, to, color = 0xff0000, planetLocal = true) {
    const parent = (planetLocal && this.effectsLayer) ? this.effectsLayer : this.scene;
    const direction = new THREE.Vector3().subVectors(to, from);
    const distance = Math.max(0.2, direction.length());
    const geometry = new THREE.CylinderGeometry(0.14, 0.14, 1, 6);
    const material = new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.92 });
    const projectile = new THREE.Mesh(geometry, material);

    projectile.position.copy(from).addScaledVector(direction, 0.5);
    projectile.scale.y = distance;
    projectile.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      direction.clone().normalize()
    );

    parent.add(projectile);

    this.projectiles.push({
      mesh: projectile,
      parent: parent,
      createdAt: Date.now(),
      lifetime: 260
    });

    // Muzzle flash
    const flashGeometry = new THREE.SphereGeometry(0.4, 6, 6);
    const flashMaterial = new THREE.MeshBasicMaterial({
      color: color,
      transparent: true,
      opacity: 0.95
    });
    const flash = new THREE.Mesh(flashGeometry, flashMaterial);
    flash.position.copy(from);
    parent.add(flash);

    setTimeout(() => {
      parent.remove(flash);
      flash.geometry.dispose();
      flash.material.dispose();
    }, 120);
  }

  createExplosion(position, size = 1.5, color = 0xff6600, planetLocal = true) {
    const parent = (planetLocal && this.effectsLayer) ? this.effectsLayer : this.scene;
    const particleCount = 12;
    const normal = planetLocal ? position.clone().normalize() : new THREE.Vector3(0, 1, 0);

    for (let i = 0; i < particleCount; i++) {
      const geometry = new THREE.SphereGeometry(0.22 * size * 0.6, 6, 6);
      const material = new THREE.MeshBasicMaterial({
        color: color,
        transparent: true,
        opacity: 0.95
      });
      const particle = new THREE.Mesh(geometry, material);
      particle.position.copy(position);

      const velocity = new THREE.Vector3(
        (Math.random() - 0.5) * 6,
        (Math.random() - 0.5) * 6,
        (Math.random() - 0.5) * 6
      ).addScaledVector(normal, 3.5);

      parent.add(particle);

      this.explosions.push({
        mesh: particle,
        parent: parent,
        normal: normal,
        velocity: velocity,
        createdAt: Date.now(),
        lifetime: 520
      });
    }

    if (size >= 2.2) {
      this.createScreenFlash(color, 0.16);
    }
    window.sfxManager?.explosion?.();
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
        (proj.parent || this.scene).remove(proj.mesh);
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
        (particle.parent || this.scene).remove(particle.mesh);
        particle.mesh.geometry.dispose();
        particle.mesh.material.dispose();
        return false;
      }
      
      particle.mesh.position.add(particle.velocity.clone().multiplyScalar(deltaTime));
      if (particle.normal) {
        particle.velocity.addScaledVector(particle.normal, -10 * deltaTime);
      } else {
        particle.velocity.y -= 20 * deltaTime;
      }
      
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
    // FIXED: Position creatures cleanly in planet-local RADIAN coordinates (fixes undefined CONFIG.PLANET_RADIUS NaN bug!)
    const exitPos = this.exitPoint || { lat: 0, lon: 0 };
    const radius = 40.55;
    this.battleCreatures.forEach((creature, idx) => {
      if (!creature.mesh) return;
      if (this.planet && creature.mesh.parent !== this.planet) {
        if (creature.mesh.parent) creature.mesh.parent.remove(creature.mesh);
        this.planet.add(creature.mesh);
      }
      const angle = (idx / Math.max(1, this.battleCreatures.length)) * Math.PI * 2;
      const lat = Math.max(-1.45, Math.min(1.45, exitPos.lat + Math.sin(angle) * 0.08));
      const lon = exitPos.lon + Math.cos(angle) * 0.08;
      const pos = this.sphericalToCartesian(radius, lat, lon);
      creature.mesh.scale.setScalar(0.38);
      this.orientOnPlanetSurface(creature.mesh, pos);
      creature.surfacePosition = { lat, lon, radius };
      creature.mesh.visible = false;
      creature.hasSurfaced = false;
      creature.originalPosition = pos.clone();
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
    
    // Continent capture recruitment bonuses (unified 'fortunato')
    const playerContinents = this.continents.filter(c => c.controlledBy === 'fortunato');
    if (playerContinents.length > 0) {
      const recruitmentRate = playerContinents.length * 0.002 * deltaTime;
      this.fortunatoSoldiers += recruitmentRate;
    }
  }
  
  updateCombatStats() {
    this.combatStats.totalPlayerMechas = this.playerMechas.filter(m => m.health > 0).length;
    this.combatStats.totalPlayerTanks = this.playerTanks.filter(t => t.health > 0).length;
    this.combatStats.totalPlayerSoldiers = Math.floor(this.fortunatoSoldiers * 100);

    const enemyTotal = this.continents.reduce((sum, c) => {
      return sum + (c.controlledBy === 'enemy' || c.controlledBy === 'contested' ? (c.enemyStrength || 0) : 0);
    }, 0);
    const marmadukeTotal = this.continents.reduce((sum, c) => sum + (c.marmadukeStrength || 0), 0);
    const mobileEnemyK = (this.montressorArmies || []).reduce((s, a) => s + Math.floor((a.strength || 0) / 1000), 0);

    this.combatStats.totalMontressorSoldiers = Math.floor(this.montressorSoldiers * 100);
    this.combatStats.enemyContinentStrength = Math.floor(enemyTotal + mobileEnemyK);
    this.combatStats.marmadukeStrength = Math.floor(marmadukeTotal);

    let fortunatoRegions = 0;
    let totalRegions = 0;
    this.continents.forEach(continent => {
      if (continent.nations) {
        totalRegions += continent.nations.length;
        fortunatoRegions += continent.nations.filter(n => n.controlledBy === 'fortunato').length;
      }
    });

    const fortunatoContinents = this.continents.filter(c => c.controlledBy === 'fortunato').length;
    const totalContinents = this.continents.length;
    const orbitalCount = this.armySystem ? this.armySystem.getOrbitalGenerals().length : 0;

    this.combatStats.conqueredRegions = fortunatoRegions;
    this.combatStats.totalRegions = totalRegions;
    this.combatStats.conqueredContinents = fortunatoContinents;
    this.combatStats.totalContinents = totalContinents;

    let wineRate = 0;
    this.continents.forEach(continent => {
      if (continent.controlledBy === 'fortunato' && continent.isVineyard) {
        wineRate += continent.wineProduction || 0;
      }
    });
    this.combatStats.wineProduction = wineRate;

    const dashboardEl = document.getElementById('phase2-dashboard');
    if (dashboardEl) {
      const fortunatoDots = '●'.repeat(Math.min(Math.ceil(this.fortunatoSoldiers), 10));
      const montressorDots = '●'.repeat(Math.min(Math.ceil(this.montressorSoldiers), 10));
      const marmadukeLine = this.marmadukeActive
        ? `<div style="color:#66ccff;margin-top:4px;font-size:12px;">🎈 Marmaduke Blue Corps: ${this.combatStats.marmadukeStrength}K (75% eff)</div>`
        : '';
      const orbitLine = orbitalCount > 0
        ? `<div style="color:#ffaa00;margin-top:4px;font-size:12px;">🛰️ Generals in Orbit: ${orbitalCount} [Press R to recall]</div>`
        : '';

      dashboardEl.innerHTML = `
        <div style="background: rgba(0,0,0,0.84); padding: 12px 14px; border-radius: 10px; border: 2px solid #00ff00; max-width: 340px;">
          <h3 style="color: #00ff00; margin: 0 0 8px 0; font-size: 14px;">⚔️ COMBAT DASHBOARD</h3>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; font-size: 12px;">
            <div>
              <strong style="color: #00ff00;">FORTUNATO</strong><br>
              🤖 Mechas: ${this.combatStats.totalPlayerMechas}<br>
              🚜 Tanks: ${this.combatStats.totalPlayerTanks}<br>
              🪖 Troops: ${this.combatStats.totalPlayerSoldiers}K<br>
              <span style="color: #00ff00; font-size: 10px;">${fortunatoDots}</span>
            </div>
            <div>
              <strong style="color: #ff4444;">MONTRESSOR</strong><br>
              🏰 Bastions: ${this.combatStats.enemyContinentStrength}K<br>
              💀 Troops: ${this.combatStats.totalMontressorSoldiers}K<br>
              <span style="color: #ff4444; font-size: 10px;">${montressorDots}</span>
            </div>
          </div>
          ${marmadukeLine}
          ${orbitLine}
          <div style="margin-top: 8px; padding-top: 8px; border-top: 1px solid rgba(0,255,0,0.4); font-size: 12px;">
            🌍 Continents: ${fortunatoContinents}/${totalContinents} (${((fortunatoContinents/Math.max(1,totalContinents))*100).toFixed(0)}%)<br>
            🗺️ Regions: ${fortunatoRegions}/${totalRegions} (${((fortunatoRegions/Math.max(1,totalRegions))*100).toFixed(1)}%)
            ${wineRate > 0 ? `<br>🍷 Vineyards: +${wineRate.toFixed(1)} wine/sec` : ''}
          </div>
        </div>
      `;
    }
  }
  
  createCaptureEffect(continent) {
    // Parent expanding capture ring directly to this.effectsLayer (planet-local space!)
    if (!continent || !continent.mesh) return;
    const parent = this.effectsLayer || this.planet || this.scene;
    const position = continent.mesh.position.clone().normalize().multiplyScalar(40.7);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(2.5, 3.2, 32),
      new THREE.MeshBasicMaterial({ color: 0x00ff66, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
    );
    ring.position.copy(position);
    ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), position.clone().normalize());
    parent.add(ring);

    const startTime = Date.now();
    const duration = 1400;
    const animate = () => {
      const progress = (Date.now() - startTime) / duration;
      if (progress < 1) {
        ring.scale.setScalar(1 + progress * 2.2);
        ring.material.opacity = 0.9 * (1 - progress);
        requestAnimationFrame(animate);
      } else {
        parent.remove(ring);
        ring.geometry.dispose();
        ring.material.dispose();
      }
    };
    animate();
  }
  
  createLossEffect(continent) {
    if (!continent || !continent.mesh) return;
    const parent = this.effectsLayer || this.planet || this.scene;
    const position = continent.mesh.position.clone().normalize().multiplyScalar(40.7);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(2.5, 3.2, 32),
      new THREE.MeshBasicMaterial({ color: 0xff2222, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
    );
    ring.position.copy(position);
    ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), position.clone().normalize());
    parent.add(ring);

    const startTime = Date.now();
    const duration = 1400;
    const animate = () => {
      const progress = (Date.now() - startTime) / duration;
      if (progress < 1) {
        ring.scale.setScalar(1 + progress * 2.2);
        ring.material.opacity = 0.9 * (1 - progress);
        requestAnimationFrame(animate);
      } else {
        parent.remove(ring);
        ring.geometry.dispose();
        ring.material.dispose();
      }
    };
    animate();
  }
  
  // === RIGHT-SIDE TACTICAL DECISION & DIALOGUE BOX + ARMY ASSIGNMENT SYSTEM ===

  createRightPaneCommandBox() {
    const existing = document.getElementById('phase2-command-box');
    if (existing) existing.remove();

    const box = document.createElement('div');
    box.id = 'phase2-command-box';
    box.style.cssText = `
      position: fixed;
      top: 20px;
      right: 312px;
      width: 310px;
      z-index: 1200;
      background: rgba(6, 14, 24, 0.93);
      border: 2px solid #00ffff;
      border-radius: 10px;
      padding: 10px 12px;
      box-shadow: 0 0 22px rgba(0, 255, 255, 0.3);
      font-family: 'Orbitron', monospace;
      color: #e8f8ff;
      pointer-events: auto;
    `;
    document.body.appendChild(box);
    this.commandBox = box;
    this.renderCommandBox();
  }

  triggerAttackCommand() {
    const available = this.armySystem.getAvailableGenerals();
    if (available.length === 0) {
      const orbital = this.armySystem.getOrbitalGenerals();
      if (orbital.length > 0) {
        this.gameManager.showNotification(
          `🛰️ ${orbital.length} general(s) in orbit — press R to recall (costs wine)`,
          'warning'
        );
      } else {
        this.gameManager.showNotification('❌ All generals deployed or garrisoned! Press G to release a garrison.', 'danger');
      }
      this.renderCommandBox();
      return;
    }
    this.showGeneralSelectionMenu(available);
  }

  cycleTacticalDoctrine() {
    const doctrines = ['blitzkrieg', 'schwerpunkt', 'kesselschlacht'];
    const idx = Math.max(0, doctrines.indexOf(this.tacticalStrategy));
    this.tacticalStrategy = doctrines[(idx + 1) % doctrines.length];
    this.gameManager.showNotification(`🎖️ Tactical Doctrine switched to ${this.tacticalStrategy.toUpperCase()}`, 'info');
    this.renderCommandBox();
  }

  renderCommandBox() {
    const box = this.commandBox || document.getElementById('phase2-command-box');
    if (!box || !this.isActive) return;

    // 1. Active General / Target Assault Decision Dialogue ([A] / [B])
    if (this.generalSelectionState) {
      const st = this.generalSelectionState;
      const isGen = st.mode === 'selecting_general';
      const title = isGen
        ? '⚔️ ATTACK COMMAND: SELECT GENERAL'
        : `🎯 TARGET FOR ${st.selectedGeneral?.displayName || 'ARMY'}`;
      const items = isGen ? st.generals : st.continents;
      const activeIdx = isGen ? st.currentIndex : st.continentIndex;

      let rowsHtml = '';
      items.forEach((item, i) => {
        const active = i === activeIdx;
        const border = active ? '2px solid #00ff66' : '1px solid rgba(0,255,255,0.28)';
        const bg = active ? 'rgba(0, 255, 102, 0.18)' : 'rgba(255, 255, 255, 0.04)';
        let label = '';
        let sub = '';
        if (isGen) {
          label = `[${i + 1}] ${item.displayName || item.name}`;
          const hp = item.mecha ? `${Math.floor(item.mecha.hitpoints)}/${Math.floor(item.mecha.maxHitpoints)} HP` : '';
          sub = `${item.militaryRank} · ${item.helperType || 'SUPREME'} (Rk ${item.talentRank}) · ${hp}`;
        } else {
          label = `[${i + 1}] ${item.originalName || item.name}`;
          const redK = Math.round(item.enemyStrength || 0);
          const blueK = Math.round(item.marmadukeStrength || 0);
          sub = `Hostile: ${redK}K${blueK > 0 ? ` + ${blueK}K Blue` : ''}${item.isVineyard ? ' · 🍷 Vineyard' : ''}`;
        }
        rowsHtml += `
          <button data-p2-pick="${i}" style="display:block;width:100%;text-align:left;margin:4px 0;padding:6px 8px;background:${bg};border:${border};border-radius:6px;color:#fff;cursor:pointer;font-family:'Orbitron',monospace;">
            <div style="font-size:11px;font-weight:bold;color:${active ? '#00ff88' : '#aaddff'};">${active ? '▶ ' : ''}${label}</div>
            <div style="font-size:9px;color:#b8d0e0;margin-top:2px;">${sub}</div>
          </button>
        `;
      });

      box.innerHTML = `
        <div style="font-size:11px;font-weight:bold;color:#00ff88;border-bottom:1px solid rgba(0,255,255,0.35);padding-bottom:5px;margin-bottom:6px;">
          ${title}
        </div>
        <div style="max-height:210px;overflow-y:auto;">${rowsHtml}</div>
        <div style="font-size:9px;color:#88ccff;margin-top:6px;text-align:center;">
          [←→/↑↓] Cycle · [1-${Math.min(9, items.length)}] Pick · [Enter] Confirm · [ESC] Cancel
        </div>
      `;

      box.querySelectorAll('[data-p2-pick]').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.getAttribute('data-p2-pick'));
          if (isGen) {
            st.currentIndex = idx;
            this.showContinentSelection(st.generals[idx]);
          } else {
            st.continentIndex = idx;
            this.confirmGeneralTargetAttack();
          }
        });
      });
      return;
    }

    // 2. Active Garrison Manager Decision Dialogue ([G])
    if (this.garrisonSelectionState) {
      const st = this.garrisonSelectionState;
      let rowsHtml = '';
      st.continents.forEach((c, i) => {
        const active = i === st.index;
        const border = active ? '2px solid #ffdd44' : '1px solid rgba(0,255,255,0.28)';
        const bg = active ? 'rgba(255, 220, 60, 0.16)' : 'rgba(255, 255, 255, 0.04)';
        const gar = Math.floor(c.localGarrison || 0);
        const cmdr = c.garrisonedArmy?.general
          ? `🛡️ ${c.garrisonedArmy.general.displayName} (Recall)`
          : `Local militia ${gar}K @ 50-80% (Assign)`;
        rowsHtml += `
          <button data-p2-gar="${i}" style="display:block;width:100%;text-align:left;margin:4px 0;padding:6px 8px;background:${bg};border:${border};border-radius:6px;color:#fff;cursor:pointer;font-family:'Orbitron',monospace;">
            <div style="font-size:11px;font-weight:bold;color:${active ? '#ffdd55' : '#aaddff'};">${active ? '▶ ' : ''}[${i + 1}] ${c.originalName || c.name}</div>
            <div style="font-size:9px;color:#b8d0e0;margin-top:2px;">${cmdr}</div>
          </button>
        `;
      });

      box.innerHTML = `
        <div style="font-size:11px;font-weight:bold;color:#ffdd44;border-bottom:1px solid rgba(255,220,60,0.4);padding-bottom:5px;margin-bottom:6px;">
          🛡️ GARRISON COMMAND (HELD CONTINENTS)
        </div>
        <div style="max-height:210px;overflow-y:auto;">${rowsHtml}</div>
        <div style="font-size:9px;color:#88ccff;margin-top:6px;text-align:center;">
          [←→/↑↓] Cycle · [1-${Math.min(9, st.continents.length)}] Pick · [Enter] Assign/Recall · [ESC] Close
        </div>
      `;

      box.querySelectorAll('[data-p2-gar]').forEach(btn => {
        btn.addEventListener('click', () => {
          st.index = Number(btn.getAttribute('data-p2-gar'));
          this.confirmGarrisonToggle();
        });
      });
      return;
    }

    // 3. Idle Ready Command Dock (compact interactive tactical strip!)
    const availN = this.armySystem ? this.armySystem.getAvailableGenerals().length : 0;
    const orbN = this.armySystem ? this.armySystem.getOrbitalGenerals().length : 0;
    const doc = (this.tacticalStrategy || 'blitzkrieg').toUpperCase();
    const btnCss = 'padding:4px 6px;font-size:9px;border-radius:5px;cursor:pointer;font-family:Orbitron,monospace;font-weight:bold;color:#fff;border:1px solid rgba(0,255,255,0.45);background:rgba(0,180,255,0.16);';

    box.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;font-size:10px;color:#00ffff;margin-bottom:6px;border-bottom:1px solid rgba(0,255,255,0.28);padding-bottom:4px;">
        <strong>⚔️ COMMAND DECISIONS</strong>
        <span style="color:#ffdd55;font-size:9px;">${doc}</span>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;">
        <button data-p2-cmd="attack" style="${btnCss}border-color:#00ff66;background:rgba(0,255,100,0.18);">[A/B] Attack (${availN})</button>
        <button data-p2-cmd="garrison" style="${btnCss}border-color:#ffdd44;background:rgba(255,215,0,0.16);">[G] Garrison</button>
        <button data-p2-cmd="unorthodox" style="${btnCss}border-color:#ff8844;background:rgba(255,120,40,0.18);">[U] Unorthodox</button>
        <button data-p2-cmd="recall" style="${btnCss}border-color:#ffaa22;background:rgba(255,160,30,0.16);">[R] Recall (${orbN})</button>
        <button data-p2-cmd="wine" style="${btnCss}border-color:#ff55cc;background:rgba(220,50,180,0.18);">[W] Wine Frenzy</button>
        <button data-p2-cmd="psionic" style="${btnCss}border-color:#aa66ff;background:rgba(140,70,255,0.20);">[Shift+P] Psionic</button>
      </div>
      <div style="margin-top:5px;display:flex;justify-content:space-between;align-items:center;font-size:8px;color:#88bbcc;">
        <span>[T] Cycle Doctrine · [M] Shuffle Music</span>
        <button data-p2-cmd="doctrine" style="padding:2px 6px;font-size:8px;border-radius:4px;cursor:pointer;background:rgba(255,255,255,0.08);color:#ffdd55;border:1px solid rgba(255,220,80,0.4);font-family:Orbitron,monospace;">[T] Switch</button>
      </div>
    `;

    box.querySelectorAll('[data-p2-cmd]').forEach(btn => {
      btn.addEventListener('click', () => {
        const cmd = btn.getAttribute('data-p2-cmd');
        if (cmd === 'attack') this.triggerAttackCommand();
        else if (cmd === 'garrison') this.showGarrisonMenu();
        else if (cmd === 'unorthodox') {
          const av = this.armySystem.getAvailableGenerals();
          if (av.length > 0) this.showUnorthodoxDeployment(av);
          else this.triggerAttackCommand();
        }
        else if (cmd === 'recall') this.recallOrbitalGeneral();
        else if (cmd === 'wine') this.feedWineToCreatures();
        else if (cmd === 'psionic') this.triggerPsionicWave();
        else if (cmd === 'doctrine') this.cycleTacticalDoctrine();
      });
    });
  }

  confirmGeneralTargetAttack() {
    if (!this.generalSelectionState || this.generalSelectionState.mode !== 'selecting_target') return;
    const general = this.generalSelectionState.selectedGeneral;
    const army = this.generalSelectionState.selectedArmy;
    const target = this.generalSelectionState.continents[this.generalSelectionState.continentIndex];
    if (!general || !army || !target) {
      this.cancelSelection(false);
      return;
    }
    army.continent = target;
    const targetName = target.originalName || target.name || 'Unknown';
    const armySize = army.soldiers ? Math.floor(army.soldiers / 1000) : 100;
    this.gameManager.showNotification(
      `⚔️ ${general.displayName} attacks ${targetName} with ${armySize}K soldiers!`,
      'success'
    );
    this.tacticalCombat.orderAttack(army, target);
    this.cancelSelection(false);
  }
  
  showGeneralSelectionMenu(generals) {
    if (!this.generalSelectionState) {
      this.generalSelectionState = {
        generals: generals,
        currentIndex: 0,
        mode: 'selecting_general'
      };
    }

    this.renderCommandBox();

    if (!this.generalSelectHandler) {
      this.generalSelectHandler = (e) => {
        if (!this.generalSelectionState) return;
        const st = this.generalSelectionState;
        const isGen = st.mode === 'selecting_general';
        const items = isGen ? st.generals : st.continents;

        // Direct number key selection [1-9]
        if (e.key >= '1' && e.key <= '9') {
          const pick = Number(e.key) - 1;
          if (pick < items.length) {
            e.preventDefault();
            if (isGen) {
              st.currentIndex = pick;
              this.showContinentSelection(st.generals[pick]);
            } else {
              st.continentIndex = pick;
              this.confirmGeneralTargetAttack();
            }
            return;
          }
        }

        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          e.preventDefault();
          if (isGen) {
            st.currentIndex = (st.currentIndex - 1 + st.generals.length) % st.generals.length;
          } else {
            st.continentIndex = (st.continentIndex - 1 + st.continents.length) % st.continents.length;
          }
          this.renderCommandBox();
          return;
        }

        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          e.preventDefault();
          if (isGen) {
            st.currentIndex = (st.currentIndex + 1) % st.generals.length;
          } else {
            st.continentIndex = (st.continentIndex + 1) % st.continents.length;
          }
          this.renderCommandBox();
          return;
        }

        if (e.key === 'Enter') {
          e.preventDefault();
          if (isGen) {
            this.showContinentSelection(st.generals[st.currentIndex]);
          } else if (st.mode === 'selecting_target') {
            this.confirmGeneralTargetAttack();
          }
          return;
        }

        if (e.key === 'Escape') {
          e.preventDefault();
          this.cancelSelection(true);
        }
      };

      window.addEventListener('keydown', this.generalSelectHandler);
    }
  }
  
  showContinentSelection(general) {
    const army = this.armySystem.createMobileArmy(general);
    if (!army) {
      this.gameManager.showNotification(`❌ Failed to create army for ${general.displayName}`, 'danger');
      this.cancelSelection(false);
      return;
    }

    general.assignedArmy = army;
    const enemyTargets = this.continents.filter(c => c.controlledBy === 'enemy' || c.controlledBy === 'contested');

    if (enemyTargets.length === 0) {
      this.gameManager.showNotification(`✓ ${general.displayName} ready, but no enemy territories remain!`, 'warning');
      this.cancelSelection(false);
      return;
    }

    this.generalSelectionState.mode = 'selecting_target';
    this.generalSelectionState.selectedGeneral = general;
    this.generalSelectionState.selectedArmy = army;
    this.generalSelectionState.continents = enemyTargets;
    this.generalSelectionState.continentIndex = 0;

    this.renderCommandBox();
  }
  
  cancelSelection(showMessage = true) {
    if (this.generalSelectHandler) {
      window.removeEventListener('keydown', this.generalSelectHandler);
      this.generalSelectHandler = null;
    }
    this.generalSelectionState = null;
    this.renderCommandBox();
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
    
    if (this.planet) this.planet.add(marker);
    else this.scene.add(marker);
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
    
    // Auto-defend: use existing garrison commander first, else summon available reserve general, else fight as leaderless local garrison (50-80% eff)!
    if (target.garrisonedArmy && target.garrisonedArmy.general && !target.garrisonedArmy.general.isDead && !target.garrisonedArmy.general.isInOrbit) {
      target.enemyStrength = Math.max(target.enemyStrength || 0, Math.round((army.strength || 40000) / 1000));
      this.tacticalCombat.orderAttack(target.garrisonedArmy, target);
      return;
    }

    const availableGenerals = this.armySystem.getAvailableGenerals().filter(g => !g.isFortunato);
    if (availableGenerals.length > 0) {
      const defender = availableGenerals[0];
      const defenderArmy = this.armySystem.createMobileArmy(defender, target);
      if (defenderArmy) {
        defenderArmy.continent = target;
        target.enemyStrength = Math.max(target.enemyStrength || 0, Math.round((army.strength || 40000) / 1000));
        this.gameManager.showNotification(
          `✓ ${defender.displayName} deploys to defend ${target.originalName || target.name}!`,
          'success'
        );
        this.tacticalCombat.orderAttack(defenderArmy, target);
      }
    } else {
      // Leaderless local population garrison fights at 50%-80% effectiveness!
      target.controlledBy = 'contested';
      target.enemyStrength = Math.max(target.enemyStrength || 0, Math.round((army.strength || 35000) / 1000));
      this.tacticalCombat.deployForces(target, null);
      this.gameManager.showNotification(
        `🛡️ Local militia garrison (${Math.floor(target.localGarrison || 20)}K) defends ${target.originalName || target.name} without a general (50-80% eff)!`,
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
    // Explicit Earth-geography Adjacency Graph (fixes broken distance < 20 bug on R=40 sphere!)
    if (!continent || !this.continents) return [];
    const names = this.CONTINENT_ADJACENCY?.[continent.name];
    if (names && names.length > 0) {
      return this.continents.filter(c => c !== continent && names.includes(c.name));
    }
    // Fallback angular distance (< 1.45 rad)
    return this.continents.filter(other => {
      if (other === continent) return false;
      return this.getSphericalDistance(continent.position, other.position) < 1.45;
    });
  }
  
  executeAttack(army, targetContinent) {
    if (army.status === 'attacking' && army.destination === targetContinent) return;
    const generalName = army.general.displayName || army.general.name;
    const continentName = targetContinent.originalName || targetContinent.name || 'Unknown Territory';
    this.gameManager.showNotification(`⚔️ ${generalName} attacks ${continentName}!`, 'success');
    this.tacticalCombat.orderAttack(army, targetContinent);
  }
  
  cancelAttack() {
    if (this.attackKeyHandler) {
      window.removeEventListener('keydown', this.attackKeyHandler);
      this.attackKeyHandler = null;
    }
    this.attackState = null;
  }
  
  showUnorthodoxDeployment(generals) {
    const general = generals[0];
    const generalName = general.displayName || general.name;

    const enemies = this.continents.filter(c => c.controlledBy === 'enemy');
    if (enemies.length === 0) {
      this.gameManager.showNotification('No enemy territories remaining!', 'info');
      return;
    }

    enemies.sort((a, b) => ((a.enemyStrength || 0) + (a.marmadukeStrength || 0)) - ((b.enemyStrength || 0) + (b.marmadukeStrength || 0)));

    // Use shared C-kernel miscalculation probability based on talent rank!
    const miscalcChance = (typeof window !== 'undefined' && window.CASK && typeof window.CASK.miscalc_chance === 'function')
      ? window.CASK.miscalc_chance(general.talentRank || 1)
      : Math.max(0.0, general.talentRank <= 2 ? 0.15 : (general.talentRank === 3 ? 0.08 : 0.0));

    let target;
    if (Math.random() < miscalcChance && enemies.length > 1) {
      const badTargets = enemies.slice(Math.floor(enemies.length / 2));
      target = badTargets[Math.floor(Math.random() * badTargets.length)];
      const targetName = target.originalName || target.name;
      const strK = Math.round((target.enemyStrength || 0) + (target.marmadukeStrength || 0));
      this.gameManager.showNotification(
        `⚠️ ${generalName} MISCALCULATED (Rk ${general.talentRank})! Dropping onto fortified ${targetName} (${strK}K)!`,
        'warning'
      );
    } else {
      target = enemies[0];
      const targetName = target.originalName || target.name;
      const totalHostile = (target.enemyStrength || 0) + (target.marmadukeStrength || 0);

      // FIXED: enemyStrength is in K scale (~20-120), NOT raw soldier count — only auto-capture truly undefended (< 5K)!
      if (totalHostile < 5) {
        this.gameManager.showNotification(
          `✓ ${generalName} seizes undefended ${targetName}! +${CONFIG.CONTINENT_CAPTURED_POINTS} pts`,
          'success'
        );
        this.captureContinent(target);
        return;
      }

      this.gameManager.showNotification(
        `🎯 ${generalName} executes unorthodox drop onto weakest enemy: ${targetName} (${Math.round(totalHostile)}K)!`,
        'success'
      );
    }

    const army = this.armySystem.createMobileArmy(general, this.headquarters);
    if (army) {
      this.tacticalCombat.orderAttack(army, target);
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

  // ================================================================================
  // DEFERRED STRATEGY SYSTEMS (100% WIRED IN v5.20 OVERHAUL)
  // 1. G-Key Garrison Manager + Asymptotic Local Population Growth (cask_garrison_growth)
  // 2. Field Marshal Marmaduke Hammerhead 50% Event (Balloon Hoax + 3D Cosmic Dirigible + Blue Corps)
  // 3. Fortunato Supreme Generalissimo Smart Positioning AI
  // 4. Surface & Orbital Visual Position Beacons
  // 5. 3D Retreat-to-Orbit Trajectory Arcs
  // 6. Read-Only Telemetry Snapshot (window.__CASK_STATE)
  // ================================================================================

  updateLocalGarrisons(deltaTime) {
    const now = Date.now();
    if (now - (this.lastGarrisonUpdate || 0) < 1000) return;
    this.lastGarrisonUpdate = now;

    for (const c of this.continents) {
      if (c.controlledBy !== 'fortunato') continue;
      if (!c.capturedAt) c.capturedAt = now;
      const elapsedSec = Math.max(0, (now - c.capturedAt) / 1000);
      const targetGar = (typeof window !== 'undefined' && window.CASK && typeof window.CASK.garrison_growth === 'function')
        ? window.CASK.garrison_growth(elapsedSec, 0.015)
        : 100 * (1 - Math.exp(-0.015 * elapsedSec));
      const prev = c.localGarrison || 0;
      const next = Math.max(prev, Math.min(100, targetGar));
      const gain = next - prev;
      c.localGarrison = next;
      // Local militia relieves elite assault forces back into Fortunato's main reserve!
      if (gain > 0.25) {
        this.fortunatoSoldiers = (this.fortunatoSoldiers || 0) + gain * 0.004;
      }
    }
  }

  confirmGarrisonToggle() {
    if (!this.garrisonSelectionState) return;
    const st = this.garrisonSelectionState;
    const c = st.continents[st.index];
    if (!c) {
      this.cancelGarrisonSelection(false);
      return;
    }
    if (c.garrisonedArmy && c.garrisonedArmy.general) {
      const gName = c.garrisonedArmy.general.displayName;
      this.armySystem.releaseGarrison(c);
      this.gameManager.showNotification(`✓ ${gName} recalled from ${c.originalName} garrison to mobile reserve!`, 'success');
    } else {
      const avail = this.armySystem.getAvailableGenerals().filter(g => !g.isFortunato);
      if (avail.length > 0) {
        this.armySystem.assignGeneralToContinent(avail[0], c);
      } else {
        this.gameManager.showNotification('No reserve generals available to assign to garrison!', 'warning');
      }
    }
    this.cancelGarrisonSelection(false);
  }

  showGarrisonMenu() {
    const held = this.continents.filter(c => c.controlledBy === 'fortunato');
    if (held.length === 0) {
      this.gameManager.showNotification('No liberated continents to garrison yet!', 'warning');
      return;
    }

    this.garrisonSelectionState = {
      continents: held,
      index: 0
    };
    this.renderCommandBox();

    if (!this.garrisonKeyHandler) {
      this.garrisonKeyHandler = (e) => {
        if (!this.garrisonSelectionState) return;
        const st = this.garrisonSelectionState;
        if (e.key >= '1' && e.key <= '9') {
          const pick = Number(e.key) - 1;
          if (pick < st.continents.length) {
            e.preventDefault();
            st.index = pick;
            this.confirmGarrisonToggle();
            return;
          }
        }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          e.preventDefault();
          st.index = (st.index - 1 + st.continents.length) % st.continents.length;
          this.renderCommandBox();
        } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          e.preventDefault();
          st.index = (st.index + 1) % st.continents.length;
          this.renderCommandBox();
        } else if (e.key === 'Enter') {
          e.preventDefault();
          this.confirmGarrisonToggle();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          this.cancelGarrisonSelection(true);
        }
      };
      window.addEventListener('keydown', this.garrisonKeyHandler);
    }
  }

  cancelGarrisonSelection(showMsg = false) {
    if (this.garrisonKeyHandler) {
      window.removeEventListener('keydown', this.garrisonKeyHandler);
      this.garrisonKeyHandler = null;
    }
    this.garrisonSelectionState = null;
    this.renderCommandBox();
    if (showMsg) {
      this.gameManager.showNotification('Garrison manager closed', 'info');
    }
  }

  // === HIGH PRIORITY DEFERRED #1: FIELD MARSHAL MARMADUKE HAMMERHEAD (50% EVENT) ===
  checkMarmadukeTrigger() {
    if (this.marmadukeTriggered || !this.continents || this.continents.length === 0) return;
    const capturedContinents = this.continents.filter(c => c.controlledBy === 'fortunato').length;
    const ratio = capturedContinents / this.continents.length;
    if (ratio >= 0.50 || capturedContinents >= 4) {
      this.triggerMarmadukeEvent();
    }
  }

  triggerMarmadukeEvent() {
    if (this.marmadukeTriggered) return;
    this.marmadukeTriggered = true;
    this.marmadukeActive = true;

    this.marmadukeGeneral = {
      id: 'gen-marmaduke',
      name: 'Field Marshal Marmaduke Hammerhead',
      effectiveness: (typeof window !== 'undefined' && window.CASK && typeof window.CASK.marmaduke_effectiveness === 'function')
        ? window.CASK.marmaduke_effectiveness()
        : 0.75,
      position: { lat: 0.4, lon: 0.0, altitude: 220 }
    };

    // Reinforce remaining Montressor continents with Blue Cosmic Corps (0x3399ff)
    const enemyTargets = this.continents.filter(c => c.controlledBy !== 'fortunato');
    enemyTargets.forEach(c => {
      c.marmadukeStrength = (c.marmadukeStrength || 0) + 45;
      c.enemyStrength = Math.max(c.enemyStrength || 0, 25);
    });

    // Dramatic counter-drop onto 1 non-HQ Fortunato continent to create genuine mid-game strategic tension!
    const counterTargets = this.continents.filter(c => c.controlledBy === 'fortunato' && c !== this.headquarters);
    if (counterTargets.length > 0) {
      const dropTarget = counterTargets[Math.floor(Math.random() * counterTargets.length)];
      dropTarget.marmadukeStrength = 55;
      dropTarget.controlledBy = 'contested';
      dropTarget.controlProgress = 50;
      if (this.tacticalCombat) {
        this.tacticalCombat.deployForces(dropTarget, dropTarget.garrisonedArmy || null);
      }
    }

    this.createCosmicDirigible();
    this.showBalloonHoaxCutscene();
    this.updateForceDots(true);
    this.updateCentralizedForces();

    window.sfxManager?.hazardAlert?.();
    this.gameManager.showNotification(
      `🎈 COSMIC INTERVENTION! Field Marshal Marmaduke Hammerhead's Blue Corps descends from the Greater Magellanic Cloud!`,
      'danger'
    );
  }

  createCosmicDirigible() {
    if (!this.planet) return;
    if (this.marmadukeDirigible && this.marmadukeDirigible.parent) {
      this.marmadukeDirigible.parent.remove(this.marmadukeDirigible);
    }

    // Hindenburg-class armored Cosmic Dirigible (hull + tail fins + underslung command gondola + glowing cobalt engines)
    const dirigible = new THREE.Group();
    const hullMat = new THREE.MeshStandardMaterial({
      color: 0x4488cc,
      emissive: 0x113366,
      emissiveIntensity: 0.7,
      metalness: 0.75,
      roughness: 0.25
    });
    const hull = new THREE.Mesh(new THREE.SphereGeometry(2.2, 20, 14), hullMat);
    hull.scale.set(2.4, 0.9, 0.9);
    dirigible.add(hull);

    // Armored dorsal & lateral stabilizer fins
    const finMat = new THREE.MeshStandardMaterial({ color: 0x225599, emissive: 0x1144aa, emissiveIntensity: 0.6 });
    const vFin = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.8, 0.16), finMat);
    vFin.position.set(-4.0, 0, 0);
    dirigible.add(vFin);
    const hFin = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.16, 2.8), finMat);
    hFin.position.set(-4.0, 0, 0);
    dirigible.add(hFin);

    // Underslung armored command gondola
    const gondola = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.75, 0.9),
      new THREE.MeshStandardMaterial({ color: 0x1a2a44, emissive: 0x3399ff, emissiveIntensity: 0.8 })
    );
    gondola.position.set(0.3, -2.0, 0);
    dirigible.add(gondola);

    // Glowing cosmic engine thrusters
    const thrusterMat = new THREE.MeshBasicMaterial({ color: 0x66ddff });
    for (const zOff of [-0.7, 0.7]) {
      const thruster = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.4, 8), thrusterMat);
      thruster.rotation.z = Math.PI / 2;
      thruster.position.set(-5.3, -0.4, zOff);
      dirigible.add(thruster);
    }

    const beaconLight = new THREE.PointLight(0x3399ff, 6, 30);
    beaconLight.position.set(0, -2.5, 0);
    dirigible.add(beaconLight);

    this.marmadukeOrbitAngle = 0;
    dirigible.position.copy(this.sphericalToCartesian(52, 0.35, 0));
    this.planet.add(dirigible);
    this.marmadukeDirigible = dirigible;
  }

  updateCosmicDirigible(deltaTime) {
    if (!this.marmadukeDirigible || !this.marmadukeActive) return;
    this.marmadukeOrbitAngle = (this.marmadukeOrbitAngle || 0) + deltaTime * 0.38;
    const lat = 0.35 * Math.sin(this.marmadukeOrbitAngle * 0.7);
    const lon = this.marmadukeOrbitAngle;
    const altR = 50.5 + Math.sin(this.marmadukeOrbitAngle * 1.5) * 1.2;
    const pos = this.sphericalToCartesian(altR, lat, lon);
    const nextPos = this.sphericalToCartesian(altR, 0.35 * Math.sin((this.marmadukeOrbitAngle + 0.05) * 0.7), lon + 0.05);
    this.marmadukeDirigible.position.copy(pos);
    this.marmadukeDirigible.lookAt(nextPos);
    this.marmadukeDirigible.rotateY(-Math.PI / 2);
  }

  showBalloonHoaxCutscene() {
    const existing = document.getElementById('balloon-hoax-modal');
    if (existing) existing.remove();

    const modal = document.createElement('div');
    modal.id = 'balloon-hoax-modal';
    modal.style.cssText = `
      position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%);
      width: 640px; max-width: 90vw; z-index: 15000;
      background: linear-gradient(180deg, #1b1710 0%, #0d1524 100%);
      border: 4px solid #66ccff; border-radius: 14px; padding: 26px 30px;
      box-shadow: 0 0 45px rgba(51, 153, 255, 0.75);
      color: #f4ead2; font-family: Georgia, serif; text-align: center; pointer-events: auto;
    `;
    modal.innerHTML = `
      <div style="font-family: 'Orbitron', sans-serif; color: #66ccff; font-size: 12px; letter-spacing: 3px; margin-bottom: 6px;">
        THE NEW-YORK SUN — SPECIAL INTERPLANETARY EDITION
      </div>
      <h2 style="margin: 4px 0 10px 0; color: #ffd700; font-size: 24px; text-transform: uppercase; letter-spacing: 1px;">
        ASTOUNDING NEWS BY EXPRESS, VIA NORFOLK!
      </h2>
      <div style="font-size: 15px; color: #99ddff; font-style: italic; margin-bottom: 14px;">
        "The Greater Magellanic Cloud Crossed in Seventy-Five Hours!<br>
        Signal Triumph of Field Marshal Marmaduke Hammerhead's Cosmic Dirigible!"
      </div>
      <p style="font-size: 13px; line-height: 1.6; color: #e8e0cc; margin-bottom: 16px;">
        Summoned by House Montressor's desperate distress beacons, <strong style="color:#66ccff;">Field Marshal Marmaduke Hammerhead</strong>
        has descended into planetary orbit aboard his Hindenburg-class Armored Cosmic Dirigible!
        Fresh <strong style="color:#3399ff;">Blue Cosmic Regiments (75% combat effectiveness)</strong> are reinforcing Montressor bastions across the globe!
      </p>
      <button id="dismiss-balloon-hoax" style="
        padding: 10px 26px; background: #1e66cc; border: 2px solid #99ddff; border-radius: 8px;
        color: #fff; font-family: 'Orbitron', sans-serif; font-size: 13px; cursor: pointer;
      ">ENGAGE THE DIRIGIBLE FLEET [SPACE / ENTER]</button>
    `;
    document.body.appendChild(modal);

    const dismiss = () => {
      window.removeEventListener('keydown', keyDismiss);
      if (modal.parentNode) modal.remove();
    };
    const keyDismiss = (e) => {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape') {
        e.preventDefault();
        dismiss();
      }
    };
    window.addEventListener('keydown', keyDismiss);
    document.getElementById('dismiss-balloon-hoax')?.addEventListener('click', dismiss);

    // Auto-dismiss after 9 seconds so automated runs never stall
    setTimeout(dismiss, 9000);
  }

  // === HIGH PRIORITY DEFERRED #2: FORTUNATO SMART POSITIONING AI ===
  findDensestFortunatoCluster() {
    const pts = [];
    for (const c of this.continents) {
      if (c.controlledBy === 'fortunato') pts.push({ lat: c.position.lat, lon: c.position.lon, w: 3 });
    }
    for (const u of [...this.playerMechas, ...this.playerTanks, ...this.battleCreatures]) {
      if (u.health > 0 && u.surfacePosition) pts.push({ lat: u.surfacePosition.lat, lon: u.surfacePosition.lon, w: 1 });
    }
    if (pts.length === 0) return { lat: this.exitPoint?.lat || 0, lon: this.exitPoint?.lon || 0 };
    const sumVec = new THREE.Vector3();
    for (const p of pts) {
      sumVec.addScaledVector(this.sphericalToCartesian(1, p.lat, p.lon), p.w);
    }
    if (sumVec.lengthSq() < 0.0001) return { lat: 0, lon: 0 };
    sumVec.normalize();
    return {
      lat: Math.asin(Math.max(-1, Math.min(1, sumVec.y))),
      lon: Math.atan2(sumVec.z, sumVec.x)
    };
  }

  updateFortunatoAI(deltaTime) {
    const fortunato = this.fortunato;
    if (!fortunato || fortunato.isDead || fortunato.isInOrbit) return;

    const now = Date.now();
    if (now - (this.lastFortunatoAIUpdate || 0) >= 2000) {
      this.lastFortunatoAIUpdate = now;

      // Scan active tactical battles for close-call engagements (0.65 <= powerRatio <= 1.35)
      let closeCallContinent = null;
      const survivable = !fortunato.mecha || fortunato.mecha.hitpoints > fortunato.mecha.maxHitpoints * 0.35;
      if (survivable && this.tacticalCombat && this.tacticalCombat.activeBattles) {
        let bestCloseness = Infinity;
        this.tacticalCombat.activeBattles.forEach((battle, cont) => {
          const ratio = battle.powerRatio || 1.0;
          if (ratio >= 0.65 && ratio <= 1.35) {
            const closeness = Math.abs(1.0 - ratio);
            if (closeness < bestCloseness) {
              bestCloseness = closeness;
              closeCallContinent = cont;
            }
          }
        });
      }

      if (closeCallContinent) {
        if (fortunato.interceptingContinent !== closeCallContinent) {
          fortunato.interceptingContinent = closeCallContinent;
          this.gameManager.showNotification(
            `👑 Generalissimo Fortunato (8X Supreme Mecha) rushes to turn the tide at ${closeCallContinent.originalName}!`,
            'success'
          );
        }
        fortunato.targetPosition = { lat: closeCallContinent.position.lat, lon: closeCallContinent.position.lon };
      } else {
        fortunato.interceptingContinent = null;
        fortunato.targetPosition = this.findDensestFortunatoCluster();
      }
    }

    // Smoothly glide Fortunato toward his target position on the sphere
    if (fortunato.targetPosition && fortunato.position) {
      const step = Math.min(1, deltaTime * 1.4);
      fortunato.position.lat += (fortunato.targetPosition.lat - fortunato.position.lat) * step;
      fortunato.position.lon += (fortunato.targetPosition.lon - fortunato.position.lon) * step;
    }
  }

  // === LOW PRIORITY DEFERRED #9: SURFACE & ORBITAL VISUAL BEACONS ===
  updateVisualBeacons(deltaTime) {
    if (!this.beaconGroup || !this.planet) return;
    const now = Date.now() * 0.003;

    // Pulse HQ shaft ring
    if (this.hqRing) {
      this.hqRing.scale.setScalar(1.0 + Math.sin(now * 1.6) * 0.18);
    }

    // Ensure every general has a persistent beacon mesh (surface pin or orbiting satellite)
    for (const g of (this.generals || [])) {
      if (g.isDead) {
        if (g._beacon && g._beacon.parent) {
          g._beacon.parent.remove(g._beacon);
          g._beacon = null;
        }
        continue;
      }

      if (!g._beacon) {
        const grp = new THREE.Group();
        const isFort = !!g.isFortunato;
        const core = new THREE.Mesh(
          isFort ? new THREE.OctahedronGeometry(1.15, 0) : new THREE.ConeGeometry(0.55, 1.6, 6),
          new THREE.MeshStandardMaterial({
            color: isFort ? 0xffd700 : 0x00ff88,
            emissive: isFort ? 0xffaa00 : 0x00cc66,
            emissiveIntensity: 0.9,
            metalness: 0.6,
            roughness: 0.25
          })
        );
        core.position.y = 1.0;
        grp.add(core);

        const halo = new THREE.Mesh(
          new THREE.TorusGeometry(isFort ? 1.55 : 0.9, 0.1, 6, 20),
          new THREE.MeshBasicMaterial({ color: isFort ? 0xffee55 : 0x88ffcc, transparent: true, opacity: 0.85 })
        );
        halo.rotation.x = Math.PI / 2;
        halo.position.y = 0.9;
        grp.add(halo);

        grp.userData = { core, halo };
        this.beaconGroup.add(grp);
        g._beacon = grp;
      }

      const lat = g.position?.lat ?? 0;
      let lon = g.position?.lon ?? 0;
      const altKm = g.isInOrbit ? (g.position?.altitude || 180) : 0;

      if (g.isInOrbit) {
        // Orbiting silver/amber satellite circling smoothly at R = 40 + alt*0.045
        lon += deltaTime * 0.45;
        g.position.lon = lon;
        const r = 40.8 + altKm * 0.045;
        const pos = this.sphericalToCartesian(r, lat, lon);
        this.orientOnPlanetSurface(g._beacon, pos);
        g._beacon.userData.core.material.color.setHex(0xffbb33);
        g._beacon.userData.core.material.emissive.setHex(0xff8800);
        g._beacon.userData.halo.material.color.setHex(0xffdd66);
      } else {
        const r = g.isFortunato ? 41.2 : 40.7;
        const pos = this.sphericalToCartesian(r, lat, lon);
        this.orientOnPlanetSurface(g._beacon, pos);
        // Mecha HP visual health tint (gold/green healthy -> orange damaged -> red critical)
        if (!g.isFortunato && g.mecha) {
          const hpFrac = g.mecha.hitpoints / Math.max(1, g.mecha.maxHitpoints);
          const col = hpFrac < 0.4 ? 0xff4422 : (hpFrac < 0.75 ? 0xffaa00 : 0x00ff88);
          g._beacon.userData.core.material.color.setHex(col);
        }
      }

      g._beacon.userData.halo.rotation.z += deltaTime * 2.5;
    }
  }

  // === DEFERRED #7: 3D RETREAT-TO-ORBIT ARC TRAJECTORY ===
  createRetreatToOrbitEffect(startLat, startLon, endLat, endLon, altKm = 180) {
    if (!this.effectsLayer) return;
    const startPos = this.sphericalToCartesian(40.7, startLat, startLon);
    const endR = 40.8 + altKm * 0.045;
    const endPos = this.sphericalToCartesian(endR, endLat, endLon);
    const midPos = new THREE.Vector3().addVectors(startPos, endPos).normalize().multiplyScalar(endR + 4.0);
    const curve = new THREE.QuadraticBezierCurve3(startPos, midPos, endPos);

    const trailGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(28));
    const trailMat = new THREE.LineBasicMaterial({ color: 0xffaa22, transparent: true, opacity: 0.95 });
    const trailLine = new THREE.Line(trailGeo, trailMat);
    this.effectsLayer.add(trailLine);

    const pod = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffee55 })
    );
    pod.position.copy(startPos);
    this.effectsLayer.add(pod);

    this.retreatArcs.push({
      curve,
      trailLine,
      pod,
      startedAt: Date.now(),
      duration: 2400
    });
  }

  updateRetreatArcs(deltaTime) {
    if (!this.retreatArcs || this.retreatArcs.length === 0) return;
    const now = Date.now();
    this.retreatArcs = this.retreatArcs.filter(arc => {
      const t = (now - arc.startedAt) / arc.duration;
      if (t >= 1) {
        if (this.effectsLayer) {
          this.effectsLayer.remove(arc.trailLine);
          this.effectsLayer.remove(arc.pod);
        }
        arc.trailLine.geometry?.dispose();
        arc.trailLine.material?.dispose();
        arc.pod.geometry?.dispose();
        arc.pod.material?.dispose();
        return false;
      }
      arc.pod.position.copy(arc.curve.getPoint(t));
      arc.trailLine.material.opacity = 1 - t * 0.7;
      return true;
    });
  }

  // === COMPACT TELEMETRY SNAPSHOT (for window.__CASK_STATE & automated harnesses) ===
  getTelemetrySnapshot() {
    const continents = (this.continents || []).map(c => ({
      name: c.name,
      originalName: c.originalName,
      controlledBy: c.controlledBy,
      enemyStrength: Math.round(c.enemyStrength || 0),
      marmadukeStrength: Math.round(c.marmadukeStrength || 0),
      localGarrison: Math.round(c.localGarrison || 0),
      hasGarrisonGeneral: !!(c.garrisonedArmy && c.garrisonedArmy.general),
      lat: Number((c.position?.lat || 0).toFixed(3)),
      lon: Number((c.position?.lon || 0).toFixed(3))
    }));

    // Verify forceDots spatial dispersion across the sphere (regression check against radian-as-degree collapse!)
    let dotSpread = 0;
    if (this.forceDots && this.forceDots.children.length >= 2) {
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
      for (const ch of this.forceDots.children) {
        minX = Math.min(minX, ch.position.x); maxX = Math.max(maxX, ch.position.x);
        minY = Math.min(minY, ch.position.y); maxY = Math.max(maxY, ch.position.y);
        minZ = Math.min(minZ, ch.position.z); maxZ = Math.max(maxZ, ch.position.z);
      }
      dotSpread = Math.max(maxX - minX, maxY - minY, maxZ - minZ);
    }

    return {
      isActive: this.isActive,
      victoryProgress: Number((this.victoryProgress || 0).toFixed(1)),
      wine: Number((this.wineProduction || 0).toFixed(1)),
      fortunatoSoldiersK: Math.round((this.fortunatoSoldiers || 0) * 100),
      montressorSoldiersK: Math.round((this.montressorSoldiers || 0) * 100),
      headquarters: this.headquarters?.name || null,
      activeBattles: this.tacticalCombat ? this.tacticalCombat.getActiveBattleCount() : 0,
      tacticalUnitCount: this.tacticalCombat ? this.tacticalCombat.combatUnits.length : 0,
      tacticalParentIsPlanet: !!(this.tacticalCombat?.layer && this.tacticalCombat.layer.parent === this.planet),
      forceDotCount: this.forceDots ? this.forceDots.children.length : 0,
      forceDotSpatialSpread: Number(dotSpread.toFixed(1)),
      generalsTotal: (this.generals || []).length,
      generalsAvailable: this.armySystem ? this.armySystem.getAvailableGenerals().length : 0,
      generalsInOrbit: this.armySystem ? this.armySystem.getOrbitalGenerals().length : 0,
      fortunatoIntercepting: this.fortunato?.interceptingContinent?.name || null,
      marmadukeTriggered: !!this.marmadukeTriggered,
      marmadukeActive: !!this.marmadukeActive,
      marmadukeDirigibleExists: !!this.marmadukeDirigible,
      planetRotX: Number((this.mouseControls?.planetRotationX || 0).toFixed(3)),
      planetRotY: Number((this.mouseControls?.planetRotationY || 0).toFixed(3)),
      cameraDistance: Number((this.mouseControls?.cameraDistance || 80).toFixed(1)),
      continents
    };
  }
}

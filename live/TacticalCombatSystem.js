// TacticalCombatSystem.js - Distributed 3D Sphere-Surface Tactical Warfare
// All units live in planet-local space on each continent's tangent plane (zero floating-in-space or
// radian-as-degree collapse bugs!). Incorporates real strategy modifiers from cask_kernel.c:
// general effectiveness, specialty bonuses, mecha strength (4X/8X), Rock-Paper-Scissors matchups,
// coordination/flanking/latitude position bonuses, leaderless garrison defense (50-80%),
// wine frenzy, and Field Marshal Marmaduke Hammerhead's blue cosmic regiments (75% effectiveness).

import * as THREE from 'three';

function kernelPositionBonus(nearbyAllies, flankDirs, latRad) {
  if (typeof window !== 'undefined' && window.CASK && typeof window.CASK.position_bonus === 'function') {
    return window.CASK.position_bonus(nearbyAllies, flankDirs, latRad);
  }
  const allies = Math.max(0, Math.min(3, nearbyAllies || 0));
  const flank = (flankDirs || 0) >= 2 ? 0.25 : 0.0;
  const elev = Math.min(1.0, Math.abs(latRad || 0) / 1.2) * 0.10;
  return 1.0 + allies * 0.15 + flank + elev;
}

function kernelRpsMultiplier(attType, defType) {
  if (typeof window !== 'undefined' && window.CASK && typeof window.CASK.rps_multiplier === 'function') {
    return window.CASK.rps_multiplier(attType, defType);
  }
  if (attType === defType) return 1.0;
  if ((attType === 0 && defType === 1) || (attType === 1 && defType === 2) || (attType === 2 && defType === 0)) {
    return 1.5;
  }
  return 0.7;
}

function kernelMarmadukeEff() {
  if (typeof window !== 'undefined' && window.CASK && typeof window.CASK.marmaduke_effectiveness === 'function') {
    return window.CASK.marmaduke_effectiveness();
  }
  return 0.75;
}

export class TacticalCombatSystem {
  constructor(phase2System) {
    this.phase2 = phase2System;
    this.scene = phase2System.scene;

    // Group parented to this.phase2.planet so all units rotate cleanly with the globe
    this.layer = null;
    this.combatUnits = [];
    this.formations = new Map();
    this.activeBattles = new Map(); // continent -> { army, startedAt, lastEffect, flankDirs, powerRatio }
    this.lastCombatUpdate = Date.now();
    this.combatUpdateInterval = 120; // ms
  }

  ensureLayer() {
    if (!this.layer && this.phase2 && this.phase2.planet) {
      this.layer = new THREE.Group();
      this.layer.name = 'tactical-combat-layer';
      this.phase2.planet.add(this.layer);
    }
    return this.layer;
  }

  // Build an orthonormal tangent frame (east, north, normal) at a continent's radian (lat, lon)
  getContinentBasis(continent) {
    const lat = continent.position?.lat ?? 0;
    const lon = continent.position?.lon ?? 0;
    const normal = new THREE.Vector3(
      Math.cos(lat) * Math.cos(lon),
      Math.sin(lat),
      Math.cos(lat) * Math.sin(lon)
    ).normalize();
    const refUp = Math.abs(normal.y) > 0.92 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const east = new THREE.Vector3().crossVectors(refUp, normal).normalize();
    const north = new THREE.Vector3().crossVectors(normal, east).normalize();
    return { normal, east, north };
  }

  // Project a 2D offset (u, v) in continent tangent coordinates onto sphere surface radius R = 40.65
  projectToContinentSurface(continent, u, v, altitudeOffset = 0.65) {
    const { normal, east, north } = this.getContinentBasis(continent);
    const r = 40.0 + altitudeOffset;
    const dir = normal.clone()
      .addScaledVector(east, u / 40.0)
      .addScaledVector(north, v / 40.0)
      .normalize();
    return dir.multiplyScalar(r);
  }

  clearContinentUnits(continent, sideFilter = null) {
    const layer = this.ensureLayer();
    this.combatUnits = this.combatUnits.filter(u => {
      if (u.continent !== continent) return true;
      if (sideFilter && u.side !== sideFilter) return true;
      if (u.mesh) {
        if (layer) layer.remove(u.mesh);
        else this.scene.remove(u.mesh);
        u.mesh.geometry?.dispose();
        u.mesh.material?.dispose();
      }
      return false;
    });
  }

  // Deploy visible, crisp 3D tactical formations directly onto the continent on the sphere
  deployForces(continent, attackingArmy = null) {
    const layer = this.ensureLayer();
    if (!layer || !continent) return;

    // Refresh existing units cleanly (preserving active army reference if passed)
    const existingBattle = this.activeBattles.get(continent);
    const activeArmy = attackingArmy || existingBattle?.army || continent.garrisonedArmy || null;
    this.clearContinentUnits(continent);

    let hasFortunato = false;
    let hasHostile = false;

    // 1. Deploy Fortunato formation (green) — attacking army, garrisoned army, or local militia garrison
    if (activeArmy && activeArmy.general && !activeArmy.general.isDead && !activeArmy.general.isInOrbit) {
      this.deployFortunatoFormation(continent, activeArmy);
      hasFortunato = true;
    } else if (continent.controlledBy === 'fortunato' && (continent.localGarrison || 0) >= 5) {
      // Leaderless local population garrison defends at 50% - 80% effectiveness!
      this.deployLocalGarrisonFormation(continent);
      hasFortunato = true;
    }

    // 2. Deploy Montressor (red) + Marmaduke (blue) defenders if enemy or contested
    if (continent.controlledBy === 'enemy' || continent.controlledBy === 'contested' || (continent.enemyStrength || 0) > 0 || (continent.marmadukeStrength || 0) > 0) {
      const deployedHostile = this.deployHostileFormation(continent);
      if (deployedHostile > 0) hasHostile = true;
    }

    if (hasFortunato && hasHostile) {
      continent.controlledBy = 'contested';
      continent.isUnderAttack = true;
      const flankDirs = this.countFlankDirections(continent);
      this.activeBattles.set(continent, {
        army: activeArmy,
        startedAt: existingBattle?.startedAt || Date.now(),
        lastEffect: existingBattle?.lastEffect || 0,
        flankDirs,
        powerRatio: 1.0
      });
    }
  }

  deployFortunatoFormation(continent, army) {
    const unitCount = Math.max(4, Math.min(18, Math.floor((army.soldiers || 80000) / 10000)));
    const formation = army.status === 'attacking' ? 'wedge' : 'line';
    const positions = this.calculateFormationPositions(continent, unitCount, formation, 'fortunato');

    positions.forEach((pos, index) => {
      // Distribute RPS classes: 0=Creature, 1=Mecha, 2=Tank
      const unitClass = index % 3;
      const unit = this.createCombatUnit('fortunato', pos, continent, unitClass);
      unit.formationIndex = index;
      unit.army = army;
      unit.isGarrison = army.type === 'garrison';
      this.combatUnits.push(unit);
    });
    this.formations.set(`${continent.name}:fortunato`, { type: formation, side: 'fortunato', count: unitCount });
  }

  deployLocalGarrisonFormation(continent) {
    const garK = Math.max(5, continent.localGarrison || 20);
    const unitCount = Math.max(3, Math.min(10, Math.ceil(garK / 10)));
    const positions = this.calculateFormationPositions(continent, unitCount, 'line', 'fortunato');
    positions.forEach((pos, index) => {
      const unit = this.createCombatUnit('fortunato', pos, continent, 2); // Fortified armor/militia
      unit.formationIndex = index;
      unit.army = null; // Leaderless garrison (50%-80% effectiveness)
      unit.isLeaderlessGarrison = true;
      unit.garrisonEff = 0.50 + Math.random() * 0.30;
      this.combatUnits.push(unit);
    });
  }

  deployHostileFormation(continent) {
    const redStrength = Math.max(0, continent.enemyStrength || 0);
    const blueStrength = Math.max(0, continent.marmadukeStrength || 0);
    let totalDeployed = 0;

    if (redStrength > 0) {
      const unitCount = Math.max(3, Math.min(16, Math.ceil(redStrength / 8)));
      const formation = continent.isUnderAttack ? 'defensive_cluster' : 'spread';
      const positions = this.calculateFormationPositions(continent, unitCount, formation, 'montressor');
      positions.forEach((pos, index) => {
        const unit = this.createCombatUnit('montressor', pos, continent, (index + 1) % 3);
        unit.formationIndex = index;
        this.combatUnits.push(unit);
        totalDeployed++;
      });
    }

    if (blueStrength > 0) {
      // Field Marshal Marmaduke Hammerhead's Blue Cosmic Units (0x3399ff, 75% effectiveness vs Fortunato)
      const blueCount = Math.max(2, Math.min(12, Math.ceil(blueStrength / 8)));
      const positions = this.calculateFormationPositions(continent, blueCount, 'marmaduke_flank', 'marmaduke');
      positions.forEach((pos, index) => {
        const unit = this.createCombatUnit('marmaduke', pos, continent, index % 3);
        unit.formationIndex = index;
        unit.isMarmaduke = true;
        this.combatUnits.push(unit);
        totalDeployed++;
      });
    }

    return totalDeployed;
  }

  // Spread formations cleanly across the continent's tangent plane (west vs east battle line!)
  calculateFormationPositions(continent, count, formationType, side) {
    const positions = [];
    const safeCount = Math.max(1, count);

    for (let i = 0; i < safeCount; i++) {
      let u = 0;
      let v = 0;
      const frac = safeCount > 1 ? (i / (safeCount - 1) - 0.5) : 0;

      if (formationType === 'wedge') {
        // Fortunato assault wedge advancing from the west flank (-u -> 0)
        const row = Math.floor(i / 4);
        const col = (i % 4) - 1.5;
        u = -3.8 - row * 1.1;
        v = col * (1.35 + row * 0.25);
      } else if (formationType === 'line') {
        // Curved defensive battle line on west side
        u = -2.8 + Math.cos(frac * Math.PI * 0.7) * 0.9;
        v = frac * 6.0;
      } else if (formationType === 'defensive_cluster') {
        // Montressor defensive arc facing Fortunato on east side (+u)
        const ring = Math.floor(i / 6);
        const angle = ((i % 6) / 6) * Math.PI * 2;
        u = 2.6 + Math.cos(angle) * (1.2 + ring * 0.9);
        v = Math.sin(angle) * (1.8 + ring * 0.9);
      } else if (formationType === 'marmaduke_flank') {
        // Marmaduke blue cosmic corps holding northern high-ground flank
        u = 1.4 + frac * 4.0;
        v = 3.2 + (i % 2) * 1.1;
      } else {
        // Patrol spread across continent
        const angle = (i / safeCount) * Math.PI * 2;
        const r = 2.2 + (i % 3) * 1.1;
        u = Math.cos(angle) * r;
        v = Math.sin(angle) * r;
      }

      positions.push(this.projectToContinentSurface(continent, u, v, 0.72));
    }

    return positions;
  }

  createCombatUnit(side, localPosition, continent, unitClass = 1) {
    const layer = this.ensureLayer();
    let color = 0xff2222;
    if (side === 'fortunato') color = 0x00ff66;
    else if (side === 'marmaduke') color = 0x3399ff;

    // Distinct silhouette per RPS class: 0=Creature (Octahedron), 1=Mecha (Box), 2=Tank (Cylinder)
    let geometry;
    if (unitClass === 0) geometry = new THREE.OctahedronGeometry(0.42, 0);
    else if (unitClass === 1) geometry = new THREE.BoxGeometry(0.55, 0.75, 0.55);
    else geometry = new THREE.CylinderGeometry(0.38, 0.48, 0.45, 6);

    const material = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.65,
      roughness: 0.35,
      metalness: 0.45
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.copy(localPosition);
    // Align unit upright along the outward sphere normal
    const up = localPosition.clone().normalize();
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up);

    if (layer) layer.add(mesh);
    else this.scene.add(mesh);

    return {
      mesh,
      side,
      unitClass,
      continent,
      position: localPosition.clone(),
      targetPosition: localPosition.clone(),
      homePosition: localPosition.clone(),
      health: 100,
      maxHealth: 100,
      formationIndex: 0,
      army: null,
      isMoving: false,
      isMarmaduke: side === 'marmaduke',
      phaseOffset: Math.random() * Math.PI * 2
    };
  }

  countFlankDirections(continent) {
    const adj = this.phase2.getAdjacentContinents ? this.phase2.getAdjacentContinents(continent) : [];
    const friendlyAdj = adj.filter(c => c.controlledBy === 'fortunato').length;
    return Math.max(1, friendlyAdj);
  }

  countNearbyFriendlyGenerals(continent) {
    let nearby = 0;
    for (const g of (this.phase2.generals || [])) {
      if (g.isDead || g.isInOrbit || !g.position) continue;
      const dist = this.phase2.getSphericalDistance(g.position, continent.position);
      if (dist <= 0.95) nearby++;
    }
    // Exclude the primary attacking general itself
    return Math.max(0, nearby - 1);
  }

  update(deltaTime) {
    const now = Date.now();
    if (now - this.lastCombatUpdate < this.combatUpdateInterval) return;

    const dt = Math.min(0.4, (now - this.lastCombatUpdate) / 1000);
    this.lastCombatUpdate = now;

    this.updateUnitMovement(dt, now);
    this.processCombat(dt, now);
    this.cleanupDeadUnits();
  }

  updateUnitMovement(deltaTime, now) {
    const t = now * 0.004;
    for (const unit of this.combatUnits) {
      if (unit.isMoving) {
        const diff = new THREE.Vector3().subVectors(unit.targetPosition, unit.position);
        const dist = diff.length();
        if (dist > 0.12) {
          diff.normalize();
          unit.position.addScaledVector(diff, Math.min(dist, 4.0 * deltaTime));
          // Keep glued onto sphere surface (R = 40.72)
          unit.position.normalize().multiplyScalar(40.72);
          unit.mesh.position.copy(unit.position);
          const up = unit.position.clone().normalize();
          unit.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up);
        } else {
          unit.isMoving = false;
          unit.position.copy(unit.targetPosition);
          unit.mesh.position.copy(unit.position);
        }
      } else {
        // Gentle dignified combat hover/breathing (NOT chaotic buzzing!)
        const pulse = 1.0 + Math.sin(t + unit.phaseOffset) * 0.08;
        unit.mesh.scale.setScalar(pulse);
      }
    }
  }

  processCombat(deltaTime, now) {
    const contested = new Map();

    for (const unit of this.combatUnits) {
      if (!unit.continent) continue;
      if (!contested.has(unit.continent)) {
        contested.set(unit.continent, { fortunato: [], hostile: [] });
      }
      const bucket = contested.get(unit.continent);
      if (unit.side === 'fortunato') bucket.fortunato.push(unit);
      else bucket.hostile.push(unit);
    }

    contested.forEach((sides, continent) => {
      if (continent.controlledBy !== 'contested' && !(sides.fortunato.length > 0 && sides.hostile.length > 0)) {
        return;
      }

      if (sides.fortunato.length > 0 && sides.hostile.length > 0) {
        this.resolveBattle(continent, sides.fortunato, sides.hostile, deltaTime, now);
      } else if (sides.fortunato.length > 0 && sides.hostile.length === 0) {
        this.onBattleWon(continent, 'fortunato');
      } else if (sides.hostile.length > 0 && sides.fortunato.length === 0) {
        this.onBattleWon(continent, 'enemy');
      }
    });
  }

  resolveBattle(continent, fortunatoUnits, hostileUnits, deltaTime, now) {
    const battle = this.activeBattles.get(continent) || {
      army: continent.garrisonedArmy || null,
      startedAt: now,
      lastEffect: 0,
      flankDirs: this.countFlankDirections(continent),
      powerRatio: 1.0
    };
    const army = battle.army || fortunatoUnits[0]?.army || null;
    const general = army?.general || null;

    // --- 1. FORTUNATO EFFECTIVE COMBAT POWER ---
    let generalMul = 1.0;
    let mechaBonus = 0;
    if (general && !general.isDead && !general.isInOrbit) {
      const spec = general.specialtyBonus || { attack: 1.0, defense: 1.0 };
      const specMul = army.type === 'garrison' ? (spec.defense || 1.0) : (spec.attack || 1.0);
      generalMul = (general.effectiveness || 1.0) * specMul;
      // Mecha damage reduces effectiveness proportionally
      const hpFrac = general.mecha ? Math.max(0.35, general.mecha.hitpoints / Math.max(1, general.mecha.maxHitpoints)) : 1.0;
      mechaBonus = (general.mecha?.strength || 4.0) * hpFrac * 1.4;
    } else if (fortunatoUnits[0]?.isLeaderlessGarrison) {
      // Leaderless garrison fights at 50% - 80% effectiveness
      generalMul = fortunatoUnits[0].garrisonEff || 0.65;
    }

    // Kernel position bonuses: coordination + flanking + high-ground latitude
    const nearbyAllies = this.countNearbyFriendlyGenerals(continent);
    const flankDirs = battle.flankDirs || 1;
    const posBonus = kernelPositionBonus(nearbyAllies, flankDirs, continent.position?.lat || 0);

    // Fortunato Supreme Generalissimo intercept aura (+35% when Fortunato himself is on this continent!)
    const fortunatoAura = (this.phase2.fortunato && this.phase2.fortunato.interceptingContinent === continent) ? 1.35 : 1.0;

    // Wine frenzy bonus if battle creatures are berserking
    const hasBerserk = (this.phase2.battleCreatures || []).some(c => c.health > 0 && c.isBerserking);
    const frenzyBonus = hasBerserk ? 1.45 : 1.0;

    // Math accuracy + difficulty bias
    const mathBias = (this.phase2.combatEffectiveness || 1.0) * (1.0 - (this.phase2.difficultyBias || 0) * 0.5);

    // Average RPS matchup across engaged formations
    const avgAttClass = fortunatoUnits[0]?.unitClass ?? 1;
    const avgDefClass = hostileUnits[0]?.unitClass ?? 1;
    const fortunatoRps = kernelRpsMultiplier(avgAttClass, avgDefClass);
    const hostileRps = kernelRpsMultiplier(avgDefClass, avgAttClass);

    const fortunatoPower = (fortunatoUnits.length * 14 + mechaBonus) * generalMul * posBonus * fortunatoAura * frenzyBonus * mathBias * fortunatoRps;

    // --- 2. HOSTILE (MONTRESSOR + MARMADUKE) EFFECTIVE POWER ---
    let hostileBase = 0;
    for (const hu of hostileUnits) {
      // Marmaduke blue units fight at 75% effectiveness vs Fortunato (C kernel)
      hostileBase += hu.isMarmaduke ? (14 * kernelMarmadukeEff()) : 12.5;
    }
    const fortDefense = 1.0 + (continent.fortificationLevel || 0) * 0.12;
    const hostilePower = hostileBase * fortDefense * (1.0 + (this.phase2.difficultyBias || 0) * 0.6) * hostileRps;

    // Store power ratio so Fortunato Smart Positioning AI can spot close-call battles (0.65..1.35)!
    battle.powerRatio = fortunatoPower / Math.max(1, hostilePower);
    this.activeBattles.set(continent, battle);

    // Apply damage cleanly to both formations
    const dmgToHostile = (fortunatoPower * 0.65 * deltaTime) / Math.max(1, hostileUnits.length);
    const dmgToFortunato = (hostilePower * 0.55 * deltaTime) / Math.max(1, fortunatoUnits.length);

    hostileUnits.forEach(u => { u.health -= dmgToHostile; });
    fortunatoUnits.forEach(u => { u.health -= dmgToFortunato; });

    // Also chip continent enemyStrength & marmadukeStrength in sync
    if (continent.enemyStrength > 0) {
      continent.enemyStrength = Math.max(0, continent.enemyStrength - fortunatoPower * 0.045 * deltaTime);
    }
    if (continent.marmadukeStrength > 0) {
      continent.marmadukeStrength = Math.max(0, continent.marmadukeStrength - fortunatoPower * 0.04 * deltaTime);
    }

    // Update controlProgress smoothly for HUD & minimap
    const progressDelta = (battle.powerRatio >= 1.0 ? 8 : -5) * deltaTime;
    continent.controlProgress = Math.max(5, Math.min(99, (continent.controlProgress || 30) + progressDelta));

    // Fire crisp 3D surface battle laser beams & explosions directly on THIS continent!
    if (now - (battle.lastEffect || 0) > 650) {
      battle.lastEffect = now;
      const shooter = fortunatoUnits[Math.floor(Math.random() * fortunatoUnits.length)];
      const target = hostileUnits[Math.floor(Math.random() * hostileUnits.length)];
      if (shooter && target && typeof this.phase2.createProjectile === 'function') {
        this.phase2.createProjectile(shooter.position, target.position, 0x00ff88, true);
        const enemyColor = target.isMarmaduke ? 0x3399ff : 0xff2222;
        this.phase2.createProjectile(target.position, shooter.position, enemyColor, true);
        if (Math.random() < 0.55 && typeof this.phase2.createExplosion === 'function') {
          const mid = new THREE.Vector3().lerpVectors(shooter.position, target.position, 0.5);
          this.phase2.createExplosion(mid, 1.2, 0xffaa00, true);
        }
      }
    }
  }

  onBattleWon(continent, winner) {
    const battle = this.activeBattles.get(continent);
    const army = battle?.army || continent.garrisonedArmy || null;
    this.activeBattles.delete(continent);
    continent.isUnderAttack = false;

    if (winner === 'fortunato') {
      // Clear remaining hostile strength on decisive victory
      const regionsToFlip = Math.max(1, Math.ceil((continent.nations?.length || 1) * 0.55));
      if (continent.nations && continent.nations.length > 0) {
        const enemyRegions = continent.nations.filter(n => n.controlledBy !== 'fortunato');
        const flipCount = Math.min(enemyRegions.length, regionsToFlip);
        for (let i = 0; i < flipCount; i++) {
          enemyRegions[i].controlledBy = 'fortunato';
          enemyRegions[i].garrison = 35000;
        }
        // If continent still has some red holdouts, drain enemyStrength proportionally; if >=51% flipped, liberate!
        const ctrl = this.phase2.getContinentControl(continent);
        if (ctrl.percentage >= 51 && ctrl.controller === 'fortunato') {
          continent.enemyStrength = 0;
          continent.marmadukeStrength = 0;
          continent.nations.forEach(n => { n.controlledBy = 'fortunato'; });
          continent.controlledBy = 'fortunato';
          continent.controlProgress = 100;
          continent.capturedAt = Date.now();
          continent.localGarrison = Math.max(continent.localGarrison || 0, 25);
          this.phase2.onContinentCaptured(continent, 'fortunato', this.phase2.getContinentControl(continent));
        } else {
          this.phase2.updateContinentControl(continent);
        }
        this.phase2.updateRegionVisual(null, continent);
      } else {
        continent.controlledBy = 'fortunato';
        continent.enemyStrength = 0;
        continent.marmadukeStrength = 0;
        continent.controlProgress = 100;
        continent.capturedAt = Date.now();
      }

      if (this.phase2.armySystem) {
        this.phase2.armySystem.handleVictory(army, continent);
      }
      this.clearContinentUnits(continent);
    } else {
      // Hostile victory!
      if (continent.nations && continent.nations.length > 0) {
        const ourRegions = continent.nations.filter(n => n.controlledBy === 'fortunato');
        const loseCount = Math.min(ourRegions.length, Math.max(1, Math.ceil(continent.nations.length * 0.55)));
        for (let i = 0; i < loseCount; i++) {
          ourRegions[i].controlledBy = 'enemy';
        }
      }
      continent.controlledBy = 'enemy';
      continent.controlProgress = 0;
      continent.enemyStrength = Math.max(25, continent.enemyStrength || 35);
      continent.localGarrison = 0;
      this.phase2.updateContinentControl(continent);
      this.phase2.updateRegionVisual(null, continent);

      // Properly trigger defeat -> 60-90% Mecha Escape to Orbit + 50% Battle Learning!
      if (army && this.phase2.armySystem) {
        this.phase2.armySystem.handleDefeat(army, continent);
      }
      this.clearContinentUnits(continent);
    }
  }

  cleanupDeadUnits() {
    let fortunatoLosses = 0;
    let montressorLosses = 0;
    const layer = this.ensureLayer();

    this.combatUnits = this.combatUnits.filter(unit => {
      if (unit.health <= 0) {
        if (unit.side === 'fortunato') fortunatoLosses++;
        else montressorLosses++;

        if (unit.mesh) {
          if (layer) layer.remove(unit.mesh);
          else this.scene.remove(unit.mesh);
          unit.mesh.geometry?.dispose();
          unit.mesh.material?.dispose();
        }
        return false;
      }
      return true;
    });

    // Correctly scale losses: 1 visual tactical unit = 10K troops = 0.1 of a 100K unit!
    if ((fortunatoLosses > 0 || montressorLosses > 0) && this.phase2) {
      const fLossUnits = fortunatoLosses * 0.1; // 10K each
      const mLossUnits = montressorLosses * 0.1;
      if (typeof this.phase2.fortunatoSoldiers === 'number') {
        this.phase2.fortunatoSoldiers = Math.max(0.2, this.phase2.fortunatoSoldiers - fLossUnits);
      }
      if (typeof this.phase2.montressorSoldiers === 'number') {
        this.phase2.montressorSoldiers = Math.max(0, this.phase2.montressorSoldiers - mLossUnits);
      }
    }
  }

  // Order army to attack a target continent (starts a real tactical battle on the sphere!)
  orderAttack(army, targetContinent) {
    if (!army || !targetContinent) return;

    army.status = 'attacking';
    army.destination = targetContinent;
    army.continent = targetContinent;
    if (army.general && targetContinent.position) {
      army.general.assignedContinent = targetContinent;
      army.general.position.lat = targetContinent.position.lat;
      army.general.position.lon = targetContinent.position.lon;
      army.general.position.altitude = 0;
    }

    targetContinent.controlledBy = 'contested';
    targetContinent.isUnderAttack = true;
    targetContinent.controlProgress = Math.max(15, targetContinent.controlProgress || 15);
    if ((targetContinent.enemyStrength || 0) <= 0 && (targetContinent.marmadukeStrength || 0) <= 0) {
      targetContinent.enemyStrength = 35;
    }

    // Deploy both sides cleanly on targetContinent's tangent plane
    this.deployForces(targetContinent, army);
  }

  getActiveBattleCount() {
    return this.activeBattles.size;
  }

  cleanup() {
    const layer = this.layer;
    this.combatUnits.forEach(unit => {
      if (unit.mesh) {
        if (layer) layer.remove(unit.mesh);
        else this.scene.remove(unit.mesh);
        unit.mesh.geometry?.dispose();
        unit.mesh.material?.dispose();
      }
    });
    this.combatUnits = [];
    this.formations.clear();
    this.activeBattles.clear();
  }
}

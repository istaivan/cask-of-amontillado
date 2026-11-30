// Army & General System for Phase 2
// Converts Phase 1 helpers into Phase 2 generals commanding armies
// Includes: kernel-shared recall/repair/mecha strength, battle learning rank-up (30% win / 50% loss),
// 60-90% mecha escape to 150-250km orbit with visual retreat arc, garrison management,
// Marmaduke Hammerhead expeditionary corps, and Fortunato Supreme Generalissimo.

import { getTalentRankData, formatHelperName } from './TalentRankSystem.js';

/** Kernel twin: wine cost to recall a general from orbit (altitude km). */
export function caskRecallWineCost(altitudeKm) {
  if (typeof window !== 'undefined' && window.CASK && typeof window.CASK.recall_wine_cost === 'function') {
    return window.CASK.recall_wine_cost(altitudeKm);
  }
  const a = Math.max(0, altitudeKm || 0);
  return Math.max(5, Math.floor(5 + a / 25));
}

/** Kernel twin: passive mecha repair HP/s while grounded after recall. */
export function caskMechaRepairRate() {
  if (typeof window !== 'undefined' && window.CASK && typeof window.CASK.mecha_repair_rate === 'function') {
    return window.CASK.mecha_repair_rate();
  }
  return 4.0;
}

/** Kernel twin: mecha strength multiplier from talent rank (1..10, 11=Fortunato). */
export function caskMechaStrength(talentRank) {
  if (typeof window !== 'undefined' && window.CASK && typeof window.CASK.mecha_strength === 'function') {
    return window.CASK.mecha_strength(talentRank);
  }
  const r = Math.max(1, Math.min(11, talentRank || 1));
  const eff = r >= 11 ? 2.0 : (1.0 + 0.05 * (r - 1));
  return 4.0 * eff;
}

/** Kernel twin: minimum orbit altitude (km) after army annihilation. */
export function caskOrbitAltitudeMin() {
  if (typeof window !== 'undefined' && window.CASK && typeof window.CASK.orbit_altitude_min === 'function') {
    return window.CASK.orbit_altitude_min();
  }
  return 150.0;
}

export class ArmyGeneralSystem {
  constructor(phase2System) {
    this.phase2 = phase2System;
    this.armies = []; // All active Fortunato armies
    this.nextArmyId = 1;

    // Military rank names based on talent ranks (1840s literary style)
    this.MILITARY_RANKS = {
      1: 'Lieutenant',        // Longfellow
      2: 'Captain',           // Griswold
      3: 'Major',             // Osgood
      4: 'Colonel',           // Willis
      5: 'Brigadier',         // Chivers
      6: 'Major-General',     // Whitman
      7: 'Lieutenant-General',// Emerson
      8: 'General',           // Hawthorne
      9: 'Field Marshal',     // Melville
      10: 'Grand Marshal'     // Ravenskald
    };
  }

  // Convert Phase 1 helpers to Phase 2 generals
  convertHelpersToGenerals(helpers) {
    this.phase2.generals = [];
    const originLat = this.phase2.exitPoint?.lat ?? 0;
    const originLon = this.phase2.exitPoint?.lon ?? 0;

    (helpers || []).forEach((helper, index) => {
      if (!helper.isDead && helper.talentRank) {
        const talentData = helper.talentData || getTalentRankData(helper.talentRank);
        const displayName = helper.displayName || formatHelperName(helper.name, helper.talentRank);
        const typeUpper = String(helper.type || 'DIGGER').toUpperCase();
        const strengthMul = caskMechaStrength(helper.talentRank);

        const general = {
          id: `gen-${index}`,
          name: displayName,
          displayName: displayName,
          baseName: helper.name,
          helperType: typeUpper,
          talentRank: helper.talentRank,
          talentData: talentData,
          militaryRank: this.MILITARY_RANKS[helper.talentRank] || 'Lieutenant',

          baseStrength: 100,
          effectiveness: talentData.effectiveness, // 1.0 to 1.45
          specialtyBonus: this.getSpecialtyBonus(typeUpper),

          mecha: {
            model: `Type-${typeUpper}`,
            hitpoints: Math.round(100 * talentData.effectiveness),
            maxHitpoints: Math.round(100 * talentData.effectiveness),
            strength: strengthMul, // 4.0X - 5.8X via kernel
            shield: helper.talentRank >= 5 ? 50 : 0,
            // Deferred spec: 60% - 90% escape chance on army annihilation
            retreatChance: Math.min(0.90, 0.60 + (helper.talentRank - 1) * 0.033)
          },

          // Unified radian coordinates on the planet sphere + altitude in km
          position: {
            lat: originLat + (Math.random() - 0.5) * 0.25,
            lon: originLon + (Math.random() - 0.5) * 0.25,
            altitude: 0
          },

          assignedArmy: null,
          assignedContinent: null,
          isInOrbit: false,
          isDead: false,
          repairTimer: 0,
          battlesFought: 0,
          battlesWon: 0,
          phaseBonus: talentData.phaseBonus
        };

        this.phase2.generals.push(general);
      }
    });

    // Guarantee at least 2 lieutenants alongside Fortunato even if player rushed rescue with 1 helper
    while (this.phase2.generals.length < 2) {
      const idx = this.phase2.generals.length;
      const rank = 2 + idx;
      const talentData = getTalentRankData(rank);
      const baseName = idx === 0 ? 'Vanguard-I' : 'Vanguard-II';
      const displayName = formatHelperName(baseName, rank);
      const typeUpper = idx === 0 ? 'DEFENDER' : 'ENGINEER';
      this.phase2.generals.push({
        id: `gen-aux-${idx}`,
        name: displayName,
        displayName,
        baseName,
        helperType: typeUpper,
        talentRank: rank,
        talentData,
        militaryRank: this.MILITARY_RANKS[rank] || 'Captain',
        baseStrength: 100,
        effectiveness: talentData.effectiveness,
        specialtyBonus: this.getSpecialtyBonus(typeUpper),
        mecha: {
          model: `Type-${typeUpper}`,
          hitpoints: Math.round(100 * talentData.effectiveness),
          maxHitpoints: Math.round(100 * talentData.effectiveness),
          strength: caskMechaStrength(rank),
          shield: 0,
          retreatChance: 0.65
        },
        position: {
          lat: originLat + (Math.random() - 0.5) * 0.2,
          lon: originLon + (Math.random() - 0.5) * 0.2,
          altitude: 0
        },
        assignedArmy: null,
        assignedContinent: null,
        isInOrbit: false,
        isDead: false,
        repairTimer: 0,
        battlesFought: 0,
        battlesWon: 0,
        phaseBonus: talentData.phaseBonus
      });
    }

    // Fortunato is Generalissimo (8X Supreme Mecha via kernel rank 11)
    const fortunato = {
      id: 'gen-fortunato',
      name: 'Fortunato',
      displayName: 'Fortunato (Generalissimo)',
      baseName: 'Fortunato',
      helperType: 'SUPREME',
      talentRank: 11,
      militaryRank: 'Generalissimo',
      isFortunato: true,

      baseStrength: 500,
      effectiveness: 2.0,
      specialtyBonus: { attack: 1.5, defense: 1.5 },

      mecha: {
        model: 'Type-Supreme',
        hitpoints: 800,
        maxHitpoints: 800,
        strength: caskMechaStrength(11), // 8.0X
        shield: 200,
        retreatChance: 0.95
      },

      position: {
        lat: originLat,
        lon: originLon,
        altitude: 0
      },

      assignedArmy: null,
      assignedContinent: null,
      interceptingContinent: null,
      isInOrbit: false,
      isDead: false,
      repairTimer: 0,
      battlesFought: 0,
      battlesWon: 0,
      phaseBonus: 0.50
    };

    this.phase2.generals.push(fortunato);
    this.phase2.fortunato = fortunato;
  }

  getSpecialtyBonus(helperType) {
    const key = String(helperType || 'DIGGER').toUpperCase();
    const bonuses = {
      DIGGER: { attack: 1.05, defense: 1.05 },
      DEFENDER: { defense: 1.35, attack: 0.95 },
      FAST: { speed: 1.5, attack: 1.15, defense: 0.95 },
      ENGINEER: { fortification: 1.4, defense: 1.2, attack: 1.0 },
      PSYCHIC: { morale: 1.5, attack: 1.15, defense: 1.05, special: 1.25 },
      SUPREME: { attack: 1.5, defense: 1.5, speed: 1.3, morale: 1.5 }
    };
    return bonuses[key] || { attack: 1.0, defense: 1.0 };
  }

  // Assign general as garrison commander on a Fortunato-controlled continent (G-key)
  assignGeneralToContinent(general, continent) {
    const label = general.displayName || general.name || general.baseName;
    if (general.isDead || general.isInOrbit) {
      this.phase2.gameManager.showNotification(
        `${general.militaryRank} ${label} is not available on the surface.`,
        'warning'
      );
      return null;
    }
    if (general.assignedArmy) {
      this.phase2.gameManager.showNotification(
        `${general.militaryRank} ${label} is already commanding ${general.assignedArmy.id}.`,
        'info'
      );
      return null;
    }
    if (continent.controlledBy !== 'fortunato') {
      this.phase2.gameManager.showNotification(
        `Cannot garrison enemy territory! Liberate ${continent.originalName || continent.name} first.`,
        'danger'
      );
      return null;
    }

    // If another general already garrisons this continent, release them to reserve cleanly
    if (continent.garrisonedArmy && continent.garrisonedArmy.general) {
      this.releaseGarrison(continent);
    }

    const army = this.createArmy(general, continent);
    this.phase2.gameManager.showNotification(
      `🛡️ ${general.militaryRank} ${label} now garrisons ${continent.originalName || continent.name}!`,
      'success'
    );
    return army;
  }

  releaseGarrison(continent) {
    if (!continent || !continent.garrisonedArmy) return false;
    const oldArmy = continent.garrisonedArmy;
    const gen = oldArmy.general;
    continent.garrisonedArmy = null;
    const idx = this.armies.indexOf(oldArmy);
    if (idx > -1) this.armies.splice(idx, 1);
    if (oldArmy.marker && oldArmy.marker.parent) {
      oldArmy.marker.parent.remove(oldArmy.marker);
    }
    if (gen) {
      gen.assignedArmy = null;
      gen.assignedContinent = null;
    }
    return true;
  }

  createArmy(general, continent) {
    const localGar = Math.round((continent.localGarrison || 25) * 1000);
    const army = {
      id: `army-${this.nextArmyId++}`,
      general: general,
      continent: continent,
      originContinent: continent,
      type: 'garrison',
      strength: general.baseStrength * general.effectiveness,
      soldiers: Math.max(60000, localGar + 50000),
      morale: 100,
      status: 'garrisoned',
      attack: general.effectiveness * (general.specialtyBonus.attack || 1.0),
      defense: general.effectiveness * (general.specialtyBonus.defense || 1.0),
      destination: null,
      marker: null
    };

    general.assignedArmy = army;
    general.assignedContinent = continent;
    if (continent.position) {
      general.position.lat = continent.position.lat;
      general.position.lon = continent.position.lon;
      general.position.altitude = 0;
    }

    this.armies.push(army);
    continent.garrisonedArmy = army;
    return army;
  }

  createMobileArmy(general, originContinent = null) {
    const startCont = originContinent || general.assignedContinent || this.phase2.headquarters || this.phase2.continents?.[0] || null;
    const army = {
      id: `army-${this.nextArmyId++}`,
      general: general,
      continent: startCont,
      originContinent: startCont,
      type: 'mobile',
      strength: general.baseStrength * general.effectiveness,
      soldiers: Math.min(180000, Math.max(80000, Math.floor((this.phase2.fortunatoSoldiers || 1) * 45000))),
      morale: 100,
      status: 'attacking',
      attack: general.effectiveness * (general.specialtyBonus.attack || 1.0),
      defense: general.effectiveness * (general.specialtyBonus.defense || 1.0),
      destination: null,
      marker: null
    };

    general.assignedArmy = army;
    general.assignedContinent = startCont;
    if (startCont && startCont.position) {
      general.position.lat = startCont.position.lat;
      general.position.lon = startCont.position.lon;
      general.position.altitude = 0;
    }

    this.armies.push(army);
    return army;
  }

  /**
   * Deferred Feature #6 — Learning From Battles:
   * 30% chance on victory, 50% chance on defeat to gain +1 Talent Rank (max 10 Ravenskald).
   */
  tryBattleLearning(general, won) {
    if (!general || general.isDead || general.isFortunato || general.talentRank >= 10) return false;
    const chance = won ? 0.30 : 0.50;
    if (Math.random() >= chance) return false;

    general.talentRank = Math.min(10, general.talentRank + 1);
    general.talentData = getTalentRankData(general.talentRank);
    general.militaryRank = this.MILITARY_RANKS[general.talentRank] || general.militaryRank;
    general.displayName = formatHelperName(general.baseName || general.name, general.talentRank);
    general.name = general.displayName;
    general.effectiveness = general.talentData.effectiveness;
    if (general.mecha) {
      general.mecha.strength = caskMechaStrength(general.talentRank);
      general.mecha.maxHitpoints = Math.round(100 * general.effectiveness);
      general.mecha.retreatChance = Math.min(0.90, 0.60 + (general.talentRank - 1) * 0.033);
    }

    this.phase2.gameManager.showNotification(
      `📈 BATTLE EXPERIENCE! ${general.militaryRank} ${general.displayName} promoted to Rank ${general.talentRank} (${general.talentData.name})!`,
      'success'
    );
    return true;
  }

  handleVictory(army, continent) {
    const general = army?.general;
    const wineGained = 10 + Math.floor(Math.random() * 20);
    this.phase2.wineProduction = (this.phase2.wineProduction || 0) + wineGained;

    if (general) {
      general.battlesFought = (general.battlesFought || 0) + 1;
      general.battlesWon = (general.battlesWon || 0) + 1;
      // Light mecha wear in victory
      if (general.mecha) {
        general.mecha.hitpoints = Math.max(
          general.mecha.maxHitpoints * 0.25,
          general.mecha.hitpoints - (8 + Math.random() * 12)
        );
      }
      if (continent.position) {
        general.position.lat = continent.position.lat;
        general.position.lon = continent.position.lon;
        general.position.altitude = 0;
      }
      this.tryBattleLearning(general, true);
    }

    if (army) {
      // If continent is now fully liberated by Fortunato, army can release back to reserve or garrison if empty
      if (continent.controlledBy === 'fortunato' && !continent.garrisonedArmy) {
        army.type = 'garrison';
        army.status = 'garrisoned';
        army.continent = continent;
        army.destination = null;
        continent.garrisonedArmy = army;
        if (general) general.assignedContinent = continent;
      } else {
        // Release mobile army cleanly back to available reserve so general can attack again
        this.disbandArmy(army);
      }
    }

    this.phase2.gameManager.showNotification(
      `🍷 Spoils of ${continent.originalName || continent.name}: +${wineGained} Amontillado wine!`,
      'success'
    );
    this.phase2.gameManager.addScore(1500);
  }

  handleDefeat(army, continent) {
    if (!army) return;
    const general = army.general;
    const startLat = continent?.position?.lat ?? general?.position?.lat ?? 0;
    const startLon = continent?.position?.lon ?? general?.position?.lon ?? 0;

    if (general && !general.isDead) {
      general.battlesFought = (general.battlesFought || 0) + 1;

      // Attempt Mecha Escape to Orbit (60% - 90% chance, Fortunato 95%)
      const escapeChance = general.mecha?.retreatChance ?? 0.70;
      if (Math.random() < escapeChance) {
        // Find nearest friendly continent for orbital stationing
        const friendlyContinents = (this.phase2.continents || []).filter(c => c.controlledBy === 'fortunato');
        let targetLat = startLat;
        let targetLon = startLon;
        if (friendlyContinents.length > 0) {
          let best = friendlyContinents[0];
          let minD = Infinity;
          for (const fc of friendlyContinents) {
            const d = this.phase2.getSphericalDistance(
              { lat: startLat, lon: startLon },
              fc.position
            );
            if (d < minD) { minD = d; best = fc; }
          }
          targetLat = best.position.lat + (Math.random() - 0.5) * 0.12;
          targetLon = best.position.lon + (Math.random() - 0.5) * 0.12;
        }

        const altKm = caskOrbitAltitudeMin() + Math.random() * 100; // 150 - 250 km
        general.position.lat = targetLat;
        general.position.lon = targetLon;
        general.position.altitude = altKm;
        general.isInOrbit = true;
        general.assignedContinent = null;

        // Damaged to 50% - 80% HP
        if (general.mecha) {
          const remainFrac = 0.50 + Math.random() * 0.30;
          general.mecha.hitpoints = Math.max(10, Math.round(general.mecha.maxHitpoints * remainFrac));
        }

        // Launch 3D visual retreat-to-orbit arc trajectory with thruster trail
        if (typeof this.phase2.createRetreatToOrbitEffect === 'function') {
          this.phase2.createRetreatToOrbitEffect(startLat, startLon, targetLat, targetLon, altKm);
        }

        const glabel = general.displayName || general.name;
        this.phase2.gameManager.showNotification(
          `🚀 ${general.militaryRank} ${glabel} ejected to ${altKm.toFixed(0)}km orbit! Press [R] to recall (${caskRecallWineCost(altKm)} wine).`,
          'warning'
        );

        // 50% chance to learn from defeat!
        this.tryBattleLearning(general, false);
      } else {
        const glabel = general.displayName || general.name;
        this.phase2.gameManager.showNotification(
          `💀 ${general.militaryRank} ${glabel} fell in battle at ${continent?.originalName || 'the front'}!`,
          'danger'
        );
        general.isDead = true;
      }
    }

    if (continent && continent.garrisonedArmy === army) {
      continent.garrisonedArmy = null;
    }
    this.disbandArmy(army);
  }

  disbandArmy(army) {
    if (!army) return;
    const idx = this.armies.indexOf(army);
    if (idx > -1) this.armies.splice(idx, 1);
    if (army.marker && army.marker.parent) {
      army.marker.parent.remove(army.marker);
      army.marker.geometry?.dispose();
      army.marker.material?.dispose();
    }
    if (army.general && army.general.assignedArmy === army) {
      army.general.assignedArmy = null;
      if (army.general.isInOrbit || army.general.isDead) {
        army.general.assignedContinent = null;
      }
    }
  }

  // Available surface generals (not assigned, not orbiting, not dead)
  getAvailableGenerals() {
    return (this.phase2.generals || []).filter(g => !g.assignedArmy && !g.isDead && !g.isInOrbit);
  }

  getOrbitalGenerals() {
    return (this.phase2.generals || []).filter(g => g.isInOrbit && !g.isDead);
  }

  /**
   * Recall one general from orbit onto the nearest friendly continent (R key).
   * Costs wine scaled by altitude via kernel cask_recall_wine_cost.
   */
  recallFromOrbit(general) {
    if (!general || general.isDead) return { ok: false, reason: 'dead' };
    if (!general.isInOrbit) return { ok: false, reason: 'not_in_orbit' };

    const alt = (general.position && general.position.altitude) || caskOrbitAltitudeMin();
    const cost = caskRecallWineCost(alt);
    const wine = this.phase2.wineProduction || 0;
    if (wine < cost) return { ok: false, reason: 'wine', cost, have: wine };

    const friendly = (this.phase2.continents || []).filter(c => c.controlledBy === 'fortunato');
    let land = this.phase2.headquarters || null;
    if (friendly.length > 0) {
      let bestDist = Infinity;
      for (const fc of friendly) {
        const d = this.phase2.getSphericalDistance(
          { lat: general.position.lat || 0, lon: general.position.lon || 0 },
          fc.position
        );
        if (d < bestDist) { bestDist = d; land = fc; }
      }
    }

    this.phase2.wineProduction = wine - cost;
    general.isInOrbit = false;
    general.position.altitude = 0;
    general.assignedArmy = null;
    general.assignedContinent = land;
    general.repairTimer = 14; // Hot post-recall repair rate

    if (land && land.position) {
      general.position.lat = land.position.lat + (Math.random() - 0.5) * 0.08;
      general.position.lon = land.position.lon + (Math.random() - 0.5) * 0.08;
    }

    return { ok: true, general, continent: land, cost };
  }

  updateRepairs(deltaTime) {
    const rate = caskMechaRepairRate();
    for (const g of (this.phase2.generals || [])) {
      if (g.isDead || g.isInOrbit || !g.mecha) continue;
      if (g.mecha.hitpoints >= g.mecha.maxHitpoints) {
        g.repairTimer = 0;
        continue;
      }
      const mul = g.repairTimer > 0 ? 1.0 : 0.35;
      if (g.repairTimer > 0) g.repairTimer = Math.max(0, g.repairTimer - deltaTime);
      g.mecha.hitpoints = Math.min(
        g.mecha.maxHitpoints,
        g.mecha.hitpoints + rate * mul * deltaTime
      );
    }
  }

  getAllArmies() {
    return this.armies;
  }
}

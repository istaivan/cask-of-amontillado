// Army & General System for Phase 2
// Converts Phase 1 helpers into Phase 2 generals commanding armies

import { getTalentRankData } from './TalentRankSystem.js';

export class ArmyGeneralSystem {
  constructor(phase2System) {
    this.phase2 = phase2System;
    this.armies = []; // All Fortunato armies
    this.nextArmyId = 1;
    
    // Military rank names based on talent ranks (1840s style)
    this.MILITARY_RANKS = {
      1: "Lieutenant",        // Longfellow
      2: "Captain",           // Griswold
      3: "Major",             // Osgood
      4: "Colonel",           // Willis
      5: "Brigadier",         // Chivers
      6: "Major-General",     // Whitman
      7: "Lieutenant-General",// Emerson
      8: "General",           // Hawthorne
      9: "Field Marshal",     // Melville
      10: "Grand Marshal"     // Ravenskald
    };
  }
  
  // Convert Phase 1 helpers to Phase 2 generals
  convertHelpersToGenerals(helpers) {
    console.log('Converting helpers to generals...');
    
    helpers.forEach((helper, index) => {
      if (!helper.isDead && helper.talentRank) {
        const general = {
          id: `gen-${index}`,
          name: helper.displayName || helper.name,
          baseName: helper.name,
          helperType: helper.type,
          talentRank: helper.talentRank,
          talentData: getTalentRankData(helper.talentRank),
          militaryRank: this.MILITARY_RANKS[helper.talentRank] || "Lieutenant",
          
          // Combat stats based on talent and specialty
          baseStrength: 100,
          effectiveness: helper.talentData.effectiveness, // 1.0 to 1.5
          specialtyBonus: this.getSpecialtyBonus(helper.type),
          
          // Mecha stats
          mecha: {
            model: `Type-${helper.type}`,
            hitpoints: 100 * helper.talentData.effectiveness,
            maxHitpoints: 100 * helper.talentData.effectiveness,
            strength: 4.0 * helper.talentData.effectiveness, // 4X strength
            shield: helper.talentRank >= 5 ? 50 : 0, // Higher ranks get shields
            retreatChance: 0.30 + (helper.talentRank * 0.03) // 30-60% retreat success
          },
          
          // Position (longitude, latitude, altitude in km)
          position: {
            longitude: Math.random() * 360 - 180, // -180 to 180
            latitude: Math.random() * 180 - 90,   // -90 to 90
            altitude: 0 // On surface initially
          },
          
          // Current assignment
          assignedArmy: null,
          assignedContinent: null,
          isInOrbit: false,
          
          // Phase 2 bonuses
          phaseBonus: helper.talentData.phaseBonus
        };
        
        this.phase2.generals = this.phase2.generals || [];
        this.phase2.generals.push(general);
        
        console.log(`General created: ${general.militaryRank} ${general.name}`);
      }
    });
    
    // Fortunato is Generalissimo (8X mecha strength)
    const fortunato = {
      id: 'gen-fortunato',
      name: "Fortunato",
      displayName: "Fortunato (Generalissimo)",
      baseName: "Fortunato",
      helperType: 'SUPREME',
      talentRank: 11, // Beyond max
      militaryRank: "Generalissimo",
      
      // Combat stats
      baseStrength: 500,
      effectiveness: 2.0, // Double effectiveness
      specialtyBonus: { attack: 1.5, defense: 1.5 },
      
      // Mecha stats (8X strength)
      mecha: {
        model: "Type-Supreme",
        hitpoints: 800,
        maxHitpoints: 800,
        strength: 8.0, // 8X strength for Fortunato
        shield: 200,
        retreatChance: 0.95
      },
      
      // Position (longitude, latitude, altitude in km)
      position: {
        longitude: 0,
        latitude: 0,
        altitude: 0 // On surface with main army
      },
      
      // Current assignment
      assignedArmy: null,
      assignedContinent: null,
      isInOrbit: false,
      
      // Phase 2 bonuses
      phaseBonus: 0.50
    };
    
    this.phase2.generals = this.phase2.generals || [];
    this.phase2.generals.push(fortunato);
    this.phase2.fortunato = fortunato;
    
    console.log(`${this.phase2.generals.length} generals ready for conquest (including Generalissimo)!`);
  }
  
  getSpecialtyBonus(helperType) {
    // Each helper specialty gives combat bonuses
    const bonuses = {
      'DEFENDER': { defense: 1.3, attack: 0.9 },
      'FAST': { speed: 1.5, attack: 1.1 },
      'ENGINEER': { fortification: 1.4, defense: 1.1 },
      'PSYCHIC': { morale: 1.5, special: 1.2 }
    };
    return bonuses[helperType] || { attack: 1.0, defense: 1.0 };
  }
  
  // Create army from available generals
  createArmy(general, continent) {
    const army = {
      id: `army-${this.nextArmyId++}`,
      general: general,
      continent: continent,
      strength: general.baseStrength * general.effectiveness,
      soldiers: 100000, // 100K base soldiers
      morale: 100,
      status: 'garrisoned', // 'garrisoned', 'moving', 'engaged'
      
      // Combat effectiveness
      attack: general.effectiveness * (general.specialtyBonus.attack || 1.0),
      defense: general.effectiveness * (general.specialtyBonus.defense || 1.0),
      
      // Movement
      position: continent.position || { x: 0, y: 0, z: 0 },
      destination: null
    };
    
    // Link general to army
    general.assignedArmy = army;
    general.assignedContinent = continent;
    
    this.armies.push(army);
    continent.garrisonedArmy = army;
    continent.controlledBy = 'fortunato';
    
    return army;
  }
  
  // Assign general to continent (triggered by B key)
  assignGeneralToContinent(general, continent) {
    if (general.assignedArmy) {
      this.phase2.gameManager.showNotification(
        `${general.militaryRank} ${general.baseName} already commanding Army ${general.assignedArmy.id}`,
        'info'
      );
      return null;
    }
    
    if (continent.controlledBy !== 'fortunato') {
      this.phase2.gameManager.showNotification(
        `Cannot garrison enemy territory! Capture ${continent.name} first.`,
        'danger'
      );
      return null;
    }
    
    const army = this.createArmy(general, continent);
    
    this.phase2.gameManager.showNotification(
      `🎖️ ${general.militaryRank} ${general.baseName} commands Army ${army.id} at ${continent.name}!`,
      'success'
    );
    
    return army;
  }
  
  // Attack adjacent enemy continent
  launchAttack(army, targetContinent) {
    if (!army || !targetContinent) return;
    
    if (targetContinent.controlledBy === 'fortunato') {
      this.phase2.gameManager.showNotification(
        `${targetContinent.name} is already ours!`,
        'info'
      );
      return;
    }
    
    // Calculate battle odds
    const attackerStrength = army.attack * army.soldiers;
    const defenderStrength = targetContinent.enemyStrength * 1000;
    
    const odds = attackerStrength / (attackerStrength + defenderStrength);
    const victory = Math.random() < odds;
    
    if (victory) {
      this.handleVictory(army, targetContinent);
    } else {
      this.handleDefeat(army, targetContinent);
    }
  }
  
  handleVictory(army, continent) {
    // Wine allocation based on continent value
    const wineGained = 10 + Math.floor(Math.random() * 20);
    this.phase2.wineProduction += wineGained;
    
    // Casualties
    const casualties = Math.floor(army.soldiers * (0.1 + Math.random() * 0.2));
    army.soldiers -= casualties;
    
    // Capture continent
    continent.controlledBy = 'fortunato';
    continent.enemyStrength = 0;
    continent.garrisonedArmy = army;
    army.continent = continent;
    
    this.phase2.gameManager.showNotification(
      `🎉 Victory at ${continent.name}! +${wineGained} wine. ${casualties.toLocaleString()} casualties.`,
      'success'
    );
    
    this.phase2.gameManager.addScore(1000);
  }
  
  handleDefeat(army, continent) {
    const general = army.general;
    
    // Attempt mecha retreat
    if (Math.random() < general.mecha.retreatChance) {
      // Find nearest friendly continent for retreat positioning
      const friendlyContinents = this.phase2.continents.filter(c => c.controlledBy === 'fortunato');
      let retreatTarget = null;
      
      if (friendlyContinents.length > 0) {
        // Find closest friendly continent
        let minDist = Infinity;
        friendlyContinents.forEach(fc => {
          const dist = Math.sqrt(
            Math.pow(fc.position.x - continent.position.x, 2) +
            Math.pow(fc.position.z - continent.position.z, 2)
          );
          if (dist < minDist) {
            minDist = dist;
            retreatTarget = fc;
          }
        });
      }
      
      // Set retreat position near friendly forces (or random if none)
      if (retreatTarget) {
        // Position near friendly continent
        general.position.longitude = retreatTarget.template.longitude + (Math.random() - 0.5) * 10;
        general.position.latitude = retreatTarget.template.latitude + (Math.random() - 0.5) * 10;
      } else {
        // Fallback: random position
        general.position.longitude = Math.random() * 360 - 180;
        general.position.latitude = Math.random() * 180 - 90;
      }
      
      // Orbit altitude: 150 + rand(100) km
      general.position.altitude = 150 + Math.random() * 100;
      general.isInOrbit = true;
      general.mecha.hitpoints -= 30;
      
      this.phase2.gameManager.showNotification(
        `⬆️ ${general.militaryRank} ${general.baseName} retreats to orbit at ${general.position.altitude.toFixed(0)}km altitude!`,
        'info'
      );
    } else {
      this.phase2.gameManager.showNotification(
        `💀 ${general.militaryRank} ${general.baseName} killed in action!`,
        'danger'
      );
      general.isDead = true;
    }
    
    // Army destroyed
    const armyIndex = this.armies.indexOf(army);
    if (armyIndex > -1) {
      this.armies.splice(armyIndex, 1);
    }
    
    general.assignedArmy = null;
  }
  
  // Get available generals (not assigned)
  getAvailableGenerals() {
    return (this.phase2.generals || []).filter(g => !g.assignedArmy && !g.isDead && !g.isInOrbit);
  }
  
  // Create mobile army (no fixed location)
  createMobileArmy(general) {
    const army = {
      id: `army-${Date.now()}`,
      general: general,
      type: 'mobile',
      soldiers: 100000,  // Base strength
      location: null,    // Mobile - no fixed position yet
      status: 'reserve',  // reserve, deploying, attacking
      continent: null
    };
    
    general.assignedArmy = army;
    this.armies.push(army);
    
    return army;
  }
  
  // Get all armies
  getAllArmies() {
    return this.armies;
  }
}

# Phase 2 Army System Overhaul - TODO

## 🔴 CRITICAL BUG: B-Key Assignment Failure

### Current Problem
B-key complains "No controlled continents to garrison!" even at Phase 2 start when all helpers should be available as generals.

**Root Cause**: Code checks for controlled continents instead of available generals
**Expected**: B-key assigns MOBILE armies (not garrisons)

---

## New Army Assignment System

### Key Bindings (Revised)

**B-key**: Assign general to MOBILE army (itinerant forces)
- Available at all times if generals in reserve pool
- Does NOT require controlled territory
- Army attacks from "start point" (see below)
- Attacks adjacent continents (orthodox warfare)

**U-key**: Unorthodox deployment (NEW)
- Sends army to distant non-adjacent continent
- Targets weakest enemy province across planet
- Risk: General may "badly miscalculate"
- Miscalculation chance based on talent rank

**G-key**: Garrison assignment/management (NEW)
- Assign general to garrison a controlled continent
- OR return general from garrison to reserve pool
- Requires controlled territory

### A-key: Attack command (EXISTING)
- Mobile armies attack adjacent territories
- Works with B-key deployed armies

---

## Start Point System (NEW)

### Concept
"Start point" = where Fortunato forces emerged from underground shaft

**Properties**:
- Polar coordinates on planet surface
- Randomized each game session
- Stored as: `{ longitude: X, latitude: Y }`
- Visual marker: Green glowing shaft entrance

### Implementation
```javascript
// In Phase2System.js startPhase2()
this.startPoint = {
  longitude: Math.random() * 360 - 180,  // -180 to 180
  latitude: Math.random() * 180 - 90,    // -90 to 90
  marker: null  // Visual 3D marker
};

// Create visual marker
const shaftGeometry = new THREE.CylinderGeometry(1, 1, 3, 16);
const shaftMaterial = new THREE.MeshBasicMaterial({
  color: 0x00ff00,
  emissive: 0x00ff00,
  emissiveIntensity: 0.8
});
this.startPoint.marker = new THREE.Mesh(shaftGeometry, shaftMaterial);
// Position on planet surface at start coordinates
```

### B-key Uses Start Point
- First mobile army starts from this point
- Attacks adjacent continents from start point
- Later armies can deploy from controlled territories

---

## Mobile Army System (B-key)

### Requirements
1. Check reserve generals (NOT controlled continents)
2. Assign general to mobile army
3. Army has no fixed location until deployed
4. Can attack from start point or controlled territory

### Implementation
```javascript
// In Phase2System.js
handleBKey() {
  const reserveGenerals = this.generals.filter(g => 
    !g.isDead && !g.isInOrbit && !g.assignedArmy && !g.garrisonedAt
  );
  
  if (reserveGenerals.length === 0) {
    this.gameManager.showNotification(
      'All 6 generals deployed! Recall some first.',
      'warning'
    );
    return;
  }
  
  // Show general selection
  this.showMobileArmyAssignment(reserveGenerals);
}

createMobileArmy(general) {
  const army = {
    id: `army-${Date.now()}`,
    general: general,
    type: 'mobile',
    soldiers: 100000,  // Base strength
    location: null,    // Mobile - no fixed position
    status: 'reserve'  // reserve, deploying, attacking, retreating
  };
  
  general.assignedArmy = army;
  this.mobileArmies.push(army);
  
  return army;
}
```

---

## Unorthodox Deployment (U-key)

### Mechanics
1. Select weakest enemy continent
2. Talent rank determines miscalculation risk
3. May accidentally target stronger continent

### Miscalculation System
```javascript
calculateMiscalculationChance(talentRank) {
  // Base 30% for rank 1, decreases to 2% for rank 10
  const baseChance = 0.30;
  const decrease = (talentRank - 1) * 0.031; // ~3.1% per rank
  return Math.max(0.02, baseChance - decrease);
}

deployUnorthodox(general) {
  const enemyContinents = this.continents.filter(c => c.controlledBy === 'enemy');
  
  // Sort by strength
  enemyContinents.sort((a, b) => a.enemyStrength - b.enemyStrength);
  
  const miscalcChance = this.calculateMiscalculationChance(general.talentRank);
  
  let target;
  if (Math.random() < miscalcChance) {
    // MISCALCULATION - pick random mid-to-strong continent
    const badTargets = enemyContinents.slice(Math.floor(enemyContinents.length / 2));
    target = badTargets[Math.floor(Math.random() * badTargets.length)];
    
    this.gameManager.showNotification(
      `⚠️ ${general.displayName} MISCALCULATED! Attacking ${target.name} (Strength: ${target.enemyStrength})`,
      'danger'
    );
  } else {
    // Correct - attack weakest
    target = enemyContinents[0];
    
    this.gameManager.showNotification(
      `✓ ${general.displayName} deploying to ${target.name} (Weakest: ${target.enemyStrength})`,
      'success'
    );
  }
  
  this.tacticalCombat.orderAttack(general.assignedArmy, target);
}
```

**Miscalculation Chances**:
- Rank 1 (Longfellow): 30%
- Rank 5 (Chivers): 17.6%
- Rank 10 (Ravenskald): 2%

---

## Garrison System (G-key)

### Dual Functionality
**Context 1**: Assign general to garrison
**Context 2**: Return general from garrison to reserve

### Implementation
```javascript
handleGKey() {
  const controlledContinents = this.continents.filter(c => 
    c.controlledBy === 'fortunato'
  );
  
  if (controlledContinents.length === 0) {
    this.gameManager.showNotification(
      'No territories to garrison yet!',
      'warning'
    );
    return;
  }
  
  // Show two-stage menu:
  // 1. Select continent
  // 2. Assign OR recall general
  this.showGarrisonMenu(controlledContinents);
}

assignGarrison(general, continent) {
  general.garrisonedAt = continent;
  continent.garrisonGeneral = general;
  continent.garrisonStrength = 50000; // Initial garrison
  
  this.gameManager.showNotification(
    `${general.displayName} garrisoning ${continent.name}`,
    'success'
  );
}

recallFromGarrison(general, continent) {
  general.garrisonedAt = null;
  continent.garrisonGeneral = null;
  // Keep garrison but at reduced effectiveness
  continent.garrisonEffectiveness = 0.5; // Without general
  
  this.gameManager.showNotification(
    `${general.displayName} recalled from ${continent.name}`,
    'info'
  );
}
```

---

## Garrison Without General

### Effectiveness
Garrisons can fight without a general at **50-80% effectiveness** (random variance)

```javascript
calculateGarrisonDefense(continent) {
  let baseDefense = continent.garrisonStrength;
  
  if (continent.garrisonGeneral) {
    // With general: full effectiveness + general bonuses
    const generalBonus = continent.garrisonGeneral.effectiveness;
    baseDefense *= generalBonus;
  } else {
    // Without general: reduced random effectiveness
    const effectiveness = 0.5 + Math.random() * 0.3; // 50-80%
    baseDefense *= effectiveness;
  }
  
  return baseDefense;
}
```

---

## Learning From Battles (NEW)

### Talent Rank Progression
Generals can increase talent rank by learning from battles

### Mechanics
```javascript
afterBattle(general, outcome, casualties) {
  const learningChance = outcome === 'victory' ? 0.3 : 0.5; // Higher if lost
  
  if (Math.random() < learningChance) {
    if (general.talentRank < 10) {
      const oldRank = general.talentRank;
      general.talentRank++;
      general.talentData = getTalentRankData(general.talentRank);
      general.displayName = formatHelperName(general.baseName, general.talentRank);
      
      // Update combat stats
      general.effectiveness = general.talentData.effectiveness;
      general.mecha.strength *= 1.05; // +5% per rank up
      
      this.gameManager.showNotification(
        `📚 ${general.displayName} learned from experience! ${TALENT_RANKS[oldRank].name} → ${TALENT_RANKS[general.talentRank].name}`,
        'success'
      );
    }
  } else {
    this.gameManager.showNotification(
      `${general.displayName} failed to learn from the battle`,
      'info'
    );
  }
}
```

**Learning Chances**:
- Victory: 30%
- Defeat: 50% (learn more from mistakes)
- Max rank (10): Cannot increase further

---

## Mecha Escape After Annihilation

### When entire army is destroyed
Generals have **60-90% chance** to escape in mecha suit to orbit

```javascript
handleArmyAnnihilation(general, battle) {
  const escapeChance = 0.6 + Math.random() * 0.3; // 60-90%
  
  if (Math.random() < escapeChance) {
    // ESCAPE TO ORBIT
    general.isInOrbit = true;
    general.position.altitude = 150 + Math.random() * 100; // 150-250km
    general.assignedArmy = null;
    
    this.gameManager.showNotification(
      `${general.displayName}'s army annihilated! Escaped to orbit at ${general.position.altitude.toFixed(0)}km altitude`,
      'warning'
    );
    
    // Mecha may be damaged
    general.mecha.hitpoints *= 0.5 + Math.random() * 0.3; // 50-80% HP
  } else {
    // CAPTURED/KILLED
    general.isDead = true;
    general.assignedArmy = null;
    
    this.gameManager.showNotification(
      `💀 ${general.displayName} KIA - army annihilated and mecha destroyed!`,
      'danger'
    );
  }
}
```

---

## Local Population Garrisons

### Garrison Source
Garrison strength drawn from local population based on conquest time

```javascript
updateGarrisonStrength(continent, deltaTime) {
  if (continent.controlledBy !== 'fortunato') return;
  
  // Time since conquest (in seconds)
  const timeSinceConquest = Date.now() - continent.conquestTime;
  const daysSince = timeSinceConquest / (1000 * 60 * 60 * 24);
  
  // Garrison grows as locals join (asymptotic to 100K)
  const maxGarrison = 100000;
  const growthRate = 0.1; // 10% per day
  const currentGarrison = maxGarrison * (1 - Math.exp(-growthRate * daysSince));
  
  continent.localGarrisonStrength = Math.floor(currentGarrison);
  
  // Elite troops can be siphoned back to HQ
  continent.eliteTroopsAvailable = Math.max(0, 
    continent.originalConqueringForce - continent.localGarrisonStrength
  );
}
```

**Timeline**:
- Day 1: ~10K local garrison, 90K elite troops
- Day 7: ~50K local garrison, 50K elite troops
- Day 30: ~95K local garrison, 5K elite troops
- Day 90+: ~100K local garrison, elite fully replaced

---

## Montressor Mobile Forces (NEW)

### Problem
Red team currently has "swirling red dots" but unclear if connected to strength calculations

### Solution: Formalize Montressor Armies
```javascript
// Create Montressor mobile armies
createMontressorArmy(continent) {
  return {
    id: `montressor-army-${Date.now()}`,
    type: 'montressor-mobile',
    strength: 50000 + Math.random() * 50000, // 50K-100K
    location: continent,
    status: 'defending', // or 'attacking'
    commander: this.generateMontressorCommander()
  };
}

generateMontressorCommander() {
  return {
    name: this.randomMontressorName(),
    talentRank: Math.floor(1 + Math.random() * 10),
    effectiveness: 0.8 + Math.random() * 0.4 // 0.8-1.2x
  };
}

randomMontressorName() {
  const names = [
    'Blackwell', 'Grimshaw', 'Thornton', 'Ashford',
    'Ravencroft', 'Darkmore', 'Ironside', 'Shadowmere'
  ];
  return names[Math.floor(Math.random() * names.length)];
}
```

### Strength Calculations
Montressor total strength = Garrisons + Mobile armies

```javascript
updateMontressorForces() {
  let garrisonStrength = 0;
  let mobileStrength = 0;
  
  this.continents.forEach(c => {
    if (c.controlledBy === 'enemy') {
      garrisonStrength += c.enemyStrength; // Continent garrison
    }
  });
  
  this.montressorArmies.forEach(army => {
    mobileStrength += army.strength;
  });
  
  this.cachedMontressorForces = garrisonStrength + mobileStrength;
  
  // Update all displays (scales, histogram, dashboard)
}
```

---

## All Force Indicators Updated

### Displays to Update
1. **Wine Scales** - Fortunato vs Montressor total
2. **Histogram** - Bar chart comparison
3. **Dashboard** - Numeric readouts
4. **Generals Panel** - Army assignments

### Force Composition

**Fortunato**:
- Mobile armies (with generals)
- Garrisons (local + elite troops)
- Mecha strength (4X-8X)
- Tanks, mechas, creatures

**Montressor**:
- Continent garrisons (existing)
- Mobile armies (NEW)
- Commanders (NEW)

---

## Token Estimate

**Total for Phase 2 overhaul**: ~40-50K tokens
- B/U/G key system: 10-12K
- Start point: 2-3K
- Miscalculation system: 3-4K
- Learning system: 3-4K
- Garrison mechanics: 5-7K
- Montressor armies: 8-10K
- Force calculation updates: 5-7K
- Mecha escape: 2-3K
- Testing/integration: 10-15K

**Status**: PARTIAL - Can do critical fixes with remaining tokens

---

## Priority Order

1. **B-key fix** (CRITICAL, 3-4K tokens)
2. **Start point system** (3K tokens)
3. **G-key garrison** (5K tokens)
4. **U-key unorthodox** (4K tokens)
5. **Montressor armies** (8K tokens)
6. **Learning system** (4K tokens)
7. **Garrison growth** (5K tokens)

---

## Resume Command
```
"Implement Phase 2 army system from PHASE2_ARMY_SYSTEM_TODO.md:
(1) Fix B-key to assign mobile armies (not garrisons),
(2) Add start point system,
(3) Implement G-key garrison management,
(4) Add U-key unorthodox deployment with miscalculation,
(5) Create learning from battles system,
(6) Formalize Montressor mobile armies"
```

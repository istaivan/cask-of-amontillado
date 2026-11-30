# Phase 1 Improvements - TODO

## 1. Underground Creature Variety System ⏳

### Requirements
- **20 varieties** of underground creatures (currently only 8)
- **Naming style**: Dwarf Fortress / Moria / Angband roguelike style
- **Non-infringing**: Unique names, no recognizable legendarium
- **Visual variety**: Widely varied 3D models for each type

### Proposed Creature Types (20 total)

**Current 8**:
1. Memory Moss
2. Thoughtmole
3. Dreamslug
4. Whispergrub
5. Mindshroom
6. Echorat
7. Visionbat
8. Psyworm

**New 12 (Roguelike Style)**:
9. Mudskipper (burrowing amphibian)
10. Stonegnawer (rock-eating rodent)
11. Gloomcrawler (spider-like)
12. Caveshrieker (bat variant)
13. Tunnelworm (giant worm)
14. Riftlizard (chameleon predator)
15. Depthstrider (centipede)
16. Crystalmite (crystalline insect)
17. Shadowstalker (stealth predator)
18. Moldfiend (fungal creature)
19. Quaketurtle (armored digger)
20. Veinleech (parasitic)

### 3D Model Variations
Each creature needs distinct geometry:
- **Body shapes**: Worm, spider, bat, rodent, lizard, insect, fungal
- **Sizes**: Small (0.3 radius) to Large (0.8 radius)
- **Colors**: Full spectrum based on type
- **Glow patterns**: Different emissive intensities
- **Animation**: Movement styles (slither, crawl, fly, burrow)

### Implementation
```javascript
// CreatureVarietySystem.js
const CREATURE_TYPES = {
  memoryMoss: { 
    model: 'fungal', 
    size: 0.4, 
    color: 0x9966ff,
    movement: 'stationary'
  },
  mudskipper: {
    model: 'amphibian',
    size: 0.5,
    color: 0x8B4513,
    movement: 'hop'
  },
  // ... 18 more
};
```

---

## 2. Helper Combat Display System ⏳

### Visual Combat Indicators
**Problem**: No visual display of where diggers are fighting

**Solution**: Battle zone visualization
- Red danger zone spheres around enemies
- Helper mesh changes color during combat (green → yellow → red)
- Particle effects for combat (sparks, dust)
- Health bar above helper during fights
- Distance indicator to enemy

### Implementation
```javascript
// In Helper.js
showCombatStatus(enemy) {
  // Red sphere around combat zone
  const combatZone = new THREE.SphereGeometry(2.0, 16, 16);
  const zoneMaterial = new THREE.MeshBasicMaterial({
    color: 0xff0000,
    transparent: true,
    opacity: 0.2
  });
  
  // Health bar
  this.healthBar = createHealthBar(this.hp, this.maxHp);
  
  // Combat particles
  this.combatParticles = createCombatEffect();
}
```

---

## 3. Helper Combat Stats by Specialty & Talent ⏳

### Current Problem
Helpers don't have variable combat stats based on:
- Specialty (DIGGER, DEFENDER, PSYCHIC, etc.)
- Talent rank (1-10)

### Proposed System
```javascript
// In Helper.js constructor
calculateCombatStats() {
  const baseHP = 100;
  const baseDamage = 10;
  
  // Specialty modifiers
  const specialtyMods = {
    DIGGER: { hp: 1.0, damage: 1.0 },
    DEFENDER: { hp: 1.5, damage: 0.8 }, // Tanky
    FAST: { hp: 0.7, damage: 1.3 },     // Glass cannon
    ENGINEER: { hp: 1.2, damage: 0.9 }, // Balanced
    PSYCHIC: { hp: 0.8, damage: 1.2 }   // High damage
  };
  
  // Talent rank modifiers (1-10)
  const talentMod = 1.0 + (this.talentRank - 1) * 0.1; // +10% per rank
  
  const spec = specialtyMods[this.type];
  this.maxHp = baseHP * spec.hp * talentMod;
  this.hp = this.maxHp;
  this.damage = baseDamage * spec.damage * talentMod;
  this.defense = 5 * talentMod;
}
```

**Example Stats**:
- Rank 1 Digger: 100 HP, 10 DMG
- Rank 10 Defender: 285 HP, 15.2 DMG
- Rank 7 Psychic: 134 HP, 20.4 DMG

---

## 4. Talent Rank Display in Phase 1 🔴 CRITICAL

### Current Bug
Talent ranks NOT showing in parentheses after helper names in Phase 1

**Expected**: `Alpha-I (Emerson)`  
**Actual**: `Alpha-I`

### Fix Required
```javascript
// In GameManager.js or wherever helpers are displayed
// Phase 1 status display needs to use:
helper.displayName  // NOT helper.name

// The displayName already includes talent rank from:
// TalentRankSystem.formatHelperName(baseName, talentRank)
// Returns: "Alpha-I (Emerson)"
```

**Locations to fix**:
- Helper status panel (left side)
- Notifications
- Combat messages
- Recruitment messages
- Any helper name display in Phase 1

---

## Token Estimate

**Total for Phase 1 improvements**: ~25-30K tokens
- Creature variety: 8-10K
- Combat display: 5-7K
- Combat stats: 3-5K
- Talent display fix: 2-3K
- Testing/debugging: 7-10K

**Status**: DEFERRED - Insufficient tokens remaining (~60K total, need ~50K for Phase 2 work)

---

## Priority Order

1. **Talent rank display fix** (CRITICAL, 2-3K tokens)
2. **Combat stats system** (5K tokens)
3. **Combat visualization** (7K tokens)
4. **Creature variety expansion** (10K tokens)

---

**Resume command**: 
```
"Implement Phase 1 improvements from PHASE1_IMPROVEMENTS_TODO.md: 
(1) Fix talent rank display in Phase 1, 
(2) Add combat stats based on specialty and talent, 
(3) Create combat visualization system, 
(4) Expand creatures to 20 varieties with roguelike naming"
```

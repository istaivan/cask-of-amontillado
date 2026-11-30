# v3.99 - Intelligent Force AI & Elite Quality

## MAJOR TRANSFORMATIONS

### 1. Sophisticated AI Tactics (Different Every Game!) 🎯

**Before**: Forces mindlessly attack nearest target  
**After**: Intelligent military doctrine with 5 randomized strategies!

**AI Strategies (Random Each Session)**:

1. **Blitzkrieg**
   - Fast concentrated assault
   - All forces strike together
   - 1.5x speed bonus
   - Targets nearest enemies

2. **Hammer and Anvil**
   - Split into 2 groups (Alpha/Bravo)
   - Pincer attacks from north and south
   - Classic flanking maneuver

3. **Three-Prong Offensive**
   - Divide into Alpha, Bravo, Charlie groups
   - Attack across entire planet
   - Distributed targets

4. **Reserve Defense**
   - 30% kept in reserve at base
   - 70% strike force
   - Reserves deploy when needed

5. **Asymmetric Warfare**
   - 25% fast raiders (harass weak targets)
   - 75% main army (follows after)
   - Guerrilla tactics

**Result**: Watch forces SPLIT UP and move independently across planet!

### 2. Elite vs Numerous (Late WW2 German Quality) ⭐

**Fortunato Forces**: FEW but ELITE
- 3x combat effectiveness multiplier
- Faster movement
- Superior tactics
- Like Khan from Star Trek: "Unstoppable if escaped"

**Montressor Forces**: MANY but WEAK
- 0.5x combat effectiveness
- Larger numbers
- Static garrisons
- Quantity over quality

**Balance**: Even though outnumbered, player has quality advantage

### 3. Visual Distinction: Mobile vs Garrison 👁️

**Before**: All dots looked the same  
**After**: Clear visual hierarchy!

**Fortunato Mobile Forces** (Bright Green):
- Size: 0.5 (LARGE)
- Opacity: 0.95 (BRIGHT)
- Pulsing animation when moving
- Shows actual unit positions

**Montressor Garrisons** (Dim Red):
- Size: 0.25 (small)
- Opacity: 0.4 (dim)
- Static clusters
- Multiple dots per continent (strength-based)

**Combat Zones** (Bright Yellow):
- Size: 0.6 (huge)
- Opacity: 1.0 (maximum)
- Rapid pulsing
- Scale animation

**Result**: Immediately see mobile elites vs static garrisons!

### 4. Tactical Group System 🎖️

Forces assigned to named tactical groups:
- "Alpha Group attacks Northern Europe!"
- "Raiders strike weakened Asia!"
- "Reserve Force deploying!"
- "Main Army advances!"

Groups reassign every 30 seconds as battlefield shifts

## Technical Implementation

### Phase2System.js Changes

**startPhase2()** (line ~112):
```javascript
// Randomized strategy each game
this.aiStrategy = this.selectRandomStrategy();
console.log(`🎯 AI Strategy: ${this.aiStrategy.name}`);

// Elite quality
this.fortunatoQualityMultiplier = 3.0;  // Elite
this.montressorQualityMultiplier = 0.5; // Numerous
```

**selectRandomStrategy()** (NEW - line ~2289):
```javascript
const strategies = [
  { name: 'Blitzkrieg', splitChance: 0.1, speedBonus: 1.5 },
  { name: 'Hammer and Anvil', splitChance: 0.8, splitCount: 2, targetPreference: 'flank' },
  { name: 'Three-Prong', splitChance: 0.9, splitCount: 3, targetPreference: 'spread' },
  { name: 'Reserve Defense', reservePercentage: 0.3 },
  { name: 'Asymmetric Warfare', harassPercentage: 0.25 }
];
return strategies[random];
```

**updateForceMovement()** (line ~2717):
```javascript
// Assign tactical groups if not initialized
if (!this.tacticalGroupsInitialized) {
  this.assignTacticalGroups(aliveForces);
}

// Each unit moves according to its tactical group
unit.targetContinent = this.assignUnitTarget(unit, enemyContinents);
```

**assignTacticalGroups()** (NEW):
```javascript
if (strategy.splitCount === 2) {
  units.slice(0, half).forEach(u => u.tacticalGroup = 'Alpha Group');
  units.slice(half).forEach(u => u.tacticalGroup = 'Bravo Group');
}
// Raiders, Reserve, Main Force, etc.
```

**updateForceDots()** (line ~1671):
```javascript
// MOBILE: Bright green, size 0.5, opacity 0.95, pulsing
const dot = createForceDot(pos, 0x00ff00, 0.5, 0.95);
dot.userData.isPulsing = true;

// GARRISON: Dim red, size 0.25, opacity 0.4, static
const dot = createForceDot(pos, 0xff0000, 0.25, 0.4);
dot.userData.isGarrison = true;
```

**animateForceDots()** (NEW):
```javascript
dot.material.opacity = 0.8 + Math.sin(time) * 0.2; // Pulse
dot.scale.setScalar(1 + Math.sin(time * 3) * 0.1); // Combat pulse
```

**calculateForcePower()** (line ~3365):
```javascript
power *= this.fortunatoQualityMultiplier; // 3x for elite forces
```

## What You'll Experience

### Game Start (Different Each Time!):
```
🎯 Tactical doctrine: Three-Prong Offensive
Forces split into Alpha, Bravo, Charlie Groups
```

OR

```
🎯 Tactical doctrine: Hammer and Anvil  
Alpha Group targets northern hemisphere
Bravo Group flanks from south
```

### On Planet View:
- 🟢 **BRIGHT GREEN** dots (your elite mobile forces) spread out intelligently
- 🔴 **dim red** clusters (enemy static garrisons) on continents
- 🟡 **BRIGHT YELLOW** pulses (active combat zones)

### Tactical Notifications:
```
⚔️ Alpha Group attacks Europe!
⚔️ Raiders strike weakened Asia!
⚔️ Reserve Force deploying to defend vineyard!
```

### Force Movement:
- Watch Alpha Group move north
- Bravo Group circles to south
- Raiders dart to weak targets
- Reserves stay near base until needed

### Combat Balance:
Despite being outnumbered 3:1, your elite forces win through:
- 3x combat effectiveness
- Superior tactics
- Coordinated strikes
- Strategic positioning

Like late WW2 Germany: Smaller army but fearsome quality!

## The Result

Every game plays differently based on randomized strategy. Forces actually behave intelligently, splitting and coordinating. Visual distinction makes battles readable at a glance. Elite quality makes player feel powerful despite being outnumbered.

This is true RTS warfare!

# VERSION 3.82 - COMPREHENSIVE FIX PLAN

## PHASE 1 FIXES (COMPLETED)

### Speed Correction
- ✅ CELL_SIZE: 0.01km (10 meters)
- ✅ HELPER_DIG_SPEED: 15.0 cells/sec = 0.15 km/s (HALF speed of v3.79)
- ✅ PLAYER_DEPTH: 7000 cells (70km)
- ✅ Result: Phase 1 takes TWICE as long as v3.79 (~467 seconds vs ~233 seconds)
- ✅ Display shows 0.01km increments with actual 10m traversal

## PHASE 2 FIXES (TO IMPLEMENT)

### 1. Force Visualization on Correct Sphere
**Problem**: Forces appearing on vector mesh sphere instead of blue planet
**Solution**:
- All forces (mechas, tanks, creatures) must be positioned on planet mesh (radius ~40.3)
- Remove separate vector sphere or make it much smaller for psionic range only
- Psionic range bubble should be proportional to actual range on planet surface

### 2. Psionic Range Representation
**Current**: Full planet-sized sphere
**New**: Small bubble on planet surface proportional to actual psionic range
- Calculate bubble radius based on psionic range in km
- Position at Fortunato's location on planet
- Scale appropriately (e.g., 15km range = small visible bubble)

### 3. Shift+P Cooldown Timer
**Add**:
```javascript
this.psionicCooldownRemaining = 0; // Seconds until next psionic wave
this.psionicBaseCooldown = 60; // Base 60 second cooldown

// Update in update() loop:
this.psionicCooldownRemaining = Math.max(0, this.psionicCooldownRemaining - deltaTime);

// Display in UI:
if (this.psionicCooldownRemaining > 0) {
  display: `⏱️ Psionic Wave: ${this.psionicCooldownRemaining.toFixed(1)}s`
} else {
  display: `🧠 Psionic Wave Ready! [Shift+P]`
}
```

### 4. Math Answers Affect Cooldown
**Implementation**:
```javascript
onCorrectAnswer() {
  // Reduce cooldown by 5 seconds per correct
  this.psionicCooldownRemaining = Math.max(0, this.psionicCooldownRemaining - 5);
  
  // Streak bonus: additional 2 seconds per streak level
  const streakBonus = this.gameManager.correctAnswerStreak * 2;
  this.psionicCooldownRemaining = Math.max(0, this.psionicCooldownRemaining - streakBonus);
}

onWrongAnswer() {
  // Increase cooldown by 10 seconds
  this.psionicCooldownRemaining += 10;
  
  // Penalty increases with wrong streak
  const penalty = this.gameManager.wrongAnswerStreak * 5;
  this.psionicCooldownRemaining += penalty;
}
```

### 5. Math Answers Trigger Battles
**Base**: 25% chance
**With Streak**: Increases dramatically
```javascript
onMathAnswer(correct) {
  const baseChance = 0.25; // 25%
  const streak = correct ? this.gameManager.correctAnswerStreak : this.gameManager.wrongAnswerStreak;
  const streakMultiplier = 1 + (streak * 0.3); // +30% per streak level
  const battleChance = Math.min(0.95, baseChance * streakMultiplier);
  
  if (Math.random() < battleChance) {
    // Trigger battle within 1-3 seconds
    setTimeout(() => {
      this.triggerRandomBattle();
    }, 1000 + Math.random() * 2000);
  }
}
```

### 6. M Key Music Shuffle (Phase 2)
**Add to setupMouseControls()**:
```javascript
if (e.key === 'm' || e.key === 'M') {
  e.preventDefault();
  if (window.musicManager) {
    window.musicManager.skipToNextTrack();
  }
}
```

### 7. Montressor Creature System
**Phase**: Creatures emerge only for Fortunato initially
**Trigger**: When Montressor forces drop to 25% of start
**Implementation**:
```javascript
// In constructor:
this.fortunatoCreatureRate = 1.0; // Base rate
this.montressorCreatureRate = 0;  // Starts at 0
this.montressorCreaturesEnabled = false;
this.montressorStartForces = 0; // Set in startPhase2

// In update():
const montressorPercent = this.getTotalMontressorForces() / this.montressorStartForces;

if (!this.montressorCreaturesEnabled && montressorPercent <= 0.25) {
  this.montressorCreaturesEnabled = true;
  this.montressorCreatureRate = this.fortunatoCreatureRate * 1.5;
  
  // Slow down Fortunato's rate significantly
  this.fortunatoCreatureRate *= 0.3; // 70% reduction
  
  this.gameManager.showNotification(
    '⚠️ MONTRESSOR ADAPTS! Enemy creatures now emerging!',
    'danger'
  );
}

// Creature spawning:
if (this.montressorCreaturesEnabled) {
  // Spawn Montressor creatures at 1.5x rate
  const montressorRate = this.fortunatoCreatureRate * 1.5;
  const mathMod = this.gameManager.correctAnswerStreak / 10; // Correct answers help
  
  spawnChance = montressorRate * (1 + mathMod);
}
```

### 8. Force Number Changes Visibility
**Problem**: Numbers only change on Shift+P
**Solution**: Combat must actually reduce force counts
```javascript
// In processCombat():
// Damage to soldiers (not just hero units)
if (enemyPower > 0) {
  const soldierLosses = enemyPower * damageRate * 0.01; // 1% per damage tick
  this.fortunatoSoldiers = Math.max(0, this.fortunatoSoldiers - soldierLosses);
}

if (playerPower > 0) {
  const enemySoldierLosses = playerPower * damageRate * 0.01;
  this.montressorSoldiers = Math.max(0, this.montressorSoldiers - enemySoldierLosses);
}
```

## FILE MODIFICATIONS REQUIRED

1. **config.js** - ✅ DONE (speeds fixed)
2. **Phase2System.js** - Major updates needed:
   - Fix force positioning to blue planet
   - Add psionic cooldown timer
   - Add math answer effects on cooldown
   - Add battle triggering from math
   - Add M key handler
   - Add Montressor creature system
   - Fix soldier combat losses
3. **GameManager.js** - Link math answers to Phase 2
4. **MusicManager.js** - Ensure skipToNextTrack works for phase2

## TESTING CHECKLIST

- [ ] Phase 1 takes ~467 seconds (twice v3.79's ~233s)
- [ ] Displays show 0.01km increments
- [ ] All forces visible on blue planet sphere
- [ ] Psionic range shown as small bubble on surface
- [ ] Shift+P cooldown timer visible and counts down
- [ ] Correct answers reduce cooldown
- [ ] Wrong answers increase cooldown
- [ ] Math answers trigger battles (25%+ chance)
- [ ] M key shuffles Phase 2 music
- [ ] Fortunato creatures emerge steadily
- [ ] At 25% Montressor forces, enemy creatures spawn
- [ ] Force numbers change visibly during combat
- [ ] Soldier counts decrease in battles

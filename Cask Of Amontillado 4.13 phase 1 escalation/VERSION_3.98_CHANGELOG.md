# v3.98 - Dynamic RTS Warfare System

## MAJOR IMPROVEMENTS

### 1. Visual Force Movement ✅
**Before**: Green and red dots static on opposite sides of planet  
**After**: Green dots move across planet surface as units travel!

**How**:
- Force dots now show ACTUAL unit positions (not just continent control)
- Player forces (green) display at their real surface positions
- Enemy forces (red) show on enemy continents with multiple dots based on strength
- Contested territories pulse yellow
- Units visibly move toward targets in real-time

**Technical**: `updateForceDots()` now reads `unit.surfacePosition` for each mecha/tank/creature

### 2. Enemy Counter-Attacks 🔥
**Before**: Only player attacks, enemy just defends  
**After**: Montressor forces counter-attack player territories!

**Mechanics**:
- 2% chance per update cycle for counter-attack
- Enemy continents within range (dist < 1.0) can launch attacks
- Requires enemyStrength > 20 to attack
- Player continents start at 50% defense advantage when attacked
- Notification: "🔥 [Region] under attack by Montressor forces!"
- Alarm sound effect plays

**Result**: Truly dynamic two-way warfare!

### 3. Region Count in HUD ✅
**Before**: "Conquest: 35.7%"  
**After**: "Conquest: 35.7% (5/14 regions)"

**Impact**: Clear tactical information at a glance

### 4. Enhanced Wine System 🍷
**Before**: Wine fed to ONE random creature (10 wine cost)  
**After**: Wine empowers ENTIRE ARMY (5 wine cost)!

**New Effects**:
- **ALL alive creatures** get buffed simultaneously
- 3x attack damage (up from 2.5x)
- 2x speed (up from 1.5x)
- 15 second duration
- Dramatic red wave effect across planet
- "🍷 WINE FRENZY! X creatures: 3x attack, 2x speed for 15s!"

**Visuals**:
- Red pulsing wireframe wave across entire planet
- All creatures glow intense red
- Power-up sound effect
- Buff automatically expires after 15s

**Strategic Value**: Save wine for critical battles!

## Technical Implementation

### Phase2System.js Changes

**updateForceDots()** (line ~1606):
```javascript
// Show ACTUAL unit positions
allForces.forEach(unit => {
  if (unit.surfacePosition) {
    const dot = createForceDot(unit.surfacePosition.lat, unit.surfacePosition.lon, 0x00ff00, 0.4);
  }
});

// Enemy forces - multiple dots based on strength
const dotCount = Math.min(Math.ceil(continent.enemyStrength / 10), 5);
```

**updateForceMovement()** (line ~2717):
```javascript
// NEW: Enemy counter-attacks
if (Math.random() < 0.02) {
  const targetContinent = playerContinents[random];
  targetContinent.controlledBy = 'contested';
  targetContinent.underAttack = true;
  showNotification('🔥 Under attack!');
  sfxManager.alarm();
}
```

**feedWineToCreatures()** (line ~2312):
```javascript
// Buff ALL creatures, not just one
aliveCreatures.forEach(creature => {
  creature.attack = originalAttack * 3;
  creature.speed = originalSpeed * 2;
  creature.berserkEndTime = Date.now() + 15000;
});
createWineFrenzyEffect(); // Dramatic visual
```

**updateWineBuffs()** (NEW function):
```javascript
// Check buff expiration every frame
if (now >= creature.berserkEndTime) {
  creature.attack = originalAttack;
  creature.isBerserking = false;
}
```

**updatePhase2UI()** (line ~3418):
```javascript
const captured = continents.filter(c => c.controlledBy === 'player').length;
progressDisplay.textContent = `Conquest: ${victory}% (${captured}/${total} regions)`;
```

## What You'll Experience

### Starting Phase 2:
- Green dots cluster at exit point (your army)
- Red dots spread across enemy continents
- Watch green dots BEGIN MOVING toward nearest red territory

### During Conquest:
- Green dots flow across planet surface toward targets
- Yellow flash when battle starts
- "⚔️ Attack on [Region] begins!"
- Green dots arrive → territory becomes contested (yellow)

### Enemy Counter-Attacks:
- Alarm sound
- "🔥 [Your Region] under attack by Montressor forces!"
- Must defend or risk losing vineyard/territory

### Wine Feeding (Press W):
- Check wine counter: "🍷 Wine: 15.3 (3 vineyards)"
- Press W when you have 5+ wine
- Red wave pulses across entire planet
- All creatures glow red
- "🍷 WINE FRENZY! 8 creatures: 3x attack, 2x speed for 15s!"
- Creatures dominate for 15 seconds
- "🍷 Wine frenzy ended for 8 creatures"

### HUD Updates:
- "Conquest: 42.9% (6/14 regions)" ← See exact progress
- Watch numbers change as territories flip
- "🍷 Wine: 23.7 (4 vineyards) [W to feed]"

This creates a true RTS experience with visible force movement, dynamic two-way battles, and strategic wine usage!

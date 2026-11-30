# v3.95 - Battle Intensity Features

## NEW FEATURES

### 1. Real-Time Soldier Loss Notifications
**What**: See casualties from battles as they happen
**Display**: Every 3 seconds during contested battles
**Format**: `⚔️ Battle casualties: -50 yours, -150 theirs (Asia, Europe)`
**Why**: Understand the cost of war in real-time!

### 2. Enhanced Psionic Wave Visualization
**What**: Range indicator ring shows psionic reach
**Visual**: Cyan ring on planet surface when wave triggers
**Scale**: Ring size matches psionic range stat
**Effect**: Pulses 4 times while expanding wireframe sphere
**Why**: See exactly what your psionic power affects!

### 3. Screen Shake During Intense Combat
**When**: Triggers during battles with high force counts
**Intensity**: Scales with (playerForces × enemyForces) / 100
**Effect**: Camera shakes subtly, decays smoothly
**Why**: Feel the impact of massive planetary battles!

### 4. Battle Flash Effects
**What**: Screen flashes on large explosions (size ≥ 2)
**Color**: Matches explosion color (orange for fire, etc.)
**Duration**: 300ms fade out
**Intensity**: 20% opacity max
**Why**: Visual feedback for major combat events!

## Technical Implementation

### Phase2System.js Changes

**Soldier Loss Tracking** (line ~4182):
```javascript
if (contestedContinents.length > 0) {
  const montressorLoss = battleAttrition * 1.5;
  const fortunatoLoss = battleAttrition * 0.5;
  
  // Show notification every 3 seconds
  if (now - lastNotification > 3000) {
    showNotification(`⚔️ Battle casualties: -${yours}, -${theirs}`);
  }
}
```

**Psionic Range Ring** (line ~3900):
```javascript
createPsionicWaveEffect() {
  // Expanding wireframe sphere (existing)
  // NEW: Range indicator ring on planet
  const rangeRadius = 40 + (psionicRange / 100);
  const rangeRing = new THREE.RingGeometry(rangeRadius, rangeRadius + 0.5);
  // Pulses 4 times while wave expands
}
```

**Screen Shake** (line ~4140):
```javascript
screenShake(intensity) {
  this.screenShakeIntensity = intensity;
  // Apply random offset to camera
  // Decay over time in updateVisualEffects()
}

// Triggered in processCombat:
const combatIntensity = (playerForces × enemyForces) / 100;
if (combatIntensity > 5) screenShake(intensity / 50);
```

**Screen Flash** (line ~4032):
```javascript
createScreenFlash(color, intensity) {
  // Fullscreen colored div
  // Fade out over 300ms
  // Called from createExplosion() for large blasts
}
```

## Visual Impact

### Before:
- Soldier counts changed silently
- Psionic wave was just expanding sphere
- Battles felt static on screen
- Explosions lacked punch

### After:
- ⚔️ Real-time casualty updates
- 🔵 Cyan ring shows psionic reach
- 📳 Camera shakes during massive battles
- 💥 Screen flashes on big explosions

## What You'll Experience

1. **During Battles**: 
   - Every 3s: "⚔️ Battle casualties: -50 yours, -150 theirs (Europe)"
   - Camera shakes if battle is intense
   - Flash effects on major explosions

2. **Psionic Wave (Shift+P)**:
   - Expanding green wireframe sphere
   - Cyan ring shows effective range on planet
   - Ring pulses 4 times during effect
   - "🧠 Psionic Wave: +500K soldiers defected!"

3. **Strategic Overview**:
   - Watch soldier counts drop in minimap histogram
   - See force balance shift in real-time
   - Feel the intensity of planetary conquest

Phase 2 now has visceral battle feedback!

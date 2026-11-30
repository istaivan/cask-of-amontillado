# v4.00 - Synchronized Forces & Polish

## CRITICAL FIXES

### 1. Shift+P No Longer Triggers Pause ✅
**Problem**: Psionic wave (Shift+P) also paused game (P)
**Fix**: GameManager.js line 93 - Check `!e.shiftKey` before pause
**Result**: Shift+P = psionic wave only, no accidental pause!

### 2. First Phase 2 Question Delayed 5 Seconds ✅
**Problem**: Question immediately after Phase 2 starts (disorienting)
**Fix**: checkPhase2Questions() waits 5s after phase2StartTime
**Result**: 5 second grace period to orient yourself!

### 3. Force Numbers Synchronized Across All Displays ✅
**Problem**: Scales, histogram, dashboard showed different numbers
**Fix**: updateCentralizedForces() every 1 second as single source of truth
**Result**: All three displays show SAME forces, update together!

**Implementation**:
```javascript
updateCentralizedForces() {
  // Calculate once
  this.cachedFortunatoForces = units + soldiers;
  this.cachedMontressorForces = strength + soldiers;
  
  // Update scales angle
  const ratio = fortunato / total;
  this.scalesAnimation.targetTiltAngle = -(ratio - 0.5) * 0.6;
}
```

Called every 1000ms (1 second updates)

### 4. Music Display Reliable in Initials Entry ✅
**Already Working**: InitialsEntryScreen.js line 288 shows music-panel
**Verified**: Works in both Phase 1 and Phase 2 high score entries

## Technical Details

### GameManager.js
Line 93: Added `&& !e.shiftKey` to P key handler

### Phase2System.js
**Line ~112**: Added `this.phase2StartTime = Date.now()`

**Line ~2931**: Added 5 second delay check:
```javascript
const timeSincePhase2Start = (now - this.phase2StartTime) / 1000;
if (timeSincePhase2Start < 5) return;
```

**Line ~2792**: Added centralized force update:
```javascript
if (now - this.lastForceUpdate >= 1000) {
  this.updateCentralizedForces();
}
```

**Line ~2912**: New function updateCentralizedForces()

## What You'll Experience

**Psionic Wave**: 
- Shift+P → Wave fires, game stays unpaused ✅
- P alone → Pause (Phase 1 only) ✅

**Phase 2 Start**:
- 5 seconds to look around
- See tactical doctrine
- Watch forces deploy
- THEN first question appears

**Force Displays**:
- Scales: "Fortunato: 15"
- Histogram: "Fortunato: 15" 
- Dashboard: "Forces: 15"
- All update simultaneously every 1 second
- Scales tilt matches displayed ratio

**High Score**:
- Music display visible during initials entry (both phases)
- Can see what's playing while typing

## Notes

Deferred to v4.01+ due to token constraints:
- Attack line visualization (curved paths on sphere)
- Dynamic region borders
- Vineyard facility markers
- National Geographic-level continent detail
- Splash screen sizing vs music display

These require extensive THREE.js curve geometry and will be prioritized next session!

Token budget focused on critical functional fixes first.

# v3.94 - ESC Fix + Bonus Fix + Force Dots

## CRITICAL FIXES

### 1. ESC in Phase 2 Now Works
**Problem**: Initials entry unresponsive, exits before typing
**Cause**: Multiple ESC handlers conflicting
**Fix**: Phase 2 now delegates to GameManager's proven ESC flow
**Result**: High score music plays, initials work properly!

### 2. Bonus No Longer Decrements in Phase 2
**Problem**: Score decreased as "bonus" ticked down in Phase 2  
**Cause**: updateUI() drained bonus every frame regardless of phase
**Fix**: Bonus only drains in Phase 1, frozen in Phase 2
**Result**: Phase 1 time bonus is permanent in Phase 2!

## AMBITIOUS FEATURE: Force Dots on Planet

**What**: Colored dots show where forces are deployed
**Colors**:
- 🟢 Green = Player-controlled continents
- 🔴 Red = Enemy-controlled continents
- 🟡 Yellow = Contested territories

**How**: Dots parent to planet, rotate with it
**Why**: See the strategic situation at a glance!

## Code Changes

### GameManager.js - Stop Bonus Drain
```javascript
updateUI() {
  // Only drain bonus in Phase 1!
  if (!this.phase2System || !this.phase2System.isActive) {
    this.bonus -= drain;
  }
}
```

### Phase2System.js - Fix ESC
```javascript
handleEscapeKey() {
  this.isActive = false;
  this.cleanupMouseControls(); // Remove listeners
  this.gameManager.handleEscapeKey(); // Use working flow
}
```

### Phase2System.js - Force Dots
```javascript
updateForceDots() {
  // Clear old dots
  // Add new dots at continent positions
  // Green/Red/Yellow based on control
}
```

## What You'll See

1. ✅ ESC in Phase 2 → High score music
2. ✅ Initials entry works properly
3. ✅ Can type and confirm initials
4. ✅ Bonus stays constant in Phase 2
5. ✅ Colored dots on planet showing forces
6. ✅ Dots rotate with planet

Perfect for strategic overview!

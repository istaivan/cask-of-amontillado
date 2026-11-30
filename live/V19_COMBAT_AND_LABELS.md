# v19 - Combat Casualties & Smart Labels

## ✅ COMPLETED

### 1. Combat Now Has Casualties ✅
**Problem**: Battles had zero casualties on either side
**Root Cause**: Damage was 5 per unit - too low!
**Fix**: Increased to 50 per unit (10x)

**File**: `TacticalCombatSystem.js` line ~241

**Before**:
- Damage: units * 5 * deltaTime
- With 10 units @ 0.1s update: 5 damage/update
- 20 updates (2 seconds) to kill one unit
- Battles looked frozen

**After**:
- Damage: units * 50 * deltaTime  
- With 10 units @ 0.1s update: 50 damage/update
- 2 updates (0.2 seconds) to kill one unit
- **Visible casualties!**

---

### 2. Psionic Wave Alarms Montressor ✅
**Feature**: Shift+P now provokes enemy attacks!

**File**: `Phase2System.js` line ~4447

**Mechanics**:
- 60% chance when psionic wave triggers
- Alarms 1-2 Montressor armies
- Attacks staggered by 2 seconds

**Notifications**:
```
🧠 Psionic Wave: +250K soldiers defected!
⚠️ Psionic Wave detected! Montressor forces alarmed!
⚠️ General Blackwell attacks Europe! Defending automatically...
✓ Alpha-I (Emerson) deploys to defend Europe!
```

**Strategic Depth**:
- Risk/reward for psionic wave
- Can't spam without consequences
- Creates dynamic battles

---

### 3. Zoom-Dependent Label System ✅
**Problem**: Too many region labels cluttering the view

**Solution**: Dual-layer label system!

#### Continent Labels (Far Zoom)
**File**: `Phase2System.js` line ~809-846

**Features**:
- Large labels: 16x4 scale
- Simple text: "North America", "Europe"
- Visible when camera distance > 80
- Map-style appearance
- Elevated position (y = 2)

#### Region Labels (Close Zoom)
**Existing labels enhanced**:
- Smaller labels: 8x2 scale
- Detailed names: "Neo-Manhattan Province"
- Visible when camera distance < 100
- Lower position (y = 1)

#### Visibility Logic
**File**: `Phase2System.js` line ~5543-5567

```javascript
updateLabelVisibility() {
  const cameraDistance = this.mouseControls.cameraDistance || 100;
  
  // Far zoom (> 80): Continent labels only
  // Mid zoom (70-100): Both visible
  // Close zoom (< 70): Region labels only
  
  continent.continentLabel.visible = cameraDistance > 80;
  nation.labels.forEach(label => {
    label.visible = cameraDistance < 100;
  });
}
```

**User Experience**:
- **Zoomed Out**: Clean continent-level view
- **Mid Zoom**: Transition zone
- **Zoomed In**: Detailed regional names

---

## 📊 Impact Summary

### Combat
**Before**: Static armies, no visible damage
**After**: Units dying, armies shrinking, real warfare

### Psionic Wave
**Before**: Just converts soldiers
**After**: Risk of triggering 1-2 immediate enemy attacks

### Labels
**Before**: 20+ labels visible at once (cluttered)
**After**: 7 continent labels OR detailed regions (clean)

---

## 🎮 Gameplay Changes

**Combat Feel**:
- Visible casualties in real-time
- Units disappearing from formations
- Battles resolve in 5-10 seconds

**Strategic Decisions**:
- Use psionic wave carefully (60% attack risk)
- Choose zoom level for tactical/strategic view
- Clear visual hierarchy

**Visual Polish**:
- Professional map-style labeling
- No information overload
- Zoom reveals detail progressively

---

## Token Usage
**Session**: ~115K / 190K (60%)
**Remaining**: ~75K

---

**v19 makes combat visceral and UI clean!** ⚔️🗺️

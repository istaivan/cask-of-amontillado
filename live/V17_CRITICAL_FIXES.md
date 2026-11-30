# v17 - Phase 2 Critical Gameplay Fixes

## ✅ COMPLETED

### 1. Phase 2 UI Cleanup on New Game ✅
**Problem**: Balance scales, histogram, tactical map persisted into new games
**Fix**: Clear minimap innerHTML in returnToTitle()
**File**: `main.js` line ~152
```javascript
const minimapContainer = document.getElementById('minimap');
if (minimapContainer) {
  minimapContainer.innerHTML = ''; // Remove ALL Phase 2 content
  minimapContainer.style.display = 'block';
}
```
**Result**: New games now look identical to first session game

---

## ⏳ DEFERRED (Token Limit ~72K)

### 2. Auto-Execute Attack on Math Streak
**Need**: When correct answer streak triggers, auto-select general and target
**Logic**:
- Select available general automatically
- Pick adjacent enemy continent OR headquarters battle
- Execute attack without player input
- Show: "📡 STREAK x5! Alpha-I (Emerson) auto-attacks Grimshaw Peninsula!"

### 3. Points for Creature/Tank/Terminator Kills
**Need**: Award variable points based on rank/Mark
**Current**: Creatures have points, but not connected
**Fix**: In kill notifications, use creature.points, tank.points, terminator.points

### 4. Fortunato Territory Gains
**Problem**: Not capturing territory yet
**Need**: 
- Lower enemy strength thresholds
- Auto-execute successful attacks
- Move HQ based on war progress
- Show territory capture: "+1 Territory! Fortunato controls 3/7 continents"

### 5. Montressor Mobile Forces
**Need**: Enemy armies actively seek battle
**Features**:
- Named Montressor commanders (from PHASE2_ARMY_SYSTEM_TODO.md)
- Independent attack attempts every 45-60s
- Auto-defend with available generals
- Show: "⚠️ Montressor General Blackwell attacks! Deploying Beta-II (Hawthorne) to defend."

### 6. Headquarters Relocation
**Logic**:
- HQ starts at exitPoint
- Moves to newly captured continents
- Prefers central/strategic locations
- Visual HQ marker (green shaft + fortifications)

---

## 📋 Implementation Plan

**Session 1** (~20K tokens):
1. Auto-attack from math streaks
2. Points for all kills connected
3. Lower enemy thresholds for captures

**Session 2** (~20K tokens):
1. Montressor mobile forces system
2. Auto-defend mechanics
3. HQ relocation logic

**Session 3** (~15K tokens):
1. Territory capture flow
2. Victory progress tracking
3. Strategic AI improvements

---

## Code Locations

**Auto-Attack Trigger**: `GameManager.js` line ~605 (after correctAnswerStreak++)
**Points Awards**: `HazardSystem.js` line ~780 (creature combat)
**Enemy Attacks**: `Phase2System.js` (needs new enemyAttackSystem)
**HQ System**: `Phase2System.js` exitPoint → headquarters object

---

**v17 fixes Phase 2 UI persistence, ready for gameplay depth!**

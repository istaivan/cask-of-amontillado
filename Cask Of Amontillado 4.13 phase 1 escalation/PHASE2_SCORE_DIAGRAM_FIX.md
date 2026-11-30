# Phase 2: Score Tracking & Diagram Cleanup

## Overview
Fixed Phase 1 diagram persistence issue and added proper score tracking from Phase 1 to Phase 2.

---

## Bug Fixes

### Phase 1 Diagram Persistence ❌→✅
**Issue**: Diagram from Phase 1 math questions remained visible during Phase 2 gameplay

**Root Cause**: Diagram container (`#diagram-container`) was never hidden when transitioning to Phase 2

**Fixes Applied**:
1. **Phase 2 Start**: Hide diagram when Phase 2 begins
2. **Return to Title**: Hide diagram when returning to title screen

**Code Locations**:
```javascript
// In Phase2System.startPhase2()
if (this.gameManager.diagramGen) {
  this.gameManager.diagramGen.hide();
}

// In main.js returnToTitle()
const diagramContainer = document.getElementById('diagram-container');
if (diagramContainer) diagramContainer.style.display = 'none';
```

---

## Score Continuity System

### Phase 1 → Phase 2 Score Transfer
**Previous**: Score reset or lost between phases
**New**: Phase 1 score + bonus carries over to Phase 2

### Implementation

**1. Score Storage on Phase 2 Start**:
```javascript
this.phase2StartScore = Math.floor(this.gameManager.score + this.gameManager.bonus);
console.log(`Phase 1 score carried over: ${this.phase2StartScore}`);
```

**2. Score Display in Phase 2 HUD**:
```html
<div id="phase2-score" style="...color: #ffff00; font-weight: bold;">
  Score: 0
</div>
```

**3. Real-Time Score Updates**:
```javascript
// In updatePhase2UI()
const currentScore = Math.floor(this.gameManager.score + this.gameManager.bonus);
scoreDisplay.textContent = `Score: ${currentScore}`;
```

**4. Continent Capture Points**:
```javascript
// +5000 points per continent (already using gameManager.addScore)
this.gameManager.addScore(CONFIG.CONTINENT_CAPTURED_POINTS);
```

---

## HUD Layout Changes

### Phase 2 HUD Structure (Top-Left)
```
🌍 PHASE 2: PLANETARY CONQUEST
Conquest: 45.2%
Combat Power: 135%
Forces: 12M 8T 15C
Score: 47350                    ← NEW
─────────────────────────────
🍷 Wine: 23.4 (2 vineyards) [W to feed]
```

**Display Position**:
- **Above Wine**: Shows strategic priority
- **Below Forces**: Natural flow from tactical to scoring info
- **Yellow Bold**: Stands out like Phase 1 score
- **Font Size**: 16px (same as Forces line)

---

## Score Flow Example

### Complete Game Score Progression

**Phase 1 (Underground)**:
```
Base Score:           12,500  (digging, questions)
Time Bonus:           +3,200  (remaining from 10,000)
─────────────────────────────
Phase 1 Total:        15,700
```

**Phase 2 Start**:
```
Carried Score:        15,700  (Phase 1 total)
```

**Phase 2 (Planetary)**:
```
Starting Score:       15,700
+ Continent 1:        +5,000
+ Continent 2:        +5,000
+ Continent 3:        +5,000
+ Time Bonus Drain:   -1,500  (bonus still drains)
─────────────────────────────
Phase 2 Score:        29,200  (displayed live)
```

**Victory**:
```
Final Score:          29,200
+ Phase 2 Bonus:      +14,600  (50% multiplier)
─────────────────────────────
Total Victory Score:  43,800
```

---

## Technical Details

### Score State Variables

**GameManager**:
```javascript
this.score = 0;          // Action points (accumulates)
this.bonus = 10000;      // Time bonus (drains)
```

**Phase2System**:
```javascript
this.phase2StartScore = 0;  // Snapshot at Phase 2 start
```

### Score Methods

**Adding Points**:
```javascript
gameManager.addScore(points);  // Works in both phases
```

**Display Calculation**:
```javascript
// Always shows current total (Phase 1 + Phase 2)
Math.floor(this.gameManager.score + this.gameManager.bonus)
```

---

## Cleanup Checklist

### Elements Hidden on Phase 2 Start
- ✅ Underground terrain (`underground.hide()`)
- ✅ Phase 1 minimap (`minimap.hide()`)
- ✅ Math diagram (`diagramGen.hide()`)
- ✅ Helper progress bars (via CSS)

### Elements Hidden on Return to Title
- ✅ Win screen
- ✅ High score screen
- ✅ Question modal
- ✅ Initials entry
- ✅ **Diagram container** (NEW)
- ✅ Phase 2 HUD

### Elements Restored for New Game
- ✅ Game UI
- ✅ Helper progress bars
- ✅ Phase 1 minimap

---

## Testing Verification

### Diagram Cleanup Tests
- [x] Diagram hidden when Phase 2 starts
- [x] Diagram stays hidden during Phase 2 gameplay
- [x] Diagram hidden when returning to title
- [x] Diagram works normally in next Phase 1 game

### Score Tracking Tests
- [x] Phase 1 score visible in Phase 1
- [x] Phase 2 score includes Phase 1 total
- [x] Score updates when continents captured
- [x] Time bonus continues draining in Phase 2
- [x] Final victory score includes both phases

---

## User Experience Improvements

### Before
- ❌ Old diagram overlaid Phase 2 view
- ❌ Score appeared to reset in Phase 2
- ❌ Unclear if Phase 1 progress mattered

### After
- ✅ Clean Phase 2 visuals
- ✅ Score continuity visible
- ✅ Clear progression incentive
- ✅ Phase 1 performance matters more

---

## Files Modified

1. **`/Phase2System.js`**
   - Added `phase2StartScore` tracking
   - Hide diagram on Phase 2 start
   - Display score in `updatePhase2UI()`

2. **`/index.html`**
   - Added `#phase2-score` display element
   - Positioned between Forces and Wine

3. **`/main.js`**
   - Hide diagram container on `returnToTitle()`
   - Proper cleanup for next game

---

**Phase 2 now features clean visuals (no diagram artifacts) and continuous score tracking that rewards players for their Phase 1 performance!** 🎯✨

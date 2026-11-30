# CASK OF AMONTILLADO v3.87 - CHANGELOG
## "Equal Survival & Clean State"

---

## 🐛 TWO CRITICAL FIXES

### 1. ✅ ALL DIGGERS NOW SURVIVE EQUALLY

**Problem**: Non-first diggers (Beta, Gamma, etc.) dying too quickly to tanks at surface
**Root Cause**: Line 423 in SurfaceWar.js gave non-first helpers only 50% protection
**Impact**: Only Alpha-I could reliably dig; others died within seconds

**The Code Bug**:
```javascript
// OLD (v3.86) - UNFAIR!
const isFirstHelper = gameManager.helpers.indexOf(helper) === 0;
const helperMultiplier = isFirstHelper ? 1.0 : 0.5; // 50% penalty!
earlyGameProtection = (baseProtection + mathBonus) * helperMultiplier;
```

**The Fix**:
```javascript
// NEW (v3.87) - EQUAL!
const helperMultiplier = 1.0; // ALL helpers equal
earlyGameProtection = (baseProtection + mathBonus) * helperMultiplier;
```

**Survival Rates Now** (first 15 seconds, 0-5km):
- **ALL helpers**: 80% base + up to 10% math bonus = 80-90% protection
- **At surface (0km)**: 75% depth protection + 80-90% early = Very high survival
- **At 1km**: 79% + 80-90% = Excellent survival
- **At 2km**: 83% + 80-90% = Nearly guaranteed
- **At 5km+**: 95%+ depth protection makes them nearly invincible

**Result**: Beta, Gamma, Delta, etc. now survive just as well as Alpha-I! ✓

---

### 2. ✅ GAME STATE RESETS ON ESC → HIGH SCORE

**Problem**: After ESC → high scores → new game, stuck with old game state
**Example**: Player escapes at 30km, sees high scores, starts new game → still at 30km!
**Root Cause**: High score path never called `returnToTitle()` cleanup

**The Bug**:
```javascript
// OLD (v3.86) - NO CLEANUP!
this.initialsScreen.hide();

// Immediately show high scores (game state still exists!)
setTimeout(() => {
  window.gameInstance.splashScreen.showScreen(9);
}, 500);
```

**The Fix**:
```javascript
// NEW (v3.87) - CLEAN UP FIRST!
this.initialsScreen.hide();

// Clean up game state BEFORE showing high scores
if (window.gameInstance && window.gameInstance.returnToTitle) {
  console.log('ESC flow: Cleaning up game state');
  window.gameInstance.returnToTitle(); // ← Cleans everything!
}

// Now show high scores (pristine state)
setTimeout(() => {
  window.gameInstance.splashScreen.showScreen(9);
}, 500);
```

**What returnToTitle() Cleans Up**:
- All helpers (meshes, state)
- Player (mesh, position)
- Underground terrain (geometry, materials)
- All game systems (recruitment, hazards, buffs, combat)
- Phase 2 system (if active)
- Surface war entities (tanks, enemies, terminators)
- ALL scene objects
- UI elements
- Game flags (gameStarted, isGameOver)

**Result**: Every new game starts completely fresh! ✓

---

## 📊 SURVIVAL COMPARISON

### Before v3.87 (BROKEN)
| Helper | Early Protection | Outcome |
|--------|-----------------|---------|
| Alpha-I | 80-90% | Survives well ✓ |
| Beta | 40-45% | Dies quickly ❌ |
| Gamma | 40-45% | Dies quickly ❌ |
| Delta+ | 40-45% | Dies quickly ❌ |

### After v3.87 (FIXED)
| Helper | Early Protection | Outcome |
|--------|-----------------|---------|
| Alpha-I | 80-90% | Survives well ✓ |
| Beta | 80-90% | Survives well ✓ |
| Gamma | 80-90% | Survives well ✓ |
| Delta+ | 80-90% | Survives well ✓ |

**All diggers now equal!**

---

## 🎯 GAME STATE SCENARIOS

### Scenario 1: Normal Game Over
1. All helpers die
2. `gameOver()` called
3. Shows death screen
4. After timeout → `returnToTitle()` ✓
5. **State cleaned** ✓

### Scenario 2: ESC (Qualifying Score)
**OLD (v3.86 - BROKEN)**:
1. ESC pressed
2. Show initials entry
3. Save high score
4. Show high score list
5. Player presses SPACE for new game
6. **Game still has old state!** ❌

**NEW (v3.87 - FIXED)**:
1. ESC pressed
2. Show initials entry
3. Save high score
4. **→ returnToTitle() called** ✓
5. Show high score list
6. Player presses SPACE for new game
7. **Pristine fresh game!** ✓

### Scenario 3: ESC (Non-Qualifying)
1. ESC pressed
2. → `returnToTitle()` immediately ✓
3. Back to title screen
4. **State cleaned** ✓

---

## ✅ WHAT'S WORKING

### From v3.86
- ✅ Digger smoke particles
- ✅ Math affects psionic cooldown
- ✅ Math triggers battles (25%+)
- ✅ Montressor creatures at 25%
- ✅ Smooth 0.01km counting
- ✅ No freezing during questions
- ✅ ESC → high scores flow
- ✅ High score music

### New in v3.87
- ✅ ALL diggers survive equally (not just Alpha-I)
- ✅ Game state fully resets on ESC → high scores
- ✅ New games always start fresh and pristine

---

## 🔧 FILES MODIFIED

### SurfaceWar.js
```javascript
// Line ~420
// Removed: isFirstHelper check
// Removed: helperMultiplier = 0.5 for non-first
// New: helperMultiplier = 1.0 for ALL
```

### GameManager.js
```javascript
// Line ~283 (in handleEscapeKey)
// Added: window.gameInstance.returnToTitle() call
// Before showing high scores
// Ensures complete game state cleanup
```

---

## 🎮 PLAYER EXPERIENCE

### Before v3.87
**Recruit Beta**: "Help me, Fortunato!"
**Player**: "I summon you, Beta!"
**Beta**: *digs 100 meters*
**Tank**: *BOOM*
**Beta**: *dies instantly*
**Player**: "WTF? Why does only Alpha work??" 😡

### After v3.87
**Recruit Beta**: "Help me, Fortunato!"
**Player**: "I summon you, Beta!"
**Beta**: *digs confidently*
**Tank**: *shoots*
**Beta**: "Evaded!" ✓
**Player**: "Nice! This is fair!" 😊

---

## 🎯 READY FOR FULL PLAYTHROUGH

**Version**: 3.87  
**Status**: Core mechanics fixed  
**Survival**: Equal for all diggers ✓  
**State Management**: Clean resets ✓  
**Ready**: Add music and play test!  

---

**Build Date**: February 6, 2026  
**Fixes**: Equality & Cleanliness  
**Math**: 1.0 = 1.0 for everyone

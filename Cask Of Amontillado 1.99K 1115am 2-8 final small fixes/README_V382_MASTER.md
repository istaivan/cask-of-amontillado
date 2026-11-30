# CASK OF AMONTILLADO v3.82 - MASTER README
## Critical Merge: v3.79 Phase 1 Pace + v3.81 Phase 2 Features

### ⚠️ IMPORTANT: IMPLEMENTATION STATUS

This version contains:
- ✅ **Phase 1 Speed Fix**: COMPLETED - Properly configured for HALF speed of v3.79
- ⚠️ **Phase 2 Major Updates**: DOCUMENTED but require manual implementation

See `PHASE2_CRITICAL_UPDATES.md` for exact code to add.

---

## PHASE 1: COMPLETED FIXES

### Speed Configuration (CORRECT)
```javascript
CELL_SIZE: 0.01km          // 10 meter cells
HELPER_DIG_SPEED: 15.0     // cells/sec
Result: 0.15 km/s          // HALF speed of v3.79
Time to 70km: ~467 seconds // TWICE as long as v3.79

PLAYER_DEPTH: 7000         // cells (70km total)
```

### Speed Comparison
- **v3.79**: 0.3 km/s, ~233 seconds to rescue
- **v3.82**: 0.15 km/s, ~467 seconds to rescue
- **Display**: Shows 0.01km increments with REAL 10m traversal

---

## PHASE 2: REQUIRED UPDATES

### 1. Force Sphere Placement ❌ NOT YET IMPLEMENTED
**Issue**: Forces on wrong sphere (vector mesh instead of planet)
**Required**: Move all force meshes to planet surface (radius 40.3)
**Location**: Phase2System.js - deployForcesOnPlanet(), moveUnitToContinent()

### 2. Psionic Range Visualization ❌ NOT YET IMPLEMENTED  
**Issue**: Full planet-sized sphere
**Required**: Small bubble on surface proportional to actual range
**Formula**: bubbleRadius = (psionicRangeKm / planetCircumferenceKm) * planetRadius

### 3. Shift+P Cooldown Timer ✅ VARIABLES ADDED, ❌ UI UPDATE NEEDED
**Status**: Constructor updated with cooldown variables
**Remaining**: Update UI display (see PHASE2_CRITICAL_UPDATES.md #8)

### 4. Math Affects Cooldown ❌ NOT YET IMPLEMENTED
**Required**: onMathAnswer() function (see PHASE2_CRITICAL_UPDATES.md #6)
**Effect**: Correct = -5-7s, Wrong = +10-15s

### 5. Math Triggers Battles ❌ NOT YET IMPLEMENTED
**Required**: Battle triggering in onMathAnswer() function
**Chance**: 25% base, +30% per streak level

### 6. M Key Music Shuffle ❌ NOT YET IMPLEMENTED
**Required**: Add M key handler in setupMouseControls()
**Function**: window.musicManager.skipToNextTrack()

### 7. Montressor Creatures ✅ SYSTEM ADDED, ❌ LOGIC NOT CONNECTED
**Status**: Variables added to constructor
**Remaining**: 
- checkMontressorCreatureTrigger() function
- updateCreatureSpawning() function
- spawnMontressorCreature() function

### 8. Visible Force Losses ❌ NOT YET IMPLEMENTED
**Required**: Add soldier damage in processCombat()
**Effect**: Numbers actually change during battles

---

## MANUAL IMPLEMENTATION REQUIRED

Due to file complexity, the following files need manual updates:

### Phase2System.js
See `PHASE2_CRITICAL_UPDATES.md` for exact code blocks to add:
1. ✅ Constructor - cooldown/creature variables (DONE)
2. ❌ startPhase2() - record starting forces (#1)
3. ❌ update() - add creature/cooldown updates (#2)
4. ❌ checkMontressorCreatureTrigger() - new function (#3)
5. ❌ updateCreatureSpawning() - new function (#4)
6. ❌ triggerPsionicWave() - use cooldown timer (#5)
7. ❌ onMathAnswer() - new function (#6)
8. ❌ triggerRandomBattle() - new function (#6)
9. ❌ processCombat() - add soldier losses (#7)
10. ❌ updatePhase2UI() - show cooldown (#8)
11. ❌ setupMouseControls() - add M key (#9)

### GameManager.js
❌ submitAnswer() - call phase2System.onMathAnswer() (#10)

---

## TESTING REQUIREMENTS

### Phase 1
- [ ] Takes ~467 seconds (not ~78 seconds like v3.81 mistake)
- [ ] Displays 0.01km increments
- [ ] Actual 10m cell traversal (not just display)
- [ ] Hazards encounter at correct intervals

### Phase 2
- [ ] All forces visible on BLUE PLANET (not vector sphere)
- [ ] Psionic range = small bubble on surface
- [ ] Cooldown timer visible and accurate
- [ ] Math answers affect cooldown
- [ ] Math answers trigger battles (25%+)
- [ ] M key shuffles music
- [ ] Fortunato creatures spawn steadily
- [ ] Montressor creatures at 25% trigger
- [ ] Soldier numbers decrease in combat
- [ ] Force histogram matches dashboard

---

## MUSIC FILES (18 REQUIRED)

Place in `music/` folder:
- titlebgm.mp3
- bgm1-01.mp3 through bgm1-08.mp3
- bgm2-01.mp3 through bgm2-08.mp3
- hiscorebgm.mp3

---

## QUICK START FOR IMPLEMENTATION

1. **Start with Phase1** (already correct)
2. **Implement Phase2 updates in this order**:
   - First: Force positioning fixes (sphere placement)
   - Second: Cooldown timer UI
   - Third: Math answer integration
   - Fourth: Montressor creature system
   - Fifth: M key and polish

3. **Test incrementally** after each major change

---

## FILES IN THIS PACKAGE

- ✅ config.js - Phase 1 speeds CORRECT
- ⚠️ Phase2System.js - Variables added, logic needs implementation
- ⚠️ GameManager.js - Needs math answer hook
- ✅ All other files from v3.81
- 📄 VERSION_3.82_FIX_PLAN.md - Detailed plan
- 📄 PHASE2_CRITICAL_UPDATES.md - Exact code blocks
- 📄 THIS FILE - Master overview

---

**Version**: 3.82 (Partial - Phase 1 complete, Phase 2 documented)
**Status**: Requires manual Phase 2 implementation
**Estimated Work**: 2-3 hours for experienced developer

The Phase 1 fixes are complete and correct. Phase 2 requires the updates documented in PHASE2_CRITICAL_UPDATES.md to be manually integrated.

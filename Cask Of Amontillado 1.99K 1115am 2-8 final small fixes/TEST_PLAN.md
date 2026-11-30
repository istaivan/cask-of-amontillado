# Buff System Test Plan

## Pre-Test Setup
1. Start fresh game from title screen
2. Verify all UI elements load correctly
3. Confirm at least 1 helper starts digging

## Test Suite 1: Basic Buff Mechanics

### Test 1.1: Buff Application
**Steps:**
1. Answer first math question correctly
2. Observe helper and notifications

**Expected Results:**
- ✓ Helper gets speed boost (existing feature)
- ✓ Psionic range expands
- ✓ 30% chance of buff notification appearing
- ✓ If buff granted, colored ring appears on helper

**Pass Criteria:** Buff notification shows buff type, duration, and power level

---

### Test 1.2: Buff Visual Indicators
**Steps:**
1. Grant buff to helper (answer question correctly until buff appears)
2. Observe helper mesh

**Expected Results:**
- ✓ Rotating colored ring around helper
- ✓ Pulsing point light
- ✓ Ring color matches buff type:
  - Gold = Armor
  - Cyan = Shield
  - Orange = Wide Shot
  - Purple = Homing

**Pass Criteria:** Visual is clearly visible and animates smoothly

---

### Test 1.3: Buff Expiration
**Steps:**
1. Grant buff to helper
2. Wait for duration to complete (12-30 seconds)
3. Observe expiration

**Expected Results:**
- ✓ Notification: "⏱️ [Helper]'s [buff] expired"
- ✓ Visual ring disappears
- ✓ Helper loses buff effect

**Pass Criteria:** Clean removal with proper notification

---

## Test Suite 2: Streak Scaling

### Test 2.1: Streak Power Increase
**Steps:**
1. Answer 5 questions correctly in a row
2. Observe buff notifications

**Expected Results:**
- ✓ Streak 1: ~50% reduction, 12s duration
- ✓ Streak 5: ~75% reduction, 20s duration
- ✓ Higher percentage shown in notification
- ✓ Longer duration shown in notification

**Pass Criteria:** Numbers increase with streak level

---

### Test 2.2: Streak Buff Chance
**Steps:**
1. Build streak to level 5
2. Answer correctly 10 times
3. Count buff applications

**Expected Results:**
- ✓ Streak 1: ~3/10 buffs
- ✓ Streak 5: ~5-6/10 buffs
- ✓ Streak 10: ~8/10 buffs

**Pass Criteria:** Chance increases noticeably with streak

---

### Test 2.3: Multiple Helpers Buffed
**Steps:**
1. Build streak to 5+
2. Recruit multiple helpers (3-4)
3. Answer question correctly
4. Count helpers receiving buffs

**Expected Results:**
- ✓ Answering helper: High chance of buff
- ✓ Other helpers: Moderate chance of buff
- ✓ Multiple helpers can get buffs simultaneously
- ✓ Each helper's buff is independent

**Pass Criteria:** At streak 5+, see 2-3 helpers buffed per correct answer

---

## Test Suite 3: Combat Mechanics

### Test 3.1: Wide Shot Auto-Fire
**Steps:**
1. Grant Wide Shot buff to helper
2. Wait near enemies (surface or underground)
3. Observe combat

**Expected Results:**
- ✓ Helper fires orange tracers every 1.5 seconds
- ✓ Multiple tracers fire simultaneously
- ✓ Tracers target different enemies
- ✓ Hits create explosions

**Pass Criteria:** Helper shoots 2+ targets at once

---

### Test 3.2: Homing Missile Accuracy
**Steps:**
1. Grant Homing Missile buff to helper
2. Observe 10 shots fired
3. Count hits vs misses

**Expected Results:**
- ✓ Purple tracers fire
- ✓ ~70-97% hit rate (based on streak)
- ✓ Explosions on hit
- ✓ Points awarded on kill

**Pass Criteria:** Hit rate significantly higher than 50% base

---

### Test 3.3: Kill Scoring
**Steps:**
1. Grant offensive buff to helper
2. Wait for kills
3. Monitor score

**Expected Results:**
- ✓ Ground soldier kill: +50 points
- ✓ Tank kill: +200 points (2 hits)
- ✓ Terminator kill: +300 points
- ✓ Score increments shown in top-left
- ✓ Kill notifications appear

**Pass Criteria:** All kills award correct points

---

### Test 3.4: Armor Protection
**Steps:**
1. Grant Armor buff to surface helper
2. Let enemy attack helper
3. Observe outcome

**Expected Results:**
- ✓ Most attacks miss or absorbed
- ✓ "🛡️ Armor absorbed the hit!" notification appears
- ✓ Helper survives significantly longer
- ✓ Armor with 75% reduction = 4x survival rate

**Pass Criteria:** Helper survives noticeably more attacks

---

### Test 3.5: Shield Invulnerability
**Steps:**
1. Grant Shield buff to helper
2. Let enemies attack
3. Monitor helper health

**Expected Results:**
- ✓ Cyan ring visible
- ✓ ALL attacks have no effect
- ✓ No damage taken
- ✓ After shield expires, damage resumes

**Pass Criteria:** Helper cannot take damage while shield active

---

## Test Suite 4: Target Types

### Test 4.1: Ground Soldier Combat
**Steps:**
1. Keep helper on surface (gridY > -5)
2. Grant offensive buff
3. Wait for ground soldiers to spawn

**Expected Results:**
- ✓ Helper shoots at soldiers
- ✓ Soldiers die in 1 hit
- ✓ +50 points per kill
- ✓ Notification shows soldier kill

**Pass Criteria:** Soldiers consistently destroyed

---

### Test 4.2: Tank Combat
**Steps:**
1. Keep helper on surface
2. Grant Wide Shot or Homing buff
3. Target tanks

**Expected Results:**
- ✓ First hit: "🎯 Tank damaged!"
- ✓ Second hit: Tank destroyed
- ✓ +200 points awarded
- ✓ Tank removed from scene

**Pass Criteria:** Requires exactly 2 hits to destroy

---

### Test 4.3: Terminator Combat
**Steps:**
1. Get helper underground (gridY < -5)
2. Wait for terminator to spawn
3. Grant offensive buff to helper

**Expected Results:**
- ✓ Helper shoots at terminator
- ✓ Purple/orange tracers visible
- ✓ On kill: Big explosion
- ✓ +300 points awarded

**Pass Criteria:** Terminator destroyed, helper gets points

---

## Test Suite 5: Multiple Buff Interactions

### Test 5.1: Multiple Buffs on Same Helper
**Steps:**
1. Build streak to 8+
2. Answer multiple questions
3. Grant multiple buffs to same helper

**Expected Results:**
- ✓ Multiple colored rings visible
- ✓ Each buff works independently
- ✓ Armor + Shield = super tank
- ✓ Wide Shot + Homing = devastating attacker

**Pass Criteria:** All buffs function simultaneously

---

### Test 5.2: Multiple Helpers Combat
**Steps:**
1. Have 3-4 helpers alive
2. Grant offensive buffs to 2-3 of them
3. Observe coordinated combat

**Expected Results:**
- ✓ Multiple helpers shooting
- ✓ Tracers from multiple sources
- ✓ Rapid enemy elimination
- ✓ Score climbing quickly

**Pass Criteria:** Sustained coordinated fire from team

---

## Test Suite 6: Edge Cases

### Test 6.1: Helper Death with Active Buff
**Steps:**
1. Grant buff to helper
2. Let helper die (enemy attack or hazard)
3. Observe cleanup

**Expected Results:**
- ✓ Helper mesh removed
- ✓ Buff visual removed
- ✓ No errors in console
- ✓ Buff timer stops

**Pass Criteria:** Clean removal, no memory leaks

---

### Test 6.2: Wrong Answer Streak Break
**Steps:**
1. Build streak to 5+
2. Answer question incorrectly
3. Observe buff behavior

**Expected Results:**
- ✓ Streak resets to 0
- ✓ No new buffs granted
- ✓ Existing buffs continue until natural expiration
- ✓ "💔 STREAK BROKEN!" notification

**Pass Criteria:** Existing buffs not removed, but no new ones

---

### Test 6.3: No Enemies Present
**Steps:**
1. Grant offensive buff to helper
2. Ensure no enemies nearby
3. Observe behavior

**Expected Results:**
- ✓ No shooting occurs
- ✓ No errors
- ✓ Helper continues normal activity
- ✓ When enemies appear, shooting resumes

**Pass Criteria:** No crashes or errors

---

### Test 6.4: Buff During Game Pause
**Steps:**
1. Grant buff with long duration
2. Answer another question (pause)
3. Observe buff timer

**Expected Results:**
- ✓ Buff timer continues during question pause
- ✓ Buff may expire during question
- ✓ Expiration notification queued for after unpause

**Pass Criteria:** Buff system handles pause gracefully

---

### Test 6.5: Return to Title Cleanup
**Steps:**
1. Grant multiple buffs to multiple helpers
2. Press ESC to return to title
3. Start new game

**Expected Results:**
- ✓ All buff visuals removed
- ✓ All buff data cleared
- ✓ New game starts fresh
- ✓ No leftover visuals or errors

**Pass Criteria:** Complete cleanup, no visual artifacts

---

## Test Suite 7: Performance

### Test 7.1: Many Buffs Active
**Steps:**
1. Get 4 helpers alive
2. Grant buffs to all of them
3. Monitor FPS and performance

**Expected Results:**
- ✓ FPS remains stable (>30 FPS)
- ✓ No stuttering during auto-fire
- ✓ Smooth visual animations
- ✓ Responsive controls

**Pass Criteria:** No significant performance degradation

---

### Test 7.2: Rapid Combat
**Steps:**
1. Grant Wide Shot to 2+ helpers
2. Let them fight many enemies
3. Monitor performance during explosions

**Expected Results:**
- ✓ Multiple simultaneous explosions render correctly
- ✓ Particle effects clean up properly
- ✓ No memory leaks
- ✓ FPS remains playable

**Pass Criteria:** Game remains smooth during intense combat

---

## Test Suite 8: Visual Quality

### Test 8.1: Buff Ring Visibility
**Steps:**
1. Grant buffs to helpers at various depths
2. Observe from different camera angles

**Expected Results:**
- ✓ Rings clearly visible from all angles
- ✓ Colors distinguishable
- ✓ Animations smooth
- ✓ No z-fighting or visual glitches

**Pass Criteria:** Buffs always clearly identifiable

---

### Test 8.2: Combat Visual Clarity
**Steps:**
1. Create intense combat scenario
2. Observe tracer colors and explosions

**Expected Results:**
- ✓ Tracer colors match buff types
- ✓ Explosions clearly indicate kills
- ✓ Not too cluttered or chaotic
- ✓ Can track what's happening

**Pass Criteria:** Combat is readable and exciting

---

## Test Suite 9: Balance

### Test 9.1: Buff Impact on Difficulty
**Steps:**
1. Play to mid-game without buffs (keep streak at 0)
2. Play to mid-game with consistent buffs (streak 5+)
3. Compare difficulty

**Expected Results:**
- ✓ Without buffs: Challenging but fair
- ✓ With buffs: Noticeably easier
- ✓ Not overpowered (can still lose)
- ✓ Rewards skill appropriately

**Pass Criteria:** Buffs make meaningful difference without trivializing game

---

### Test 9.2: Score Impact
**Steps:**
1. Complete game with low streak (0-2)
2. Complete game with high streak (8-10)
3. Compare final scores

**Expected Results:**
- ✓ Low streak: ~10,000-15,000 points
- ✓ High streak: 20,000-30,000+ points
- ✓ Significant difference (2x+)
- ✓ Rewards consistent performance

**Pass Criteria:** High streak scores significantly higher

---

## Test Suite 10: Integration

### Test 10.1: Existing Systems Unaffected
**Steps:**
1. Verify recruitment system still works
2. Verify hazards still spawn
3. Verify psionic creatures still appear
4. Verify digging mechanics unchanged

**Expected Results:**
- ✓ All existing systems function normally
- ✓ No conflicts or interference
- ✓ Buff system additive, not disruptive

**Pass Criteria:** No existing features broken

---

### Test 10.2: UI Notifications
**Steps:**
1. Play for 10 minutes
2. Monitor notification system

**Expected Results:**
- ✓ Buff notifications don't spam
- ✓ Clear notification queue
- ✓ Important notifications visible
- ✓ No notification overflow

**Pass Criteria:** Notification system handles buff messages well

---

## Regression Tests

### Regression 1: Depth Protection
**Steps:**
1. Get helper deep underground
2. Let surface enemies attack
3. Verify 95% protection still works

**Pass Criteria:** Underground helpers nearly invulnerable to surface fire

---

### Regression 2: Defender Bonus
**Steps:**
1. Recruit defender helper
2. Compare survival to normal helper
3. Verify 10% bonus applies

**Pass Criteria:** Defenders still have 10% survival bonus

---

### Regression 3: Psychic Creature Range
**Steps:**
1. Absorb psychic creatures
2. Verify +2km range boost per creature
3. Confirm recruitment range increases

**Pass Criteria:** Psychic creatures still boost range

---

## Test Results Template

```
Test Suite: ___________
Test Case: ___________
Date: ___________
Tester: ___________

Result: [ ] PASS [ ] FAIL [ ] SKIP

Notes:
_______________________
_______________________

Issues Found:
_______________________
_______________________
```

## Success Criteria

**Minimum Pass Rate:** 90% of tests pass
**No Critical Bugs:** Game remains playable
**Performance:** Maintains >30 FPS
**Integration:** No existing features broken
**Visual Quality:** All effects clearly visible
**Balance:** Buffs impactful but not overpowered

---

**Total Tests:** 32
**Estimated Time:** 2-3 hours full suite
**Priority Tests:** Suites 1, 2, 3, 6 (core functionality)

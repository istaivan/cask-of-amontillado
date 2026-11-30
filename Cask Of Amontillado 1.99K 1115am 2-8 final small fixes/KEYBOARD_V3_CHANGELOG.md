# Keyboard Fork v3 - Mark System & F10 Reset

## New Features

### 1. F10 Reset High Scores 🔄
**Key**: Press **F10** at any time  
**Function**: Clears all high scores from localStorage  
**Safety**: Requires confirmation dialog  
**Use**: Admin/testing feature to reset leaderboard

### 2. Phase 1 Mark System ⚔️

Tanks and Terminator Bots now have **Mark levels I through XX** (1-20).

#### Mark Statistics
- **Mark I**: 100% base combat effectiveness
- **Mark V**: 120% combat effectiveness (+20%)
- **Mark X**: 145% combat effectiveness (+45%)
- **Mark XV**: 170% combat effectiveness (+70%)
- **Mark XX**: 195% combat effectiveness (+95%)

Each mark level adds **+5% combat effectiveness**.

#### Mark Selection Probability

**Formula**: `P(Mark n) = 0.8^(n-1) + depth_bonus`

**Base Probabilities** (at 0km depth):
- Mark I: 100% (most common)
- Mark II: 80%
- Mark III: 64%
- Mark V: 41%
- Mark X: 13%
- Mark XX: 1.4% (very rare)

**Depth Bonus**: `+0.33% per km × (mark - 1)`

**Example at 30km depth**:
- Depth bonus = 30 × 0.0033 = 0.099 (9.9%)
- Mark X bonus = 0.099 × 9 = 0.891 (89.1% added)
- Mark XX bonus = 0.099 × 19 = 1.881 (188% added)
- Higher marks become much more likely!

#### Combat Effectiveness Impact

**Survival Chance Reduction**:
- effectiveness_penalty = (effectiveness - 1.0) × 0.10
- Mark I: 0% penalty
- Mark V: 2% penalty (-2% survival)
- Mark X: 4.5% penalty (-4.5% survival)
- Mark XX: 9.5% penalty (-9.5% survival)

**Practical Example**:
- Helper at 20km depth normally has ~98% survival chance
- Against Mark I tank: 98% survival ✅
- Against Mark X tank: 93.5% survival ⚠️
- Against Mark XX tank: 88.5% survival ❌

#### Notifications

**Tank Replenishment** (if implemented):
```
🛡️ Enemy tank reinforcement deployed!
   Tank Mark VII (+30% combat power)
```

**Terminator Spawn**:
```
🤖 Terminator Mark XII deployed!
   (+55% combat power)
```

Shows Mark level and effectiveness bonus so player knows threat level.

#### Depth Progression

**0-10km**: Mostly Mark I-III tanks/terminators  
**10-30km**: Mix of Mark III-VIII  
**30-50km**: Mark VIII-XV become common  
**50-70km**: Mark XV-XX appear regularly

Higher marks spawn more frequently the deeper you dig!

## Technical Implementation

### Files Modified

**GameManager.js**:
- Line ~88: Added F10 key handler for high score reset

**SurfaceWar.js**:
- Line ~76: `createTank()` - Added Mark selection
- Line ~183: `createTerminator()` - Added Mark selection  
- Line ~405: `attackHelper()` - Added effectiveness multiplier
- Line ~488: Applied effectiveness penalty to survival chance
- Line ~708: Terminator spawn shows Mark in notification
- Line ~829: Added `getDeepestHelperDepth()` helper
- Line ~842: Added `selectMarkLevel()` probability calculator
- Line ~878: Added `toRomanNumeral()` converter

### Probability Distribution

Normalized probabilities ensure total = 100%.

**Early game (0km)**:
- Low marks dominate (exponential decay)

**Late game (60km)**:
- Depth bonus shifts distribution toward higher marks
- Still exponentially decreasing but offset upward

### Code Flow

```javascript
// Tank/Terminator spawn
const deepestDepth = getDeepestHelperDepth(helpers);
const mark = selectMarkLevel(deepestDepth); // 1-20
const effectiveness = 1.0 + (mark - 1) * 0.05;

// Attack
const effectivenessPenalty = (effectiveness - 1.0) * 0.10;
const survivalChance = baseChance - effectivenessPenalty;
```

## Result

✅ **F10 resets high scores**  
✅ **Mark I-XX system implemented**  
✅ **0.8^(n-1) probability distribution**  
✅ **+0.33% depth bonus per km**  
✅ **+5% effectiveness per mark**  
✅ **Notifications show Mark level**  
✅ **Balanced progression (harder as you dig deeper)**

**Phase 1 now scales difficulty dynamically with depth!**

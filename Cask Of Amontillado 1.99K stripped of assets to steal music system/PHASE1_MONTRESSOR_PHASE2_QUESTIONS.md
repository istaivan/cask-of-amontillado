# Phase 1 Montressor Display & Phase 2 Math Questions

## Overview
Added House Montressor strength display in Phase 1 that responds to math questions, carries over to Phase 2 enemy strength, and implemented continuous math questions throughout Phase 2 at the same frequency as Phase 1.

---

## 1. Phase 1: House Montressor Intelligence Display 🏰⚔️

### New UI Element
**Location**: Info panel (top-left), below timer, above helper progress bars

**Styling:**
- Dark red background (`rgba(139, 0, 0, 0.2)`)
- Red left border (3px solid `#ff0000`)
- Small, compact display
- Red text highlighting enemy strength

**HTML Structure:**
```html
<div id="surface-intelligence">
  <div>⚔️ SURFACE INTELLIGENCE</div>
  <div>House Montressor: <span id="montressor-strength">???</span></div>
</div>
```

### House Force System

**New GameManager Properties:**
```javascript
this.fortunatoStrength = 0;              // Built up from correct answers
this.montressorStrength = 400-600;       // Random initial strength (400-600)
this.montressorDisplay = <DOM element>;  // Display reference
```

**Initial State:**
- Fortunato starts at 0 (no forces yet)
- Montressor starts at 400-600 (random enemy garrison)
- Display updates every frame in `updateUI()`

---

## 2. Math Questions Affect House Forces 📐⚖️

### Correct Answer Effects

**Phase 1 Benefits:**
- Fortunato: +8-12 strength
- Montressor: -3-6 strength (minimum 50)
- **Purpose**: Build up Fortunato army for Phase 2

**Phase 2 Benefits (if active):**
- Random enemy continent loses 3-6 strength
- Direct tactical advantage
- Montressor total continues decreasing

**Implementation:**
```javascript
const fortunatoGain = 8 + Math.floor(Math.random() * 5);
const montressorLoss = 3 + Math.floor(Math.random() * 4);
this.fortunatoStrength += fortunatoGain;
this.montressorStrength = Math.max(50, this.montressorStrength - montressorLoss);

// Phase 2 direct impact
if (phase2Active) {
  randomEnemyContinent.enemyStrength -= montressorLoss;
}
```

### Wrong Answer Effects

**Phase 1 Penalties:**
- Fortunato: -5-8 strength
- Montressor: +4-9 strength
- **Consequence**: Weaker start in Phase 2

**Phase 2 Penalties (if active):**
- Random enemy continent gains 4-9 strength
- Makes conquest harder
- Montressor total continues increasing

**Implementation:**
```javascript
const fortunatoLoss = 5 + Math.floor(Math.random() * 4);
const montressorGain = 4 + Math.floor(Math.random() * 6);
this.fortunatoStrength = Math.max(0, this.fortunatoStrength - fortunatoLoss);
this.montressorStrength += montressorGain;

// Phase 2 direct impact
if (phase2Active) {
  randomEnemyContinent.enemyStrength += montressorGain;
}
```

---

## 3. Phase 1 → Phase 2 Force Transition 🚀

### Updated startPhase2 Signature
```javascript
startPhase2(
  rescuedHelpers, 
  psychicCreatures, 
  mathStats,
  fortunatoStrength,  // NEW: Accumulated from correct answers
  montressorStrength  // NEW: Depleted from correct answers
)
```

### Fortunato Bonus Units

**Conversion Rate**: Every 10 Fortunato strength = 1 bonus unit

**Example:**
- 100 Fortunato strength = 10 bonus units
- 250 Fortunato strength = 25 bonus units

**Unit Types:**
- 50% Mechas
- 50% Tanks
- Generic "Recruit-N" naming

**Implementation:**
```javascript
const bonusUnits = Math.floor(fortunatoStrength / 10);
for (let i = 0; i < bonusUnits; i++) {
  // Create and deploy bonus mecha or tank
}
```

### Montressor Enemy Distribution

**Continent Strength Calculation:**
```javascript
const baseStrength = montressorStartStrength || 500;
const totalContinents = 7;
const continentStrength = (baseStrength / totalContinents) * (0.8 + Math.random() * 0.4);
// Result: Each continent gets ~14% of total ± 20% variation
```

**Example Scenarios:**

**Good Phase 1 Performance:**
- Montressor reduced to 200
- Each continent: ~28-34 strength
- Easier conquest

**Poor Phase 1 Performance:**
- Montressor increased to 700
- Each continent: ~80-120 strength
- Harder conquest

**Minimum**: 20 strength per continent (guaranteed challenge)

---

## 4. Phase 2 Math Questions ❓📊

### Question Timer System

**New Properties:**
```javascript
this.phase2QuestionTimer = 0;
this.phase2QuestionInterval = 30; // seconds (same as Phase 1)
this.lastPhase2QuestionTime = 0;
```

### Question Trigger

**Method**: `checkPhase2Questions(deltaTime)`
- Called every frame in Phase 2 update loop
- Checks time since last question
- Triggers question every 30 seconds
- Respects existing question modal (won't interrupt)

**Dummy Helper Object:**
```javascript
const dummyHelper = {
  name: 'Strategic Command',
  pause: () => {},
  resume: () => {},
  applyBoost: () => {},
  applySlow: () => {},
  gridY: -70, // At surface
  gridX: 0,
  gridZ: 0,
  getGridPosition: () => ({ x: 0, y: -70, z: 0 })
};
```

**Purpose**: Reuses Phase 1 question system without requiring active helpers

### Question Frequency Parity

**Phase 1**: Every CONFIG.QUESTION_INTERVAL cells dug (~30 seconds with typical dig speed)
**Phase 2**: Every 30 seconds of real-time

**Result**: Consistent question cadence throughout entire game

---

## 5. Strategic Feedback Loop 🔄

### Phase 1 Strategy
**Goal**: Answer questions correctly to:
1. Weaken Montressor forces (easier Phase 2)
2. Build Fortunato army (more units in Phase 2)
3. Preview enemy strength throughout Phase 1

### Phase 2 Strategy
**Goal**: Continue answering correctly to:
1. Directly weaken enemy continents
2. Maintain combat advantage
3. Accelerate planetary conquest

### Visual Feedback

**Phase 1:**
- Montressor display updates immediately
- Shows 400-600 range declining/increasing
- Small, non-intrusive indicator

**Phase 2:**
- Wine balance scales reflect total forces
- Histogram shows detailed unit breakdown
- Correct answers visibly shift balance

---

## 6. Integration Points

### GameManager Changes

**Constructor:**
- Added `fortunatoStrength`, `montressorStrength`, `montressorDisplay`

**submitAnswer:**
- Affects house forces in both phases
- Phase 2-specific continent strength adjustments

**updateUI:**
- Updates Montressor display every frame

**transitionToPhase2:**
- Passes house forces to Phase2System

### Phase2System Changes

**Constructor:**
- Added question timer properties

**startPhase2:**
- Accepts `fortunatoStrength`, `montressorStrength` parameters
- Stores as `fortunatoStartStrength`, `montressorStartStrength`

**convertHelpersToWarMachines:**
- Creates bonus units based on Fortunato strength

**createEarthLikeContinent:**
- Distributes Montressor strength across continents

**update:**
- Calls `checkPhase2Questions(deltaTime)`

**New Method: checkPhase2Questions:**
- Triggers questions every 30 seconds
- Uses dummy helper object

---

## 7. Balance Considerations

### Phase 1 Math Impact

**Typical Performance (70% correct):**
- ~10 questions asked in Phase 1
- 7 correct (+70 Fortunato, -28 Montressor)
- 3 wrong (-18 Fortunato, +15 Montressor)
- **Net**: +52 Fortunato, -13 Montressor
- **Phase 2**: +5 bonus units, enemies at ~70 strength/continent

**Perfect Performance (100% correct):**
- 10 questions, 10 correct
- **Net**: +100 Fortunato, -40 Montressor
- **Phase 2**: +10 bonus units, enemies at ~65 strength/continent

**Poor Performance (30% correct):**
- 3 correct, 7 wrong
- **Net**: +30 Fortunato -35 Fortunato = -5 (zero'd out)
- Montressor: -9 +49 = +40
- **Phase 2**: 0 bonus units, enemies at ~77 strength/continent

### Phase 2 Math Impact

**Continuous Influence:**
- Questions every 30 seconds
- Direct, immediate tactical advantage
- Can swing battles on specific continents

**Risk/Reward:**
- Wrong answers strengthen random enemy
- Correct answers weaken random enemy
- Adds skill element to idle gameplay

---

## 8. User Experience

### Phase 1 Preview
Players see:
1. Growing Fortunato army (reward for correct answers)
2. Weakening Montressor forces (easier Phase 2)
3. Small, unobtrusive display
4. **Anticipation**: "I'm building my army!"

### Phase 2 Continuity
Players experience:
1. Same question frequency (familiar pacing)
2. Direct combat impact (immediate feedback)
3. Strategic depth (not just idle watching)
4. **Engagement**: "My answers matter in battles!"

### Strategic Depth
- **Planning**: Answer correctly in Phase 1 for easier Phase 2
- **Risk Management**: Wrong answers compound difficulty
- **Active Participation**: Phase 2 isn't passive idle game
- **Skill Reward**: Math ability directly affects conquest success

---

## Code Locations

**Modified Files:**
- `/index.html` - Added Montressor display HTML
- `/GameManager.js` - House forces, answer effects, question pass-through
- `/Phase2System.js` - Force conversion, question timer, continent strength

**Key Methods:**
- `GameManager.submitAnswer()` - House force adjustments
- `GameManager.updateUI()` - Montressor display update
- `Phase2System.startPhase2()` - Accept house forces
- `Phase2System.convertHelpersToWarMachines()` - Bonus units
- `Phase2System.createEarthLikeContinent()` - Distribute enemy strength
- `Phase2System.checkPhase2Questions()` - Trigger questions

---

## Benefits

### Player Engagement
- Phase 1 decisions have lasting consequences
- Phase 2 maintains active gameplay (not just idle)
- Math questions remain relevant throughout

### Strategic Depth
- Early performance affects late-game difficulty
- Continuous skill-based advantage
- Risk/reward in both phases

### Narrative Cohesion
- House Fortunato vs House Montressor arc
- Underground preparation → Surface conquest
- "Cask of Amontillado" theme reinforced

### Game Balance
- Scales difficulty based on player skill
- Rewards consistent correct answers
- Punishes careless mistakes
- Maintains challenge throughout

---

**Players now see Montressor strength in Phase 1, build Fortunato forces through math performance, and continue answering questions in Phase 2 for tactical advantage!** 🏰📐⚔️

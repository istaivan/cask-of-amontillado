# Deferred Features Log - Last 8 Interactions

## Summary
This document tracks all features requested but not yet implemented, organized by priority and complexity.

---

## HIGH PRIORITY (Next Session)

### 1. Marmaduke Hammerhead Event (NOT STARTED)
**Trigger**: 50% provinces conquered  
**Required Components**:
- Cutscene using Balloon Hoax text (Edgar Allan Poe's famous hoax)
- Cosmic Dirigible visual (Hindenburg-style space cruiser)
- Marmaduke spawns as Montressor Field Marshal
- Unique "blue units" (75% as effective as Fortunato's)
- Setback mechanics (reinforces enemy)
- Crosses Greater Magellanic Cloud in 75 hours

**Implementation Notes**:
```javascript
checkMarmaduke() {
  const conquered = this.continents.filter(c => c.controlledBy === 'fortunato').length;
  if (conquered / this.continents.length >= 0.5 && !this.marmadukeArrived) {
    this.triggerMarmadukeEvent();
  }
}

showMarmadukeCutscene() {
  // Use Balloon Hoax headline format
  // Show cosmic dirigible crossing space
  // 75-hour journey cutscene
}

spawnMarmadukeForces() {
  // Blue dots for Marmaduke units
  // 75% effectiveness vs Fortunato
  // Unique unit types
}
```

**Balloon Hoax Reference**: "Astounding News by Express, via Norfolk! The Atlantic crossed in Three Days! Signal Triumph of Mr. Monck Mason's Flying Machine!"

**Estimated Tokens**: 5-8K

---

### 2. Fortunato Smart Positioning Logic (NOT STARTED)
**Behavior**:
- Stay with densest glob of green Fortunato units
- EXCEPTION: Intervene in nearly-even battles if survival likely
- Return to main glob after intervention
- Position updates every frame

**Implementation**:
```javascript
updateFortunatoPosition() {
  // Find densest cluster of green units
  const mainGlob = this.findDensestCluster(this.getAllFortunatoUnits());
  
  // Check for nearly-even battles nearby
  const closeCall = this.findCloseCall();
  
  if (closeCall && this.canSurviveIntervention(closeCall)) {
    // Move toward close battle
    this.fortunato.position = this.moveToward(closeCall.position);
  } else {
    // Stay with main force
    this.fortunato.position = mainGlob.center;
  }
}
```

**Estimated Tokens**: 2-3K

---

### 3. Recall Generals from Orbit (**SHIPPED v5.00**)
**Mechanic**:
- Press **R** to recall orbital generals (highest altitude first)
- Costs wine: `max(5, 5 + floor(alt/25))` via `cask_kernel` / `window.CASK`
- General lands at nearest Fortunato-controlled continent
- Mecha repairs over time (hot 12s post-recall, then slow surface)

**Estimated Tokens**: 1-2K — **done**

---

## MEDIUM PRIORITY

### 4. Helper Talent Rank Visuals (PARTIALLY DONE)
**Done**: Visual scaling, glow intensity  
**TODO**: 
- High-rank aura effects (8-10)
- Trail particles for movement
- Golden/prismatic highlights
- Pulsing glow animation

**Estimated Tokens**: 2-3K

---

### 5. Tank/Terminator Mark Visuals (NOT STARTED)
**Current**: Text shows "Mk.I" through "Mk.XX"  
**TODO**:
- Visual scaling by Mark (1.0x - 1.5x)
- Enhanced glow for high marks
- Color tinting (darker = higher)
- Extra armor plates for Mk.X+
- Energy cores for Mk.XV+

**Implementation**:
```javascript
// In createTank()
const markScale = 1.0 + (mark - 1) * 0.025; // +2.5% per mark
group.scale.multiplyScalar(markScale);

const glowIntensity = 3 + (mark - 1) * 0.15;
light.intensity = glowIntensity;

if (mark >= 10) {
  // Add armor plating
  // Add extra barrels
}

if (mark >= 15) {
  // Add glowing energy cores
  // Add shield effect
}
```

**Estimated Tokens**: 3-4K

---

### 6. Mecha Damage/Repair System (NOT STARTED)
**Features**:
- Mechas take damage in battles
- Repair over time at friendly continents
- Repair costs wine
- Visual damage indicators
- Hitpoint tracking already exists

**Estimated Tokens**: 2-3K

---

### 7. Retreat-to-Orbit Animation (NOT STARTED)
**Visual**:
- Mecha launches from battlefield
- Arc trajectory to orbital altitude
- Particle trail effect
- Camera briefly follows
- Notification shows altitude

**Estimated Tokens**: 1-2K

---

## LOW PRIORITY (Polish)

### 8. Splash Screen Auto-Scroll (PARTIALLY DONE)
**Done**: Instructions, Psionic, Scoring, HighScores  
**TODO**: Math1, Math2, Phase2Intro, Phase2Combat, Phase2Strategy

See `SPLASH_SCROLL_FIX_TODO.md` for details.

**Estimated Tokens**: 1-2K

---

### 9. Visual Position Indicators (NOT STARTED)
**Feature**: Show general positions on planet surface
- Green dots for active generals
- Yellow dots for Fortunato
- Orbital generals shown as circling sprites

**Estimated Tokens**: 1-2K

---

### 10. Position-Based Combat Bonuses (NOT STARTED)
**Mechanic**:
- Generals close together get coordination bonus
- Flanking attacks from multiple sides
- High ground advantage (latitude-based)

**Estimated Tokens**: 2-3K

---

## COMPLETED (Last 8 Interactions)

### v2: Music + Initials + B Key
- ✅ F3-F8 music controls (was mouse clicks)
- ✅ B key battles in Phase 2
- ✅ Direct-type initials (was arrow keys only)
- ✅ Turn of the Screw music fix

### v3: Mark System (Phase 1)
- ✅ Tanks/Terminators have Mk.I-XX
- ✅ 0.8^(n-1) probability distribution
- ✅ +0.33% depth bonus per km
- ✅ +5% effectiveness per mark
- ✅ F10 resets high scores

### v4: Talent Rank System (Planned)
- ✅ TalentRankSystem.js created
- ✅ 10 Poe-era literary ranks
- ⚠️ NOT integrated into Helper.js (fixed in v6)

### v5: Army/General System
- ✅ ArmyGeneralSystem.js created
- ✅ Helper → General conversion
- ✅ Military ranks (Lieutenant → Grand Marshal)
- ✅ B key army assignment UI
- ✅ Blue dot army markers
- ✅ Battle resolution (wine allocation)
- ✅ Mecha retreat mechanics

### v6: Bug Fixes
- ✅ F5 music double-press fixed
- ✅ Helpers get talent ranks (was missing)
- ✅ Generals available at Phase 2 start
- ✅ Fortunato added to generals list (8X mecha)
- ✅ Position tracking (longitude, latitude, altitude)
- ✅ Smart retreat near friendlies
- ✅ Mecha strength in force calculations

---

## TECHNICAL DEBT

### 1. Mouse Version Restoration
**File**: `MOUSE_VERSION_RESTORATION_GUIDE.md`  
**Status**: Updated with music controls  
**Post-Jam**: Restore mouse clicks, hover effects, drag rotation

### 2. Phase 2 Force Balance
**Current**: Basic soldier counts  
**Improved**: Now includes 4X/8X mecha strength  
**TODO**: Include battle creatures, tanks, unit quality

### 3. Army Movement
**Current**: Armies are stationary markers  
**TODO**: Move between adjacent continents

### 4. Continent Adjacency
**Current**: No adjacency tracking  
**TODO**: Graph of adjacent continents for movement

---

## SESSION NOTES

### Token Usage Pattern
- v2: ~30K tokens
- v3: ~25K tokens  
- v4: ~20K tokens (TalentRankSystem only)
- v5: ~35K tokens (Army system)
- v6: ~45K tokens (Bug fixes + integration)

**Total**: ~155K tokens used across features

### Common Issues
1. **Integration vs Creation**: Creating systems is fast, integrating them takes more tokens
2. **Visual Features**: Very token-expensive (3D rendering, animations)
3. **Bug Fixes**: Can cascade into multiple file changes

### Recommended Approach
1. Core mechanics first (gameplay)
2. Visual polish last (cosmetic)
3. Save 20K tokens for testing/fixes

---

## QUICK RESUME COMMANDS

**Marmaduke Event**:
```
"Implement Marmaduke Hammerhead event: 50% trigger, Balloon Hoax cutscene, 
cosmic dirigible, blue units (75% effective), Field Marshal"
```

**Fortunato AI**:
```
"Add Fortunato smart positioning: stay with main glob, intervene in close battles, 
return to glob after intervention"
```

**Recall System**:
```
"Add R key to recall generals from orbit, costs wine, lands at nearest friendly continent"
```

**Mark Visuals**:
```
"Add visual scaling to Mk.I-XX tanks/terminators: size, glow, armor plates for high marks"
```

**Tactical Combat**:
```
"Rewrite Phase 2 combat: replace buzzing red dots with proper maneuver, 
formations, positioning, flanking"
```

**Attack System**:
```
"Implement army attacks on adjacent continents, movement between territories, 
calculate adjacency graph"
```

---

**Last Updated**: v6 completion  
**Token Budget Remaining**: ~74K  
**Priority**: Tactical Combat (B) → Attack System (C) → Marmaduke (A)

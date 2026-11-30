# Phase 2: Idle Combat Movement & Amontillado Wine System

## Overview
Implemented smooth idle-game style combat progression and Amontillado wine production/consumption system for Phase 2 planetary conquest.

## Idle Game Combat Movement

### Automatic Force Movement
- **Target Selection**: Forces automatically find and move to nearest enemy continent
- **Pathfinding**: Spherical interpolation across planet surface (haversine distance)
- **Speed Variance**: Different unit types move at different speeds (mechas: 5, tanks: 3, creatures: 8)
- **Movement Updates**: Every second to avoid per-frame overhead
- **Arrival Detection**: Units stop moving when within 0.01 angular distance of target

### Battle Initiation
- **Contested Status**: Continents become "contested" when first player unit arrives
- **Notifications**: Clear messages when attacks begin on new continents
- **Force Assignment**: All available forces target nearest enemy automatically

### Combat Resolution (Idle Style)
- **Continuous Attrition**: Both sides take damage over time (not per-shot)
- **Power Calculation**: Based on unit attack × health percentage
- **Damage Distribution**: Enemy damage evenly split among player forces
- **Enemy Depletion**: Continent strength reduces until victory/defeat
- **Progress Indicator**: Visual bar shows control progress (0-100%)

### Combat Ratios (Auto-balanced)
```
Ratio > 1.5: +3%/sec progress (fast advance)
Ratio > 1.0: +1.5%/sec progress (steady)
Ratio > 0.7: +0.5%/sec progress (slow)
Ratio < 0.7: -1%/sec progress (losing)
```

### Death & Cleanup
- Units fade when health reaches 0
- Dead units removed from combat calculations
- Visual feedback (lights turn off, mesh hidden)

---

## Amontillado Wine System 🍷

### Vineyard Continents
- **Generation**: 20% of continents are vineyards
- **Production Rate**: 0.5-2.0 wine units/second per vineyard
- **Notification**: Shows vineyard regions at Phase 2 start
- **Examples**: "🍷 Vineyard regions: Europe, South America (Produce Amontillado!)"

### Wine Production
- **Source**: Only **captured** vineyards produce wine
- **Accumulation**: Wine accumulates passively over time
- **Display**: HUD shows: `🍷 Wine: 15.3 (2 vineyards) [W to feed]`
- **Strategic Value**: Encourages capturing vineyard continents first

### Berserker Frenzy (W Key)
**Cost**: 10 wine units per feeding

**Effects on Battle Creatures**:
- **+150% Attack** (2.5× multiplier)
- **+50% Speed** (1.5× multiplier)
- **Duration**: 15 seconds
- **Visual**: Red glow, 3× light intensity

**Random Target**: Feeds random alive creature (prevents micromanagement)

**Notifications**:
```
🍷 Thoughtmole enters BERSERKER FRENZY! (+150% attack, +50% speed)
Thoughtmole's frenzy ends...
```

**Strategic Use**:
- Save wine for tough battles
- Time frenzies when units arrive at continent
- Capture vineyards early for steady supply
- Multiple creatures = more frenzy opportunities

---

## Technical Implementation

### New State Variables
```javascript
this.lastMovementUpdate = Date.now();     // Movement throttling
this.wineProduction = 0;                   // Accumulated wine
this.lastWineUpdate = Date.now();          // Production timing
this.vineyardContinents = [];              // Vineyard tracking
this.wineKeyHandler = null;                // W key listener
```

### Unit Extensions
```javascript
unit.continent = <continent>;              // Current target
unit.isMovingToTarget = true/false;        // Movement state
unit.surfacePosition = { lat, lon, radius }; // Sphere coords
unit.isBerserking = true/false;            // Frenzy state
unit.isDead = true/false;                  // Death flag
```

### Continent Extensions
```javascript
continent.isVineyard = true/false;         // Wine production
continent.wineProduction = 0.5-2.0;        // Rate per second
continent.controlledBy = 'player'/'enemy'/'contested'
continent.controlProgress = 0-100;         // Visual indicator
continent.enemyStrength = 50-100;          // Depletes during combat
```

---

## Update Loop Integration

### Main Phase 2 Update Order
1. **Wine Production**: Accumulate from captured vineyards
2. **Difficulty Bias**: Scale with victory progress
3. **Force Movement**: Move units to nearest enemy (every 1 sec)
4. **Battle Processing**: Continuous combat on contested continents
5. **Ally Spawns**: Reinforcements (20% chance every 60 sec)
6. **Random Events**: Strategic modifiers (30% chance every 45 sec)
7. **UI Updates**: HUD, minimap, wine display
8. **Victory Check**: All continents captured = win

---

## Player Experience

### Idle Game Feel
- **Watch Forces Move**: Units visibly travel across planet
- **Strategic Decisions**: When to use wine, which continents to target
- **Intervention Points**: Math questions in Phase 1 affect Phase 2 effectiveness
- **Smooth Progression**: No micromanagement needed, but wine adds active element

### Visual Feedback
- Units glow with colored lights as they move
- Red frenzy glow on wine-fed creatures
- Progress bars show battle status
- Notifications for key events (attacks, captures, frenzies)
- Minimap updates in real-time

### Balance
- **Early Game**: Weak forces, slow expansion
- **Mid Game**: Capture vineyards for wine advantage
- **Late Game**: Difficulty increases, wine becomes critical
- **Math Bonus**: Phase 1 performance determines combat effectiveness

---

## Files Modified

### Core Systems
- `/Phase2System.js` - Combat movement, wine system, battle resolution
- `/index.html` - Wine display in Phase 2 HUD
- `/config.js` - Already had Phase 2 constants

### New Methods Added
- `updateWineProduction()` - Passive wine accumulation
- `updateForceMovement()` - Idle-style pathfinding
- `findNearestEnemyContinent()` - Target selection
- `getSphericalDistance()` - Sphere math (haversine)
- `moveUnitToContinent()` - Smooth surface movement
- `distributeDamageToForces()` - Combat attrition
- `setupWineSystem()` - W key handler, vineyard tracking
- `feedWineToCreatures()` - Berserker frenzy activation

---

## Testing Checklist

- [x] Forces move to enemy continents automatically
- [x] Combat resolves smoothly without player input
- [x] Wine accumulates from captured vineyards
- [x] W key feeds wine to creatures
- [x] Berserker frenzy provides visible combat boost
- [x] Units die and are removed when health depletes
- [x] Victory triggers when all continents captured
- [x] HUD shows wine count and production rate

---

**Phase 2 now plays like a strategic idle game where you watch your forces conquer the planet, with the option to boost them using Amontillado wine!** 🍷⚔️🌍

# CASK OF AMONTILLADO - VERSION 3.80 CHANGELOG
## Phase 2 Complete Overhaul - "War Economy & Total Victory"

### 🎯 MAJOR FEATURES IMPLEMENTED

#### 1. **COMPREHENSIVE WIN/LOSS CONDITIONS**
- ✅ **Victory Condition 1**: 100% conquest of all planetary regions
- ✅ **Victory Condition 2**: Montressor forces reduced to zero (annihilation victory)
- ✅ **Defeat Condition**: Fortunato forces reduced to zero
- Different victory screens and bonuses for conquest vs annihilation
- Defeat screen with retry option

#### 2. **SCALED SOLDIER SYSTEM (100K UNITS)**
- Changed from 1K to 100K unit increments for epic scale
- **Fortunato Soldiers**: Base 100K + performance bonuses from Phase 1
- **Montressor Soldiers**: Scaled proportionally to Phase 1 house strength ratio
- ±33% random variation on Montressor forces for unpredictability
- Display format: "150K soldiers" instead of "1.5k"

#### 3. **PROPORTIONAL ENEMY FORCES FROM PHASE 1**
- Montressor regular soldier count now scales with Phase 1 performance
- If Montressor had 2x the house strength in Phase 1, they get ~2x the soldiers
- Random variation factor (0.67 to 1.33) applied to base calculation
- Ensures Phase 1 performance meaningfully affects Phase 2 difficulty

#### 4. **PURPLE VINEYARD REGIONS**
- Vineyard continents now display in rich purple color (0x8844aa)
- Purple emissive glow effect for easy identification
- 20% of continents are vineyards producing Amontillado wine
- Visually distinct from standard earth-tone continents

#### 5. **WINE ECONOMY TIED TO TERRITORY**
- Wine production rate shown when capturing vineyard regions
- "+1.5 wine/sec!" notifications on capture
- "-1.5 wine/sec!" warnings when losing vineyard territory
- Wine storage directly tied to controlled vineyard count
- Strategic importance of purple regions clearly communicated

#### 6. **COMBAT DASHBOARD SYSTEM**
- Real-time combat statistics display
- Shows exact counts for both sides:
  - Player: Mechas, Tanks, Soldiers (100K units)
  - Montressor: Mechas, Tanks, Soldiers (100K units)
- Region control percentage with progress bar
- Updates every frame based on actual combat outcomes

#### 7. **COMBAT AFFECTS FORCE COUNTS**
- Soldier losses in combat properly reduce dashboard numbers
- Combat damage distributed across all force types
- Dead units removed from counts immediately
- Force statistics reflect actual battle outcomes in real-time

#### 8. **REGION-SPECIFIC COMBAT ANIMATIONS**
- Capture effects: Green expanding rings on liberated continents
- Loss effects: Red expanding rings on reconquered regions
- Animations play on the spherical planet surface
- Visual feedback tied to specific geographic locations

#### 9. **FORCE VISUALIZATION ON PLANET**
- Mechas: Distinct bipedal units with glowing visors
- Tanks: Tracked vehicles with turrets  
- Soldiers: Represented in force statistics (not individual meshes)
- All units clearly visible on planet surface
- Color-coded by allegiance (green=Fortunato, red=Montressor)

### 🔧 TECHNICAL IMPROVEMENTS

#### Force Tracking
```javascript
// Combat stats updated every frame
this.combatStats = {
  totalPlayerMechas: living mecha count,
  totalPlayerTanks: living tank count,
  totalPlayerSoldiers: in 100K units,
  totalMontressorMechas: 0 (generic forces),
  totalMontressorTanks: 0,
  totalMontressorSoldiers: in 100K units,
  conqueredRegions: player-controlled count,
  totalRegions: total continent count
}
```

#### Victory Calculation
```javascript
getTotalFortunatoForces() {
  return livingUnits + (fortunatoSoldiers * 100K)
}

getTotalMontressorForces() {
  return (montressorSoldiers * 100K) + continentStrength
}
```

#### Proportional Scaling
```javascript
calculateSoldiersFromPhase1() {
  fortunatoSoldiers = base + correctBonus + accuracyBonus
  
  houseRatio = montressorStrength / fortunatoStrength
  baseEnemyForces = fortunatoSoldiers * houseRatio
  
  variationFactor = 0.67 to 1.33 (random ±33%)
  montressorSoldiers = baseEnemyForces * variationFactor
}
```

### 🎨 VISUAL ENHANCEMENTS

#### Vineyard Identification
- Purple continents (#8844aa)
- Emissive purple glow (intensity 0.2)
- Easy to spot from orbit
- Clearly communicate wine production regions

#### Combat Feedback
- Green rings on capture (1.5s animation)
- Red rings on loss (1.5s animation)
- Expanding circular effects
- Positioned on actual continent locations

#### Dashboard Layout
- Clean grid layout for force comparison
- Color-coded: green=player, red=enemy
- Real-time statistics
- Percentage progress bars

### 📊 BALANCE CHANGES

#### Soldier Scaling
- **Old**: Fixed 20-30K enemy soldiers
- **New**: Dynamic based on Phase 1 performance with ±33% variation

#### Victory Rewards
- **Conquest Victory**: 50% score bonus
- **Annihilation Victory**: 75% score bonus (harder to achieve)
- **Defeat**: No bonus, retry option

#### Wine System
- Production rates: 0.5-2 wine/sec per vineyard
- Lost when territory captured
- Strategic resource management

### 🐛 BUG FIXES

1. Fixed soldier count display to show 100K units correctly
2. Corrected enemySoldiers → montressorSoldiers references throughout
3. Fixed wine production not updating on territory capture/loss
4. Ensured combat outcomes affect force statistics
5. Fixed victory condition checking every frame
6. Added defeat condition (was missing)

### 🎮 GAMEPLAY IMPACT

#### Strategic Depth
- Phase 1 performance has meaningful Phase 2 impact
- Wine regions have clear strategic value (purple color)
- Multiple victory paths (conquest vs annihilation)
- Real consequences for losing battles (force depletion)

#### Player Feedback
- Clear force statistics at all times
- Visual confirmation of territory control
- Wine production tied to map control
- Immediate combat result feedback

#### Difficulty Scaling
- Montressor forces scale with Phase 1 performance
- Random variation prevents predictability
- Can lose if forces depleted (new defeat condition)
- Victory requires either total conquest OR force annihilation

### 📝 NOTES FOR DEPLOYMENT

1. All changes preserve existing save compatibility
2. Music files still need to be added before Itch.io upload
3. Asset files (textures, models) unchanged
4. Compatible with existing high score system

### 🚀 READY FOR ITCH.IO

All requested features implemented:
- ✅ Win conditions (100% conquest OR zero enemy forces)
- ✅ Combat affects dashboard statistics
- ✅ Montressor regular soldiers (scaled proportionally)
- ✅ Purple vineyard regions
- ✅ Combat tied to specific regions with animations
- ✅ Wine storage changes on territory capture/loss
- ✅ Clear force visualization on planet surface

The game is now feature-complete for Phase 2 and ready for final asset integration and upload to Itch.io.

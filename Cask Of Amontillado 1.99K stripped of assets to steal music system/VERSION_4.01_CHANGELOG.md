# v4.01 - Vineyard Markers & Battle Frequency

## NEW FEATURES

### 1. Visible Vineyard Markers 🍷
**What**: Brown wine barrels with purple glow on vineyard continents
**Size**: 1.5 units tall, positioned above continent surface
**Glow**: Purple emissive (matches vineyard continent color)
**Why**: Instantly identify wine-producing regions!

**Implementation**:
```javascript
addVineyardMarkers() {
  vineyardContinents.forEach(continent => {
    // Brown barrel with purple glow
    const barrel = new CylinderGeometry(0.8, 0.8, 1.5, 8);
    barrel.material.emissive = 0x442288; // Purple
    barrel.material.emissiveIntensity = 0.5;
    
    // Position above continent center
    barrel.position = continentPosition + 1.5;
  });
}
```

### 2. Much More Frequent Battles ⚔️
**Before**: 
- 25% chance after questions
- Triggered every 1-3 seconds
- No autonomous battles

**After**:
- 50% chance after questions (+100% increase!)
- Triggered every 0.5-1.5 seconds (2x faster!)
- Autonomous battles every 10-15 seconds (NEW!)

**Autonomous Battle System**:
```javascript
checkAutonomousBattles() {
  // Battles start without waiting for questions
  if (timeSinceLastBattle > 10-15 seconds) {
    triggerRandomBattle();
    showNotification('⚔️ Forces clash!');
  }
}
```

**Battle Messages**:
- "⚔️ Forces clash!"
- "🔥 Engagement erupts!"
- "💥 Tactical strike!"
- "⚡ Lightning assault!"
- "🎯 Offensive launched!"

**Result**: Constant warfare! Battles happen ~3x more frequently!

## What You'll Experience

### Vineyard Identification:
1. Spin planet
2. Look for purple glowing continents
3. See brown barrel sitting on top
4. That's your wine source!

**Visual**:
- Purple glow from continent itself
- Brown barrel icon above
- Both rotate with planet
- Clearly marked wine production

### Battle Cadence:
**Before**: Quiet periods, occasional battles

**After**: 
- Answer question → 50% chance battle starts
- Wait 10-15 seconds → battle starts autonomously
- Enemy counter-attacks occasionally
- Forces constantly clashing somewhere

**Timeline Example**:
```
00:00 - Phase 2 starts
00:05 - First question (5s grace period)
00:06 - ⚔️ Answer provokes battle! (50% chance)
00:15 - 💥 Tactical strike! (autonomous)
00:28 - 🔥 Engagement erupts! (autonomous)
00:35 - Next question
00:36 - ⚡ Lightning assault! (from answer)
00:47 - 🎯 Offensive launched! (autonomous)
```

Battles every ~10 seconds on average!

## Technical Details

### Phase2System.js Changes

**Line ~902**: New function addVineyardMarkers()
- Creates CylinderGeometry barrels
- Brown color with purple emissive glow
- Positioned above continent centers
- Parented to planet (rotates with it)

**Line ~756**: Call addVineyardMarkers() after planet creation

**Line ~4191**: Increased baseChance from 0.25 to 0.50 (2x)

**Line ~4200**: Reduced delay from 1000-3000ms to 500-1500ms (2x faster)

**Line ~2855**: Added checkAutonomousBattles() to update loop

**Line ~3786**: New function checkAutonomousBattles()
- Checks every frame
- Triggers battle every 10-15 seconds
- Random battle notification
- Independent of question system

## Files Modified

- Phase2System.js (3 additions, 2 modifications)

## Impact

**Vineyard Clarity**: No more guessing which regions produce wine!
**Battle Intensity**: Game feels like active RTS warfare!
**Pacing**: Faster, more engaging Phase 2 experience!

Perfect for players who want constant action and clear strategic markers!

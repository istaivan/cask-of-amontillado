# v18 - Army Display & Attack Fixes

## ✅ COMPLETED

### 1. B-Key Selection No Longer Shows "Cancelled" ✅
**Problem**: Successful general assignment showed "Selection cancelled"
**Fix**: Added optional parameter to cancelSelection(showMessage = true)
**Files**: `Phase2System.js` lines ~5298, ~5247, ~5281

**Result**:
- Success: "✓ Alpha-I (Emerson) deployed to Europe"
- ESC: "Selection cancelled"

---

### 2. Attack Spam Prevention ✅
**Problem**: "Alpha attacks Europe!" repeated endlessly
**Fix**: Guard in executeAttack() prevents duplicate orders
**File**: `Phase2System.js` line ~5513

```javascript
if (army.status === 'attacking' && army.destination === targetContinent) {
  return; // Already attacking this target
}
```

**Result**: One notification per attack command

---

### 3. Montressor Mobile Armies ✅ MAJOR FEATURE
**Problem**: Red dots only buzzed around HQ, no real enemy armies

**Solution**: Created full enemy army system!

#### Features Implemented:
**createMontressorArmies()** - Spawns 3-5 enemy armies at Phase 2 start
- Named commanders: "General Blackwell", "Marshal Thornton", etc.
- Strength: 30K-70K per army
- Red markers on planet (pulsing spheres)
- Start on enemy-controlled continents

**updateMontressorArmies()** - Active enemy behavior
- Attack attempts every 60-90 seconds
- Target adjacent Fortunato territories
- Move between enemy continents

**montressorAttackAttempt()** - Auto-defend system
- Finds available Fortunato general
- Auto-deploys defender
- Shows notifications:
  ```
  ⚠️ General Blackwell attacks Europe! Defending automatically...
  ✓ Alpha-I (Emerson) deploys to defend Europe!
  ```

**moveEnemyArmy()** - Tactical repositioning
- Armies patrol between enemy continents
- Visual markers follow movement

#### Visual Improvements:
- Red enemy markers (0.5 radius) on planet
- Pulsing animation (15% scale variation)
- Positioned on continent surfaces
- Distinct from garrison dots

**Files**: 
- `Phase2System.js` lines ~803-890 (creation)
- `Phase2System.js` lines ~3037 (update call)
- `Phase2System.js` lines ~5435-5519 (update methods)

---

## 📊 Impact

### Before v18:
- 10-15 tiny red dots buzzing near HQ
- No enemy commanders
- No active threats
- Static gameplay

### After v18:
- 3-5 named enemy armies
- Active attacks every 60-90 seconds
- Auto-defend system
- Dynamic battlefield

---

## 🎮 Gameplay Changes

**Enemy Aggression**: Real threat now!
- Montressor attacks frequently
- Must defend territories
- Generals auto-deploy

**Strategic Depth**:
- Enemy armies patrol
- Attack from multiple continents
- Named commanders add personality

**Player Experience**:
- Notifications show combat status
- See red armies moving on planet
- Auto-defend prevents micromanagement

---

## Token Usage
**Session**: ~108K / 190K (57%)
**Remaining**: ~82K

---

**v18 brings Phase 2 to life with active warfare!** ⚔️

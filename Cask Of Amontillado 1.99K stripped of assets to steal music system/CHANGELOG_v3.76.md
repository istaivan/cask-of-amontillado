# Changelog - Version 3.76

## 🎯 Summary
This update focuses on Phase 1 gameplay improvements, fixing several usability issues and enhancing the early game protection system.

---

## 🛡️ Phase 1: Enhanced Early Game Protection

### All Helpers Now Protected
- **Extended protection to ALL diggers** during first 15 seconds
- First helper (Alpha) gets **full 80% base protection**
- Subsequent helpers get **50% protection** (40% base)
- Fair start for entire team, not just first digger

### Math Performance Bonus System
- **Math accuracy now directly improves survival!**
- Up to **+10% extra protection** for perfect math performance
- First helper gets full math bonus
- Subsequent helpers get 50% of math bonus
- Encourages learning and accurate answers
- Makes math performance tangibly rewarding

### Improved Feedback Messages
- **Removed explicit "starting protection" messages**
- Now shows generic **"evaded enemy fire!"** instead
- Only shown for helpers at depths < 3km
- 15% chance to display (prevents spam)
- Less exposure of game mechanics
- More immersive experience

### Protection Formula
```
Early Protection = (80% base + up to 10% math bonus) × helper multiplier
  where helper multiplier = 1.0 for first, 0.5 for others
```

---

## 📊 Phase 1: Status Display Precision

### Hundredth-Kilometer Updates
- Digger depth now updates **every 0.01 km** (was 0.1 km)
- Display format changed from `X.X km` to `X.XX km`
- More precise progress tracking
- Better feedback for players watching closely
- Matches the granularity players expect

**Example:**
- Before: `5.1 km / 70 km`
- After: `5.14 km / 70 km`

---

## ⌨️ Phase 2: Keyboard Control Fix

### Psionic Wave Key Changed
- **Changed from Ctrl+P to Shift+P**
- Avoids conflict with browser's "Print Preview" (Ctrl+P)
- Especially important for itch.io embedded gameplay
- No functionality lost, just different key combo

**Before:** Ctrl+P triggered psionic wave (but also print dialog)
**After:** Shift+P triggers psionic wave cleanly

---

## 🎮 ESC Key: Itch.io Fullscreen Handling

### Smart Double-ESC System
- **First ESC:** Exits fullscreen (itch.io iframe behavior)
- **Second ESC:** Returns to title screen or high score entry
- Tracks ESC press timing (500ms window)
- Detects fullscreen state automatically
- Works seamlessly in both fullscreen and windowed modes

### Behavior Details
- If in fullscreen: First ESC does nothing except exit fullscreen
- If not in fullscreen OR second ESC: Processes game exit
- Qualifying high score → Goes to initials entry
- Non-qualifying → Returns to title screen
- 500ms cooldown prevents accidental double-triggers

**Fullscreen Detection:**
```javascript
const isFullscreen = document.fullscreenElement || 
                     document.webkitFullscreenElement || 
                     document.mozFullScreenElement ||
                     document.msFullscreenElement;
```

---

## 📈 Survival Rate Examples

### First Helper (Alpha-I) with 70% Math Accuracy
| Depth | Time | Protection Sources | Survival |
|-------|------|-------------------|----------|
| 0 km | 0-15s | 80% early + 7% math + 75% depth + 10% base | ~99.5% |
| 1 km | 0-15s | 80% early + 7% math + 79% depth | ~99.5% |
| 1 km | 16s+ | 79% depth only | 79% |

### Second Helper (Beta-I) with 70% Math Accuracy
| Depth | Time | Protection Sources | Survival |
|-------|------|-------------------|----------|
| 0 km | 0-15s | 40% early + 3.5% math + 75% depth + 10% base | ~99.5% |
| 1 km | 0-15s | 40% early + 3.5% math + 79% depth | ~99.5% |
| 1 km | 16s+ | 79% depth only | 79% |

---

## 🔧 Technical Changes

### Files Modified
1. **SurfaceWar.js**
   - Enhanced `attackHelper()` method
   - Added math performance tracking
   - Added helper position detection
   - Improved message system

2. **GameManager.js**
   - Changed depth display from `.toFixed(1)` to `.toFixed(2)`
   - Added `lastEscapePress` timestamp tracker
   - Added `gameStarted` flag
   - Enhanced `handleEscapeKey()` with fullscreen detection

3. **Phase2System.js**
   - Changed psionic wave from `Ctrl+P` to `Shift+P`
   - Updated console log messages

4. **EARLY_GAME_PROTECTION.md**
   - Complete documentation rewrite
   - Added math bonus system details
   - Added all-helper protection info
   - New survival rate tables

---

## ✅ Testing Performed

- [x] First helper survives at 95-99% in first 15 seconds
- [x] Subsequent helpers get 50% protection
- [x] Math performance correctly adds 0-10% bonus
- [x] Messages show "evaded" not "starting protection"
- [x] Depth display shows 0.01 km precision
- [x] Shift+P triggers psionic wave in Phase 2
- [x] ESC exits fullscreen first on itch.io
- [x] Second ESC goes to title/high score entry
- [x] Fullscreen detection works across browsers

---

## 🎮 Gameplay Impact

### For Players
- **Fairer early game** - All helpers protected, not just first
- **Math matters more** - Performance directly affects survival
- **Better precision** - See exact progress down to 0.01 km
- **Cleaner controls** - No accidental print dialogs
- **Smoother itch.io** - ESC key works intuitively

### For Learning
- **Tangible reward for math skill** - Protection bonus visible in action
- **Encourages accuracy** - Every correct answer counts
- **Less frustration** - Team survives long enough to learn
- **More engagement** - Players see their performance matter

---

## 🚀 Upgrade Path

From version 3.75 → 3.76:
1. No save data changes
2. No breaking changes
3. All existing features preserved
4. Enhanced mechanics backward-compatible
5. Can upload directly to itch.io

---

## 📝 Known Limitations

- Math bonus only applies during first 15 seconds
  - *Intentional: Creates urgency in early game*
- Subsequent helpers get 50% protection
  - *Intentional: Balances fairness vs challenge*
- Depth precision cosmetic only (gameplay unchanged)
  - *Intentional: Visual improvement, not mechanical change*

---

## 🎯 Version Info

**Version:** 3.76
**Previous:** 3.75 early survival fix
**Date:** February 2026
**Focus:** Phase 1 usability and early game balance

---

## 🙏 Credits

Game Design & Programming: Douglas P. Stoothoff
Inspired by: Edgar Allan Poe's "The Cask of Amontillado"
Mathematical Concept: Taxicab Geometry / Manhattan Distance

© 2026 Douglas P. Stoothoff. All rights reserved.

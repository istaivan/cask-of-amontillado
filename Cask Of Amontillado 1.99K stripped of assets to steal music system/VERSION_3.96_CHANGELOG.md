# v3.96 - Critical Bug Fixes

## BUG FIXES

### 1. Music Display Missing During High Score Entry ✅
**Problem**: Music panel not visible when entering initials
**Fix**: InitialsEntryScreen.js show() now explicitly shows music-panel
**Result**: Now you can see what's playing while entering initials!

### 2. Music Changes Too Early in High Score Flow ✅  
**Problem**: Music switched to titlebgm.mp3 when viewing high scores, should stay as hiscorebgm.mp3 until pressing X
**Root Cause**: returnToTitle() was called immediately after initials entry, changing music
**Fix**: 
- Removed returnToTitle() call from initials completion callback (GameManager.js line ~290)
- Added returnToTitle() call to SplashScreenSystem.js nextScreen() when leaving high scores (line ~1206)
**Result**: High score music plays continuously through initials AND high score listing, only changes to title music when pressing X to leave

### 3. Balance Scales Show Floats Instead of Integers ✅
**Problem**: Force numbers displayed as "15.347892" instead of "15"
**Fix**: Phase2System.js line 1823 - Added Math.floor() to allyForces before passing to drawWineCask()
**Result**: Clean integer display on wine barrel plaques

### 4. Phase 1 UI Still Visible in Phase 2 ✅
**Problem**: Score, bonus, and depth indicators visible despite being irrelevant in Phase 2
**Fix**: Phase2System.js showPhase2UI() now explicitly hides score-display element
**Result**: Clean Phase 2 UI with only relevant information

## Technical Details

### GameManager.js Changes
**Lines ~278-309**: Removed returnToTitle() call after initials entry
- Defers cleanup until player presses X on high score screen
- Prevents premature music change

### SplashScreenSystem.js Changes
**Lines 1194-1217**: Enhanced nextScreen() function
- Calls returnToTitle() when leaving high scores for title
- Properly cleans up game state at correct time

### InitialsEntryScreen.js Changes
**Lines 284-315**: Enhanced show() function
- Explicitly shows music-panel with correct z-index
- Ensures music display visible during initials entry

### Phase2System.js Changes
**Line 1823**: Round allyForces to integer
```javascript
this.drawWineCask(ctx, centerX - 85, leftCaskY, 32, 38, '#00ff00', Math.floor(allyForces), 'FORTUNATO');
```

**Lines 1381-1407**: Enhanced showPhase2UI()
- Now explicitly hides score-display element
- Ensures Phase 1 UI completely hidden

## User Experience Flow (CORRECT)

### After ESC in Phase 2:
1. Game over → hiscorebgm.mp3 starts ✅
2. Initials entry screen → hiscorebgm.mp3 continues, music panel VISIBLE ✅  
3. Enter initials → transitions to high score listing
4. High score listing scrolls → hiscorebgm.mp3 STILL PLAYING ✅
5. Press X → switches to titlebgm.mp3 and shows title screen ✅

### Phase 2 Display:
- Wine scales show integer forces: "15" not "15.347" ✅
- Only Phase 2 UI visible (planet controls, psionic cooldown, etc.) ✅
- Phase 1 UI (score/bonus/depth) completely hidden ✅

All four critical bugs resolved!

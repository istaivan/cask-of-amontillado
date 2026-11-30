# Sound Effects System - Dual Approach

## Overview

The game uses a **two-tier sound effects system** to provide immediate audio feedback while keeping the option for richer sounds in the future.

## Current Active System: SimpleSFX.js

### What It Is
A lightweight system using **Web Audio API synthesis** to generate simple beeps, tones, and effects in real-time. **No MP3 files required.**

### Where It's Used
- **Splash screen navigation** (Space, X keys)
- **Initials entry** (letter changes, position moves, confirmation)
- **Gameplay events** (correct/wrong answers, helper recruitment, range expansion)
- **Victory fanfares** (Phase 2 completion)
- **Phase transitions** (cutscene to Phase 2)

### Advantages
✅ Zero file dependencies
✅ Instant response (no loading)
✅ Very small file size (~8KB)
✅ Retro game aesthetic (beeps and bloops)
✅ Works immediately out of the box
✅ Low CPU usage
✅ Shares AudioContext with music system

### Sound Types
All synthesized using oscillators:
- **Menu Navigation**: 800Hz sine wave (0.05s)
- **Menu Select**: 1000Hz sine wave (0.08s)
- **Initial Change**: 600Hz square wave (0.04s)
- **Initial Confirm**: 1200Hz sine wave (0.1s)
- **Helper Recruit**: Ascending 400Hz→600Hz (0.15s each)
- **Answer Correct**: Arpeggio C-E-G (523Hz, 659Hz, 784Hz)
- **Answer Wrong**: Descending 400Hz→300Hz sawtooth
- **Range Expand**: 200Hz→800Hz swoosh (0.3s)
- **Victory**: 4-note melody (C-E-G-C octave)
- **Phase Transition**: 800Hz→200Hz swoosh (0.5s)

## Future Rich System: SFXManager.js

### Status
**INACTIVE** - Preserved in codebase for future activation

### What It Is
A comprehensive file-based system designed to load and play **43 high-quality MP3 sound effects** with advanced features like:
- 3D spatial audio positioning
- Sound pooling for performance
- Independent volume control
- Playback rate adjustment
- Multiple variations per event

### File Structure (When Ready)
```
/sfx/
├── dig.mp3
├── dig_complete.mp3
├── helper_recruit.mp3
├── helper_death.mp3
├── question_appear.mp3
├── answer_correct.mp3
├── answer_wrong.mp3
... (43 files total)
```

See `sfx/README.md` for complete file list and specifications.

### How to Activate (When Ready)

#### Step 1: Add SFX Files
Place 43 MP3 files in `/sfx/` folder following the naming convention in `sfx/README.md`

#### Step 2: Enable SFXManager
In `SFXManager.js`, find the `loadSound()` method and remove the early return:

```javascript
async loadSound(soundName) {
  // Remove these lines:
  // console.log(`SFX: ${soundName} (disabled - no files yet)`);
  // return null;
  
  // Uncomment the original implementation below
  if (!this.audioContext || !this.isEnabled) return null;
  // ... rest of method
}
```

#### Step 3: Update main.js
```javascript
// Change import
import { SFXManager } from './SFXManager.js'; // Instead of SimpleSFX

// Change initialization
this.sfxManager = new SFXManager(); // Instead of SimpleSFX
```

#### Step 4: Update Method Calls (If Needed)
Both systems use the same method names, so most integration points should work without changes:
- `answerCorrect()`
- `answerWrong()`
- `helperRecruit()`
- `rangeExpand()`
- `victory()`
- etc.

However, SFXManager has additional methods with spatial audio:
```javascript
// SimpleSFX
window.sfxManager.helperRecruit();

// SFXManager (with position)
window.sfxManager.playHelperRecruit(position);
```

## Comparison

| Feature | SimpleSFX (Active) | SFXManager (Inactive) |
|---------|-------------------|----------------------|
| Files Required | 0 | 43 MP3s |
| File Size | ~8KB | ~5-10MB total |
| Setup Time | Instant | Requires preparation |
| Sound Quality | Simple beeps | Rich, detailed |
| CPU Usage | Very low | Low-moderate |
| Spatial Audio | No | Yes (3D positioning) |
| Customization | Limited | Full control |
| Aesthetic | Retro gaming | Professional |

## Integration Points

### Current SimpleSFX Calls

**SplashScreenSystem.js**
- Line ~966: `window.sfxManager?.menuSelect()`
- Line ~971: `window.sfxManager?.menuNavigate()`

**InitialsEntryScreen.js**
- Line ~203: `window.sfxManager?.initialChange()`
- Line ~213: `window.sfxManager?.menuNavigate()`
- Line ~272: `window.sfxManager?.initialConfirm()`

**GameManager.js**
- Line ~313: `window.sfxManager?.answerCorrect()`
- Line ~390: `window.sfxManager?.answerWrong()`
- Line ~711: `window.sfxManager?.phaseTransition()`

**RecruitmentSystem.js**
- Line ~342: `window.sfxManager?.helperRecruit()`
- Line ~390: `window.sfxManager?.rangeExpand()`

**Phase2System.js**
- Line ~2988: `window.sfxManager?.victory()`

All these calls are compatible with both systems!

## Recommendations

### Keep SimpleSFX If:
- You want a lightweight, retro aesthetic
- You prefer immediate implementation (zero setup)
- File size is a concern
- You like the classic arcade game vibe

### Switch to SFXManager When:
- You have professional sound effects ready
- You want more immersive, detailed audio
- Spatial audio would enhance gameplay
- You want multiple variations per event
- You're aiming for a modern game feel

## Migration Path

The beauty of this dual approach is that you can:

1. **Ship now** with SimpleSFX (instant, no preparation needed)
2. **Gather or create** your 43 sound effects over time
3. **Switch seamlessly** by just changing 3 lines in main.js
4. **Keep both** and let users choose in settings

No code rewrite needed - both systems use the same API!

## File Locations

```
/SimpleSFX.js          ✅ Active - Synthesized sounds
/SFXManager.js         ⏸️  Inactive - File-based sounds (preserved)
/sfx/                  📁 Empty - Ready for 43 MP3 files
/sfx/README.md         📄 File specifications guide
```

## Testing Both Systems

To test SFXManager without full integration:

```javascript
// In browser console
const testSFX = new SFXManager();
await testSFX.play('answerCorrect');
```

If files aren't found, you'll see warnings but no errors.

## Best of Both Worlds

Consider offering BOTH in user settings:

```javascript
// In game settings
if (userPreference === 'retro') {
  this.sfxManager = new SimpleSFX();
} else {
  this.sfxManager = new SFXManager();
}
```

Both systems implement the same interface, so the rest of the game doesn't need to know which is active!

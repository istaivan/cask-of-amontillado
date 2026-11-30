# v4.05 - The Turn Of The Screw Cutscene Music

## NEW FEATURE: Dramatic Cutscene Music 🎵

### Implementation

**New Track Added**:
- **Title**: The Turn Of The Screw
- **File**: `music/turnscrewbgm.mp3`
- **Artist**: Douglas P. Stoothoff
- **Album**: Milostivъ / Milostivŭ
- **Release**: 532
- **SoundCloud**: https://soundcloud.com/doug-stoothoff/the-turn-of-the-screw

### Behavior

**When**: Plays automatically when first digger reaches 65.00km depth or greater

**During**: 
- Plays continuously through Phase 1 victory
- Continues during Phase 1 → Phase 2 cutscene
- **M key disabled** during playback (no skipping allowed)
- If track finishes during cutscene, loops once then fades

**Transition**: 
- Cutscene **waits** for music to finish before starting Phase 2
- Screen holds on final cutscene frame until track ends
- M key re-enabled after music completes
- Phase 2 begins with random Phase 2 track

### Technical Details

**MusicManager.js**:
- Line ~162: Added `cutscene` category with Turn of the Screw track
- Line ~27: Added `disableSkip` flag to constructor
- Line ~503: M key checks `disableSkip` before shuffling

**GameManager.js**:
- Line ~914: `winGame()` calls `musicManager.setPhase('cutscene')`
- Line ~915: Sets `disableSkip = true`

**Phase1ToPhase2Cutscene.js**:
- Line ~475: `complete()` waits for music using `waitForMusic()`
- Checks `audio.paused` and `audio.ended` every frame
- Re-enables M key when music finishes
- Calls `onComplete()` only after music ends

### User Experience

**Before**:
- Cutscene plays with whatever Phase 1 music was active
- Player could press M to skip music
- Phase 2 started immediately after cutscene

**After**:
- Automatic dramatic music starts at 65km
- Music cannot be skipped (M key disabled)
- Cutscene waits for music to finish naturally
- Creates cinematic pause before Phase 2 intensity
- Proper buildup and tension

### Music Display

The Turn Of The Screw displays with:
- Track name in music panel
- Artist: Douglas P. Stoothoff
- Album: Milostivъ / Milostivŭ
- Release: 532
- SoundCloud button (only enabled button)

**Perfect for the transition from underground survival to planetary conquest!**

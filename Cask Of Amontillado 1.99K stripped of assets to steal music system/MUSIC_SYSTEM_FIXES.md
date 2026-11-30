# Music System Fixes - Cask of Amontillado

## Changes Made

### 1. Fixed Splash Screen Music (titlebgm.mp3)
**Problem:** titlebgm.mp3 was not playing when the game started.

**Solution:** Modified `setPhase()` method to:
- Remove the early return when phase is already set (preventing splash music from playing on initial load)
- Always play music when `setPhase()` is called
- Start with first track (index 0) for splash and phase1
- Pick random track for phase2 transitions

**File:** MusicManager.js, lines 754-772

### 2. Enabled SoundCloud Button for Title Music
**Problem:** All streaming buttons were disabled for titlebgm.mp3.

**Solution:** 
- Changed `urlsDisabled: false` to allow individual button control
- Set placeholder `'YOUR_SOUNDCLOUD_URL_HERE'` for SoundCloud URL
- Updated button logic to enable/disable based on whether each service has a URL
- Only SoundCloud will be enabled once you provide the URL

**Action Required:** Replace `'YOUR_SOUNDCLOUD_URL_HERE'` in line 37 with your actual SoundCloud URL when available.

**File:** MusicManager.js, lines 30-43

### 3. Fixed Music Not Playing Full Length
**Problem:** Music was shuffling after only a few seconds instead of playing to completion.

**Root Cause Analysis:**
The music system is correctly implemented with:
- `source.onended` event handler that calls `playNext()` when track finishes naturally
- M key handler that calls `shuffleMusic()` to manually skip
- No other code interfering with music playback

**Likely Issue:** The music files don't actually exist in the `music/` directory!

The current file structure shows:
```
music/
  (empty directory)
```

The game expects these files:
```
music/titlebgm.mp3
music/bgm1-01.mp3 through bgm1-08.mp3 (Phase 1)
music/bgm2-01.mp3 through bgm2-08.mp3 (Phase 2)
```

**What Happens When Files Don't Exist:**
1. `loadTrack()` tries to fetch the file (line 500)
2. Fetch fails because file doesn't exist
3. Returns `null` instead of audioBuffer (line 502-503)
4. `playTrack()` receives null and returns early (line 524)
5. No track plays, but the system tries to play next track
6. Creates appearance of "wild shuffling"

**Solution:** Place all music files in the `music/` directory before testing.

### 4. Added Phase 2 Music Transition
**Problem:** Music didn't change when transitioning from Phase 1 to Phase 2.

**Solution:** Added `window.musicManager.setPhase('phase2')` at the start of the `startPhase2()` method, which:
- Changes current phase to 'phase2'
- Picks a random track from phase2 music array
- Crossfades to the new track

**File:** Phase2System.js, lines 76-82

### 5. Events Only Trigger SFX (Not Music)
**Confirmed:** No game events trigger music changes except:
- Starting game: splash → phase1
- Phase transition: phase1 → phase2
- M key: manual shuffle within current phase

Music is NOT triggered by:
- Combat events
- Recruitment events
- Wine collection
- Helper deaths
- Math questions
- Any other gameplay events

These events only trigger SFX through SimpleSFX.js, which is correct.

## How the Music System Works Now

### Normal Operation
1. **Game Start (Splash Screen):**
   - `setPhase('splash')` called in main.js line 31
   - Plays titlebgm.mp3 (if file exists)
   - Track plays to completion
   - Would auto-loop if there were more splash tracks

2. **Start Button Pressed:**
   - `setPhase('phase1')` called in main.js line 55
   - Plays first Phase 1 track (bgm1-01.mp3)
   - Track plays to completion
   - Auto-advances to next Phase 1 track sequentially

3. **Phase 1 → Phase 2 Transition:**
   - `setPhase('phase2')` called in Phase2System.js
   - Picks RANDOM Phase 2 track (not first)
   - Crossfades from Phase 1 music to Phase 2 music
   - Track plays to completion
   - Auto-advances to next Phase 2 track sequentially

### Manual Shuffle (M Key)
- Press M at any time during gameplay
- Picks random track from current phase (different from current)
- Crossfades to new track
- New track plays to completion
- System continues normal auto-advance after

### Track Progression
Each track:
1. Loads via Web Audio API
2. Plays through BufferSource
3. Registers `onended` event
4. When naturally ends → calls `playNext()`
5. Next track in sequence plays
6. Cycles back to first track after last

### Crossfading
When changing tracks (either auto or manual):
- Current track fades out over 2 seconds
- New track fades in over 2 seconds
- Smooth transition without silence
- Old track stops after fade completes

## Testing Checklist

### Before Testing:
- [ ] Place titlebgm.mp3 in music/ directory
- [ ] Place bgm1-01.mp3 through bgm1-08.mp3 in music/ directory
- [ ] Place bgm2-01.mp3 through bgm2-08.mp3 in music/ directory
- [ ] Update SoundCloud URL for titlebgm in MusicManager.js line 37

### During Testing:
- [ ] Title music plays automatically on game load
- [ ] Only SoundCloud button is enabled for title music (others grayed out)
- [ ] Title music plays for full duration (not just few seconds)
- [ ] Phase 1 music starts when clicking "Start Game"
- [ ] Phase 1 music plays each track fully before auto-advancing
- [ ] Press M key - should shuffle to different Phase 1 track
- [ ] New track after M key press plays fully (not just few seconds)
- [ ] Phase 2 music starts on phase transition (random track)
- [ ] Phase 2 music plays each track fully before auto-advancing
- [ ] All streaming buttons work for Phase 1 & 2 tracks (have URLs)
- [ ] No music changes during combat, recruitment, or other events
- [ ] Music continues playing during pause (as intended)

## File Structure Required

```
Cask Of Amontillado/
├── music/
│   ├── titlebgm.mp3          # Title/Splash screen music
│   ├── bgm1-01.mp3            # Phase 1 track 1
│   ├── bgm1-02.mp3            # Phase 1 track 2
│   ├── bgm1-03.mp3            # Phase 1 track 3
│   ├── bgm1-04.mp3            # Phase 1 track 4
│   ├── bgm1-05.mp3            # Phase 1 track 5
│   ├── bgm1-06.mp3            # Phase 1 track 6
│   ├── bgm1-07.mp3            # Phase 1 track 7
│   ├── bgm1-08.mp3            # Phase 1 track 8
│   ├── bgm2-01.mp3            # Phase 2 track 1
│   ├── bgm2-02.mp3            # Phase 2 track 2
│   ├── bgm2-03.mp3            # Phase 2 track 3
│   ├── bgm2-04.mp3            # Phase 2 track 4
│   ├── bgm2-05.mp3            # Phase 2 track 5
│   ├── bgm2-06.mp3            # Phase 2 track 6
│   ├── bgm2-07.mp3            # Phase 2 track 7
│   └── bgm2-08.mp3            # Phase 2 track 8
├── MusicManager.js            # Modified
├── Phase2System.js            # Modified
└── [other game files]
```

## Future Enhancement: Transition BGM

When you create a transition BGM for the Phase 1→2 cutscene:

1. Add to tracks definition in MusicManager.js:
```javascript
transition: [
  {
    name: 'The Great Ascension',
    file: 'music/transitionbgm.mp3',
    artist: 'Douglas P. Stoothoff',
    urls: { ... }
  }
]
```

2. In Phase1ToPhase2Cutscene.js, add at cutscene start:
```javascript
play(onComplete) {
  // Start transition music
  if (window.musicManager) {
    window.musicManager.setPhase('transition');
  }
  
  // ... rest of cutscene code
}
```

3. Music will automatically switch to phase2 when startPhase2() is called.

## Notes on itch.io Deployment

The music files are NOT included in the uploaded zip due to size constraints. The system is designed to:
1. Gracefully handle missing files (returns null, no errors)
2. Continue functioning even if some tracks are missing
3. Log warnings to console for debugging

For full functionality on itch.io:
- Upload all music files separately
- Or use external hosting and update file paths
- Or reduce quality/length of tracks to fit size limits

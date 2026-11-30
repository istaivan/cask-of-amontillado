# MUSIC SYSTEM TROUBLESHOOTING & TESTING GUIDE

## Critical Fixes Applied

### 1. **Fixed Premature Track Ending Bug**
**Problem:** Tracks were restarting after a few seconds instead of playing full length.

**Root Cause:** The `onended` event handler was being set AFTER checking for crossfade, but crossfade creates a new source without its own `onended` handler. When the old source was stopped during crossfade, it would trigger `onended` and call `playNext()`, causing rapid cycling.

**Fix Applied:**
- Move `onended` handler setup to BEFORE crossfade check
- Check if `this.currentTrack === source` before calling playNext
- Prevent playNext from running during crossfade

**File:** MusicManager.js, lines 516-573

### 2. **Fixed Crossfade Race Condition**
**Problem:** Multiple tracks could start playing simultaneously.

**Root Cause:** The current track reference was being updated AFTER starting the new track, causing timing issues.

**Fix Applied:**
- Store old track reference before updating
- Update `this.currentTrack` BEFORE starting new source
- Add proper cleanup with try-catch for already-ended tracks
- Add 100ms buffer to crossfade timeout

**File:** MusicManager.js, lines 575-616

### 3. **Fixed setPhase Being Called Repeatedly**
**Problem:** Splash screen music would restart if setPhase('splash') was called multiple times.

**Root Cause:** setPhase always played a track, even when already in that phase.

**Fix Applied:**
- Track if this is initial load (currentTrackIndex === -1)
- Only play music on actual phase changes or initial load
- Return early if already in requested phase

**File:** MusicManager.js, lines 799-830

### 4. **Added Guards to Prevent Concurrent Operations**
**Problem:** Multiple playTrack calls could overlap.

**Fix Applied:**
- Add `isCrossfading` checks to playNext and shuffleMusic
- Return early if already crossfading
- Prevent rapid M key presses from stacking

**Files:** MusicManager.js, playNext() and shuffleMusic() methods

### 5. **Enhanced Logging for Debugging**
**Added console.log statements:**
- Track loading with duration
- Phase changes with context (initial/transition)
- playNext and shuffleMusic with track indices
- Crossfade start/complete
- Track natural ending

**Purpose:** Help diagnose issues in browser console

## Testing Instructions

### IMPORTANT: Music Files Must Exist!

The game expects these files in the `music/` directory:

```
music/
├── titlebgm.mp3           (Splash screen)
├── bgm1-01.mp3 through    (Phase 1, 8 tracks)
│   bgm1-08.mp3
└── bgm2-01.mp3 through    (Phase 2, 8 tracks)
    bgm2-08.mp3
```

**If files are missing:** The system will log warnings but won't crash. However, you'll see rapid "playNext" calls as it tries each track and moves to the next when loading fails.

### Quick Test with Sample Audio

If you don't have music files yet, create test files:

1. **Option A - Silent Test Files:**
```bash
# Create empty mp3 files for testing structure
touch music/titlebgm.mp3
for i in {01..08}; do touch music/bgm1-$i.mp3; done
for i in {01..08}; do touch music/bgm2-$i.mp3; done
```

2. **Option B - Use Public Domain Audio:**
Find short public domain tracks and rename them to match expected filenames.

3. **Option C - Generate Test Tones:**
Use a tool like Audacity to generate 30-second tones and export as mp3.

### Browser Console Testing

Open the game in a browser with Developer Tools (F12) and watch the console:

#### **Test 1: Splash Screen Music**
1. Load game
2. Console should show:
   ```
   setPhase called: splash -> splash
   setPhase: INITIAL LOAD to splash
   Loading track: music/titlebgm.mp3
   Track loaded successfully: music/titlebgm.mp3 (XXX.XXs)
   ```
3. Track should play for full duration
4. Console should NOT show rapid "playNext" calls
5. After track ends naturally:
   ```
   Track ended naturally, playing next...
   playNext: 0 -> 0 (Fortunato's Hope)
   ```
6. Track should loop (play again from beginning)

#### **Test 2: Phase 1 Music**
1. Click "Start Game"
2. Console should show:
   ```
   setPhase called: splash -> phase1
   setPhase: PHASE CHANGE to phase1
   Starting crossfade...
   Loading track: music/bgm1-01.mp3
   ```
3. First Phase 1 track should play fully
4. When it ends, should auto-advance:
   ```
   Track ended naturally, playing next...
   playNext: 0 -> 1 (Wandering The Aubergine Threads Of Madness)
   ```

#### **Test 3: M Key Shuffle**
1. During Phase 1, press M key
2. Console should show:
   ```
   shuffleMusic: X -> Y (Track Name)
   Starting crossfade...
   ```
3. New track should play fully
4. Should NOT see rapid shuffle calls

#### **Test 4: Phase 2 Transition**
1. Play until Phase 1 completes
2. Console should show:
   ```
   setPhase called: phase1 -> phase2
   setPhase: PHASE CHANGE to phase2
   Phase 2 transition, random track X
   ```
3. Random Phase 2 track should start
4. Should play to completion

### Common Issues & Solutions

#### Issue: "Track not found: music/xxx.mp3 (404)"
**Cause:** Music file doesn't exist
**Solution:** Add the music files to the music/ directory
**Impact:** Track will skip to next, causing apparent "wild shuffling"

#### Issue: Rapid "playNext" calls every few seconds
**Cause:** Music files missing or corrupt
**Solution:** 
1. Check all 17 music files exist (1 title + 8 phase1 + 8 phase2)
2. Verify files are valid mp3 format
3. Check file sizes aren't 0 bytes

#### Issue: "Track loaded successfully" but no audio
**Cause:** Browser autoplay policy or audio context issues
**Solution:**
1. Check browser console for autoplay warnings
2. Ensure user interacted with page (click) before audio starts
3. Try different browser (Chrome, Firefox, Safari)

#### Issue: Music stutters or crossfade doesn't work
**Cause:** Browser performance or audio decoding issues
**Solution:**
1. Close other tabs/applications
2. Try lower quality mp3 files (smaller bitrate)
3. Check if browser supports mp3 (all modern browsers do)

#### Issue: M key doesn't shuffle
**Cause:** Keyboard event not reaching MusicManager
**Solution:**
1. Click on game canvas to ensure it has focus
2. Check browser console for errors
3. Verify no other M key handlers are interfering

#### Issue: Phase 2 music doesn't change
**Cause:** setPhase not being called
**Solution:**
1. Check console for "setPhase called: phase1 -> phase2"
2. Verify Phase2System.js startPhase2 is being executed
3. Check window.musicManager exists

### Expected Behavior Summary

| Event | Expected Result | Console Output |
|-------|----------------|----------------|
| Game loads | Title track plays once, then loops | "INITIAL LOAD to splash" |
| Click Start | Crossfade to Phase 1 track 0 | "PHASE CHANGE to phase1" |
| Track ends | Auto-advance to next track | "Track ended naturally, playing next..." |
| Press M | Crossfade to random track | "shuffleMusic: X -> Y" |
| Phase 2 starts | Crossfade to random Phase 2 track | "PHASE CHANGE to phase2" |
| Last track ends | Wrap to first track | "playNext: 7 -> 0" |

### Performance Expectations

- **Crossfade duration:** 2 seconds
- **Track loading time:** 0.5-2 seconds depending on file size
- **Memory usage:** Reasonable (one track buffered at a time)
- **CPU usage:** Minimal (Web Audio API is hardware-accelerated)

## SoundCloud URL Setup

When your SoundCloud URL is ready:

1. Open `MusicManager.js`
2. Find line 37 (in the splash track definition)
3. Replace:
   ```javascript
   soundcloud: 'YOUR_SOUNDCLOUD_URL_HERE',
   ```
   With:
   ```javascript
   soundcloud: 'https://soundcloud.com/your-actual-url',
   ```
4. Save and reload game
5. SoundCloud button should now be enabled (opacity 0.8, clickable)

## Deployment Checklist

Before uploading to itch.io:

- [ ] All 17 music files present in music/ directory
- [ ] Files are valid mp3 format (test in media player)
- [ ] File sizes reasonable (consider itch.io upload limits)
- [ ] SoundCloud URL updated (if available)
- [ ] Tested in Chrome, Firefox, and Safari
- [ ] Verified tracks play to completion (not shuffling wildly)
- [ ] Verified M key shuffles correctly
- [ ] Verified phase transitions change music
- [ ] No console errors related to music system

## Architecture Notes

### How Track Progression Works

1. **Initial Load:**
   - setPhase('splash') called
   - currentTrackIndex set to 0
   - Track 0 loads and plays
   - onended handler registered

2. **Natural Track End:**
   - Track finishes playing
   - onended fires
   - Checks: is this still current track? Not crossfading?
   - If yes, calls playNext()

3. **playNext():**
   - Increments currentTrackIndex (wraps to 0 after last)
   - Calls playTrack with fadeIn=true
   - Crossfades to new track

4. **Crossfade Process:**
   - Sets isCrossfading = true
   - Stores old track reference
   - Updates currentTrack BEFORE starting new
   - Starts new track
   - Fades out old, fades in new (2 seconds)
   - Stops old track after fade completes
   - Sets isCrossfading = false

5. **New Track Plays:**
   - onended handler ready for when it finishes
   - Cycle repeats

### Why BufferSourceNode Architecture

Web Audio API uses one-shot BufferSourceNodes:
- Can't rewind or loop a started source
- Must create new source for each playback
- onended fires when source naturally completes OR is stopped
- Must track which source is "current" to avoid conflicts

This is why we:
- Check `this.currentTrack === source` in onended
- Update references before starting new source
- Guard against concurrent operations

### Thread Safety (JavaScript)

JavaScript is single-threaded, but:
- Audio playback is asynchronous
- Multiple async operations can interleave
- Must guard with flags (isCrossfading)
- Must check state before acting (playNext checks if crossfading)

This is why we add guards to prevent:
- playNext being called during crossfade
- Multiple crossfades starting simultaneously
- setPhase restarting current phase's music

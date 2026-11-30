# Music and Sound Effects System Documentation

## Overview

The Cask of Amontillado game now features a comprehensive audio system with background music and sound effects created by Douglas P. Stoothoff.

## Components

### 1. MusicManager.js
Handles all background music playback with the following features:

- **Phase-based Music**: Different music tracks for different game phases
  - Splash Screen: 1 track
  - Phase 1 (Underground): 8 tracks
  - Phase 2 (Surface War): 8 tracks
  - High Score: 1 track

- **Streaming Service Integration**: Buttons for:
  - Spotify
  - SoundCloud
  - Tidal
  - Amazon Music
  - Apple Music

- **Controls**:
  - Press **M** key to shuffle to a random track
  - Volume slider in the UI (0-100%)
  - Automatic crossfade between tracks (2-second fade)
  - Auto-play next track when current track ends

- **Now Playing Display**: Shows current track name and artist

### 2. SFXManager.js
Manages all sound effects with features:

- **Sound Categories**:
  - Underground Digging
  - Helper Recruitment & Death
  - Math Questions (correct/wrong answers)
  - Hazards (animals, obstacles, floods)
  - Psychic Creatures
  - Surface War (enemies, tanks, terminators)
  - Buff System activations
  - Phase 2 Events
  - UI Feedback
  - Victory/Game Over

- **Advanced Features**:
  - Sound pooling for performance
  - Spatial audio positioning for 3D sounds
  - Independent volume control
  - Playback rate adjustment

## Music Track List

### Splash Screen
1. **Crimson Descent** - Title screen ambiance

### Phase 1 - Underground (8 tracks)
1. **Buried Memories** - Haunting underground atmosphere
2. **Psychic Echoes** - Mysterious psychic sounds
3. **Underground Pulse** - Rhythmic excavation theme
4. **Tunnel Vision** - Focused digging intensity
5. **Catacombs of Revenge** - Dark, vengeful mood
6. **Depths of Madness** - Psychological horror theme
7. **Stone Whispers** - Ambient underground voices
8. **Fortunato's Lament** - Tragic, melancholic piece

### Phase 2 - Surface War (8 tracks)
1. **Surface Liberation** - Freedom and emergence
2. **Montressor Falls** - Victorious revenge theme
3. **Continental Conquest** - Grand strategy music
4. **War Machine** - Industrial combat intensity
5. **Tactical Dominance** - Strategic warfare theme
6. **Victory March** - Triumphant progression
7. **Final Retribution** - Climactic revenge fulfillment
8. **Amontillado Ascension** - Epic conclusion theme

### High Score
1. **Hall of Fame** - Celebratory score theme

## File Structure

```
/music/
  titlebgm.mp3
  
  bgm1-01.mp3
  bgm1-02.mp3
  bgm1-03.mp3
  bgm1-04.mp3
  bgm1-05.mp3
  bgm1-06.mp3
  bgm1-07.mp3
  bgm1-08.mp3
  
  bgm2-01.mp3
  bgm2-02.mp3
  bgm2-03.mp3
  bgm2-04.mp3
  bgm2-05.mp3
  bgm2-06.mp3
  bgm2-07.mp3
  bgm2-08.mp3
  
  hiscorebgm.mp3

/sfx/
  dig.mp3
  dig_complete.mp3
  helper_recruit.mp3
  helper_death.mp3
  question_appear.mp3
  answer_correct.mp3
  answer_wrong.mp3
  range_expand.mp3
  
  animal_attack.mp3
  obstacle_hit.mp3
  obstacle_clear.mp3
  flood_warning.mp3
  flood_drain.mp3
  
  psychic_appear.mp3
  psychic_buff.mp3
  
  enemy_spawn.mp3
  enemy_shoot.mp3
  tank_fire.mp3
  terminator_shoot.mp3
  explosion.mp3
  
  buff_activate.mp3
  shield_up.mp3
  armor_on.mp3
  homing_lock.mp3
  wide_shot.mp3
  
  unit_deploy.mp3
  territory_capture.mp3
  continent_capture.mp3
  wine_feed.mp3
  wine_deplete.mp3
  
  menu_select.mp3
  menu_navigate.mp3
  notification.mp3
  victory.mp3
  game_over.mp3
  
  initial_entry.mp3
  high_score_new.mp3
```

## Integration Instructions

### 1. Add to main.js

```javascript
import { MusicManager } from './MusicManager.js';
import { SFXManager } from './SFXManager.js';

// In Game constructor:
constructor() {
  // ... existing code ...
  
  // Initialize audio systems
  this.musicManager = new MusicManager();
  this.sfxManager = new SFXManager();
  
  // Make them globally accessible
  window.musicManager = this.musicManager;
  window.sfxManager = this.sfxManager;
  
  // Start splash screen music
  this.musicManager.setPhase('splash');
}
```

### 2. Update SplashScreenSystem.js

Add music phase changes:
```javascript
// When starting game
this.musicManager.setPhase('phase1');

// When showing high scores
this.musicManager.setPhase('highscore');

// When returning to title
this.musicManager.setPhase('splash');
```

### 3. Update GameManager.js

Add SFX calls for events:
```javascript
// When helper recruited
window.sfxManager?.playHelperRecruit();

// When answering question correctly
window.sfxManager?.playAnswerCorrect();

// When helper dies
window.sfxManager?.playHelperDeath(helper.position);

// When expanding range
window.sfxManager?.playRangeExpand();
```

### 4. Update Phase2System.js

Change music when entering Phase 2:
```javascript
// In Phase 2 start
window.musicManager?.setPhase('phase2');

// Play SFX for captures
window.sfxManager?.playTerritoryCapture();
window.sfxManager?.playContinentCapture();
```

## Streaming Service URL Configuration

In MusicManager.js, update the URLs for each track with your actual streaming service links:

```javascript
urls: {
  spotify: 'https://open.spotify.com/track/YOUR_ACTUAL_TRACK_ID',
  soundcloud: 'https://soundcloud.com/douglasstoothoff/your-track-name',
  tidal: 'https://tidal.com/browse/track/YOUR_ACTUAL_TRACK_ID',
  amazon: 'https://music.amazon.com/tracks/YOUR_ACTUAL_TRACK_ID',
  apple: 'https://music.apple.com/us/album/YOUR_ACTUAL_TRACK_ID'
}
```

## Features to Implement Next

1. **Auto-scroll Text**: Fix splash screens to have slowly scrolling text
2. **Music Continuity**: Maintain music when transitioning from initials entry to high score list
3. **Volume Persistence**: Save volume settings to localStorage
4. **Music Playlist UI**: Show full playlist with skip buttons
5. **Sound Effect Volume**: Separate volume control for SFX
6. **Music Visualizer**: Add audio visualizer to the music panel

## Notes

- All music files should be in MP3 format for broad compatibility
- Keep file sizes reasonable (128-192 kbps is fine for game audio)
- Test audio on different browsers (Chrome, Firefox, Safari)
- Browser autoplay policies may require user interaction before audio plays
- Consider providing a "mute" button for accessibility

## Testing Checklist

- [ ] Music plays on splash screen
- [ ] Music changes to Phase 1 when game starts
- [ ] "M" key shuffles music
- [ ] Streaming service buttons open correct URLs
- [ ] Volume slider works
- [ ] Music crossfades smoothly between tracks
- [ ] SFX plays for dig events
- [ ] SFX plays for correct/wrong answers
- [ ] SFX plays for helper recruitment
- [ ] Music changes to Phase 2
- [ ] High score music plays correctly
- [ ] Music returns to splash when returning to title

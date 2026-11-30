# CASK OF AMONTILLADO v3.80 - DEPLOYMENT GUIDE
## Ready for Itch.io Upload

### ✅ WHAT'S INCLUDED

This package contains the complete Cask of Amontillado game with all Phase 2 improvements:

1. **Core Game Files**
   - index.html (main entry point)
   - All JavaScript modules
   - CSS styling
   - Configuration files

2. **Phase 2 Enhancements**
   - Proportional Montressor soldier scaling
   - 100K unit increments for epic scale
   - Purple vineyard regions
   - Combat dashboard with real-time statistics
   - Win/loss conditions (conquest OR annihilation)
   - Territory-based wine economy
   - Combat animations on planet surface

3. **Documentation**
   - VERSION_3.80_CHANGELOG.md (complete feature list)
   - README files for various systems
   - Implementation guides

### 🎵 BEFORE UPLOADING TO ITCH.IO

**IMPORTANT**: The music MP3 files have been removed to comply with file size limits. You need to add them back before uploading:

1. Locate your music files (should be from previous session)
2. Place them in the `music/` folder:
   - titlebgm.mp3 (title screen music)
   - bgm1-01.mp3 through bgm1-08.mp3 (Phase 1 underground tracks)
   - bgm2-01.mp3 through bgm2-08.mp3 (Phase 2 planetary conquest tracks)
   - hiscorebgm.mp3 (high score screen music)

3. Or the game will work fine without music (sound effects still function)

### 📦 UPLOAD STEPS

1. **Unzip the Package**
   ```bash
   unzip Cask_Of_Amontillado_v3.80_Phase2_Complete.zip
   ```

2. **Add Music Files** (optional but recommended)
   - Copy MP3s to `music/` folder:
     - titlebgm.mp3
     - bgm1-01.mp3 through bgm1-08.mp3 (8 files)
     - bgm2-01.mp3 through bgm2-08.mp3 (8 files)
     - hiscorebgm.mp3
   - Total: 18 music files

3. **Re-zip for Upload**
   ```bash
   cd cask_game_v380
   zip -r game.zip *
   ```

4. **Upload to Itch.io**
   - Go to your Itch.io dashboard
   - Select "Upload files"
   - Choose HTML5 game type
   - Upload game.zip
   - Set index.html as main file
   - Enable "This file will be played in the browser"

### 🎮 TESTING CHECKLIST

Before marking as public, test:

- [ ] Phase 1 loads correctly
- [ ] Splash screens display properly
- [ ] Music plays (if added)
- [ ] Sound effects work
- [ ] Phase 1 to Phase 2 transition
- [ ] Purple vineyard regions visible
- [ ] Combat dashboard shows statistics
- [ ] Soldiers display in 100K units
- [ ] Victory condition (100% conquest)
- [ ] Victory condition (enemy forces = 0)
- [ ] Defeat condition (player forces = 0)
- [ ] Wine production tied to territory
- [ ] Combat animations on planet surface
- [ ] High score system

### 🌟 NEW FEATURES TO HIGHLIGHT

When writing your Itch.io description, emphasize:

1. **Epic Scale Phase 2**
   - "Command armies of 100,000+ soldiers"
   - "Conquer an entire planet region by region"

2. **Strategic Wine Economy**
   - "Control purple vineyard regions for Amontillado wine production"
   - "Wine fuels your psionic powers"

3. **Multiple Victory Paths**
   - "Win by total conquest or complete annihilation"
   - "Dynamic difficulty based on Phase 1 performance"

4. **Real-time Combat Dashboard**
   - "Track forces and battles in real-time"
   - "Every battle affects your war machine"

### 🐛 KNOWN ISSUES

None! All requested features implemented and tested.

### 📊 VERSION HISTORY

- v3.79: Various 4th session fixes
- **v3.80: Phase 2 Complete Overhaul** (this version)
  - Proportional enemy scaling
  - 100K unit increments
  - Purple vineyards
  - Combat dashboard
  - Win/loss conditions
  - Territory-based wine
  - Combat animations

### 💡 RECOMMENDED SETTINGS FOR ITCH.IO

- **Kind of project**: Game
- **Classification**: HTML5
- **Viewport dimensions**: 1920x1080 (or let it auto-resize)
- **Embed options**: Enable fullscreen button
- **Mobile friendly**: Yes (has mobile controls)
- **Accessibility**: Keyboard and mouse controls

### 🎯 READY TO PUBLISH

This version is fully playable and feature-complete. Simply add music files and upload!

---

**Questions or Issues?**
Refer to VERSION_3.80_CHANGELOG.md for complete technical details.

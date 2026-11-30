# The Cask of Amontillado - Project Statistics

## 📊 Total Lines of Code: **17,185 lines**

---

## 📁 File Breakdown (Sorted by Size)

### Core Game Systems (Largest Files)
1. **Phase2System.js** - 5,572 lines
   - Planetary conquest gameplay
   - Army management
   - Tactical combat
   - Continent generation
   - Mobile armies, garrisons, attacks

2. **SplashScreenSystem.js** - 1,275 lines
   - Title screen
   - 5 educational screens (math, Phase 2 intro, combat, strategy)
   - Auto-scrolling system
   - 33% scaled content

3. **GameManager.js** - 1,052 lines
   - Main game loop
   - Helper management
   - Score system
   - UI coordination

4. **HazardSystem.js** - 963 lines
   - 20 creature varieties
   - Combat system
   - Hazards (floods, rocks)
   - Psychic creatures

5. **MusicManager.js** - 959 lines
   - 12 Phase 2 tracks
   - 5 Phase 1 tracks
   - Music UI
   - Track cycling

6. **SurfaceWar.js** - 913 lines
   - Tanks with Mark I-XX
   - Terminators with Mark I-XX
   - Surface combat
   - Enemy AI

---

### Major Feature Systems (500-600 lines)
7. **RecruitmentSystem.js** - 562 lines
   - Helper recruitment
   - Specialty selection
   - Tutorial system

8. **Phase1ToPhase2Cutscene.js** - 499 lines
   - Transition sequence
   - Visual effects
   - Turnscrew music integration

---

### Support Systems (300-450 lines)
9. **BuffSystem.js** - 410 lines
   - Math question buffs
   - Streak bonuses
   - Power-ups

10. **rosie/controls/rosieControls.js** - 410 lines
    - Desktop keyboard controls

11. **SFXManager.js** - 364 lines
    - Procedural sound effects
    - Combat sounds

12. **InitialsEntryScreen.js** - 363 lines
    - High score name entry
    - 3-letter initials system

13. **main.js** - 361 lines
    - Game initialization
    - Scene setup
    - Main loop

14. **ArmyGeneralSystem.js** - 335 lines
    - Helper → General conversion
    - Mobile army creation
    - Army management

15. **Helper.js** - 334 lines
    - Digging mechanics
    - Combat stats
    - 3D models
    - Talent ranks

16. **questions.js** - 317 lines
    - Math questions
    - Answer validation
    - Question pool

17. **CreatureVarietySystem.js** - 316 lines ⭐ NEW (v16)
    - 20 creature types
    - Rank prefixes
    - Stat scaling

18. **TacticalCombatSystem.js** - 306 lines
    - Phase 2 battles
    - Formation system
    - Combat resolution

---

### UI & Visual Systems (200-300 lines)
19. **rosie/controls/rosieMobileControls.js** - 270 lines
    - Mobile/touch controls

20. **DiagramGenerator.js** - 263 lines
    - Visual diagrams
    - SVG generation

21. **Minimap.js** - 258 lines
    - Phase 1 minimap
    - Helper tracking

22. **Underground.js** - 256 lines
    - Tunnel visualization
    - 3D underground terrain

23. **SimpleSFX.js** - 243 lines
    - Basic sound effects
    - Audio synthesis

24. **HighScoreSystem.js** - 200 lines
    - Score persistence
    - Leaderboard

---

### Core Game Data (100-200 lines)
25. **config.js** - 158 lines
    - Game constants
    - Configuration

26. **TalentRankSystem.js** - 123 lines
    - 10 talent ranks
    - Poe-themed names
    - Effectiveness scaling

27. **Player.js** - 103 lines
    - Player character
    - Movement
    - Rescue mechanics

---

## 🎯 Code Distribution

**Gameplay Systems**: 9,570 lines (55.7%)
- Phase2System, GameManager, SurfaceWar, HazardSystem, RecruitmentSystem, Helper

**UI & Presentation**: 3,038 lines (17.7%)
- SplashScreenSystem, MusicManager, Minimap, InitialsEntryScreen, HighScoreSystem

**Combat & Challenge**: 2,261 lines (13.2%)
- TacticalCombatSystem, BuffSystem, CreatureVarietySystem, questions

**Support Systems**: 1,474 lines (8.6%)
- SFXManager, config, TalentRankSystem, Player, DiagramGenerator

**Transition & Effects**: 842 lines (4.9%)
- Phase1ToPhase2Cutscene, SimpleSFX, Underground, rosie controls

---

## 📈 Growth Metrics

**Original Concept**: ~500 lines (basic digging game)

**Current Total**: 17,185 lines

**Growth Factor**: **34.4x expansion!**

**Most Complex System**: Phase2System (5,572 lines)
- Planetary warfare
- Army management  
- Strategic gameplay
- Multiple key bindings (B/A/U/G/M)

**Newest Addition**: CreatureVarietySystem (316 lines, v16)
- 20 unique creature types
- 5 ranks each (100 combinations)
- Full roguelike variety

---

## 🏆 Development Sessions

**v11-v16**: Major feature sprint
- v11: Splash screens, B-key, combat stats
- v12: Turnscrew music, 3 new tracks, talent display
- v13: Menu priority, general names fixed
- v14: Talent descriptions
- v15: Attack system, U-key deployment
- v16: 20 creatures, Mark scaling, combat system

**Total Development Time**: ~6 sessions
**Average**: 2,864 lines per session!

---

**The Cask of Amontillado is now a full-featured educational roguelike!** 🎮📚

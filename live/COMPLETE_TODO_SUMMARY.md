# Complete TODO Summary - All Deferred Features

This document consolidates ALL remaining work from the session.

---

## ✅ COMPLETED THIS SESSION

### Splash Screens (3/5)
- Math1: Auto-scroll + 33% scaling ✅
- Math2: Auto-scroll + 33% scaling ✅
- Phase2Intro: Auto-scroll + 33% scaling ✅

### Phase 2 Systems
- Tactical combat with formations ✅
- Attack system (A-key) ✅
- Generals staff panel ✅
- Position tracking ✅
- Mecha strength in force calculations ✅

---

## ⏳ IMMEDIATE PRIORITIES (Next Session)

### 1. Finish Splash Screens (2/5 remaining)
**Files**: `SplashScreenSystem.js` lines ~708, ~802
**Task**: Convert Phase2Combat and Phase2Strategy to auto-scroll + 33% scaling
**Est**: 2-3K tokens
**Pattern**: Same as Math1/Math2/Phase2Intro (see V10_SPLASH_AUTOSCROLL.md)

### 2. Fix Talent Rank Display in Phase 1 🔴 CRITICAL
**Problem**: Names show as "Alpha-I" instead of "Alpha-I (Emerson)"
**Solution**: Use `helper.displayName` instead of `helper.name` everywhere
**Locations**: Helper status panel, notifications, combat messages
**Est**: 2-3K tokens

### 3. Fix B-Key Army Assignment 🔴 CRITICAL
**Problem**: B-key complains "No generals available" at Phase 2 start
**Solution**: Check reserve generals, not controlled continents
**Est**: 3-4K tokens
**Details**: See PHASE2_ARMY_SYSTEM_TODO.md

---

## 📋 PHASE 1 FEATURES (Detailed in PHASE1_IMPROVEMENTS_TODO.md)

### A. Underground Creature Variety (8K tokens)
- Expand from 8 to 20 creature types
- Roguelike naming (Dwarf Fortress style)
- Proposed names: Mudskipper, Stonegnawer, Gloomcrawler, etc.
- Varied 3D models per type

### B. Combat Visualization System (5-7K tokens)
- Red danger zones around enemies
- Helper color changes during combat
- Health bars above fighters
- Combat particle effects
- Distance indicators

### C. Helper Combat Stats (3-5K tokens)
- Variable HP/damage by specialty
- Talent rank modifiers
- Example: Rank 10 Defender = 285 HP, Rank 7 Psychic = 20.4 DMG

---

## 📋 PHASE 2 FEATURES (Detailed in PHASE2_ARMY_SYSTEM_TODO.md)

### A. Start Point System (2-3K tokens)
- Random polar coordinates each session
- Visual green shaft marker
- B-key armies deploy from here

### B. Mobile Army System - B-key (4K tokens)
- Assign generals to mobile armies
- No territory required
- Itinerant forces

### C. Garrison System - G-key (5-7K tokens)
- Assign generals to garrison territories
- Recall from garrison to reserve
- Local population growth over time
- 50-80% effectiveness without general

### D. Unorthodox Deployment - U-key (3-4K tokens)
- Target weakest continent across planet
- Miscalculation chance (30% rank 1, 2% rank 10)
- May attack stronger continent by mistake

### E. Learning From Battles (3-4K tokens)
- 30% learn from victory, 50% from defeat
- Talent rank increases (max 10)
- Update stats on rank up

### F. Mecha Escape System (2-3K tokens)
- 60-90% escape chance when army annihilated
- Retreat to orbit 150-250km
- Mecha damaged 50-80% HP

### G. Montressor Mobile Armies (8-10K tokens)
- Formalize red team armies
- Named commanders
- Connect to strength calculations
- Update all force displays

---

## 📊 TOKEN ESTIMATES

**Phase 1 Total**: ~25-30K tokens
**Phase 2 Total**: ~40-50K tokens
**Splash Finish**: ~3K tokens
**Grand Total**: ~70-85K tokens remaining work

**Current Budget Used**: ~100K / 190K
**Remaining This Session**: ~90K tokens

---

## 🎯 RECOMMENDED SESSION PLAN

### Session 1 (Next): Critical Fixes
1. Finish 2 splash screens (3K)
2. Fix talent rank display Phase 1 (3K)
3. Fix B-key army assignment (4K)
**Total**: ~10K tokens

### Session 2: Phase 1 Polish
1. Helper combat stats (5K)
2. Combat visualization (7K)
3. Creature variety (10K)
**Total**: ~22K tokens

### Session 3: Phase 2 Mobile Warfare
1. Start point system (3K)
2. B-key mobile armies (4K)
3. G-key garrisons (7K)
4. U-key unorthodox (4K)
**Total**: ~18K tokens

### Session 4: Phase 2 Advanced
1. Learning system (4K)
2. Mecha escape (3K)
3. Montressor armies (10K)
4. Force display updates (7K)
**Total**: ~24K tokens

---

## 📁 DOCUMENTATION FILES

**Created This Session**:
- `PHASE1_IMPROVEMENTS_TODO.md` - Creature variety, combat, display fixes
- `PHASE2_ARMY_SYSTEM_TODO.md` - B/U/G keys, garrisons, learning, Montressor
- `V10_SPLASH_AUTOSCROLL.md` - Splash screen conversion status
- `DEFERRED_FEATURES_LOG.md` - Historical tracking from v2-v6
- `finish_splash_scaling.txt` - Scaling formula reference

**Existing**:
- `MOUSE_VERSION_RESTORATION_GUIDE.md` - Post-jam mouse controls
- `KEYBOARD_V7_TACTICAL_COMBAT.md` - Tactical system docs
- `V8_FINAL_FIXES.md` - Generals panel
- `V9_SPLASH_FIX.md` - Psionic screen revert

---

## 🔄 QUICK RESUME COMMANDS

**Finish Splash Screens**:
```
"Complete Phase2Combat and Phase2Strategy splash screens in SplashScreenSystem.js: 
convert to auto-scroll and scale ALL content by 33% using Math1/Math2 pattern"
```

**Fix Phase 1 Display**:
```
"Fix talent rank display in Phase 1: use helper.displayName instead of helper.name 
in all UI locations (status panel, notifications, combat messages)"
```

**Fix B-Key**:
```
"Fix B-key in Phase2System.js: check reserve generals instead of controlled 
continents, assign mobile armies without territory requirement"
```

**Full Phase 1**:
```
"Implement Phase 1 improvements from PHASE1_IMPROVEMENTS_TODO.md"
```

**Full Phase 2**:
```
"Implement Phase 2 army system from PHASE2_ARMY_SYSTEM_TODO.md"
```

---

## 📈 DEVELOPMENT PROGRESS

**v2-v6**: Foundation systems (music, talent ranks, army basics)
**v7**: Tactical combat & attack system
**v8**: Generals staff panel
**v9**: Splash screen revert
**v10**: Splash auto-scroll (60% complete)

**Next**: v11 (finish splash + critical fixes)
**Then**: v12-v15 (Phase 1 & 2 feature completion)

---

**All deferred features documented and ready for implementation!**

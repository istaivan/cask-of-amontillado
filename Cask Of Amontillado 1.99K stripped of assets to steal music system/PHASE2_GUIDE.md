# 🌍 PHASE 2: PLANETARY CONQUEST - Complete Guide

## Overview

After being rescued from 70km underground in Phase 1, the game transitions to **Phase 2: Planetary Liberation**. Your rescued team transforms into a military force to free the planet's surface from enemy occupation!

### Key Transformation
- **Helpers → Mechas/Tanks**: Your rescue team upgrades to war machines
- **Psychic Creatures → Battle Creatures**: Friendly creatures become armored warriors
- **Underground → Orbital**: Perspective shifts to planetary surface view
- **Digging → Conquest**: From rescue mission to liberation war

---

## Starting Phase 2

### Transition Trigger
Phase 2 begins immediately when **any helper reaches the player** at 70km depth in Phase 1.

### Combat Effectiveness Calculation
```
Combat Effectiveness = 1.0 + (Phase 1 Math Accuracy %)
```

**Examples:**
- 50% correct answers → 1.5x combat power
- 75% correct answers → 1.75x combat power  
- 100% correct answers → 2.0x combat power (DOUBLE POWER!)

### Force Conversion

**Helpers → War Machines** (60% Mecha, 40% Tank)
- Each alive helper converts to either a Mecha or Tank
- Retains original name and color
- Stats based on original helper type

**Psychic Creatures → Battle Creatures**
- Each absorbed psychic creature becomes armored warrior
- Archetype based on creature name:
  - Memory Moss → Support
  - Thoughtmole → Burrower
  - Dreamslug → Tank
  - Whispergrub → Scout
  - Mindshroom → Artillery
  - Echorat → Skirmisher
  - Visionbat → Flyer
  - Psyworm → Assault

---

## Unit Types & Stats

### 1. MECHA (Bipedal War Machine)
**Appearance:**
- Tall bipedal walker (4-5 meters)
- Dual arm cannons
- Glowing cyan visor
- Colored by original helper

**Stats:**
- Health: 100
- Attack: 25
- Defense: 20
- Range: 15km
- Speed: 5

**Rock-Paper-Scissors:**
- ✅ Strong Against: Infantry, Artillery
- ❌ Weak Against: Air units, Naval forces

**Best For:** Frontline assault, versatile combat

---

### 2. TANK (Armored Vehicle)
**Appearance:**
- Heavy tracked vehicle
- Rotating turret with main cannon
- Armor plating
- Colored by original helper

**Stats:**
- Health: 80
- Attack: 30
- Defense: 30
- Range: 20km
- Speed: 3

**Rock-Paper-Scissors:**
- ✅ Strong Against: Mechas, Ground troops
- ❌ Weak Against: Air units, Fast creatures

**Best For:** Heavy firepower, defensive positions

---

### 3. BATTLE CREATURES (8 Subtypes)

#### Support (Memory Moss)
- Health: 60 | Attack: 20 | Defense: 15
- ✅ vs: Mechas, Tanks (buffs allies)
- ❌ vs: Assault, Skirmisher

#### Burrower (Thoughtmole)
- Health: 60 | Attack: 20 | Defense: 15
- ✅ vs: Artillery, Bases (underground attacks)
- ❌ vs: Flyers, Detection units

#### Tank (Dreamslug)
- Health: 60 | Attack: 20 | Defense: 15
- ✅ vs: Infantry, Creatures (heavily armored)
- ❌ vs: Artillery, Flanking

#### Scout (Whispergrub)
- Health: 60 | Attack: 20 | Defense: 15
- ✅ vs: Air, Stealth (fast, detects hidden)
- ❌ vs: Assault, Ambush

#### Artillery (Mindshroom)
- Health: 60 | Attack: 20 | Defense: 15
- ✅ vs: Bases, Fortified (long range)
- ❌ vs: Flyers, Assault

#### Skirmisher (Echorat)
- Health: 60 | Attack: 20 | Defense: 15
- ✅ vs: Infantry, Scouts (hit and run)
- ❌ vs: Tanks, Fortified

#### Flyer (Visionbat)
- Health: 60 | Attack: 20 | Defense: 15
- ✅ vs: Ground, Artillery (air superiority)
- ❌ vs: Anti-air, Artillery

#### Assault (Psyworm)
- Health: 60 | Attack: 20 | Defense: 15
- ✅ vs: Infantry, Mechas (direct combat)
- ❌ vs: Tanks, Fortified

---

## The Planet

### Spherical World (James Bond Style)
- **40km radius sphere**
- **5-7 major continents** (vector-drawn, angular shapes)
- **Rotating slowly** for cinematic effect
- **Atmosphere glow** (blue halo)

### Continents
Each continent is procedurally generated with:
- **Unique Name**: e.g., "North Terraica", "South Landus"
- **Vector Shape**: 8-15 angular points forming irregular polygon
- **Color**: Varies (greens, browns, tans)
- **Enemy Strength**: 50-100 (random)
- **Fortification Level**: 0-2 (affects defense)

### Control States
1. **Enemy Controlled** (Red glow): Enemy occupies continent
2. **Contested** (No glow): Active combat in progress
3. **Player Controlled** (Green glow): Liberated territory

---

## Combat Mechanics

### Deploying Forces
Forces automatically deploy to contested continents. You manage strategy through:
- Choosing which continent to attack
- Math question performance (buffs apply)
- Unit composition advantages

### Rock-Paper-Scissors System
Combat effectiveness multiplied by type advantages:
- **Strong Against**: 1.5x damage (50% bonus)
- **Weak Against**: 0.7x damage (30% penalty)
- **Neutral**: 1.0x damage (no modifier)

**Example:**
```
Mecha vs Infantry:
  Base Attack: 25
  Type Bonus: 1.5x
  Effective Attack: 37.5

Mecha vs Air Unit:
  Base Attack: 25
  Type Penalty: 0.7x
  Effective Attack: 17.5
```

### Combat Resolution
```
Player Power = Σ(Unit Attack × Health% × Type Modifier)
Enemy Power = Continent Strength × (1 + Difficulty Bias)

Combat Ratio = (Player Power × Combat Effectiveness) / Enemy Power

If Ratio > 1.2: Fast advance (+2% per second)
If Ratio > 0.8: Slow advance (+0.5% per second)
If Ratio < 0.8: Losing ground (-1% per second)
```

### Capturing Continents
- Continent **control progress**: 0-100%
- Reaches **100%** → Continent captured!
  - +5000 points
  - Continent turns green
  - Victory progress increases
- Falls to **0%** → Continent lost!
  - Continent returns to enemy (red)
  - Victory progress decreases

---

## Difficulty Scaling

### The Treacherous Bias
As you approach victory, the game gets HARDER:

```
Difficulty Bias = (Victory Progress / 100) × 0.4
Max Bias: 40% at 100% conquest progress

Effective Combat Power = Base Power × (1 - Bias)
```

**Example:**
```
Base Combat: 1.75x (from 75% Phase 1 accuracy)
At 0% conquest: 1.75x × (1 - 0.0) = 1.75x
At 50% conquest: 1.75x × (1 - 0.2) = 1.40x  
At 100% conquest: 1.75x × (1 - 0.4) = 1.05x
```

**Design Intent:** Victory must be earned! The closer you get, the harder enemies fight back.

---

## Math Questions in Phase 2

### Continued Learning
Math questions **still appear** during Phase 2 with same mechanics:
- Asked periodically during combat
- Correct answers grant buffs
- Wrong answers break streak
- Buffs apply to war machines and creatures

### Buff Application
All Phase 1 buffs work in Phase 2:
- 🛡️ **Armor**: Mechas/tanks take less damage
- 🔰 **Shield**: Invulnerability during combat
- 🎯 **Wide Shot**: Attack multiple enemies
- 🚀 **Homing Missile**: Higher accuracy vs enemies

### Strategic Impact
- High streak = powerful buffs = easier conquest
- Wrong answer = weakened forces = potential losses
- Math mastery remains CRITICAL for success

---

## Reinforcements (1/5 Spawn Rate)

### Reduced Recruitment
Unlike Phase 1, reinforcements are **rare**:
- Check every **60 seconds**
- Only **20% chance** (vs 100% in Phase 1)
- Can spawn: Mecha, Tank, or Battle Creature

### Types
- **40%**: Generic Reinforcement Mecha
- **30%**: Generic Reinforcement Tank
- **30%**: Random Battle Creature

**Why So Rare?**
Phase 2 is about managing your **existing forces**. Reinforcements are a bonus, not guaranteed. Losing units is costly!

---

## Random Events

### Event System
- Check every **45 seconds**
- **30% chance** per check
- Mix of positive, negative, and neutral

### Positive Events

**☀️ Solar Flare Boost**
- All mechas/tanks gain +30% attack
- Duration: 30 seconds
- Great for pushing offensive!

**👥 Sympathizers Uprising**
- Random contested continent loses 30% enemy strength
- Makes capture easier
- Can tip the balance!

**📦 Supply Drop**
- All units heal +30 HP
- Can save wounded forces
- Timing is everything!

### Negative Events

**⚡ Ion Storm**
- All mechas lose 50% range
- Duration: 20 seconds
- Hampers ranged combat

**🚨 Enemy Reinforcements**
- All enemy continents gain +20 strength
- Makes conquest harder
- Requires strategic response

**⚙️ Equipment Malfunction**
- Random unit takes 20 damage
- Can be devastating if unlucky
- Always a risk!

### Mixed Events

**🎭 Diplomatic Incident**
- 50% chance: +10% combat effectiveness (40s)
- 50% chance: +10% difficulty bias (40s)
- Wild card effect!

---

## Victory Conditions

### Conquest Progress
```
Victory % = (Player Continents / Total Continents) × 100
```

**Win Condition:** 100% conquest (all continents captured)

### Final Score Calculation
```
Phase 1 Score: Base + Time Bonus
Phase 2 Bonus: Phase 1 Score × 0.5
Final Score: Phase 1 + Phase 2 Bonus + Continent Bonuses
```

**Example:**
```
Phase 1: 15,000 points
Phase 2 Bonus: 15,000 × 0.5 = 7,500
Continents: 6 × 5,000 = 30,000
Total: 52,500 points!
```

### Victory Screen
Shows:
- 🏆 Final Score
- 🌍 Continents Liberated
- ⚔️ Surviving Forces
- 🎓 Overall Math Performance

---

## Strategy Tips

### Early Game (0-30% Conquest)
- Focus on **weakest continents** first
- Build streak for buffs
- Use type advantages wisely
- Preserve your forces!

### Mid Game (30-70% Conquest)
- Difficulty starting to increase
- Manage multiple fronts
- Hope for positive events
- Answer questions carefully (buffs critical)

### Late Game (70-100% Conquest)
- MAXIMUM DIFFICULTY
- Every unit counts
- Perfect math answers essential
- Use buffs strategically
- Expect losses - plan for them!

### Force Composition Tips
- **Balanced Army**: Mix of mechas, tanks, creatures
- **Type Coverage**: Have counters for all enemy types
- **Preserve Flyers**: Excellent vs ground forces
- **Protect Support**: They buff other units

### Combat Tactics
- Deploy forces where type advantage exists
- Pull back from bad matchups
- Use buffs before big pushes
- Watch for negative events (withdraw if needed)

---

## Technical Details

### Camera
- **Orbital view** above planet
- **Auto-rotating** planet below
- **60° FOV** perspective camera
- Position: (0, -40, 80) looking at planet center

### Performance
- Spherical planet: 64×64 segments
- Continents: Extruded vector shapes
- Units: Simple geometry (optimized)
- Expected FPS: 30-60 on modern hardware

### UI Layout
```
Top-Left: Phase 2 HUD
  - Conquest Progress
  - Combat Effectiveness
  - Force Count (M/T/C format)

Center: 3D Planet View
  - Rotating planet
  - Continents with control indicators
  - Units positioned on surface

Bottom: Same notification system as Phase 1
```

---

## Failure Conditions

### Can You Lose?
**YES!** Unlike Phase 1, Phase 2 can be lost:

**Loss Conditions:**
1. All forces destroyed (0 units alive)
2. All continents lost back to enemy
3. Combat effectiveness drops to 0

**What Happens:**
- Game Over screen
- No Phase 2 victory
- Score saved (Phase 1 + partial Phase 2)
- Can retry from title

---

## Lore & Story

### The Setup
After 70km underground rescue, you discover:
- Planet surface is under military occupation
- Your rescuers were rebels/resistance fighters
- Player has unique psychic abilities (from underground exposure)
- Combined force can liberate the world!

### The Stakes
- Free the planet's population
- Establish lasting peace
- Prove math knowledge leads to victory
- Become a hero twice over!

### The Twist
The deeper underground you were (Phase 1 difficulty), the stronger your psychic powers (Phase 2 effectiveness). Your mathematical mind is the key to commanding the liberation!

---

## Configuration

All settings in `/config.js`:
```javascript
PHASE2_ALLY_SPAWN_INTERVAL: 60,        // seconds
PHASE2_ALLY_SPAWN_CHANCE: 0.2,         // 20%
PHASE2_EVENT_INTERVAL: 45,             // seconds  
PHASE2_EVENT_CHANCE: 0.3,              // 30%
PHASE2_MAX_DIFFICULTY_BIAS: 0.4,       // 40% max
CONTINENT_CAPTURED_POINTS: 5000,       // huge bonus
PHASE2_VICTORY_SCORE_MULTIPLIER: 0.5,  // 50% bonus
```

---

## Achievement Ideas (Not Implemented)

**Potential Future Additions:**
- 🏅 Perfect Liberation: 100% math accuracy in Phase 2
- 🌟 Flawless Victory: No units lost
- ⚡ Speed Run: Conquer in under 10 minutes
- 🎖️ Tactician: Win with only strategic type advantages
- 🧠 Psychic Master: Maximum combat effectiveness (2.0x)

---

**Phase 2 transforms the educational rescue game into an epic strategic conquest. Math skills from Phase 1 directly determine success in Phase 2, creating a satisfying two-phase progression where learning pays dividends!** 🌍⚔️🧠


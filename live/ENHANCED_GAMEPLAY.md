# Taxicab Rescue - Enhanced Gameplay Systems

## 🎮 Complete Game Overview

You are trapped **70 kilometers underground** with limited psionic (mental) powers. You must recruit helpers from the war-torn surface and guide them through deadly underground hazards to rescue you.

---

## 🧠 Psionic Recruitment System

### Initial State
- **Starting Range:** 15 km (can only reach helpers within this distance)
- **Initial Helpers:** 1 Digger (Alpha) - the only one close enough to hear your call
- **Maximum Helpers:** 6 total

### How to Expand Range
Recruit **Psionic Helpers** to amplify your mental reach:
- Each Psionic helper adds **+3 km** to your recruitment range
- Expanded range allows you to recruit more distant helpers
- Strategic: Get Psionic helpers early to unlock the full roster

### Range Visualization
- Glowing cyan wireframe sphere shows your current reach
- Pulses and rotates to show active psionic field
- Updates dynamically when Psionic helpers contribute

---

## 👥 Helper Types & Roles

### 🟣 Digger (Magenta)
- **Role:** Standard excavation
- **Speed:** Normal dig rate
- **Specialty:** None, but reliable
- **Best for:** General progress

### 🟢 Psionic (Green)
- **Role:** Range amplifier
- **Speed:** Normal dig rate
- **Specialty:** Expands recruitment range by 3 km
- **Best for:** Early game to unlock more helpers
- **Critical:** More Psionics = access to distant helpers

### 🔴 Defender (Red)
- **Role:** Combat specialist
- **Speed:** Normal dig rate
- **Specialty:** 
  - Only 30% chance to die from enemy attacks (vs 30% normal)
  - Can kill underground creatures instead of being killed
- **Best for:** Surviving surface war and creature encounters

### 🟡 Engineer (Yellow)
- **Role:** Hazard specialist
- **Speed:** Normal dig rate
- **Specialty:**
  - Clears falling obstacles instead of being crushed
  - Drains floodwater instead of drowning
- **Best for:** Deep underground where hazards are common

---

## ⚔️ Surface War System

### Constant Threat
- War rages on the surface
- Enemies spawn every **15 seconds**
- Target random helpers near surface (0-10 km depth)

### Enemy Attack Process
1. Red enemy cone appears on surface
2. Targeting light focuses on a helper
3. After 2 seconds, attack occurs
4. **30% chance** helper is killed instantly
5. Explosion marks death location

### Defense Strategies
- Get helpers underground FAST
- Recruit **Defender** types early
- Deeper = safer from surface attacks
- Answer math questions correctly for speed boosts

---

## 🦎 Underground Creatures

### Spawn Conditions
- Only appear **below 30 km depth**
- 15% spawn chance per helper check (every 10 seconds)
- Spawn near active diggers
- Glowing orange with red eyes

### Encounter Results
- **Defender helpers:** Kill the creature (100% survive)
- **Other helpers:** 50% chance to be killed
- Notifications show outcomes
- Death animation with orange particles

---

## 🪨 Falling Obstacles

### Characteristics
- Boulder/rocks that fall from above
- 20% spawn chance per check (every 12 seconds)
- Gray dodecahedron shape
- Falls with physics (rotation + gravity)

### Impact
- **Engineer helpers:** Clear it safely
- **Other helpers:** 40% chance to be crushed
- Death animation with gray particles

---

## 💧 Flooding Hazards

### Characteristics
- Underground water breakthrough
- 10% spawn chance per check (every 12 seconds)
- Cyan translucent water mass
- Waves and pulses animation

### Impact
- **Engineer helpers:** Drain the water
- **Other helpers:** 30% chance to drown
- Death animation with blue particles
- Covers 3x3 cell area

---

## 📊 Scoring System

### Base & Penalties
```
Starting Score: 10,000 points
Time Penalty:   -5 points/second (constantly decreasing!)
```

### Answer Bonuses/Penalties
```
Correct Answer: +500 points
Wrong Answer:   -200 points
```

### Speed Bonus
```
Finish < 2 minutes: Bonus points based on time saved
Formula: (120 - seconds) × 10 × 1.5
```

### Strategy
- Answer quickly AND correctly
- Balance recruitment vs. speed
- Protect helpers to avoid losing progress

---

## 🎯 Winning Strategy

### Early Game (0-20 km)
1. **Survive surface war** - answer questions for speed boost
2. **Recruit Psionic helper** ASAP to expand range
3. Get underground fast to escape enemy attacks
4. Recruit Defender if available

### Mid Game (20-50 km)
1. **Expand psionic range** to unlock more helpers
2. Recruit Engineer before hazards intensify
3. Build diverse team (2-3 Diggers, 1 Psionic, 1 Defender, 1 Engineer)
4. Use boosts strategically on leading diggers

### Late Game (50-70 km)
1. **Maximize helper count** (all 6 if possible)
2. Engineers critical for hazard survival
3. Answer every question correctly for speed
4. Watch for flooding near the player chamber

### Perfect Run
- 1 Digger (start)
- 1 Psionic (expand range)
- 1 Defender (survive war)
- 1 Engineer (clear hazards)
- 2 more Diggers/Psionics (speed + range)

---

## 💀 Game Over Conditions

### Lose
- **All helpers killed** - you remain trapped forever
- Shows survival time and final score

### Win
- **Any helper reaches you** at 70 km depth
- Victory celebration
- Final score breakdown with all bonuses/penalties

---

## 🎨 Visual Feedback

### Notifications (Top Right)
- 🟢 **Green:** Recruitment, psionic expansion, helper success
- 🔴 **Red:** Deaths, enemy attacks
- 🟠 **Orange:** Warnings, narrow escapes
- 🔵 **Cyan:** General information

### 3D Minimap (Top Right)
- Real-time view of all helpers digging
- Colored trails show progress
- Pulsing player beacon at bottom
- Rotating camera for depth perception

### Progress Bars (Top Left)
- Individual bar per helper
- Color-coded by type
- Shows exact depth (km)
- Updates every frame

### Psionic Panel (Bottom Left)
- Current recruitment range
- Active helper count
- Helper type legend
- Updates when Psionics contribute

---

## 🧮 Mathematical Concept

All questions teach **Taxicab Geometry (Manhattan Distance)**:
- Distance = |Δx| + |Δy| + |Δz|
- Perfect for grid-based digging
- Multiple shortest paths exist
- Taxicab circles are diamond-shaped
- Used in pathfinding, urban planning, computer science

Correct answers show:
- You understand optimal dig paths
- Your psionic guidance is accurate
- Helpers dig faster with correct mental directions

---

## 🎮 Controls

- **No keyboard/mouse needed for player** - you are trapped!
- **Click answer buttons** during math questions
- Watch and strategize as helpers autonomously dig
- Your only power: Correct mathematical guidance

---

## 🏆 Challenge Modes

Try to achieve:
- **Speed Run:** Finish under 2 minutes
- **Perfect Score:** 100% questions correct
- **Full Roster:** Recruit all 6 helpers
- **Zero Deaths:** No helpers killed
- **Psionic Master:** 3+ Psionic helpers recruited
- **Ultimate:** All of the above!

---

**The game is now a complex strategy-survival hybrid where you balance recruitment, hazard management, war survival, and mathematical precision to escape isolation!**

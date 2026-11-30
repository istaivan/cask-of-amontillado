# 🍷 CASK OF AMONTILLADO
### A Mathematical Descent into Madness
*© 2026 Douglas P. Stoothoff*

---

## 📖 The Story

> *"The thousand injuries of Fortunato I had borne as I best could, but when he ventured upon insult, I vowed revenge..."*
> — Edgar Allan Poe

Inspired by Edgar Allan Poe's chilling tale, you find yourself trapped **70 kilometers deep** in underground catacombs. Lured by the promise of the rare Amontillado wine, you've been bricked into the walls by your enemy, Montresor.

Your only hope lies with three loyal helpers on the surface who must dig through earth, battle enemies, and navigate deadly hazards to reach you before it's too late.

---

## 🎮 Complete Game Experience

### Title Screen
- **Hand-crafted SVG artwork** featuring:
  - Wine cask (the Amontillado) with realistic barrel details
  - Wine glass filled with deep red wine
  - Brick wall representing your prison
  - Gothic crimson title text
  - Animated bobbing copyright text (each letter bobs independently)
  
### Splash Screen System
Press **X** to cycle through:

1. **Title Screen** - Press SPACE to start
2. **Story & Instructions** - The tale of your entrapment and gameplay mechanics
3. **Scoring System** - Point values and danger explanations  
4. **High Scores** - Top 10 players with initials, scores, and stats

Cyclical navigation - returns to title after high scores.

---

## 🏆 High Score Features

### Initials Entry System
When you achieve a top 10 score:

- **Arcade-style entry screen** appears
- **3 character slots** with glowing active indicator
- **Arrow keys** navigate and change letters (A-Z, 0-9, space)
- **Visual feedback**: 
  - Active slot glows green with pulsing cursor
  - Scale animation on selection
  - Flash effect when changing letters
- **Enter** to confirm

### High Score Display
Shows for each entry:
- **Rank** with medals (🥇🥈🥉) for top 3
- **Initials** in arcade-style monospace font
- **Score** with thousands separators
- **Time** in MM:SS format
- **Questions** answered: X/Y (Z%)
- **Helpers** recruited count
- **Timestamp** of achievement

### Persistent Storage
- Saves to **localStorage**
- Keeps **top 10** scores permanently
- Sorted by **score descending**
- Accessible from splash screens or in-game

---

## 📐 Educational Features

### Visual Diagrams (Wrong Answers Only)
When you answer incorrectly, **SVG diagrams** appear explaining the correct solution:

#### Manhattan Distance
- Grid overlay showing movement paths
- Green path: Correct taxicab route (horizontal + vertical)
- Orange dashed: Incorrect Euclidean path
- Labeled calculations

#### Taxicab Circle  
- Diamond-shaped "circle" visualization
- Comparison with regular circle
- Perimeter point markers
- Formula: `4 × radius = perimeter`

#### Path Comparison
- Horizontal bars showing distances
- Color-coded: Green (shortest), Orange (longer)
- Proportional visual lengths

#### Coordinate Differences
- Three bars for X, Y, Z dimensions
- Largest highlighted in green
- Clear axis labels

**Viewing Time:** 5 seconds (vs 3 seconds for correct answers)

---

## 🎯 Game Mechanics

### Psionic System
- **Starting range:** 15 km
- **Recruit helpers** within range
- **Psionic helpers** expand range by +3 km each
- **Maximum helpers:** 6 total
- **Glowing sphere** visualizes your mental reach

### Helper Types
- 🟣 **Digger** (Magenta): Standard excavation
- 🟢 **Psionic** (Green): Expands recruitment range
- 🔴 **Defender** (Red): Instant kills enemies, combat immune
- 🟡 **Engineer** (Yellow): Clears obstacles and drains floods

### Combat System
When helpers encounter creatures:
- **Pause digging** for 5-10 seconds
- **Combat sparks** fly between combatants
- **50% survival** chance (or instant win for Defenders)
- **Notifications** track battle progress
- **Resume digging** if victorious

### Hazards
- **Surface War:** Enemy attacks every 15s (30% kill chance)
- **Creatures:** Below 30km depth, trigger fights
- **Obstacles:** Falling boulders (40% crush chance)
- **Floods:** Water zones (30% drowning chance)

---

## 💰 Scoring Breakdown

```
Base Score:        10,000 points
Time Penalty:      -5 points/second (constant)
Correct Answer:    +500 points
Wrong Answer:      -200 points
Speed Bonus:       Finish < 2 min for multiplier
```

### Strategy Tips
- Answer quickly AND correctly
- Recruit Psionics early for more helpers
- Use Defenders in dangerous zones
- Engineers critical for deep expeditions
- Watch your score tick down in real-time!

---

## 🎨 Visual Theme

### Color Palette
- **Crimson Red** (#8B0000): Danger, wine, Gothic horror
- **Dark Brown** (#654321): Earth, catacombs, bricks
- **Golden Yellow** (#ffaa00): Highlights, Amontillado glow
- **Cyan** (#00ffff): Psionic energy, player beacon
- **Helper Colors**: Magenta, Green, Red, Yellow

### Typography
- **Orbitron** font throughout for sci-fi/retro arcade feel
- Monospace for initials (arcade authenticity)
- Bobbing animation on copyright
- Glowing text effects for emphasis

### Inspirations
- **Dig Dug** (Namco): Title screen composition, digging gameplay
- **Arcade Golden Age**: High score systems, initials entry
- **Gothic Literature**: Dark themes, entrapment narrative
- **Educational Games**: Visual learning, concept diagrams

---

## ⌨️ Controls

### Splash Screens
- **SPACE** - Start game (from title only)
- **X** - Advance to next splash screen

### Gameplay
- **Answer buttons** - Click to answer math questions
- **No movement** - You are trapped!

### Initials Entry
- **↑ ↓** - Change letter
- **← →** - Move position
- **ENTER** - Confirm initials

---

## 🏅 Achievement Ideas

Challenge yourself:
- **Perfect Scholar:** 100% questions correct
- **Speed Demon:** Finish under 2 minutes
- **Full Roster:** Recruit all 6 helpers
- **No Deaths:** Zero helper casualties
- **Psionic Master:** 3+ Psionic helpers
- **Elite Score:** 15,000+ points

---

## 📚 Educational Value

### Taxicab Geometry (Manhattan Distance)
- **Core concept:** Distance = |Δx| + |Δy| + |Δz|
- **Real-world use:** Urban planning, pathfinding algorithms, computer science
- **Unique property:** Multiple shortest paths exist
- **Visual understanding:** Diamond shapes vs circles

### Skills Developed
- Spatial reasoning
- Mental arithmetic
- Strategic planning
- Risk assessment
- Pattern recognition

---

## 🎭 Thematic Elements

### Poe's Influence
- **Entrapment:** You are literally bricked in
- **Revenge:** Montresor's vengeance enacted
- **Wine:** The Amontillado lure
- **Catacombs:** Underground setting
- **Madness:** Desperation of isolation

### Modern Twist
- Mathematical salvation through knowledge
- Psionic powers as hope
- Helpers as loyalty personified
- Technology (drills, engineers) vs ancient prison
- Education as the key to freedom

---

## 🔧 Technical Features

- **Three.js** 3D rendering
- **Procedural generation** of brick walls
- **SVG diagrams** with real-time generation
- **localStorage** persistence
- **Modular architecture** (13+ game systems)
- **Mobile-friendly** UI scaling
- **No build tools** (pure ES modules)

---

## 🎮 Game Loop

1. **Title Screen** → Press SPACE
2. **Game Start** → 1 helper begins digging
3. **Answer Questions** → Guide with math knowledge
4. **Recruit Team** → Expand psionic range
5. **Navigate Hazards** → Survive combat & obstacles
6. **Race Against Time** → Score decreases constantly
7. **Rescue** → First helper reaches you
8. **High Score Check** → Enter initials if qualified
9. **View Scores** → See your rank
10. **Replay** → Return to title, try for better score

---

## 🌟 What Makes This Special

1. **Literary Connection:** Deep tie to classic Gothic horror
2. **Educational Core:** Teaches obscure math concepts
3. **Arcade Nostalgia:** Authentic retro high score experience
4. **Visual Teaching:** Diagrams explain wrong answers
5. **Dynamic Combat:** Helpers actually fight creatures
6. **Complete Polish:** Every screen custom-designed
7. **Thematic Cohesion:** Everything connects to Poe's tale

---

## 📖 Credits

**Game Design & Programming:** Douglas P. Stoothoff  
**Inspired By:** Edgar Allan Poe's "The Cask of Amontillado" (1846)  
**Mathematical Concept:** Taxicab Geometry / Manhattan Distance  
**Visual Style:** Arcade Golden Age + Gothic Horror  

© 2026 Douglas P. Stoothoff. All rights reserved.

---

*"For the love of God, Montresor!"*  
*"Yes, for the love of God!"*

**Can you escape the catacombs before time runs out?**

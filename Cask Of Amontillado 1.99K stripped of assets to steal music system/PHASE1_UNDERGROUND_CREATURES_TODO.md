# Phase 1 Underground Creatures - Full Implementation TODO

## Current State
- 8 psychic creature types exist (simple names)
- Basic 3D models (spheres with particle effects)
- No combat visuals when helpers fight them

---

## Required: 20 Varieties (Roguelike Style)

### Naming Inspiration
- **Style**: Dwarf Fortress / Moria / Angband roguelikes (1980s-90s)
- **Requirement**: Non-infringing, unique, no recognizable legendarium
- **Examples**:
  - Cave Shambler
  - Tunnel Burrower
  - Deep Gnasher
  - Stone Creeper
  - Umbral Wyrm
  - Void Scarab
  - Crystal Feeder
  - Magma Skink
  - Echoing Shade
  - Bone Grinder
  - Silt Drifter
  - Tomb Crawler
  - Granite Grub
  - Vein Lurker
  - Obsidian Mite
  - Rift Dweller
  - Chasm Prowler
  - Depth Leech
  - Sediment Beast
  - Core Hound

### 3D Model Variations Needed
**Shape Types**:
- Quadruped (4-legged beasts)
- Serpentine (worm/snake-like)
- Insectoid (6+ legs, segmented)
- Amorphous (blob/slime-like)
- Crystalline (geometric, mineral)
- Arthropod (crab/spider-like)

**Size Tiers**:
- Small (0.5-1.0 units) - Swarmers
- Medium (1.0-2.0 units) - Standard
- Large (2.0-4.0 units) - Elites
- Huge (4.0-6.0 units) - Boss types

**Visual Features**:
- Glowing eyes/cores
- Particle trails (dust, sparks, ichor)
- Animated textures (pulsing, crawling)
- Environmental effects (leaves slime, cracks stone)

---

## Combat Visual System

### Current Issue
No visual representation of helper vs creature battles

### Required Implementation

**Battle Arena**:
- When helper encounters creature, spawn visual battle zone
- Show both combatants in 3D space
- Animate attacks, dodges, hits
- Display damage numbers
- Show victory/defeat

**Battle Phases**:
1. **Encounter**: Helper stops, creature appears
2. **Clash**: Both models face each other
3. **Combat**: Attack animations loop
4. **Resolution**: Winner animation, loser fades
5. **Cleanup**: Remove defeated creature, helper continues

**Visual Elements**:
- Attack flashes (melee strikes)
- Projectiles (ranged attacks if applicable)
- Hit sparks/blood effects
- Health bars above combatants
- Floating damage text
- Victory/defeat animations

---

## Helper Combat Stats by Specialty & Talent

### Current Issue
All helpers have same combat capability

### Required System

**Base Stats** (before modifiers):
- HP: 100
- Attack: 20
- Defense: 10

**Specialty Bonuses**:
```javascript
DEFENDER:
  HP: +50% (150 total)
  Defense: +100% (20 total)
  Attack: -10% (18 total)

FAST:
  Attack Speed: +50%
  Dodge Chance: +30%
  HP: -20% (80 total)

ENGINEER:
  Defense: +50% (15 total)
  Fortification: Can build defenses
  HP: +20% (120 total)

PSYCHIC:
  Special Attack: Psionic Blast
  Range: Can attack from distance
  HP: Normal (100 total)
```

**Talent Rank Multipliers** (1-10):
```javascript
Rank 1 (Longfellow):   1.00x all stats
Rank 2 (Griswold):     1.05x all stats
Rank 3 (Osgood):       1.10x all stats
Rank 4 (Willis):       1.15x all stats
Rank 5 (Chivers):      1.20x all stats
Rank 6 (Whitman):      1.25x all stats
Rank 7 (Emerson):      1.30x all stats
Rank 8 (Hawthorne):    1.35x all stats
Rank 9 (Melville):     1.40x all stats
Rank 10 (Ravenskald):  1.50x all stats
```

**Example**:
- Defender Rank 7 (Emerson):
  - HP: 150 × 1.30 = 195
  - Attack: 18 × 1.30 = 23.4
  - Defense: 20 × 1.30 = 26

---

## Phase 1 Talent Rank Display BUG

### Current Issue
Helper name shows: `Alpha-I`
Talent rank NOT shown in Phase 1 UI

### Required Fix
Display format: `Alpha-I (Emerson)`

**Locations to Update**:
1. Helper label in 3D scene
2. Minimap indicators
3. Notifications when helpers recruit/die
4. Any UI showing helper names

**Implementation**:
```javascript
// In Helper.js, already exists:
this.displayName = formatHelperName(this.name, this.talentRank);
// Returns: "Alpha-I (Emerson)"

// Ensure ALL Phase 1 displays use:
helper.displayName // NOT helper.name
```

---

## Implementation Files Needed

**CreatureLibrary.js** (NEW):
- 20 creature definitions
- Stats, models, behaviors
- Spawn probabilities by depth

**CombatVisualSystem.js** (NEW):
- Battle arena creation
- Animation controllers
- Damage calculation display
- Victory/defeat handling

**Helper.js** (MODIFY):
- Add combat stats
- Apply specialty bonuses
- Apply talent multipliers
- Ensure displayName used everywhere

**Underground.js** (MODIFY):
- Hook combat visual system
- Spawn varied creatures from library
- Show battle when encounter occurs

---

## Estimated Complexity

**Creature Models**: 5-8K tokens (20 varieties × 250-400 tokens each)
**Combat Visuals**: 4-6K tokens
**Helper Combat Stats**: 2-3K tokens
**Display Name Fix**: 1K tokens

**Total**: ~12-18K tokens

---

## Priority Order

1. **Display Name Fix** (1K) - Quick win
2. **Helper Combat Stats** (2-3K) - Enables meaningful fights
3. **Combat Visuals** (4-6K) - Shows what's happening
4. **Creature Varieties** (5-8K) - Visual diversity

---

**Ready for implementation when token budget allows!**

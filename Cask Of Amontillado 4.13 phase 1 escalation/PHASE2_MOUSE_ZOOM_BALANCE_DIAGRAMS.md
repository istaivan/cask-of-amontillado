# Phase 2: Mouse Zoom & Balance of Power Diagrams

## Overview
Added mouse wheel zoom control and two vintage-style balance diagrams inspired by 19th-century wine scales and Dune (1992) force displays.

---

## Mouse Controls Enhancement

### Fixed Mouse Rotation
- **Issue**: Planet wasn't rotating despite mouse drag
- **Fix**: Added `e.preventDefault()` to mouse handlers to prevent interference
- **Rotation**: Drag to rotate planet (X/Y axis, clamped latitude)
- **Cursor Feedback**: Changes to "grabbing" during drag

### Mouse Wheel Zoom ⚙️
- **Zoom In**: Scroll down (closer to planet)
- **Zoom Out**: Scroll up (further from planet)
- **Range**: 50-150 units (default: 80)
- **Method**: Moves camera along viewing direction vector
- **Smooth**: Continuous adjustment, no stuttering

**Implementation**:
```javascript
const delta = e.deltaY;
this.mouseControls.cameraDistance += delta * zoomSpeed;
// Clamp and update camera position
```

---

## Balance of Power Diagrams

### 1. Wine Scales (19th Century Style) ⚖️🍷

**Location**: Below tactical minimap

**Visual Design**:
- **Ornate Stand**: Brown pedestal (viniculture theme)
- **Gold Balance Beam**: Tilts based on force ratio
- **Hanging Chains**: Gray chains suspending casks
- **Wine Casks**: Wooden barrels with metal bands

**Mechanics**:
- **Left Cask (Green)**: HOUSE FORTUNATO (Allied forces)
- **Right Cask (Red)**: HOUSE MONTRESSOR (Enemy forces)
- **Tilt Angle**: `(allyRatio - 0.5) * 0.5` radians (max ±0.25)
- **Cask Height**: Varies with tilt (winning side sinks, losing rises)

**Cask Details**:
- Brown wood texture (`#8B4513`)
- Three metal bands (`#444444`)
- Colored side indicators (green/red)
- White text showing force count

**Canvas Size**: 280×120px

---

### 2. Dune-Style Force Histogram 🏛️

**Location**: Below wine scales

**Visual Design** (Inspired by Dune 1992):
- **Header**: "HOUSE FORTUNATO" (green) vs "HOUSE MONTRESSOR" (red)
- **Unit Icons**: Small symbols in ordered rows
- **Totals**: Displayed at bottom

**Allied Forces (Left, Green)**:
- **Mechas**: Green squares (8×8px)
- **Tanks**: Green circles (4px radius)
- **Creatures**: Green triangles (8×8px)
- **Layout**: 12 units per row, stacked vertically

**Enemy Forces (Right, Red)**:
- **Generic Units**: Red diamonds (8×8px)
- **Count**: Enemy strength ÷ 10 (scaled for display)
- **Layout**: 12 units per row, right-aligned

**Display Logic**:
```javascript
// Max 100 enemy icons to prevent overflow
for (let i = 0; i < Math.min(enemyUnits, 100); i++) {
  // Draw diamond at calculated position
}
```

**Canvas Size**: 280×100px

---

## Thematic Integration

### House Names (Cask of Amontillado Reference)
- **HOUSE FORTUNATO**: The protagonist's allies
- **HOUSE MONTRESSOR**: The enemy (narrator's house in story)
- **Wine Theme**: Connects to Amontillado wine production system

### Dune 1992 Homage
- **Spinning Planet**: Check! (mouse rotation)
- **Force Icons**: Ordered rows like Atreides vs Harkonnen
- **House Names**: Similar dramatic presentation
- **Strategic Overview**: Same tactical purpose

### 19th Century Aesthetic
- **Wine Scales**: Period-appropriate measuring device
- **Ornate Details**: Gold beam, chains, wooden stand
- **Viniculture**: Ties to game's wine production mechanic

---

## Technical Implementation

### Minimap Container Structure
```
minimap (top-right)
├── Tactical Map Header
├── Planet Canvas (300×260)
├── Balance of Power Section
│   ├── Wine Scales Canvas (280×120)
├── House Comparison Section
│   ├── House Headers (Fortunato vs Montressor)
│   └── Force Histogram Canvas (280×100)
```

### Update Frequency
- **Minimap**: Every frame (rotation sync)
- **Balance Diagrams**: Every frame (force counts change)
- **Performance**: Canvas-based, very efficient

### Force Calculation
```javascript
// Allies
const allyForces = mechas + tanks + creatures;

// Enemies
const enemyForces = continents
  .filter(c => c.controlledBy !== 'player')
  .reduce((sum, c) => sum + c.enemyStrength, 0);

// Ratio
const allyRatio = allyForces / (allyForces + enemyForces);
```

---

## Visual Examples

### Wine Scales Behavior
```
Player Winning (70% forces):
    ┌─────┐              ┌─────┐
    │ 🟩  │             ╱│ 🟥  │
    │ 70  │            ╱ │ 30  │
    └─────┘   ═══════╱   └─────┘
       ↓              ↑
   (Heavy, sinks)  (Light, rises)

Balanced (50% forces):
    ┌─────┐              ┌─────┐
    │ 🟩  │              │ 🟥  │
    │ 50  │ ══════════   │ 50  │
    └─────┘              └─────┘
```

### Force Histogram Layout
```
HOUSE FORTUNATO           HOUSE MONTRESSOR
■ ■ ■ ■ ■ ■ ■ ■ ■ ■ ■ ■   ◆ ◆ ◆ ◆ ◆ ◆ ◆ ◆ ◆ ◆ ◆ ◆
■ ■                       ◆ ◆ ◆ ◆ ◆ ◆ ◆
● ● ● ● ● ●               ◆ ◆ ◆ ◆
▲ ▲ ▲ ▲ ▲ ▲ ▲ ▲ ▲         ◆ ◆ ◆ ◆ ◆ ◆ ◆ ◆

Total: 35                        Total: 440
```

---

## Files Modified

### Core Systems
- `/Phase2System.js` - Mouse zoom, balance diagrams, rendering

### New Methods Added
- `renderBalanceDiagrams()` - Master update call
- `renderWineScales()` - 19th century scales with casks
- `drawWineCask()` - Wine barrel rendering helper
- `renderForceHistogram()` - Dune-style unit display

### Enhanced Methods
- `setupMouseControls()` - Added wheel zoom, preventDefault
- `cleanupMouseControls()` - Remove wheel listener
- `createPhase2Minimap()` - Create additional canvases
- `update()` - Call diagram rendering each frame

---

## Mouse Control Summary

**Drag**: Rotate planet (X/Y axis)
**Scroll Up**: Zoom out (max 150 units)
**Scroll Down**: Zoom in (min 50 units)
**Default**: 80 units from planet center

---

## Balance Display Benefits

### Strategic Information
- **At-a-glance**: Instantly see force balance
- **Dual Representation**: Both scales and histogram
- **Real-time**: Updates as forces change
- **Thematic**: Fits game's 19th-century aesthetic

### Visual Clarity
- **Scales**: Emotional/intuitive (winning side "weighs more")
- **Histogram**: Tactical/precise (exact unit counts)
- **Colors**: Green (ally) vs Red (enemy) consistent
- **Icons**: Different shapes for unit types

### Dune Homage
- Spinning planet with mouse rotation ✓
- House-based force comparison ✓
- Ordered unit icons in rows ✓
- Dramatic presentation style ✓

---

**Phase 2 now features smooth mouse-controlled exploration plus beautiful vintage-style balance displays that show the tide of war between House Fortunato and House Montressor!** ⚖️🍷🌍

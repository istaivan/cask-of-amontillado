# Phase 2 UI Cleanup - Hide Phase 1 Elements

## Overview
When transitioning to Phase 2 (Planetary Conquest), Phase 1 UI elements that are no longer relevant are now hidden. Only the planet, Phase 2 forces, and Phase 2 HUD remain visible.

## Hidden Elements in Phase 2

### 1. Underground Terrain Grid
**What:** The large brown soil/dirt grid showing the 100km x 80km underground cross-section
**Why:** Phase 2 takes place on the planet surface and in orbit - underground depth is no longer relevant
**Implementation:** `Underground.hide()` method sets all dirt and tunnel meshes to `visible = false`

### 2. Helper Progress Bars
**What:** The depth tracking UI showing each helper's progress from 0km to 70km
**Why:** In Phase 2, units are mechas/tanks fighting on continents, not diggers measuring depth
**Implementation:** `helpers-progress` element set to `display: none`

### 3. Phase 1 Minimap
**What:** The 3D minimap showing underground depth grid with vertical depth lines and helper positions
**Why:** Shows Phase 1 underground topology which doesn't apply to Phase 2 planetary surface battles
**Implementation:** `Minimap.hide()` method sets minimap container to `display: none`
**Note:** Could be replaced with a Phase 2 tactical map showing continents/forces in future update

### 4. General Phase 1 UI
**What:** Game UI elements like psionic range, active helpers count, etc.
**Why:** Different stats are tracked in Phase 2 (combat effectiveness, conquest progress, forces)
**Implementation:** `game-ui` element set to `display: none`

## Visible in Phase 2

### Planet
- Spherical planet (40km radius)
- 5-7 procedural continents (vector graphics style)
- Positioned at y: -100 (centered in view)

### Forces
- Player Mechas (transformed from helpers)
- Player Tanks (transformed from helpers)
- Battle Creatures (transformed from psychic creatures)
- Enemy forces on continents

### Phase 2 HUD
- Combat effectiveness display
- Conquest progress percentage
- Forces count (mechas, tanks, creatures)
- Continent status
- Random events notifications

## Code Changes

### Files Modified

#### `/Underground.js`
Added methods:
- `hide()` - Sets all terrain meshes to invisible
- `show()` - Restores terrain mesh visibility
- `isVisible` property to track state

#### `/Minimap.js`
Added methods:
- `hide()` - Hides minimap container
- `show()` - Shows minimap container

#### `/Phase2System.js`
**`startPhase2()` enhancements:**
- Calls `gameManager.underground.hide()` to hide terrain
- Calls `window.gameInstance.minimap.hide()` to hide minimap
- Updated `showPhase2UI()` to hide `helpers-progress` element

#### `/main.js`
**`returnToTitle()` enhancements:**
- Hides `phase2-hud` when returning to title
- Restores Phase 1 UI visibility:
  - `game-ui` → `display: block`
  - `helpers-progress` → `display: block`
  - `minimap` → `display: block`
- Ensures clean state for next game session

## Testing Checklist

- [ ] Phase 1 starts with underground terrain visible
- [ ] Phase 1 minimap shows depth grid correctly
- [ ] Phase 1 helper progress bars update as diggers progress
- [ ] Transition to Phase 2 hides underground terrain
- [ ] Transition to Phase 2 hides minimap
- [ ] Transition to Phase 2 hides helper progress bars
- [ ] Phase 2 shows only planet and forces
- [ ] Phase 2 HUD displays combat stats
- [ ] Return to title restores Phase 1 UI elements
- [ ] Starting new game after Phase 2 shows all Phase 1 elements

## Future Enhancements

### Phase 2 Tactical Minimap (Optional)
Could replace the Phase 1 minimap with a Phase 2 version showing:
- Top-down view of planet
- Continent ownership colors (blue = player, red = enemy)
- Unit positions as dots
- Battle markers

**Implementation approach:**
1. Create `MinimapPhase2` class or add mode to existing Minimap
2. Show 2D orbital view of planet
3. Color continents based on ownership
4. Show unit counts per continent
5. Toggle visibility based on current phase

### Camera Controls
- Add orbital camera rotation in Phase 2 (WASD or mouse drag)
- Zoom in/out to see battles up close
- Click continents to focus camera

### Enhanced HUD
- Unit health bars above mechas/tanks
- Damage numbers on hits
- Continent capture progress bars
- Event timeline/history

# Phase 2: Pendulum Physics & Enhanced Mouse Controls

## Overview
Implemented smooth pendulum-like animation for Victorian wine balance scales with spring physics, and verified/enhanced mouse controls for planet rotation and zoom.

---

## 1. Wine Scale Pendulum Physics ⚖️🔄

### Animation System
Added spring-mass-damper physics for realistic swinging motion when force balance changes.

**New Properties** (in constructor):
```javascript
this.scalesAnimation = {
  currentTiltAngle: 0,      // Current animated tilt angle
  targetTiltAngle: 0,       // Target tilt angle based on forces
  velocity: 0,              // Angular velocity for physics
  damping: 0.15,            // How much velocity dampens (0-1, lower = more swing)
  stiffness: 0.08           // Spring force strength (0-1, higher = faster return)
}
```

### Physics Update Method
**`updateScalesAnimation(deltaTime)`**
- Calculates spring force using Hooke's law: `F = k * displacement`
- Applies force to velocity
- Applies damping to simulate air resistance
- Updates tilt angle position
- Clamps to prevent extreme swings (±0.5 radians)

**Physics Behavior:**
- **Low damping (0.15)**: Allows realistic swinging/oscillation
- **Low stiffness (0.08)**: Gradual return to equilibrium
- **Result**: Smooth, weighted pendulum motion when forces change

### Integration
**In `renderWineScales()`:**
- Sets `targetTiltAngle` based on force ratio
- Uses animated `currentTiltAngle` for rendering (not instant target)
- Scales tilt realistically with spring physics

**In `update()` loop:**
- Calls `updateScalesAnimation(deltaTime)` every frame
- Smooth 60fps animation independent of force changes

---

## 2. Fixed Balance Physics Direction 🔧

### Problem
Wine scales tilted opposite to physics:
- Heavy side (550 units) was lifting UP
- Light side (3 units) was pulling DOWN
- **Backwards from real-world weight behavior**

### Solution
**Changed tilt calculation:**
```javascript
// OLD (incorrect):
const tiltAngle = (allyRatio - 0.5) * 0.6;

// NEW (correct):
const tiltAngle = -(allyRatio - 0.5) * 0.6; // Negative for correct physics
```

**Result:**
- Heavier side now tilts DOWN
- Lighter side lifts UP
- Matches real balance scale physics ✓

---

## 3. Enhanced Mouse Controls 🖱️🌍

### Existing Controls Verified
All mouse controls already fully implemented:

**Planet Rotation (Drag):**
- Click and drag to rotate planet
- X-axis (latitude): Vertical mouse movement
- Y-axis (longitude): Horizontal mouse movement
- Latitude clamped to ±90° to prevent flipping
- Cursor changes: `grab` → `grabbing`

**Mouse Wheel Zoom:**
- Scroll up: Zoom out (max 150 units)
- Scroll down: Zoom in (min 50 units)
- Default: 80 units from planet center
- Maintains viewing angle during zoom
- Smooth camera repositioning

**Cursor Feedback:**
- Default in Phase 2: `grab` cursor
- While dragging: `grabbing` cursor
- After release: Returns to `grab`

### Camera Update System

**New Method: `updateCameraPosition()`**
- Called every frame in update loop
- Maintains camera distance from planet center (0, -100, 0)
- Preserves viewing direction during zoom
- Ensures smooth camera behavior

**Flow:**
```
1. Get planet center position (0, -100, 0)
2. Get current camera viewing direction
3. Normalize and scale by mouseControls.cameraDistance
4. Position camera along that vector
5. Look at planet center
```

---

## 4. Event Handling

### Mouse Event Handlers

**`onMouseDown(e)`:**
- Start dragging
- Store initial mouse position
- Change cursor to 'grabbing'
- Prevent default

**`onMouseMove(e)`:**
- Calculate delta movement
- Update planet rotation angles
- Apply rotation to planet mesh
- Clamp latitude to prevent gimbal lock
- Prevent default

**`onMouseUp(e)`:**
- Stop dragging
- Restore cursor to 'grab'

**`onWheel(e)`:**
- Calculate zoom delta
- Adjust camera distance (50-150 range)
- Update camera position along view vector
- Prevent default (disable page scroll)

### Cleanup

**`cleanupMouseControls()`:**
- Removes all event listeners
- Called on Phase 2 end/victory
- Resets cursor to default
- Prevents memory leaks

---

## 5. Integration Summary

### Update Loop Changes
```javascript
update(deltaTime) {
  // ... existing updates ...
  
  this.updateScalesAnimation(deltaTime);  // ← NEW: Spring physics
  this.updateCameraPosition();            // ← NEW: Smooth camera
  
  // ... render calls ...
}
```

### Visual Improvements
**Balance Scales:**
- Smooth swinging when force ratio changes
- Realistic pendulum motion with overshoot
- Gradual settling to new equilibrium
- Physical weight behavior (heavy down, light up)

**Camera Controls:**
- Intuitive planet rotation (grab and drag)
- Smooth mouse wheel zoom
- Proper cursor feedback
- Prevents page scrolling during interaction

---

## Technical Details

### Spring Physics Constants
- **Damping (0.15)**: Reduces velocity by 15% per frame
  - Lower = more swinging/oscillation
  - Higher = faster settling
  
- **Stiffness (0.08)**: Spring force multiplier
  - Lower = slower return to target
  - Higher = snappier response

- **Max Tilt (±0.3 rad)**: ~17° tilt in each direction
  - Dramatic but not excessive
  - Clamped at ±0.5 rad for safety

### Camera Zoom Behavior
- **Distance range**: 50-150 units
  - Close enough to see detail
  - Far enough for strategic overview
  
- **Zoom speed**: 0.1 units per wheel tick
  - Smooth, controllable zooming
  - Not too fast or slow

---

## User Experience

### What Players See

**Balance Scales:**
1. Forces change (battle, conquest, spawn)
2. Scales smoothly swing to new position
3. Pendulum overshoots slightly
4. Gradually settles at new equilibrium
5. Heavier side visibly weighs down

**Mouse Controls:**
1. Hover over planet → cursor shows 'grab'
2. Click and drag → cursor shows 'grabbing', planet rotates
3. Release → cursor back to 'grab'
4. Scroll wheel → smooth zoom in/out
5. All interactions feel responsive and natural

---

## Benefits

### Immersion
- Realistic physics increases believability
- Smooth animations feel polished
- Intuitive controls (grab/drag metaphor)

### Strategic Feedback
- Scales animate when force balance shifts
- Visual confirmation of combat outcomes
- Immediate feedback on unit spawns/deaths

### Player Control
- Full 3D planet inspection
- Zoom to see details or overview
- Natural, responsive interaction

---

## Code Locations

**Modified Files:**
- `/Phase2System.js` - Added spring physics, camera update, cursor setup
- `/GameManager.js` - (Previous) Transparent Phase 2 notifications

**Key Methods:**
- `updateScalesAnimation(deltaTime)` - Spring physics simulation
- `updateCameraPosition()` - Camera distance maintenance
- `setupMouseControls()` - Event listeners (already existed)
- `cleanupMouseControls()` - Cleanup (already existed)
- `renderWineScales()` - Uses animated tilt angle

---

**The Victorian wine balance scales now swing with realistic physics when power shifts, and players have full mouse control over planet rotation and zoom for strategic observation!** ⚖️🖱️🌍✨

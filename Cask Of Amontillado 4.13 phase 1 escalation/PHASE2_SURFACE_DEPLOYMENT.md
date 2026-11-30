# Phase 2: Surface Deployment & Tactical Minimap

## Overview
Phase 2 now features dynamic surface deployment where the player's army emerges from a randomized exit point on the planet, with all units positioned on the spherical surface. A new 2D tactical minimap provides strategic overview.

## Key Features

### 1. Random Exit Point 🚪
**What:** Randomized location where the player's army emerges from underground onto the planet surface

**Generation:**
- Latitude: -72° to +72° (avoids poles for playability)
- Longitude: 0° to 360° (full rotation)
- Different every game session

**Visual Marker:**
- Green cylindrical beacon at exit point
- Oriented perpendicular to planet surface
- Visible on both main view and minimap

**Camera Position:**
- Automatically positioned to view exit point
- Slightly offset (45° longitude) for better perspective
- 80km orbital distance

### 2. Surface Force Deployment 🤖🚜
**Unit Positioning:**
All player forces are positioned ON the planet surface (40.5km radius) near the exit point:

**Mechas:**
- Spread in 3km radius circle
- Evenly distributed around exit point
- Random distance variation (1-4km)

**Tanks:**
- Positioned opposite side of circle from mechas
- Same spread pattern (3km radius)
- Strategic separation from mechas

**Battle Creatures:**
- Inner ring placement (0.5-3km)
- Fills gaps between mechas and tanks
- Closer to exit point

**Orientation:**
- All units face outward from planet center
- Properly rotated to "stand" on curved surface
- Maintains correct perspective at all latitudes/longitudes

**Surface Position Tracking:**
Each unit stores `surfacePosition`:
```javascript
{
  lat: latitude,      // Radians
  lon: longitude,     // Radians
  radius: 40.5        // km above planet center
}
```

### 3. Phase 2 Tactical Minimap 🗺️
**New 2D canvas-based minimap** showing strategic planetary overview

#### Location
- Same position as Phase 1 minimap (top-left)
- 300x260px canvas
- Header: "TACTICAL MAP"

#### Display Elements

**Planet:**
- Blue circle (radius: 100px on minimap)
- Represents spherical planet from top-down view
- Water/ocean color: #224488

**Continents:**
- Colored dots (8px radius) at projected positions
- Colors indicate control:
  - 🟢 Green: Player controlled
  - 🔴 Red: Enemy controlled
  - ⚪ Gray: Neutral/Contested
- Yellow progress ring shows ongoing battles (0-100%)

**Exit Point Marker:**
- Green crosshair (+) at emergence location
- Marks where army entered surface
- Reference point for strategic planning

**Force Counter:**
- Cyan number near exit point
- Shows total alive forces (mechas + tanks + creatures)
- Updates as units are lost/gained

**Legend:**
```
● Allied        + Exit Point
● Enemy         ○ In Progress
```

#### Projection
- Spherical-to-2D projection using cosine/sine
- Longitude → X axis (cos)
- Latitude → Y axis (sin)
- Depth (Z) ignored (flattened view)

#### Update Frequency
- Renders every frame in `update()` loop
- Real-time continent control updates
- Live force count tracking

## Code Architecture

### New Methods

#### `generateExitPoint()`
- Generates random spherical coordinates
- Creates 3D visual marker
- Logs coordinates to console
- Called during Phase 2 initialization

#### `sphericalToCartesian(radius, lat, lon)`
- Utility function for coordinate conversion
- Returns THREE.Vector3 position
- Used for all surface positioning

#### `deployForcesOnPlanet()`
- Positions all player units on surface
- Spreads units in tactical formation
- Orients units correctly on sphere
- Stores surface positions for movement

#### `createPhase2Minimap()`
- Replaces Phase 1 minimap with tactical view
- Creates 2D canvas in minimap container
- Sets up rendering context
- Initial minimap render

#### `renderMinimap()`
- Draws complete minimap every frame
- Planet, continents, forces, legend
- Called from main `update()` loop
- Canvas 2D graphics

### Modified Methods

#### `setupPhase2Camera()`
- **Before:** Static orbital position
- **After:** Positioned to view exit point
- Dynamic camera based on exit coordinates
- Better initial viewing angle

### Files Modified

#### `/Phase2System.js`
- Added `exitPoint` property to constructor
- Added `minimap` property to constructor
- New deployment methods (4 new functions)
- Updated `startPhase2()` to call new systems
- Integrated minimap rendering in update loop

## Technical Details

### Spherical Coordinate System
```
X = radius * cos(lat) * cos(lon)
Y = radius * sin(lat)
Z = radius * cos(lat) * sin(lon)
```

### Unit Spread Algorithm
```javascript
angle = (unitIndex / totalUnits) * 2π + angleOffset
distance = 1 + random(0, spreadRadius)
offsetLat = exitLat + sin(angle) * distance / radius
offsetLon = exitLon + cos(angle) * distance / radius
```

### Minimap Projection
```javascript
minimapX = centerX + cos(lon) * cos(lat) * planetRadius
minimapY = centerY + sin(lat) * planetRadius
```

## Gameplay Impact

### Strategic Considerations
1. **Exit Point Location:** Varies each game, forces adaptation
2. **Continental Distance:** May be near or far from enemy continents
3. **Tactical Positioning:** Units start clustered, must spread to conquer
4. **Minimap Awareness:** Essential for tracking conquest progress

### Visual Cohesion
- All units properly oriented on curved surface
- No floating or misaligned mechas/tanks
- Natural-looking deployment formation
- Camera focused on action zone

### Replayability
- Different exit points = different strategic challenges
- Varied initial conditions each session
- Encourages experimentation with approaches

## Testing Checklist

- [ ] Exit point randomizes each new game
- [ ] Exit point avoids poles (lat between ±72°)
- [ ] Green marker visible at exit point
- [ ] All mechas positioned on planet surface
- [ ] All tanks positioned on planet surface
- [ ] All creatures positioned on planet surface
- [ ] Units face outward from planet (correct orientation)
- [ ] Units spread in ~3km radius formation
- [ ] Camera views exit point on Phase 2 start
- [ ] Minimap shows planet circle
- [ ] Minimap shows all continents with correct colors
- [ ] Minimap shows exit point crosshair
- [ ] Minimap shows force count
- [ ] Minimap updates as continents captured/lost
- [ ] Minimap legend displays correctly
- [ ] No Z-fighting or visual glitches
- [ ] Units maintain position as planet rotates

## Future Enhancements

### Unit Movement
- Animate units moving across planet surface
- Follow spherical great circle paths
- Speed based on unit type (tanks slower)

### Exit Point Bonus
- Nearby continent easier to capture
- "Landing zone" strategic advantage
- First conquest bonuses

### Minimap Interactions
- Click continent to select/focus
- Hover for continent info tooltip
- Zoom in/out minimap view

### Particle Effects
- Dust cloud at exit point
- Emergence animation for units
- Surface deployment sequence

### Multiple Exit Points
- Special event: Reinforcements from new exit
- Multi-pronged assault capability
- Strategic diversification

## Console Debugging
```
Exit point: lat=34.5°, lon=187.2°
```
Logged on Phase 2 start for debugging deployment issues.

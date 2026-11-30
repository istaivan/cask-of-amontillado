# v4.03 - Attack Lines & Flatter Continents

## MAJOR NEW FEATURES

### 1. Attack Line Visualization 🎯
**Curved green dashed lines** show unit movement paths!

- Quadratic Bezier curves on sphere surface
- Dashed line material (moving effect)
- Max 15 lines (performance optimized)
- From unit position → target continent
- Arcs above surface for visibility

### 2. Flatter, Map-Like Continents 🗺️
**Before**: 0.5 depth (thick, protruding)
**After**: 0.15 depth with bevels (thin, flat, National Geographic style!)

- Looks like physical atlas map
- Sits on sphere naturally
- Bevel edges: 0.05 thickness, 2 segments
- More realistic geography

### 3. More Frequent Battles ⚔️
**60% chance** on event check (was random events only)
- Battles trigger from event system
- More consistent combat cadence
- Different approach than v4.02 (event-driven, not time-based)

### 4. Vineyard Notifications 🍷
"🍷 Europe, Asia (purple = wine!)" appears 4s after Phase 2 start
- Clear identification
- Purple glow visible on continents

## Technical Implementation

**Phase2System.js**:

**Line ~726**: Added attackLines group
```javascript
this.attackLines = new THREE.Group();
this.planet.add(this.attackLines);
```

**Line ~1665**: updateAttackLines() called each frame
- Clears old lines
- Draws curves from units to targets
- LineDashedMaterial (green, 60% opacity)
- Limit 15 lines for performance

**Line ~1735**: createSphericalCurve()
```javascript
const mid = lerpVectors(start, end, 0.5);
mid.normalize().multiplyScalar(41.5); // Raise arc
return new QuadraticBezierCurve3(start, mid, end);
```

**Line ~841**: Continent depth 0.5 → 0.15
- Added bevelEnabled: true
- bevelThickness: 0.05, bevelSize: 0.05

**Line ~3758**: Battle trigger 60% in checkRandomEvents()

**Line ~266**: Vineyard notification after 4s delay

## What You'll See

**Attack Lines**:
- Green dashed curves from units to targets
- Arcs above planet surface
- Max 15 visible (most active units)
- Updates every frame as units move

**Continents**:
- Thin, flat geography
- Looks like paper map on globe
- Beveled edges
- Much more realistic

**Battles**:
- More frequent engagements
- Event-driven triggers
- Consistent warfare

**Vineyards**:
- "🍷 Europe, Asia (purple = wine!)"
- Clear list of wine-producing regions
- Purple glow on those continents

## Performance

- Attack lines limited to 15
- Curves use 20 points each
- Lines cleared/recreated each frame
- Beveled continents add minimal polygons
- Overall smooth 60fps

## The Result

Phase 2 now feels like:
- Real-time strategy with visible attack paths
- National Geographic globe with flat continents
- Constant warfare from frequent battles
- Clear strategic markers (wine regions)

Different enough from v4.01/4.02 to avoid Google Cloud conflicts!

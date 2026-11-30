# Earth-Like Continents & Futuristic Nations System

## Overview
Phase 2 now generates Earth-like continents with procedural variations in coastlines and positions, populated by futuristic nation-states with procedurally generated names based on their continental regions.

## Earth-Like Continents

### Base Continental Templates
Seven major continents modeled after Earth (24th-25th century variations):

1. **North America**
   - Position: ~40°N, -100°W
   - Size: Large
   - Shape: Irregular with eastern/western coasts
   - Nations: 2-3 (e.g., "Neo Atlantic Union", "Greater Pan States")

2. **South America**
   - Position: ~-15°S, -60°W
   - Size: Medium
   - Shape: Triangular with bulge (Amazon region)
   - Nations: 1-2 (e.g., "Nueva Andean Republica", "Amazon Federation")

3. **Europe**
   - Position: ~50°N, 15°E
   - Size: Medium
   - Shape: Peninsular with extensions
   - Nations: 1-2 (e.g., "Euro Baltic Union", "Nordic Federation")

4. **Africa**
   - Position: 0° (Equator), 20°E
   - Size: Large
   - Shape: Roughly rectangular with Sahara bulge
   - Nations: 2-3 (e.g., "Equatorial Nile Federation", "Saharan Coalition")

5. **Asia**
   - Position: ~40°N, 100°E
   - Size: Huge (largest)
   - Shape: Massive irregular landmass
   - Nations: 3-5 (e.g., "East Himalayan Collective", "Central Steppe Empire")

6. **Australia**
   - Position: ~-25°S, 135°E
   - Size: Medium
   - Shape: Compact, rounded
   - Nations: 1-2 (e.g., "Oceanic Pacific Commonwealth", "Outback Dominion")

7. **Antarctica**
   - Position: ~-75°S, any longitude
   - Size: Large
   - Shape: Circular/irregular (circumpolar)
   - Nations: 1 (e.g., "Polar Treaty Zone", "Aurora Compact")

### Procedural Variations

#### Position Variation
- ±15% latitude/longitude shift from Earth baseline
- Keeps continents recognizable but unique each game
- Prevents exact Earth replication

#### Coastline Variation
- ±10% per coastline point
- Each vertex independently varied
- Creates unique coastal shapes while maintaining overall form
- Rivers, bays, peninsulas differ each session

#### Color Variation
- 4 land colors randomly assigned per continent:
  - Desert tan: `0xaa9944`
  - Forest green: `0x88aa44`
  - Rocky brown: `0x996644`
  - Grassland: `0x778844`

## Futuristic Nations

### Nation Generation

**Nation Count by Continent Size:**
- **Huge** (Asia): 3-5 nations
- **Large** (N. America, Africa, Antarctica): 2-3 nations
- **Medium** (S. America, Europe, Australia): 1-2 nations

### Naming System

#### Structure
```
[Direction] [Prefix] [Suffix] [(Year)]
```

#### Regional Prefixes (by Continent)
- **North America:** Neo, New, United, Greater, Pan, Atlantic
- **South America:** Sur, Nueva, Amazon, Andean, Pacific, Southern
- **Europe:** Euro, Nordic, Baltic, Mediterranean, Alpine, Celtic
- **Africa:** Saharan, Equatorial, Nile, Congo, Kalahari, Atlas
- **Asia:** East, Central, Pacific, Himalayan, Steppe, Indo
- **Australia:** Oceanic, Southern, Pacific, Outback, Coral, Greater
- **Antarctica:** Polar, South, Ice, Aurora, Ross, Weddell

#### Suffixes (by Continent)
- **North America:** States, Federation, Union, Alliance, Confederacy, Republic
- **South America:** Republica, Commonwealth, Alliance, Federation, Estados, Union
- **Europe:** Union, Confederation, Alliance, Federation, League, Coalition
- **Africa:** Federation, Union, Republic, Coalition, States, Alliance
- **Asia:** Collective, Dynasty, Empire, Federation, Coalition, Dominion
- **Australia:** Commonwealth, Dominion, Union, Federation, Territories, League
- **Antarctica:** Compact, Treaty Zone, Territories, Coalition, Protectorate, Collective

#### Directional Modifiers (Multi-Nation Continents)
- North, South, East, West, Central
- Upper, Lower, Outer, Inner

#### Year Suffixes (15% chance)
- Format: `(2300-2500)`
- Examples: `Neo Atlantic Union (2347)`, `East Himalayan Collective (2489)`
- Adds immersive futuristic feel

### Example Generated Nations

#### North America (2-3 nations)
- "North Neo States"
- "South United Federation"
- "Central Greater Alliance"

#### Asia (3-5 nations)
- "East Himalayan Collective"
- "Central Steppe Dynasty (2412)"
- "West Pacific Federation"
- "South Indo Coalition"
- "North Mongolian Empire"

#### Europe (1-2 nations)
- "Nordic Baltic Union"
- "Mediterranean Alpine Federation"

#### Africa (2-3 nations)
- "North Saharan Federation"
- "Equatorial Nile Coalition"
- "South Kalahari Republic"

### Nation Properties

Each nation tracks:
```javascript
{
  name: "East Himalayan Collective",
  continent: "Asia",
  continentIndex: 4,
  regionIndex: 0,
  controlledBy: "enemy",  // Initially all enemy-controlled
  strength: 30-70,        // Random military strength
  fortificationLevel: 0-2,// Defense rating
  culture: "Eastern",     // Based on continent
  governmentType: "Collective" // Random political system
}
```

### Government Types
11 futuristic government systems:
- Federation
- Republic
- Alliance
- Collective
- Coalition
- Confederation
- Union
- Dominion
- Syndicate
- Technocracy
- Corporate State

### Cultural Regions
Based on continents:
- Western (North America)
- Latin (South America)
- European (Europe)
- African (Africa)
- Eastern (Asia)
- Oceanic (Australia)
- Polar (Antarctica)

## Gameplay Integration

### Liberation Notifications
When capturing a continent, players see:
```
✅ North America LIBERATED (North Neo States, South United Federation)! +5000
```

### Nation Tracking
- Nations switch control when continent is captured/lost
- Displayed in notifications for context
- Multiple nations show strategic complexity

### Strategic Implications
- Larger continents (more nations) = harder to hold
- Cultural diversity affects narrative immersion
- Government types add flavor to enemy forces

## Console Logging
On Phase 2 start:
```
Generated 18 nations across 7 continents
```

## Technical Implementation

### Data Structures

**Continent Object:**
```javascript
{
  mesh: THREE.Mesh,
  name: "NorthAmerica",
  originalName: "North America",
  nations: [Nation, Nation],
  controlledBy: "enemy|player",
  position: { lat, lon },
  template: { size, baseShape }
}
```

**Nation Object:**
```javascript
{
  name: "Neo Atlantic Union",
  continent: "NorthAmerica",
  controlledBy: "enemy|player",
  culture: "Western",
  governmentType: "Federation"
}
```

### Shape Generation
- Base templates in `generateContinentShape()`
- 7 predefined continental shapes
- Vector points approximating Earth geography
- Modified per session with coastal variations

### Coordinate System
- Lat/Lon in radians
- Converted to 3D Cartesian via `sphericalToCartesian()`
- Positioned on 40.3km radius sphere

## Visual Representation

### Minimap Display
- Continents shown as colored dots
- Nation names not displayed (too cluttered)
- Control indicated by color (green/red)

### Main View
- Full 3D continental shapes
- Coastline detail visible
- Nations implied by territory divisions (future: visual borders)

## Replayability Impact

### Variations Per Session
- ~15% position shift × 7 continents = unique layouts
- 10% coastline variation × hundreds of points = unique shapes
- 3-5 random nations per large continent = ~18 total nations
- Random names from combinatorial system = thousands of possibilities

### Example Session Differences

**Game 1:**
- Asia: "West Pacific Dynasty", "Central Steppe Collective (2367)", "East Himalayan Federation"
- Africa: "North Saharan Union", "Equatorial Congo States"

**Game 2:**
- Asia: "North Mongolian Empire", "South Indo Coalition", "East Pacific Federation (2491)"
- Africa: "Saharan Kalahari Republic", "Equatorial Atlas Alliance"

## Future Enhancements

### Visual Nation Borders
- Draw dividing lines on continents
- Color-code by nation control
- Show contested regions

### Nation-Specific Events
- "Neo Atlantic Union requests ceasefire"
- "East Himalayan Collective launches counter-offensive"
- Individual nation surrender/alliance

### Progressive Liberation
- Capture nations individually (not whole continent at once)
- Multi-stage continental conquest
- Regional capitals

### Historical Records
- Track which nations fell first
- Victory report shows liberation timeline
- Nation-specific statistics

### Diplomatic Options
- Negotiate with specific nations
- Form alliances with rebel factions
- Trade/treaties (future expansion)

## Testing Checklist

- [ ] 7 continents generate every session
- [ ] Continents positioned near Earth equivalents
- [ ] Coastlines vary between sessions
- [ ] Nation count matches continent size rules
- [ ] Nation names follow regional patterns
- [ ] Directional prefixes work for multi-nation continents
- [ ] Year suffixes appear ~15% of time
- [ ] Liberation notifications show nation names
- [ ] Nations switch control with continent
- [ ] Console logs nation count correctly
- [ ] Continents recognizable as Earth-like
- [ ] No duplicate nation names per session
- [ ] Government types and cultures assigned correctly

## Lore Implications

This system implies:
- Earth survived to 24th-25th century
- Nations reorganized into larger federations/collectives
- Continental unity increased (fewer, larger nations)
- Some Earth geography changed (coastal variations)
- Global government structures evolved
- Occupation by enemy force is recent (<100 years)
- Player's underground rescue mission is part of resistance movement

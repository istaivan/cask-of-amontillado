# Political Control System Design

## Continent Control Rules

### Control Thresholds
- **Majority Control**: 51%+ of regions = Political control of continent
- **Supermajority**: 67%+ = Strong control, bonus benefits
- **Total Control**: 100% = Maximum benefits, continent fully secured

### Region Conquest
**Small Victory**: Capture 1 region
- Awards: Points, incremental progress
- Effects: Region changes color, garrison established
- Strategic: Opens adjacent regions for attack

**Continent Victory**: Achieve majority (51%+)
- Awards: Continent bonus, HQ relocation option
- Effects: Continent counted as "controlled"
- Strategic: Major morale boost, strategic position

### Visual Representation
**Mixed Control Continents**:
- Regions: Individual colors (green/red/contested yellow)
- Continent border: Dashed if contested, solid if controlled
- Control %: Displayed on continent label
- Histogram: Shows regional breakdown

### Combat Resolution
**Region Battle Outcome**:
1. Units fight until one side eliminated
2. Winner captures region
3. Garrison established (30K-50K strength)
4. Adjacent regions become attackable
5. Check for continent majority flip

**Victory Conditions**:
- Region captured: Garrison > Enemy garrison
- Continent controlled: Own 51%+ regions
- Planet liberated: Control 4+ of 7 continents

## Implementation Requirements

1. **Track region ownership separately from continent**
2. **Calculate continent control % dynamically**
3. **Visual updates for partial conquest**
4. **Garrison system for held regions**
5. **Victory notifications at region + continent levels**


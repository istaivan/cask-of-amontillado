# v4 Implementation Plan - Talent Ranks & Visual Upgrades

## CRITICAL: Token Limit Reached
**Current**: ~189.5K / 190K tokens  
**Remaining**: ~500 tokens

This document outlines the complete implementation needed for v4. Resume in fresh session.

---

## 1. Talent Rank System (Helpers)

### Poe-Era Literary Ranks (1-10)
1. **Longfellow** - Base (1.00x, +0%)
2. **Griswold** - 1.05x (+5%)
3. **Osgood** - 1.10x (+10%)
4. **Willis** - 1.15x (+15%)
5. **Chivers** - 1.20x (+20%)
6. **Whitman** - 1.25x (+25%)
7. **Emerson** - 1.30x (+30%)
8. **Hawthorne** - 1.35x (+35%)
9. **Melville** - 1.40x (+40%)
10. **Ravenskald** - 1.50x (+50%)

### Files to Modify

**Helper.js**:
```javascript
import { selectTalentRank, getTalentRankData, formatHelperName } from './TalentRankSystem.js';

constructor() {
  this.talentRank = selectTalentRank();
  this.talentData = getTalentRankData(this.talentRank);
  this.displayName = formatHelperName(this.name, this.talentRank);
  
  // Apply visual scaling
  this.mesh.scale.multiplyScalar(this.talentData.visualScale);
  
  // Enhanced glow
  this.light.intensity = 3 * this.talentData.glowIntensity;
}

// Digging effectiveness
getDigSpeed() {
  return this.baseDigSpeed * this.talentData.effectiveness;
}
```

**GameManager.js** - Update all helper name displays:
```javascript
showNotification(`${helper.displayName} reached ${depth}km!`);
```

**Phase2System.js** - Generals get talent bonuses:
```javascript
continent.armyStrength += helper.talentData.phaseBonus * 100;
```

---

## 2. Mark Visual Upgrades (Tanks & Terminators)

### "Mark" → "Mk." everywhere

**SurfaceWar.js**:
```javascript
gameManager.showNotification(
  `🤖 Terminator Mk.${this.toRomanNumeral(mark)} deployed!`,
  'danger'
);
```

### Visual Scaling by Mark

**createTank()**:
```javascript
const markScale = 1.0 + (mark - 1) * 0.025; // +2.5% per mark
group.scale.multiplyScalar(markScale);

// Enhanced glow for higher marks
const glowIntensity = 3 + (mark - 1) * 0.15;
light.intensity = glowIntensity;

// Color tint by mark (darker = higher)
const markTint = Math.min(mark / 20, 0.5);
bodyMaterial.emissive = new THREE.Color(markTint, 0, 0);
bodyMaterial.emissiveIntensity = 0.2 + markTint;
```

**createTerminator()**:
```javascript
const markScale = 1.0 + (mark - 1) * 0.03; // +3% per mark
group.scale.multiplyScalar(markScale);

// Glowing red eye intensity
const eyeGlow = 1.0 + (mark - 1) * 0.05;
eyeMaterial.emissiveIntensity = eyeGlow;

// Weapon details for high marks
if (mark >= 10) {
  // Add extra weapon barrels
  // Add armor plating
  // Add glowing energy cores
}
```

---

## 3. Enhanced Visuals Implementation

### Helper Visual Enhancements

**Low Ranks (1-3)**:
- Standard size
- Subtle glow
- Basic color

**Mid Ranks (4-7)**:
- 15-30% larger
- Brighter glow
- Enhanced particle effects
- Slight metallic sheen

**High Ranks (8-10)**:
- 35-50% larger
- Intense glow (pulsing)
- Trail effects when moving
- Golden/prismatic highlights
- Aura sphere around mesh

### Tank Visual Tiers

**Mk.I-V**: Standard gray tanks
**Mk.VI-X**: Reinforced armor plates, dual barrels
**Mk.XI-XV**: Heavy armor, quad barrels, red glow
**Mk.XVI-XX**: Massive siege tanks, glowing energy cores, shield effect

### Terminator Visual Tiers

**Mk.I-V**: Basic red glow
**Mk.VI-X**: Enhanced drills, shoulder weapons
**Mk.XI-XV**: Armor plating, dual-eye scanners
**Mk.XVI-XX**: Battle-scarred chassis, energy shields, plasma weapons

---

## 4. Code Changes Checklist

### Files Created:
- ✅ TalentRankSystem.js (complete)

### Files to Modify:
- [ ] Helper.js - Add talent rank system
- [ ] GameManager.js - Update all helper displays
- [ ] SurfaceWar.js - Change "Mark" → "Mk.", add visual scaling
- [ ] Phase2System.js - Apply talent bonuses to armies
- [ ] index.html - Import TalentRankSystem.js

### Text Replacements:
- [ ] "Mark I" → "Mk.I"
- [ ] "Mark II" → "Mk.II"
- [ ] ... (all 20 marks)
- [ ] helper.name → helper.displayName (everywhere)

---

## 5. Resume Command

When resuming in fresh session:

```
"Continue v4 implementation: Add TalentRankSystem to helpers (Poe-era ranks 1-10),
apply visual scaling, change all 'Mark' to 'Mk.', enhance tank/terminator visuals by mark level.
Use TalentRankSystem.js already created in v4 directory."
```

---

## 6. Testing Checklist

- [ ] Helpers spawn with talent ranks
- [ ] Names show as "Alpha-III (Emerson)"
- [ ] Higher ranks dig faster
- [ ] Higher ranks visually larger/brighter
- [ ] Tanks show "Mk.XII" not "Mark XII"
- [ ] Higher mark tanks/terminators larger
- [ ] Phase 2 armies get talent bonuses
- [ ] All notifications use displayName

---

**Token limit reached - continue in new session!**

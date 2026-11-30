# 🎮 Math Answer Combat Buff System - Complete Guide

## 📋 Table of Contents
1. [Overview](#overview)
2. [Quick Start](#quick-start)
3. [Core Mechanics](#core-mechanics)
4. [Buff Types](#buff-types)
5. [Combat System](#combat-system)
6. [Configuration](#configuration)
7. [Integration](#integration)
8. [Troubleshooting](#troubleshooting)
9. [Developer Notes](#developer-notes)

---

## 🎯 Overview

The Math Answer Combat Buff System transforms correct math answers into powerful combat abilities for your rescue team. Answer questions correctly to build streaks, which grant increasingly powerful buffs that let your helpers fight back against enemies.

### Key Features
- ✅ **4 Unique Buff Types** - Armor, Shield, Wide Shot, Homing Missile
- ✅ **Streak-Based Scaling** - Longer streaks = more powerful buffs
- ✅ **Universal Application** - All helpers (diggers and surface) benefit
- ✅ **Auto-Combat** - Buffed helpers automatically engage enemies
- ✅ **Enhanced Scoring** - Kill enemies for bonus points
- ✅ **Visual Feedback** - Clear indicators for all buff states

### Design Philosophy
- **Educational Reward**: Math mastery = combat power
- **Strategic Depth**: Manage helpers and buffs tactically
- **Visual Clarity**: Always know what's happening
- **Balanced Challenge**: Powerful but not overwhelming

---

## 🚀 Quick Start

### For Players

1. **Start Playing**: Begin game and answer questions
2. **Build Streak**: Answer correctly to increase streak counter
3. **Watch for Buffs**: Look for colored rings around helpers
4. **Enjoy Combat**: Buffed helpers automatically fight enemies
5. **Score Points**: Kills award bonus points (50-300 each)

### For Developers

1. **Files Created**:
   - `/BuffSystem.js` - Core buff management
   - `/config.js` - Configuration constants (modified)
   - `/GameManager.js` - Integration hooks (modified)
   - `/SurfaceWar.js` - Damage calculation (modified)

2. **Import Pattern**:
```javascript
import { BuffSystem } from './BuffSystem.js';
this.buffSystem = new BuffSystem(scene);
```

3. **Trigger Buffs**:
```javascript
// On correct answer
this.buffSystem.applyRandomBuff(helper, streak, gameManager);
```

4. **Update Loop**:
```javascript
// In main update
this.buffSystem.update(deltaTime, helpers, gameManager);
```

---

## ⚙️ Core Mechanics

### Buff Chance Formula
```
Chance = BASE + (STREAK × PER_STREAK)
       = 0.30 + (streak × 0.05)
       = 30% to 80% (capped)

Examples:
Streak 0: 30% chance
Streak 5: 55% chance
Streak 10+: 80% chance
```

### Buff Duration Formula
```
Duration = BASE + (STREAK × PER_STREAK)
         = 10 + (streak × 2) seconds

Examples:
Streak 1: 12 seconds
Streak 5: 20 seconds
Streak 10: 30 seconds
```

### Power Scaling Formula
```
Power = BASE + (STREAK × PER_STREAK)

Armor Example:
Streak 1: 50% + (1 × 5%) = 55% reduction
Streak 5: 50% + (5 × 5%) = 75% reduction
Streak 8+: 50% + (8 × 5%) = 90% reduction (capped)
```

### Helper Selection
```
On Correct Answer:
  Answering Helper: 100% of streak power
  Other Helpers: 50% of streak power
  All Alive Helpers: Independent random roll
```

---

## 🛡️ Buff Types

### 1. ARMOR (Gold Ring)
**Effect**: Reduces incoming damage

**Stats**:
- Base: 50% reduction at streak 1
- Scaling: +5% per streak
- Maximum: 90% at streak 8+
- Duration: 10-30 seconds

**Visual**: Gold rotating ring + golden point light

**Best For**:
- Surface helpers under constant fire
- Protecting valuable helpers
- Extended survival during digging

**Damage Reduction Table**:
| Streak | Reduction | Survival Rate |
|--------|-----------|---------------|
| 1      | 55%       | 2.2x          |
| 3      | 65%       | 2.9x          |
| 5      | 75%       | 4x            |
| 8+     | 90%       | 10x           |

---

### 2. SHIELD (Cyan Ring)
**Effect**: Complete invulnerability

**Stats**:
- Base: 3 seconds
- Scaling: +1 second per streak
- Maximum: 13 seconds at streak 10
- Duration: Varies (3-13s)

**Visual**: Cyan pulsing ring + cyan bright light

**Best For**:
- Last-second saves
- Pushing through danger zones
- Temporary immunity during rescues

**Invulnerability Duration**:
| Streak | Duration | Use Case           |
|--------|----------|--------------------|
| 1      | 4s       | Quick escape       |
| 3      | 6s       | Traverse danger    |
| 5      | 8s       | Extended immunity  |
| 10     | 13s      | Full engagement    |

---

### 3. WIDE SHOT (Orange Ring)
**Effect**: Attack multiple enemies simultaneously

**Stats**:
- Base: 2 targets
- Scaling: +1 target per 2 streaks
- Maximum: 6+ targets at high streak
- Duration: 10-30 seconds
- Fire Rate: Every 1.5 seconds

**Visual**: Orange ring + auto-firing orange tracers

**Best For**:
- Multiple approaching enemies
- Area denial
- Rapid enemy clearing

**Multi-Target Table**:
| Streak | Targets | DPS Multiplier |
|--------|---------|----------------|
| 1      | 2       | 2x             |
| 2      | 3       | 3x             |
| 4      | 4       | 4x             |
| 6      | 5       | 5x             |
| 8+     | 6+      | 6x+            |

---

### 4. HOMING MISSILE (Purple Ring)
**Effect**: High-accuracy guided attacks

**Stats**:
- Base: 70% hit chance
- Scaling: +3% per streak
- Maximum: 97% at streak 9+
- Duration: 10-30 seconds
- Fire Rate: Every 1.5 seconds

**Visual**: Purple ring + auto-firing purple tracers

**Best For**:
- Hard-to-hit targets (terminators)
- Guaranteed kills
- Reliable damage output

**Accuracy Table**:
| Streak | Hit Chance | Effective DPS |
|--------|------------|---------------|
| 1      | 73%        | 0.49x         |
| 3      | 79%        | 0.53x         |
| 5      | 85%        | 0.57x         |
| 9+     | 97%        | 0.65x         |

---

## ⚔️ Combat System

### Target Priority
1. **Distance**: Closest targets first
2. **Availability**: Visible and alive only
3. **Type**: No priority by type

### Target Types & Values

#### Ground Soldiers
- **Health**: 1 hit
- **Points**: +50
- **Spawn**: Surface (gridY > -5)
- **Threat**: Low (single target)

#### Tanks
- **Health**: 2 hits
- **Points**: +200
- **Spawn**: Surface patrol
- **Threat**: High (accurate fire)

#### Terminators
- **Health**: 1 hit
- **Points**: +300
- **Spawn**: Underground (gridY < -5)
- **Threat**: Very high (pursues helpers)

### Auto-Shooting Sequence
```
1. Scan for targets (soldiers, tanks, terminators)
2. Sort by distance (closest first)
3. Select N targets (based on Wide Shot level)
4. Fire tracers from helper position
5. Wait 200ms (travel time)
6. Calculate hit (based on accuracy)
7. Apply damage/kill on hit
8. Award points and notify
9. Wait 1.5s
10. Repeat
```

### Damage Calculation
```
Attack Received:
  Check invulnerability (Shield) → Block 100%
  Calculate base survival:
    + Depth protection (95% if underground)
    + Base evasion (85% on surface)
    + Defender bonus (10% if defender)
    + Terminator penalty (85% if from terminator)
    + Armor bonus (0-90% from buff)
  = Total survival chance (up to 99%)
  
Roll random → Compare to survival chance
  If survived: Show armor notification (if armor helped)
  If hit: Kill helper
```

---

## 🔧 Configuration

### Buff Chance Settings
```javascript
BUFF_CHANCE_BASE: 0.3,          // 30% base
BUFF_CHANCE_PER_STREAK: 0.05,   // +5% per streak
// Max: 80% at streak 10+
```

**Tuning Tips**:
- Increase BASE for more frequent buffs
- Increase PER_STREAK for faster scaling
- Common ranges: 0.2-0.4 base, 0.03-0.07 per streak

### Buff Duration Settings
```javascript
BUFF_DURATION_BASE: 10,         // 10 seconds
BUFF_DURATION_PER_STREAK: 2,    // +2 per streak
```

**Tuning Tips**:
- Increase BASE for longer buffs overall
- Increase PER_STREAK for more dramatic scaling
- Common ranges: 8-15 base, 1-3 per streak

### Armor Settings
```javascript
ARMOR_REDUCTION_BASE: 0.5,      // 50%
ARMOR_REDUCTION_PER_STREAK: 0.05, // +5%
```

**Tuning Tips**:
- Higher BASE = stronger early armor
- Higher PER_STREAK = better late armor
- Cap at 0.9 (90%) for balance

### Shield Settings
```javascript
SHIELD_DURATION_BASE: 3,        // 3 seconds
SHIELD_DURATION_PER_STREAK: 1,  // +1 second
```

**Tuning Tips**:
- Short durations = clutch saves
- Long durations = overpowered
- Common ranges: 2-5 base, 0.5-1.5 per streak

### Wide Shot Settings
```javascript
WIDE_SHOT_TARGETS_BASE: 2,      // 2 targets
WIDE_SHOT_TARGETS_PER_STREAK: 1, // +1 per 2 streaks
```

**Tuning Tips**:
- Higher BASE = more firepower early
- Lower PER_STREAK = slower scaling
- Max practical: 6-8 targets (more is overkill)

### Homing Settings
```javascript
HOMING_CHANCE_BASE: 0.7,        // 70%
HOMING_CHANCE_PER_STREAK: 0.03, // +3%
```

**Tuning Tips**:
- Higher BASE = easier early game
- Higher PER_STREAK = faster approach to 100%
- Cap at 0.97 (97%) for some variance

### Kill Score Settings
```javascript
SURFACE_KILL_POINTS: 50,
TANK_KILL_POINTS: 200,
TERMINATOR_KILL_POINTS: 300,
```

**Tuning Tips**:
- Balance with answer points (500)
- Combat should feel rewarding but not dominant
- Typical ratio: 1 answer = 2-10 kills

---

## 🔌 Integration

### GameManager Integration
```javascript
// In constructor
this.buffSystem = new BuffSystem(scene);

// On correct answer
if (this.currentHelper) {
  this.buffSystem.applyRandomBuff(
    this.currentHelper, 
    this.correctAnswerStreak, 
    this
  );
}

// All other helpers
this.helpers.forEach(helper => {
  if (helper !== this.currentHelper && !helper.isDead) {
    const helperStreakMod = Math.max(1, Math.floor(this.correctAnswerStreak * 0.5));
    this.buffSystem.applyRandomBuff(helper, helperStreakMod, this);
  }
});

// In update loop
this.buffSystem.update(deltaTime, this.helpers, this);
```

### SurfaceWar Integration
```javascript
// In attackHelper
const damageReduction = gameManager.buffSystem.getDamageReduction(helper);
if (damageReduction >= 1.0) {
  return false; // Invulnerable
}

// Add to survival calculation
const armorBonus = damageReduction;
const survivalChance = depthProtection + baseEvasion + armorBonus;
```

### Helper Properties (Dynamic)
```javascript
// Added by BuffSystem as needed
helper.armorReduction = 0.75;        // Armor buff
helper.invulnerable = true;          // Shield buff
helper.wideShotTargets = 4;          // Wide Shot buff
helper.homingMissileChance = 0.85;   // Homing buff
```

### Cleanup (returnToTitle)
```javascript
// Clean up buff visuals
if (this.gameManager.buffSystem) {
  this.gameManager.buffSystem.buffVisuals.forEach((visual, key) => {
    if (visual.ring) visual.ring.geometry?.dispose();
    if (visual.ring) visual.ring.material?.dispose();
  });
  this.gameManager.buffSystem.buffVisuals.clear();
  this.gameManager.buffSystem.activeBuffs.clear();
}
```

---

## 🐛 Troubleshooting

### Issue: Buffs Not Appearing
**Symptoms**: Answer correctly, no buff notification
**Causes**:
1. Low streak (30% chance at streak 0)
2. Random chance (not guaranteed)
3. BuffSystem not initialized

**Solutions**:
```javascript
// Check initialization
console.log(gameManager.buffSystem); // Should not be undefined

// Check streak
console.log(gameManager.correctAnswerStreak); // Should be > 0

// Increase chance for testing
CONFIG.BUFF_CHANCE_BASE = 1.0; // 100% chance
```

---

### Issue: Visual Rings Not Visible
**Symptoms**: Buff granted but no ring
**Causes**:
1. Camera too far
2. Ring not added to helper mesh
3. Material transparency issue

**Solutions**:
```javascript
// Check ring attachment
console.log(helper.mesh.children); // Should include ring

// Verify material
console.log(ring.material.opacity); // Should be 0.4-0.8

// Test with larger ring
const ringGeometry = new THREE.TorusGeometry(3.0, 0.2, 8, 16); // Bigger
```

---

### Issue: Auto-Shooting Not Working
**Symptoms**: Wide Shot/Homing buff but no shooting
**Causes**:
1. No enemies nearby
2. Shoot interval not triggering
3. Helper dead or isDead flag set

**Solutions**:
```javascript
// Check enemies exist
console.log(surfaceWar.enemies.length); // Should be > 0
console.log(surfaceWar.tanks.length);
console.log(surfaceWar.terminators.length);

// Check helper alive
console.log(helper.isDead); // Should be false

// Verify buff active
console.log(buffSystem.activeBuffs.get(helper)); // Should have buff
```

---

### Issue: Damage Reduction Not Working
**Symptoms**: Armored helper still dies quickly
**Causes**:
1. Armor buff expired
2. getDamageReduction not called
3. Survival calculation incorrect

**Solutions**:
```javascript
// Check buff active
console.log(helper.armorReduction); // Should be 0.5-0.9

// Log damage calculation
console.log('Damage reduction:', damageReduction);
console.log('Survival chance:', survivalChance);

// Test with max armor
helper.armorReduction = 0.99; // 99% reduction (near invincible)
```

---

### Issue: Performance Problems
**Symptoms**: FPS drops with many buffs
**Causes**:
1. Too many active buffs (>10)
2. Particle effects not cleaning up
3. Too many auto-shoot intervals

**Solutions**:
```javascript
// Check active buffs
console.log(buffSystem.activeBuffs.size); // Should be < 10

// Check intervals
// Make sure clearInterval called on buff removal

// Reduce particle count
const particleCount = 10; // Instead of 20

// Increase shoot interval
const shootInterval = 3000; // Instead of 1500
```

---

## 👨‍💻 Developer Notes

### Architecture Decisions

#### Why Random Buffs?
- **Variety**: Prevents repetitive gameplay
- **Adaptability**: Players must work with what they get
- **Excitement**: Anticipation of which buff appears
- **Balance**: No single "best" strategy

#### Why Streak Scaling?
- **Reward Mastery**: Better math = better buffs
- **Progressive Power**: Matches game difficulty curve
- **Clear Feedback**: Visual progression feels good
- **Risk-Reward**: High stakes for maintaining streak

#### Why Auto-Shooting?
- **Focus on Math**: Player focuses on questions, not combat
- **Visual Spectacle**: Combat happens automatically
- **Accessibility**: No complex combat controls
- **Performance**: Controlled fire rate prevents spam

### Code Style

#### Naming Conventions
```javascript
// Buff types: lowercase with underscore
CONFIG.BUFF_TYPES.WIDE_SHOT

// Methods: camelCase, descriptive
applyRandomBuff()
getDamageReduction()
createBuffVisual()

// Properties: camelCase
helper.armorReduction
helper.wideShotTargets

// Constants: UPPER_SNAKE_CASE
BUFF_CHANCE_BASE
ARMOR_REDUCTION_PER_STREAK
```

#### Comment Style
```javascript
// Brief explanation
const chance = 0.3;

// SECTION HEADER
// Multi-line explanation
// of complex logic
const complex = calculate();
```

### Extension Points

#### Adding New Buff Types
1. Add to `CONFIG.BUFF_TYPES`
2. Add scaling constants to config
3. Create `apply[Name]Buff()` method
4. Add case to `applyRandomBuff()` switch
5. Update `removeBuff()` cleanup
6. Add visual color
7. Document in README

#### Adding New Target Types
1. Add to combat system's target array
2. Define health/points in CONFIG
3. Add case to `handleTargetHit()`
4. Create visual representation
5. Update spawn logic
6. Document scoring

#### Custom Buff Behaviors
```javascript
// Example: Teleport buff
applyTeleportBuff(helper, buff, gameManager) {
  helper.canTeleport = true;
  
  // Custom logic
  helper.teleportCooldown = 0;
  helper.teleportRange = 10 + buff.streak;
  
  // Visual
  this.createBuffVisual(helper, 0x00ffff, 'teleport');
  
  // Notification
  gameManager.showNotification(
    `⚡ ${helper.name} can TELEPORT! (${helper.teleportRange}km range)`,
    'success'
  );
}
```

### Testing Utilities

#### Force Buff Application
```javascript
// In console during game
gameManager.buffSystem.applyRandomBuff(
  gameManager.helpers[0], 
  10, // Max power
  gameManager
);
```

#### Spawn Test Enemies
```javascript
// Create soldier
gameManager.surfaceWar.createEnemy();

// Create tank
gameManager.surfaceWar.createTank(0);

// Create terminator
gameManager.surfaceWar.createTerminator();
```

#### Check Active Buffs
```javascript
// List all active buffs
gameManager.buffSystem.activeBuffs.forEach((buffs, helper) => {
  console.log(helper.name, buffs.map(b => b.type));
});
```

---

## 📚 Additional Resources

- **Feature Documentation**: `/BUFF_SYSTEM_FEATURES.md`
- **Visual Guide**: `/BUFF_VISUAL_GUIDE.md`
- **Implementation Details**: `/IMPLEMENTATION_SUMMARY.md`
- **Quick Reference**: `/QUICK_REFERENCE.md`
- **Test Plan**: `/TEST_PLAN.md`
- **Changelog**: `/CHANGELOG_BUFF_SYSTEM.md`

---

## 📞 Support

For issues or questions:
1. Check troubleshooting section above
2. Review test plan for expected behavior
3. Consult implementation summary for technical details
4. Check console for error messages
5. Verify configuration values in config.js

---

**Version**: 2.0  
**Last Updated**: 2024  
**Maintainer**: Rosebud AI Development Team  
**License**: Educational Use

---

*Happy buffing! May your streaks be long and your helpers mighty! 🎮⚔️🛡️*

# Math Answer Combat Buff System

## Overview
Correct math answers now grant powerful combat buffs to ALL helpers (both diggers and surface helpers), creating a dynamic risk-reward system where streak building leads to devastating firepower!

## Buff Mechanics

### Buff Chance (Scales with Streak)
- **Base Chance**: 30% per correct answer
- **Streak Bonus**: +5% per streak level
- **Maximum**: 80% chance at streak 10+
- **Example**: At streak 5, you have 55% chance to get a buff

### Buff Duration (Scales with Streak)
- **Base Duration**: 10 seconds
- **Streak Bonus**: +2 seconds per streak level
- **Example**: At streak 5, buffs last 20 seconds

### Who Gets Buffs?
- **Answering Helper**: Full streak power (100%)
- **Other Helpers**: 50% streak power (still powerful!)
- **Surface Helpers**: Can get buffs too! (non-diggers benefit)
- **All Alive Helpers**: Random chance for everyone

## Buff Types

### 🛡️ ARMOR
**Effect**: Reduces incoming damage
- **Base**: 50% damage reduction at streak 1
- **Scaling**: +5% per streak level
- **Maximum**: 90% reduction at streak 8+
- **Visual**: Golden shield ring
- **Example**: Streak 5 = 75% damage reduction

### 🔰 SHIELD
**Effect**: Temporary invulnerability
- **Base**: 3 seconds invulnerable
- **Scaling**: +1 second per streak level
- **Example**: Streak 5 = 8 seconds of invulnerability
- **Visual**: Cyan energy shield ring
- **Note**: Overrides buff duration

### 🎯 WIDE SHOT
**Effect**: Attack multiple enemies at once
- **Base**: Hits 2 targets simultaneously
- **Scaling**: +1 target per 2 streak levels
- **Example**: Streak 6 = hits 5 targets at once!
- **Visual**: Orange burst ring
- **Auto-fires**: Every 1.5 seconds

### 🚀 HOMING MISSILE
**Effect**: High-accuracy guided missiles
- **Base**: 70% hit chance
- **Scaling**: +3% per streak level
- **Maximum**: 97% accuracy at streak 9+
- **Visual**: Purple tracking ring
- **Auto-fires**: Every 1.5 seconds

## Combat System

### Targets
Buffed helpers can attack:
1. **Ground Soldiers** (50 points)
2. **Tanks** (200 points, requires 2 hits)
3. **Terminators** (300 points)

### Auto-Shooting
- Helpers with WIDE SHOT or HOMING MISSILE automatically fire at enemies
- Shoots every 1.5 seconds while buff is active
- Prioritizes closest targets first
- Multiple helpers with buffs = sustained firepower!

### Damage Calculation
1. Helper fires projectile (colored by buff type)
2. Tracer bullet flies to target (200ms travel time)
3. Hit check using accuracy (50% base, 70%+ with homing)
4. On hit: Target takes damage/destroyed, points awarded

### Armor Protection
- Armor buff adds to existing survival bonuses
- Shows "Armor absorbed the hit!" notification when it saves a helper
- Stacks with depth protection (95% underground) and defender bonuses

## Scoring

### Kill Bonuses
- **Ground Soldier**: +50 points
- **Tank Destroyed**: +200 points
- **Terminator Destroyed**: +300 points (unchanged)

### Total Score Impact
With streak 5 and multiple helpers buffed:
- Correct answer: +500 points
- 3 helpers get buffs
- Each helper kills 2 enemies over 20 seconds
- Potential: +900 extra points from combat!

## Strategic Tips

### Building Streaks
- Higher streaks = more powerful buffs
- Higher streaks = longer buff durations
- Higher streaks = more helpers get buffs

### Buff Synergies
- **WIDE SHOT + HOMING**: Devastate multiple targets with high accuracy
- **ARMOR + SHIELD**: Nearly unkillable for extended periods
- **Multiple Helpers Buffed**: Create a defensive perimeter

### Maximizing Combat
1. Build a long answer streak (5+)
2. Get WIDE SHOT or HOMING on multiple helpers
3. Let them auto-fire at enemies while digging
4. Surface helpers become active defenders!

### Surface vs Underground
- **Surface helpers**: Can fight tanks and soldiers, protect diggers
- **Underground helpers**: Safe from tanks, can kill terminators
- Both types get buffs equally!

## Visual Feedback

### Buff Indicators
- **Golden Ring**: Armor buff active
- **Cyan Ring**: Shield buff active (invulnerable!)
- **Orange Ring**: Wide shot active
- **Purple Ring**: Homing missiles active
- All rings rotate and pulse based on power level

### Combat Effects
- **Yellow tracers**: Standard helper shots
- **Orange tracers**: Wide shot attacks
- **Purple tracers**: Homing missile locks
- **Explosion particles**: Target destroyed

### Notifications
- Buff granted: Shows type, power, and duration
- Buff expired: Warns you when protection ends
- Armor saves: "Armor absorbed the hit!"
- Kills: Shows target type and points earned

## Balance Notes

### Why This Works
- **Rewards math mastery**: Streaks = power
- **Dynamic difficulty**: More enemies = more targets for buffs
- **Risk-reward**: Breaking streak removes all buffs
- **Helper synergy**: Multiple helpers buffed = team combat

### Counterplay
- **Wrong answer**: Breaks streak, all buffs expire soon
- **Helper death**: Loses all active buffs
- **Limited duration**: Must maintain streak to keep combat power
- **Random chance**: Can't rely on specific buff type

## Configuration
All values in `/config.js` under "Math Buff System":
- Adjust BUFF_CHANCE_BASE for easier/harder buff acquisition
- Modify scaling factors for balance
- Change durations for longer/shorter buffs
- Tweak accuracy and damage for combat difficulty

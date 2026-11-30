# Visual Buff System Guide

## What You'll See During Gameplay

### When You Answer Correctly

**Immediate Effects:**
1. ✓ CORRECT! message appears
2. Math explanation shown
3. Psionic range expands (green notification)
4. Helper gets speed boost (existing feature)

**NEW: Random Buff Notifications (30-80% chance based on streak):**
```
🛡️ Fortuna gained ARMOR! (65% damage reduction for 16s)
🎯 Marcus gained WIDE SHOT! (Hits 3 targets for 16s)
🚀 Luna gained HOMING MISSILES! (82% accuracy for 16s)
🔰 Rex gained SHIELD! (Invulnerable for 8s)
```

### Visual Indicators on Helpers

**Helper With Active Buff:**
- Glowing colored ring rotating around helper
- Pulsing point light (same color as ring)
- Ring opacity pulses between 40-80%
- Color indicates buff type:
  - **Gold (0xffd700)**: Armor
  - **Cyan (0x00ffff)**: Shield
  - **Orange (0xff6600)**: Wide Shot
  - **Purple (0xff00ff)**: Homing Missiles

**Multiple Buffs:**
- Helper can have multiple buff rings at once!
- Each buff has its own visual ring
- Example: Gold + Purple = Armored + Homing

### Combat Visual Effects

**Helper Shooting Enemies:**
```
[Helper] ---> Yellow Tracer ---> [Enemy]
              (if Wide Shot: Orange tracer)
              (if Homing: Purple tracer)
```

**When Shot Hits:**
1. Explosion particle burst at target location
2. Flash of orange/yellow light
3. Target removed from scene
4. Notification:
   ```
   💥 Ground soldier destroyed! +50
   💥 TANK DESTROYED! +200
   🤖💥 Terminator destroyed! +300
   ```

**When Helper Survives With Armor:**
```
🛡️ Fortuna's armor absorbed the hit!
```
- No explosion on helper
- Armor ring briefly flashes brighter
- Helper continues digging/fighting

**When Helper Is Invulnerable:**
- Shots pass through (no effect)
- Cyan shield ring glows intensely
- No notification (silent protection)

### Auto-Shooting Sequence

**Helpers with WIDE SHOT or HOMING MISSILE:**

Every 1.5 seconds:
1. Helper identifies nearest enemies
2. Fires colored tracer(s) from position
3. Tracer flies 200ms to target
4. Hit check (50% base, 70-97% with homing)
5. If hit: Explosion + points + notification

**Wide Shot Example:**
```
        Enemy 1 (Tank) ←-- Orange Tracer 1
       /
[Helper] -- Orange Tracer 2 --→ Enemy 2 (Soldier)
       \
        Enemy 3 (Term.) ←-- Orange Tracer 3
```
All three fire simultaneously!

### Buff Duration Countdown

**What You See:**
- Buff notification when granted (shows duration)
- Visual ring while active
- Expiration notification:
  ```
  ⏱️ Fortuna's armor buff expired
  ```
- Ring disappears
- Helper loses buff effect

**Duration Examples by Streak:**
- Streak 1: 12 seconds
- Streak 3: 16 seconds
- Streak 5: 20 seconds
- Streak 10: 30 seconds

### Streak Impact Visualization

**Streak 1:**
```
✓ CORRECT! +500
📡 Psionic range +5km!
🛡️ Fortuna gained ARMOR! (50% dmg reduction for 12s)
```

**Streak 5:**
```
✓ CORRECT! +500
🔥 STREAK x5! Range +2km!
🛡️ Fortuna gained ARMOR! (75% dmg reduction for 20s)
🎯 Marcus gained WIDE SHOT! (Hits 3 targets for 20s)
🚀 Luna gained HOMING MISSILES! (82% accuracy for 20s)
```
(Multiple helpers buffed, more powerful, longer duration!)

**Streak 10:**
```
✓ CORRECT! +500
🔥 STREAK x10! Range +2km!
🔰 Rex gained SHIELD! (Invulnerable for 13s)
🎯 Fortuna gained WIDE SHOT! (Hits 6 targets for 30s)
🚀 Marcus gained HOMING MISSILES! (97% accuracy for 30s)
🛡️ Luna gained ARMOR! (90% dmg reduction for 30s)
```
(Nearly every helper buffed, maximum power!)

### Combat Score Accumulation

**During 20-Second Buff Period:**
```
💥 Ground soldier destroyed! +50
💥 Ground soldier destroyed! +50
🎯 Tank damaged!
💥 Ground soldier destroyed! +50
💥 TANK DESTROYED! +200
🤖💥 Terminator destroyed! +300
💥 Ground soldier destroyed! +50

Total from combat: +700 points!
(Plus your +500 for the correct answer = +1200 total!)
```

### Surface vs Underground Combat

**Surface Helper (gridY > -5):**
- Visible on surface
- Can see and shoot tanks
- Shoots at ground soldiers
- Evades while shooting
- Protected by armor/shield buffs

**Underground Helper (gridY < -5):**
- Deep in tunnels
- Shoots at terminators
- 95% protection from surface fire
- Less visible to enemies
- Safe position + buff = nearly invincible

### Warning: Wrong Answer Impact

**When You Answer Wrong:**
```
✗ INCORRECT
⚠️ Progress slowed...
💔 STREAK BROKEN! Range penalty: -15km
```

**Visual Changes:**
- No new buffs granted
- Existing buffs continue until they expire naturally
- All helpers slow down
- Lost opportunity for powerful buffs

**After Buffs Expire:**
- Helpers are vulnerable again
- No auto-shooting
- Must rebuild streak for new buffs

### Best Visual Moments

1. **The "Streak 10 Power Fantasy":**
   - 4+ helpers all with glowing buff rings
   - Constant tracer fire in multiple directions
   - Explosions everywhere
   - Score climbing rapidly
   - Almost every enemy gets destroyed before reaching helpers

2. **The "Last Stand Shield":**
   - Helper surrounded by enemies
   - Cyan shield activates just in time
   - Shots pass harmlessly through
   - Helper digs to safety while invulnerable

3. **The "Wide Shot Clearing":**
   - 3 tanks + 2 soldiers approach
   - Helper with Wide Shot (5 targets)
   - Single volley of orange tracers
   - Five simultaneous explosions
   - All threats eliminated

4. **The "Homing Missile Sniper":**
   - Terminator deep underground
   - Helper with 97% homing
   - Purple tracer tracks perfectly
   - Terminator destroyed from 15km away
   - +300 points

## Tips for Maximum Visual Impact

1. **Build Long Streaks**: More buffs = more visual effects
2. **Keep Multiple Helpers Alive**: More rings = cooler scene
3. **Mix Buff Types**: Different colored rings = rainbow effect
4. **Watch From Above**: See all combat simultaneously
5. **Let Combat Play Out**: Auto-shooting creates sustained fireworks

## Performance Notes

- Buff visuals are lightweight (simple geometry)
- Tracer bullets clean up after 200ms
- Explosion particles fade and remove after 1 second
- Maximum active buffs: ~8-12 (2-3 per helper × 4 helpers)
- Performance impact: Minimal (all Three.js optimized)

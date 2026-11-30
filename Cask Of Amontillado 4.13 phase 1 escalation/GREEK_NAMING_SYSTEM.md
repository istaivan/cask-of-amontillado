# Greek Naming & Incarnation System

## Overview
All diggers now use Greek alphabet naming with Roman numeral incarnation tracking. Names carry from Phase 1 (diggers) through Phase 2 (mechas/tanks).

## Naming Convention
**Format:** `{GreekLetter}-{RomanNumeral}`

**Examples:**
- `Alpha-I` - First Alpha
- `Beta-I` - First Beta
- `Alpha-II` - Second Alpha (if recruited again after cycling through alphabet)
- `Gamma-III` - Third Gamma

## Greek Alphabet (24 Letters)
Full alphabet available for cycling:
```
Alpha, Beta, Gamma, Delta, Epsilon, Zeta,
Eta, Theta, Iota, Kappa, Lambda, Mu,
Nu, Xi, Omicron, Pi, Rho, Sigma,
Tau, Upsilon, Phi, Chi, Psi, Omega
```

## Implementation Details

### Phase 1: Helper Recruitment
- **Initial Helper:** `Alpha-I` (starts at game beginning)
- **Recruited Helpers:** Use sequential Greek letters (Beta-I, Gamma-I, etc.)
- **Incarnation Tracking:** `gameManager.greekIncarnations` object tracks count per letter
- **Max Helpers:** 6 in Phase 1 (Alpha through Zeta typically)

### Phase 2: War Machine Transformation
- **Name Preservation:** Greek names carry over from Phase 1
- **Mechas:** 60% chance, transformed from Phase 1 helpers
- **Tanks:** 40% chance, transformed from Phase 1 helpers
- **Reinforcements:** New spawns continue Greek naming sequence with incarnations

### Reinforcement Spawning
- Cycles through Greek alphabet: Index = (total mechas + tanks) % 24
- Increments incarnation counter each time a letter is reused
- Example sequence: `Alpha-I → Beta-I → ... → Omega-I → Alpha-II → Beta-II`

## F2 Cheat Key
**Function:** Instantly moves all Greek-named diggers to 69km depth (1km from victory)

**Behavior:**
- Only affects **diggers** (not psionic/defender/engineer types)
- Only affects **alive** helpers (not dead ones)
- Only affects helpers with `greekLetter` property set
- Shows notification: `"🎮 CHEAT: X Greek digger(s) jumped to 69km!"`

**Usage:** Press F2 during Phase 1 gameplay

## Files Modified

### Core System
- `/config.js` - Added `GREEK_ALPHABET` array (24 letters)
- `/Helper.js` - Added `greekLetter` and `incarnation` properties
- `/GameManager.js` - Added `greekIncarnations` tracking object and F2 cheat handler

### Naming Implementation
- `/RecruitmentSystem.js` - Updated `recruitHelper()` to use Greek naming + `toRomanNumeral()`
- `/main.js` - Initial helper set to `Alpha-I` with incarnation tracking
- `/Phase2System.js` - Added Greek naming to reinforcements with `getNextGreekName()` and `toRomanNumeral()`

### Phase 2 Integration
- `/Phase2System.js` - Updated `createMecha()` and `createPlayerTank()` to preserve `greekLetter` and `incarnation`
- Reinforcement mechas/tanks use Greek naming system

## Example Gameplay Flow

### Phase 1
1. Start: `Alpha-I` (digger)
2. Recruit: `Beta-I` (psionic)
3. Recruit: `Gamma-I` (digger)
4. Recruit: `Delta-I` (defender)
5. Recruit: `Epsilon-I` (digger)
6. Recruit: `Zeta-I` (engineer)

### Phase 2 Transition
- `Alpha-I` → Mecha `Alpha-I`
- `Beta-I` → Tank `Beta-I` 
- `Gamma-I` → Mecha `Gamma-I`
- `Delta-I` → Tank `Delta-I`
- `Epsilon-I` → Mecha `Epsilon-I`
- `Zeta-I` → Tank `Zeta-I`

### Phase 2 Reinforcements
7. Spawn: `Eta-I` (mecha)
8. Spawn: `Theta-I` (tank)
9. Spawn: `Iota-I` (mecha)
...
30. Spawn: `Omega-I` (mecha)
31. Spawn: `Alpha-II` (tank) ← Cycles back with incremented incarnation!

## Benefits
1. **Clear Identity:** Each unit has unique, memorable name
2. **Track History:** Roman numerals show how many times letter has been used
3. **Phase Continuity:** Names maintain player's emotional connection to units
4. **Lore Integration:** Military/space aesthetic fits game theme
5. **Easy Debugging:** Names visible in console logs and UI
6. **Cheat Targeting:** F2 specifically affects Greek diggers (core army units)

## Technical Notes
- Incarnation starts at 1 (I), not 0
- Roman numerals support 1-3999 (I to MMMCMXCIX)
- Greek letters cycle modulo 24 (alphabet length)
- Non-Greek named units (psychic creatures) unaffected by F2 cheat
- System handles helper death gracefully (incarnation persists)

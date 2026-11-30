# v15 - Attack System Fixed + U-Key

## ✅ COMPLETED

### 1. A-Key Attack No Longer Cancelled
**Problem**: Attack executed then immediately showed "Attack cancelled"
**Fix**: Removed cancelAttack() call after executeAttack()
**Result**: Clean attack confirmation message only

### 2. General Names Fixed (displayName)
**Problem**: Showed "(undefined) attacks"
**Fix**: Use displayName with fallback chain
**Result**: "Alpha-I (Emerson) attacks Montressor Peninsula!"

### 3. U-Key Unorthodox Deployment ✅
**New Feature**: Deploy to distant weak continent
**Usage**: Press U → Auto-selects available general → Targets weakest enemy

**Miscalculation System**:
- Rank 1: 30% chance to attack wrong (stronger) target
- Rank 5: 17.6% chance
- Rank 10: 2% chance

**Messages**:
- Success: "✓ Alpha-I (Emerson) deploying to weakest: Ashford Peninsula (Strength: 45K)"
- Miscalc: "⚠️ Alpha-I (Longfellow) MISCALCULATED! Deploying to Grimshaw Highlands (Strength: 120K)"

---

## ⏳ DEFERRED (Token Limit ~3K)

- Force pool splitting from main strength
- Starting HQ location system
- Math buff integration to Phase 2
- New generals from battles (X.O. promotions)
- Garrison promotions

**All documented in PHASE2_ARMY_SYSTEM_TODO.md**

---

## Controls Summary

**B-key**: Mobile army (works)
**A-key**: Attack adjacent (FIXED)
**U-key**: Unorthodox distant attack (NEW)
**G-key**: Garrison (deferred)

---

**v15 fixes critical attack bugs + adds unorthodox deployment!**

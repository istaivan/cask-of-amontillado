# v4.02 - Combat Frequency & Vineyard Clarity

## IMPROVEMENTS

### 1. More Frequent Battles
- Battle chance: 25% → 55% (+120%)
- Delay reduced: 1-3s → 0.8s fixed
- Autonomous battles every 10-14 seconds
- Result: ~2.5x more combat!

### 2. Vineyard Identification
- Purple glowing continents = vineyards
- Notification at Phase 2 start lists all wine regions
- Clear visual distinction (purple emissive glow)

### 3. Performance Optimized
- Simplified battle triggers (no per-frame checks)
- Notification-based vineyard marking (no mesh loops)
- Google Cloud Storage friendly implementation

## Technical

**Phase2System.js**:
- Line ~4191: baseChance 0.25 → 0.55
- Line ~4200: delay 1000-3000ms → 800ms
- Line ~2844: Periodic battle timer (10-14s)
- Line ~756: Vineyard notification on startup

## Experience

**Battles**: Every ~8-10 seconds instead of ~20-30 seconds
**Vineyards**: "🍷 Wine regions (purple glow): Europe, Asia, Africa"
**Visual**: Purple glowing continents clearly marked

Clean, efficient implementation!

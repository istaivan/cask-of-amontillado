# v3.91 - RESCUE CHECK FIX + DEBUG

## CRITICAL FIX: More Forgiving Rescue Check

**Problem**: Helpers may jump past exactly 70.00km with 0.01 increments
**Fix**: hasReachedTarget() now checks within 0.5km of target
**Debug**: Added console logging every 10km and at rescue

## Changes

### Helper.js
```javascript
// OLD
hasReachedTarget(targetY) {
  return this.gridY <= targetY;
}

// NEW  
hasReachedTarget(targetY) {
  return this.gridY <= targetY + 0.5; // Within 0.5km
}
```

### GameManager.js
- Added debug logging every 10km
- Added rescue confirmation log
- Log shows: gridY, playerY, depth

## Testing
Watch console for:
- "Helper progress: 10km / 70km..."
- "Helper progress: 20km / 70km..."
- ...
- "🎉 RESCUE! Alpha-I reached player..."

Then Phase 2 should start!

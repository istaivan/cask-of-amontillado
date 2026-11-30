# v3.95b - Critical Scope Bug Fix

## THE BUG
```
GameManager.js:787 Uncaught ReferenceError: now is not defined
```

**Root Cause**: In v3.94's bonus fix, I moved `const now = Date.now()` inside the Phase 1 check (line 777), but the timer calculation at line 787 still needed it.

## THE FIX

**Before** (v3.95a):
```javascript
updateUI() {
  if (!this.phase2System || !this.phase2System.isActive) {
    const now = Date.now(); // ❌ Only defined inside if block!
    // bonus drain code...
  }
  
  const elapsedSeconds = Math.floor((now - this.gameStartTime) / 1000); // ❌ now not in scope!
}
```

**After** (v3.95b):
```javascript
updateUI() {
  const now = Date.now(); // ✅ Defined at function scope
  
  if (!this.phase2System || !this.phase2System.isActive) {
    const deltaSeconds = (now - this.lastBonusUpdate) / 1000;
    // bonus drain code...
  }
  
  const elapsedSeconds = Math.floor((now - this.gameStartTime) / 1000); // ✅ now is available
}
```

**Fixed File**: GameManager.js line 774-787

## Status
- **All v3.95 features intact**: Soldier losses, psionic ring, screen shake, battle flashes
- **All v3.94 fixes intact**: ESC handler, bonus freeze
- **Console errors**: ELIMINATED

This was a simple scope error from the previous fix. Now it's clean!

# v4.11 - Fix Remaining Syntax Errors

## Issue
After fixing title screen in v4.10, game still wouldn't start:
```
SplashScreenSystem.js:230 Uncaught SyntaxError: Invalid or unexpected token
```

## Root Cause
When adding CSS transform scaling in v4.09, I left duplicate CSS properties in MULTIPLE screens:
- ✅ Title screen (fixed in v4.10)
- ❌ Instructions screen (broken - line 230)
- ❌ Psionic screen (broken - line 318)
- ✅ High Scores screen (was OK)

## Fixes Applied

### Instructions Screen (Line 230)
**Before**:
```javascript
    `;
      padding: 20px;
      overflow: hidden;
    `;  // Duplicate close - ERROR
```

**After**:
```javascript
      transform-origin: center center;
    `;  // Single proper close
    
    // Fixed title
```

### Psionic Screen (Line 318)
**Before**:
```javascript
    `;
      overflow: hidden;
    `;  // Duplicate close - ERROR
```

**After**:
```javascript
      transform-origin: center center;
    `;  // Single proper close
    
    // Fixed title
```

## Technical Details

**File**: SplashScreenSystem.js  
**Lines Fixed**:
- ~230: Instructions screen - removed duplicate padding/overflow
- ~318: Psionic screen - removed duplicate overflow

## Result
✅ All syntax errors eliminated  
✅ Game starts properly  
✅ All 4 scaled screens work correctly:
  - Title (scale 1.33x) ✅
  - Instructions (scale 0.67x) ✅
  - Psionic (scale 0.67x) ✅
  - High Scores (scale 0.67x) ✅

**Complete fix for v4.09 scaling implementation!**

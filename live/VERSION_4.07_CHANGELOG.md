# v4.07 - Splash Screen Font Sizing Fix

## Issue
Non-scrolling splash screens had text elements that overlapped the music display system at the bottom of the screen.

## Solution
Reduced font sizes and padding on all non-scrolling splash screen elements to ensure proper vertical spacing above the music display.

## Changes Made

### 1. Title Screen
**Before**:
- Button text: 24px / 18px
- Padding: 20px 40px
- Margin: 10px

**After**:
- Button text: 18px / 14px (↓25%)
- Padding: 12px 30px (↓40%)
- Margin: 6px (↓40%)

### 2. Instructions Screen - Title
**Before**: 36px
**After**: 28px (↓22%)

### 3. Psionic Screen - Title
**Before**: 36px
**After**: 28px (↓22%)

### 4. High Scores Screen - Title
**Before**: 36px
**After**: 28px (↓22%)

## Screens NOT Changed
These screens already have scrolling (`overflow-y: auto`) so they don't overlap:
- Math Screen 1
- Math Screen 2
- Scoring Screen
- Phase 2 Intro Screen
- Phase 2 Combat Screen
- Phase 2 Strategy Screen

## Technical Details

**File**: SplashScreenSystem.js
**Lines Modified**:
- 157-163: Title screen button container
- 229: Instructions title
- 315: Psionic title
- 928: High Scores title

## Result
All splash screens now fit properly above the music display system without any overlap, maintaining clean visual hierarchy.

**Clean, focused fix - no other changes.**

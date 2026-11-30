# v4.12 - Correct Scaling Application

## Issue
v4.09-v4.11 applied scaling to the WRONG screens!

**What happened**: Scaling was applied to screens with auto-scrolling content containers (Instructions, Psionic, HighScores) which DON'T need it.

**What was needed**: Only Title screen needed scaling (which it has).

## Screen Types Identified

### Screens with Auto-Scrolling Containers
These have `overflow: hidden` on screen but contain scroll containers inside:
- **Instructions** - Has splash-scroll-container
- **Psionic** - Has splash-scroll-container  
- **Scoring** - Has splash-scroll-container
- **HighScores** - Has splash-scroll-container

These DON'T need scaling - their scroll containers handle content overflow.

### Screens with User Scrolling
These have `overflow-y: auto` and let user scroll if content is tall:
- **Math1**
- **Math2**
- **Phase2Intro**
- **Phase2Combat**
- **Phase2Strategy**

These DON'T need scaling - they can scroll naturally.

### Static Screen (No Scrolling)
- **Title** - Has `transform: scale(1.33)` ✅ CORRECT

## Changes Made

### Removed Scaling From:
1. **Instructions screen** - Removed `transform: scale(0.67)`
2. **Psionic screen** - Removed `transform: scale(0.67)`
3. **HighScores screen** - Removed `transform: scale(0.67)`

### Kept Scaling On:
- **Title screen** - `transform: scale(1.33)` ✅

## Result

✅ Title screen scaled UP 33% (correct)  
✅ All other screens at normal size  
✅ Scrolling content handles overflow naturally  
✅ Music panel visible without overlap  
✅ No content pushed off screen

**Proper implementation - scaling only where needed!**

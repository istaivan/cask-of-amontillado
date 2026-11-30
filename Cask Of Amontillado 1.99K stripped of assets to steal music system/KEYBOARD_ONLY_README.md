# KEYBOARD-ONLY FORK - Game Jam Special Edition

This fork removes ALL mouse controls for Game Jam compatibility.

## All Controls Are Keyboard-Only

### Phase 1 (Underground Digging)
- **WASD** or **Arrow Keys**: Move player
- **1, 2, 3, 4**: Answer math questions
- **M**: Shuffle music
- **ESC**: Pause game

### Phase 2 (Planetary Conquest)
- **Arrow Keys** or **WASD**: Rotate planet view
- **Q**: Zoom in
- **E**: Zoom out  
- **Shift+P**: Activate Psionic Wave
- **1, 2, 3, 4**: Answer math questions
- **M**: Shuffle music
- **ESC**: End game / Submit score

### General
- **SPACE**: Start game (from title screen)
- **X**: Navigate splash screens
- **Numbers 1-4**: Select answers in math questions
- **Enter**: Confirm selections (where applicable)

## Changes From Main Version

### Removed:
- ❌ Mouse dragging to rotate planet (Phase 2)
- ❌ Mouse wheel zoom (Phase 2)
- ❌ Click buttons for answers
- ❌ Click streaming service buttons
- ❌ All mouse events

### Added:
- ✅ WASD + Arrow keys for planet rotation
- ✅ Q/E for zoom control
- ✅ Number keys (1-4) for answer selection with visual labels
- ✅ Full keyboard navigation

## Technical Changes

**Files Modified**:
1. **GameManager.js**: Added keyboard answer selection (1-4 keys)
2. **Phase2System.js**: Replaced mouse drag/wheel with WASD/QE controls
3. **MusicManager.js**: Streaming buttons remain (non-essential UI)

**Mouse Events Removed**:
- mousedown, mousemove, mouseup (planet rotation)
- wheel (zoom)
- click (answer buttons now use keyboard)

All gameplay is 100% keyboard-controlled!

## Game Jam Compliance
✅ No mouse input required  
✅ All essential controls on keyboard  
✅ Question answering via number keys  
✅ Planet navigation via WASD/Arrows/QE  
✅ Complete playthrough possible without mouse

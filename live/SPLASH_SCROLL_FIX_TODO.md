# Splash Screen Auto-Scroll Fix - TODO

## Screens Needing Conversion

These 5 screens currently use `overflow-y: auto` (manual scroll) and need to be converted to auto-scroll pattern:

1. **Math1 Screen** (line ~378) - "What is Manhattan Distance?"
2. **Math2 Screen** (line ~448) - Taxicab Geometry Part 2
3. **Phase2Intro Screen** (line ~612) - "The Great Transformation"
4. **Phase2Combat Screen** (line ~710) - Battle Creatures
5. **Phase2Strategy Screen** (line ~804) - "Pro Tips"

## Conversion Pattern

### Current Structure (Manual Scroll):
```javascript
screen.style.cssText = `overflow-y: auto;`;
screen.innerHTML = `<h1>Title</h1><div>Content...</div>`;
```

### Target Structure (Auto-Scroll):
```javascript
screen.style.cssText = `overflow: hidden;`;

// Fixed title
const title = document.createElement('h1');
title.textContent = 'Title';

// Scroll container
const scrollContainer = document.createElement('div');
scrollContainer.className = 'splash-scroll-container';

const scrollWrapper = document.createElement('div');
scrollWrapper.className = 'splash-scroll-wrapper';

const contentHTML = `<div>Content...</div>`;
scrollWrapper.innerHTML = contentHTML + contentHTML; // Duplicate!

scrollContainer.appendChild(scrollWrapper);
screen.appendChild(title);
screen.appendChild(scrollContainer);
```

## CSS Already Exists

The CSS for auto-scroll is already in place (from Instructions/Psionic/etc):
- `.splash-scroll-container` - Fixed height viewport
- `.splash-scroll-wrapper` - Animated scrolling div
- Animation defined in CSS

## Quick Implementation

For each screen:
1. Change `overflow-y: auto` → `overflow: hidden`
2. Extract title as separate element
3. Wrap content in scroll container + wrapper
4. Duplicate content for seamless loop
5. Remove "Arrow keys / Mouse wheel" from instructions

## Resume Command

"Fix splash screen auto-scroll for Math1, Math2, Phase2Intro, Phase2Combat, Phase2Strategy screens - convert from overflow-y:auto to splash-scroll-container pattern like Instructions screen"

## Priority

**LOW** - This is a polish item. Main gameplay works fine with manual scroll.
**Defer until** after Marmaduke event, tactical combat, and other critical features.

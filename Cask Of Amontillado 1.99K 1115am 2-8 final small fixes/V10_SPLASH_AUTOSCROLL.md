# v10 - All Splash Screens Auto-Scroll + 33% Scaling

## ✅ COMPLETED (3/5 screens)

### Math1 Screen
- **Auto-scroll**: overflow: hidden + scroll container
- **33% scaling applied**:
  - H1: 48px → 32px
  - Padding: 40px → 27px
  - Max-width: 900px → 603px
  - H2: 32px → 21px
  - Body text: 18px → 12px
  - Border: 3px → 2px
  - SVG: 800x300 → 536x200

### Math2 Screen
- **Auto-scroll**: ✅
- **33% scaling**: ✅
  - All dimensions scaled by 0.67
  - SVG: 800x400 → 536x268

### Phase2Intro Screen
- **Auto-scroll**: ✅
- **33% scaling**: ✅
  - All text, padding, borders scaled

---

## ⏳ REMAINING (2/5 screens)

### Phase2Combat Screen (line ~708)
**Needs**:
- Convert to auto-scroll (title + scrollContainer)
- Scale all content by 33%:
  - H1: 48px → 32px
  - H2: 28px → 19px
  - Padding: 25px → 17px
  - Fonts: 16-18px → 11-12px
  - Max-width: 800px → 536px
  - Borders: 3px → 2px

### Phase2Strategy Screen (line ~802)
**Needs**:
- Convert to auto-scroll
- Scale all content by 33%
  - Same scaling as Phase2Combat

---

## Scaling Formula Applied

```
Original × 0.67 = Scaled

Fonts:
48px → 32px
32px → 21px
28px → 19px
25px → 17px
20px → 13px
18px → 12px
17px → 11px
16px → 11px
15px → 10px

Dimensions:
40px → 27px
30px → 20px
25px → 17px
20px → 13px
15px → 10px
10px → 7px

Borders:
3px → 2px

Widths:
900px → 603px
800px → 536px
```

---

## Pattern for Remaining Screens

```javascript
const screen = document.createElement('div');
screen.id = 'screenname-screen';
screen.className = 'splash-screen';
screen.style.cssText = `
  display: none;
  flex-direction: column;
  align-items: center;
  padding: 27px;
  overflow: hidden;  // NOT overflow-y: auto
`;

const title = document.createElement('h1');
title.style.cssText = 'color: #COLOR; font-size: 32px; ...';
title.textContent = 'TITLE TEXT';

const scrollContainer = document.createElement('div');
scrollContainer.className = 'splash-scroll-container';

const scrollWrapper = document.createElement('div');
scrollWrapper.className = 'splash-scroll-wrapper';

const contentHTML = `... scaled content ...`;

scrollWrapper.innerHTML = contentHTML + contentHTML; // DUPLICATE!
scrollContainer.appendChild(scrollWrapper);

screen.appendChild(title);
screen.appendChild(scrollContainer);
this.container.appendChild(screen);
```

---

## Status

**Completed**: 3/5 screens (60%)
**Remaining**: 2/5 screens (40%)
**Token limit**: Reached capacity for this session

---

## Resume Command

```
"Complete Phase2Combat and Phase2Strategy splash screens: convert to auto-scroll 
and scale ALL content (text, padding, borders, boxes) by 33% using the pattern 
from Math1/Math2/Phase2Intro screens"
```

---

**v10 mostly complete - final 2 screens need same treatment!**

export class InitialsEntryScreen {
  constructor() {
    this.initials = ['A', 'A', 'A'];
    this.currentPosition = 0;
    this.onComplete = null;
    
    this.createScreen();
    this.setupControls();
  }

  createScreen() {
    // Clean up any stale initials screen from a previous game session so replays never duplicate DOM
    const existing = document.getElementById('initials-entry-screen');
    if (existing) existing.remove();
    const screen = document.createElement('div');
    screen.id = 'initials-entry-screen';
    screen.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      z-index: 20000;
      background: rgba(0, 0, 0, 0.95);
      display: none;
      align-items: center;
      justify-content: center;
      flex-direction: column;
    `;
    
    screen.innerHTML = `
      <div style="text-align: center;">
        <h1 style="color: #ffff00; font-size: 56px; margin-bottom: 20px; text-shadow: 0 0 20px rgba(255, 255, 0, 0.8); animation: pulseGlow 2s infinite;">
          🏆 NEW HIGH SCORE! 🏆
        </h1>
        
        <p style="color: #00ff00; font-size: 32px; margin-bottom: 40px;">
          Enter Your Initials
        </p>
        
        <div id="initials-display" style="display: flex; justify-content: center; gap: 30px; margin-bottom: 40px;">
          <div class="initial-slot" data-index="0">
            <div class="initial-letter">A</div>
            <div class="initial-cursor"></div>
          </div>
          <div class="initial-slot" data-index="1">
            <div class="initial-letter">A</div>
            <div class="initial-cursor"></div>
          </div>
          <div class="initial-slot" data-index="2">
            <div class="initial-letter">A</div>
            <div class="initial-cursor"></div>
          </div>
        </div>
        
        <div style="background: rgba(139, 0, 0, 0.3); padding: 25px 40px; border: 3px solid #8B0000; border-radius: 10px; margin-top: 30px;">
          <p style="color: #00ffff; font-size: 20px; margin: 8px 0; font-weight: bold;">
            Just TYPE your initials!
          </p>
          <p style="color: #888; font-size: 14px; margin: 5px 0;">
            - OR -
          </p>
          <p style="color: #ffaa00; font-size: 16px; margin: 6px 0;">
            ⬆️ ⬇️ Change Letter
          </p>
          <p style="color: #ffaa00; font-size: 16px; margin: 6px 0;">
            ⬅️ ➡️ Move Position
          </p>
          <p style="color: #00ff00; font-size: 22px; margin: 15px 0; font-weight: bold;">
            ENTER to Confirm
          </p>
        </div>
      </div>
    `;
    
    document.body.appendChild(screen);
    this.screen = screen;
    
    // Add CSS for animations
    const style = document.createElement('style');
    style.textContent = `
      @keyframes pulseGlow {
        0%, 100% { 
          text-shadow: 0 0 20px rgba(255, 255, 0, 0.8);
          transform: scale(1);
        }
        50% { 
          text-shadow: 0 0 40px rgba(255, 255, 0, 1);
          transform: scale(1.05);
        }
      }
      
      .initial-slot {
        position: relative;
        width: 100px;
        height: 140px;
        background: rgba(139, 0, 0, 0.3);
        border: 4px solid #8B0000;
        border-radius: 10px;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.3s;
      }
      
      .initial-slot.active {
        border-color: #00ff00;
        background: rgba(0, 255, 0, 0.1);
        transform: scale(1.1);
        box-shadow: 0 0 30px rgba(0, 255, 0, 0.5);
      }
      
      .initial-letter {
        font-size: 72px;
        font-weight: bold;
        color: #ffff00;
        font-family: 'Orbitron', sans-serif;
        text-shadow: 0 0 10px rgba(255, 255, 0, 0.8);
      }
      
      .initial-cursor {
        position: absolute;
        bottom: 10px;
        width: 80%;
        height: 4px;
        background: #00ff00;
        opacity: 0;
        animation: blink 1s infinite;
      }
      
      .initial-slot.active .initial-cursor {
        opacity: 1;
      }
      
      @keyframes blink {
        0%, 49% { opacity: 1; }
        50%, 100% { opacity: 0; }
      }
    `;
    document.head.appendChild(style);
    
    this.updateDisplay();
  }

  setupControls() {
    this.keyHandler = (e) => {
      // Only respond if screen is visible AND active
      if (!this.screen || this.screen.style.display === 'none' || this.screen.style.display === '') {
        return;
      }
      
      // Only handle arrow keys and enter
      if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter'].includes(e.key)) {
        // NEW: Allow direct typing of A-Z, 0-9, and space
        const char = e.key.toUpperCase();
        const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 ';
        
        if (alphabet.includes(char) && char.length === 1) {
          e.preventDefault();
          e.stopPropagation();
          
          // Set the character at current position
          this.initials[this.currentPosition] = char;
          console.log('InitialsEntry: Typed', char, 'at position', this.currentPosition);
          
          this.updateDisplay();
          window.sfxManager?.initialChange();
          this.flashLetter(this.currentPosition);
          
          // Auto-advance to next position (unless at end)
          if (this.currentPosition < 2) {
            this.currentPosition++;
            this.updateDisplay();
          }
        }
        return;
      }
      
      e.preventDefault();
      e.stopPropagation();
      
      console.log('InitialsEntry: Key pressed:', e.key, 'Current position:', this.currentPosition, 'Initials:', this.initials);
      
      switch(e.key) {
        case 'ArrowUp':
          this.changeLetter(1);
          break;
        case 'ArrowDown':
          this.changeLetter(-1);
          break;
        case 'ArrowLeft':
          this.movePosition(-1);
          break;
        case 'ArrowRight':
          this.movePosition(1);
          break;
        case 'Enter':
          this.confirm();
          break;
      }
    };
    
    // Don't add listener in constructor, add it when showing
    // window.addEventListener('keydown', this.keyHandler);
  }

  changeLetter(direction) {
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 ';
    
    // Ensure we have a valid letter at current position
    if (!this.initials[this.currentPosition]) {
      this.initials[this.currentPosition] = 'A';
    }
    
    const currentLetter = this.initials[this.currentPosition];
    let currentIndex = alphabet.indexOf(currentLetter);
    
    // If letter not found in alphabet, reset to A
    if (currentIndex === -1) {
      currentIndex = 0;
    }
    
    currentIndex += direction;
    if (currentIndex < 0) currentIndex = alphabet.length - 1;
    if (currentIndex >= alphabet.length) currentIndex = 0;
    
    this.initials[this.currentPosition] = alphabet[currentIndex];
    console.log('InitialsEntry: Changed letter to', this.initials[this.currentPosition], 'at position', this.currentPosition);
    
    this.updateDisplay();
    
    // Play sound effect (visual feedback)
    window.sfxManager?.initialChange();
    this.flashLetter(this.currentPosition);
  }

  movePosition(direction) {
    const oldPosition = this.currentPosition;
    this.currentPosition += direction;
    if (this.currentPosition < 0) this.currentPosition = 2;
    if (this.currentPosition > 2) this.currentPosition = 0;
    
    console.log('InitialsEntry: Moved position from', oldPosition, 'to', this.currentPosition);
    
    window.sfxManager?.menuNavigate();
    this.updateDisplay();
  }

  flashLetter(index) {
    const slot = document.querySelector(`.initial-slot[data-index="${index}"]`);
    slot.style.background = 'rgba(255, 255, 0, 0.3)';
    setTimeout(() => {
      slot.style.background = '';
    }, 100);
  }

  updateDisplay() {
    // Scope query to this screen only
    if (!this.screen) return;
    
    const slots = this.screen.querySelectorAll('.initial-slot');
    
    if (slots.length !== 3) {
      console.error('InitialsEntry: Wrong number of slots found:', slots.length);
      return;
    }
    
    slots.forEach((slot, index) => {
      const letter = slot.querySelector('.initial-letter');
      if (!letter) {
        console.error('InitialsEntry: No letter element found in slot', index);
        return;
      }
      
      // Ensure we have a valid initial at this position
      if (!this.initials[index]) {
        this.initials[index] = 'A';
      }
      
      letter.textContent = this.initials[index];
      
      if (index === this.currentPosition) {
        slot.classList.add('active');
      } else {
        slot.classList.remove('active');
      }
    });
    
    console.log('InitialsEntry: Display updated - initials:', this.initials, 'active position:', this.currentPosition);
  }

  confirm() {
    // Ensure all initials are valid
    for (let i = 0; i < 3; i++) {
      if (!this.initials[i] || this.initials[i] === '') {
        this.initials[i] = 'A';
      }
    }
    
    const initialsString = this.initials.join('');
    console.log('InitialsEntry: Confirmed initials:', initialsString);
    
    window.sfxManager?.initialConfirm();
    
    // Store callback before hiding
    const callback = this.onComplete;
    
    this.hide();
    
    if (callback) {
      callback(initialsString);
    }
  }

  show() {
    console.log('InitialsEntry: show() called');
    
    // Ensure music panel is visible
    const musicPanel = document.getElementById('music-panel');
    if (musicPanel) {
      musicPanel.style.display = 'block';
      musicPanel.style.zIndex = '10001'; // Below initials screen (20000) but visible
    }
    
    // Reset to initial state
    this.initials = ['A', 'A', 'A'];
    this.currentPosition = 0;
    
    // Force reset all slots BEFORE showing
    const slots = document.querySelectorAll('.initial-slot');
    slots.forEach((slot, index) => {
      const letter = slot.querySelector('.initial-letter');
      if (letter) {
        letter.textContent = 'A';
      }
      slot.classList.remove('active');
    });
    
    // Update display to set correct active state
    this.updateDisplay();
    
    // Show the screen
    this.screen.style.display = 'flex';
    
    // Add key listener when showing
    window.addEventListener('keydown', this.keyHandler);
    
    console.log('InitialsEntry: Screen visible, initials:', this.initials, 'position:', this.currentPosition);
  }

  hide() {
    console.log('InitialsEntry: hide() called');
    
    // Remove key listener when hiding
    window.removeEventListener('keydown', this.keyHandler);
    
    this.screen.style.display = 'none';
    
    // Clean up state
    this.onComplete = null;
    
    // Reset display state
    this.initials = ['A', 'A', 'A'];
    this.currentPosition = 0;
  }
}

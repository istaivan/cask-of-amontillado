/**
 * SimpleSFX.js
 * Lightweight UI feedback sounds using Web Audio API synthesis
 * No MP3 files needed - generates simple beeps and tones
 */

export class SimpleSFX {
  constructor() {
    this.audioContext = null;
    this.masterVolume = 0.3; // Lower volume for UI sounds
    this.isEnabled = true;
    
    this.initializeAudioContext();
  }
  
  initializeAudioContext() {
    try {
      // Use the same AudioContext as MusicManager if available
      if (window.musicManager && window.musicManager.audioContext) {
        this.audioContext = window.musicManager.audioContext;
      } else {
        this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
      }
      console.log('SimpleSFX initialized successfully');
    } catch (error) {
      console.error('Failed to initialize SimpleSFX:', error);
      this.isEnabled = false;
    }
  }
  
  /**
   * Play a simple tone
   * @param {number} frequency - Frequency in Hz
   * @param {number} duration - Duration in seconds
   * @param {string} type - Waveform type: 'sine', 'square', 'sawtooth', 'triangle'
   * @param {number} volume - Volume (0-1)
   */
  playTone(frequency, duration, type = 'sine', volume = 1.0) {
    if (!this.audioContext || !this.isEnabled) return;
    
    // Resume audio context if suspended
    if (this.audioContext.state === 'suspended') {
      this.audioContext.resume();
    }
    
    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();
    
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, this.audioContext.currentTime);
    
    // Set volume with envelope
    const now = this.audioContext.currentTime;
    const finalVolume = volume * this.masterVolume;
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(finalVolume, now + 0.01); // Quick attack
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + duration); // Decay
    
    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);
    
    oscillator.start(now);
    oscillator.stop(now + duration);
  }
  
  // UI Navigation Sounds
  
  menuNavigate() {
    // Short, subtle beep for menu navigation
    this.playTone(800, 0.05, 'sine', 0.3);
  }
  
  menuSelect() {
    // Slightly higher, longer beep for selection
    this.playTone(1000, 0.08, 'sine', 0.4);
  }
  
  // Initials Entry Sounds
  
  initialChange() {
    // Soft click for changing letters
    this.playTone(600, 0.04, 'square', 0.25);
  }
  
  initialConfirm() {
    // Confirmation beep
    this.playTone(1200, 0.1, 'sine', 0.4);
  }
  
  // Game Events
  
  helperRecruit() {
    // Positive ascending tone
    this.playTone(400, 0.15, 'sine', 0.4);
    setTimeout(() => this.playTone(600, 0.15, 'sine', 0.4), 50);
  }
  
  answerCorrect() {
    // Happy ascending arpeggio
    const notes = [523, 659, 784]; // C, E, G
    notes.forEach((freq, i) => {
      setTimeout(() => this.playTone(freq, 0.15, 'sine', 0.5), i * 80);
    });
  }
  
  answerWrong() {
    // Descending sad tone
    this.playTone(400, 0.2, 'sawtooth', 0.4);
    setTimeout(() => this.playTone(300, 0.2, 'sawtooth', 0.3), 100);
  }

  powerUp() {
    // Rising Wine Frenzy / Buff power-up chord
    [440, 554, 659, 880].forEach((freq, i) => {
      setTimeout(() => this.playTone(freq, 0.14, 'triangle', 0.45), i * 55);
    });
  }

  hazardAlert() {
    // Urgent descending dual-pulse warning (underground hazard / Marmaduke dirigible)
    this.playTone(720, 0.12, 'sawtooth', 0.4);
    setTimeout(() => this.playTone(540, 0.16, 'sawtooth', 0.4), 110);
  }

  alarm() {
    // Repeating klaxon ping for enemy siege / territory warning
    this.playTone(880, 0.1, 'square', 0.3);
    setTimeout(() => this.playTone(660, 0.12, 'square', 0.3), 100);
  }
  
  rangeExpand() {
    // Expanding swoosh sound
    if (!this.audioContext || !this.isEnabled) return;
    
    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();
    
    const now = this.audioContext.currentTime;
    
    // Frequency sweep from low to high
    oscillator.frequency.setValueAtTime(200, now);
    oscillator.frequency.exponentialRampToValueAtTime(800, now + 0.3);
    
    // Volume envelope
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(this.masterVolume * 0.4, now + 0.05);
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
    
    oscillator.type = 'sine';
    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);
    
    oscillator.start(now);
    oscillator.stop(now + 0.3);
  }
  
  notification() {
    // Gentle notification beep
    this.playTone(900, 0.12, 'sine', 0.35);
  }
  
  victory() {
    // Victory fanfare
    const melody = [
      {freq: 523, time: 0},      // C
      {freq: 659, time: 150},    // E
      {freq: 784, time: 300},    // G
      {freq: 1047, time: 450}    // C (octave)
    ];
    
    melody.forEach(note => {
      setTimeout(() => this.playTone(note.freq, 0.25, 'sine', 0.5), note.time);
    });
  }
  
  phaseTransition() {
    // Dramatic transition swoosh
    if (!this.audioContext || !this.isEnabled) return;
    
    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();
    
    const now = this.audioContext.currentTime;
    
    // Frequency sweep
    oscillator.frequency.setValueAtTime(800, now);
    oscillator.frequency.exponentialRampToValueAtTime(200, now + 0.5);
    
    // Volume envelope
    gainNode.gain.setValueAtTime(this.masterVolume * 0.5, now);
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.5);
    
    oscillator.type = 'sawtooth';
    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);
    
    oscillator.start(now);
    oscillator.stop(now + 0.5);
  }
  
  pauseGame() {
    // Soft two-tone blip for pause
    // First tone - descending
    this.playTone(700, 0.08, 'sine', 0.35);
    // Second tone - lower, softer
    setTimeout(() => this.playTone(500, 0.1, 'sine', 0.3), 60);
  }
  
  unpauseGame() {
    // Reverse of pause - ascending tones
    this.playTone(500, 0.08, 'sine', 0.3);
    setTimeout(() => this.playTone(700, 0.1, 'sine', 0.35), 60);
  }
  
  // Combat sounds (simple)
  
  explosion() {
    // Low rumble explosion
    if (!this.audioContext || !this.isEnabled) return;
    
    const noise = this.audioContext.createBufferSource();
    const noiseBuffer = this.audioContext.createBuffer(1, this.audioContext.sampleRate * 0.3, this.audioContext.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    
    // Generate white noise
    for (let i = 0; i < output.length; i++) {
      output[i] = Math.random() * 2 - 1;
    }
    
    noise.buffer = noiseBuffer;
    
    const filter = this.audioContext.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(100, this.audioContext.currentTime);
    
    const gainNode = this.audioContext.createGain();
    const now = this.audioContext.currentTime;
    gainNode.gain.setValueAtTime(this.masterVolume * 0.6, now);
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
    
    noise.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(this.audioContext.destination);
    
    noise.start(now);
    noise.stop(now + 0.3);
  }
  
  setVolume(volume) {
    this.masterVolume = Math.max(0, Math.min(1, volume));
  }
  
  enable() {
    this.isEnabled = true;
  }
  
  disable() {
    this.isEnabled = false;
  }
}

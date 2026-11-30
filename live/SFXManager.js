/**
 * SFXManager.js
 * Manages all sound effects for Cask of Amontillado
 * 
 * ⚠️ CURRENTLY INACTIVE - PRESERVED FOR FUTURE USE ⚠️
 * 
 * This system requires 43 MP3 sound effect files to function.
 * It has been replaced by SimpleSFX.js for now, which uses Web Audio API synthesis.
 * 
 * When ready to add richer, more detailed sound effects:
 * 1. Add the 43 MP3 files to /sfx/ folder (see sfx/README.md)
 * 2. Re-enable the loadSound() method below (remove early return)
 * 3. Update main.js to import SFXManager instead of SimpleSFX
 * 4. Update integration points to use appropriate method names
 * 
 * Features when active:
 * - Event-based sound effects
 * - Volume control independent of music
 * - Sound pooling for performance
 * - Spatial audio for 3D positioning
 */

export class SFXManager {
  constructor() {
    this.audioContext = null;
    this.masterVolume = 0.7;
    this.isEnabled = true;
    this.soundPool = new Map(); // Cache loaded sounds
    
    // Sound effect definitions
    this.sounds = {
      // Phase 1 - Underground sounds
      dig: { file: 'sfx/dig.mp3', volume: 0.5 },
      digComplete: { file: 'sfx/dig_complete.mp3', volume: 0.6 },
      helperRecruit: { file: 'sfx/helper_recruit.mp3', volume: 0.8 },
      helperDeath: { file: 'sfx/helper_death.mp3', volume: 0.7 },
      questionAppear: { file: 'sfx/question_appear.mp3', volume: 0.6 },
      answerCorrect: { file: 'sfx/answer_correct.mp3', volume: 0.8 },
      answerWrong: { file: 'sfx/answer_wrong.mp3', volume: 0.7 },
      rangeExpand: { file: 'sfx/range_expand.mp3', volume: 0.6 },
      
      // Hazards
      animalAttack: { file: 'sfx/animal_attack.mp3', volume: 0.7 },
      obstacleHit: { file: 'sfx/obstacle_hit.mp3', volume: 0.6 },
      obstacleClear: { file: 'sfx/obstacle_clear.mp3', volume: 0.6 },
      floodWarning: { file: 'sfx/flood_warning.mp3', volume: 0.8 },
      floodDrain: { file: 'sfx/flood_drain.mp3', volume: 0.6 },
      
      // Psychic creatures
      psychicAppear: { file: 'sfx/psychic_appear.mp3', volume: 0.5 },
      psychicBuff: { file: 'sfx/psychic_buff.mp3', volume: 0.6 },
      
      // Surface War
      enemySpawn: { file: 'sfx/enemy_spawn.mp3', volume: 0.6 },
      enemyShoot: { file: 'sfx/enemy_shoot.mp3', volume: 0.5 },
      tankFire: { file: 'sfx/tank_fire.mp3', volume: 0.8 },
      terminatorShoot: { file: 'sfx/terminator_shoot.mp3', volume: 0.7 },
      explosion: { file: 'sfx/explosion.mp3', volume: 0.8 },
      
      // Buff system
      buffActivate: { file: 'sfx/buff_activate.mp3', volume: 0.7 },
      shieldUp: { file: 'sfx/shield_up.mp3', volume: 0.6 },
      armorOn: { file: 'sfx/armor_on.mp3', volume: 0.6 },
      homingLock: { file: 'sfx/homing_lock.mp3', volume: 0.5 },
      wideShot: { file: 'sfx/wide_shot.mp3', volume: 0.6 },
      
      // Phase 2 - Surface War
      unitDeploy: { file: 'sfx/unit_deploy.mp3', volume: 0.6 },
      territoryCapture: { file: 'sfx/territory_capture.mp3', volume: 0.8 },
      continentCapture: { file: 'sfx/continent_capture.mp3', volume: 0.9 },
      wineFeed: { file: 'sfx/wine_feed.mp3', volume: 0.5 },
      wineDeplete: { file: 'sfx/wine_deplete.mp3', volume: 0.6 },
      
      // UI
      menuSelect: { file: 'sfx/menu_select.mp3', volume: 0.4 },
      menuNavigate: { file: 'sfx/menu_navigate.mp3', volume: 0.3 },
      notification: { file: 'sfx/notification.mp3', volume: 0.5 },
      victory: { file: 'sfx/victory.mp3', volume: 0.9 },
      gameOver: { file: 'sfx/game_over.mp3', volume: 0.8 },
      
      // High Score
      initialEntry: { file: 'sfx/initial_entry.mp3', volume: 0.5 },
      highScoreNew: { file: 'sfx/high_score_new.mp3', volume: 0.9 }
    };
    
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
      console.log('SFX AudioContext initialized successfully');
    } catch (error) {
      console.error('Failed to initialize SFX AudioContext:', error);
      this.isEnabled = false;
    }
  }
  
  async loadSound(soundName) {
    // SFX SYSTEM TEMPORARILY DISABLED - No sound files implemented yet
    // Returning null to prevent "file not found" errors
    console.log(`SFX: ${soundName} (disabled - no files yet)`);
    return null;
    
    /* ORIGINAL CODE - Uncomment when SFX files are ready
    if (!this.audioContext || !this.isEnabled) return null;
    
    const soundInfo = this.sounds[soundName];
    if (!soundInfo) {
      console.warn(`Sound not defined: ${soundName}`);
      return null;
    }
    
    // Check if already loaded
    if (this.soundPool.has(soundName)) {
      return this.soundPool.get(soundName);
    }
    
    try {
      const response = await fetch(soundInfo.file);
      if (!response.ok) {
        console.warn(`Sound file not found: ${soundInfo.file}`);
        return null;
      }
      
      const arrayBuffer = await response.arrayBuffer();
      const audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer);
      
      // Cache the sound
      this.soundPool.set(soundName, audioBuffer);
      
      return audioBuffer;
    } catch (error) {
      console.warn(`Failed to load sound ${soundName}:`, error);
      return null;
    }
    */
  }
  
  async play(soundName, options = {}) {
    if (!this.audioContext || !this.isEnabled) return;
    
    // Resume audio context if suspended
    if (this.audioContext.state === 'suspended') {
      await this.audioContext.resume();
    }
    
    const audioBuffer = await this.loadSound(soundName);
    if (!audioBuffer) return;
    
    const soundInfo = this.sounds[soundName];
    
    // Create source
    const source = this.audioContext.createBufferSource();
    source.buffer = audioBuffer;
    
    // Create gain node for volume control
    const gainNode = this.audioContext.createGain();
    const volume = (options.volume !== undefined ? options.volume : soundInfo.volume) * this.masterVolume;
    gainNode.gain.value = volume;
    
    // Create panner for spatial audio (optional)
    let panner = null;
    if (options.position) {
      panner = this.audioContext.createPanner();
      panner.panningModel = 'HRTF';
      panner.distanceModel = 'inverse';
      panner.refDistance = 1;
      panner.maxDistance = 100;
      panner.rolloffFactor = 1;
      
      panner.setPosition(
        options.position.x || 0,
        options.position.y || 0,
        options.position.z || 0
      );
      
      source.connect(gainNode);
      gainNode.connect(panner);
      panner.connect(this.audioContext.destination);
    } else {
      source.connect(gainNode);
      gainNode.connect(this.audioContext.destination);
    }
    
    // Playback rate (pitch)
    if (options.playbackRate) {
      source.playbackRate.value = options.playbackRate;
    }
    
    // Play
    const delay = options.delay || 0;
    source.start(this.audioContext.currentTime + delay);
    
    // Return source for further manipulation if needed
    return { source, gainNode, panner };
  }
  
  // Convenience methods for common sounds
  
  playDig(position) {
    this.play('dig', { position });
  }
  
  playDigComplete(position) {
    this.play('digComplete', { position });
  }
  
  playHelperRecruit() {
    this.play('helperRecruit');
  }
  
  playHelperDeath(position) {
    this.play('helperDeath', { position });
  }
  
  playQuestionAppear() {
    this.play('questionAppear');
  }
  
  playAnswerCorrect() {
    this.play('answerCorrect');
  }
  
  playAnswerWrong() {
    this.play('answerWrong');
  }
  
  playRangeExpand() {
    this.play('rangeExpand');
  }
  
  playAnimalAttack(position) {
    this.play('animalAttack', { position });
  }
  
  playObstacleHit(position) {
    this.play('obstacleHit', { position });
  }
  
  playObstacleClear(position) {
    this.play('obstacleClear', { position });
  }
  
  playFloodWarning(position) {
    this.play('floodWarning', { position });
  }
  
  playFloodDrain(position) {
    this.play('floodDrain', { position });
  }
  
  playPsychicAppear(position) {
    this.play('psychicAppear', { position });
  }
  
  playPsychicBuff() {
    this.play('psychicBuff');
  }
  
  playEnemySpawn() {
    this.play('enemySpawn');
  }
  
  playEnemyShoot() {
    this.play('enemyShoot');
  }
  
  playTankFire() {
    this.play('tankFire');
  }
  
  playTerminatorShoot() {
    this.play('terminatorShoot');
  }
  
  playExplosion(position) {
    this.play('explosion', { position });
  }
  
  playBuffActivate() {
    this.play('buffActivate');
  }
  
  playShieldUp() {
    this.play('shieldUp');
  }
  
  playArmorOn() {
    this.play('armorOn');
  }
  
  playHomingLock() {
    this.play('homingLock');
  }
  
  playWideShot() {
    this.play('wideShot');
  }
  
  playUnitDeploy() {
    this.play('unitDeploy');
  }
  
  playTerritoryCapture() {
    this.play('territoryCapture');
  }
  
  playContinentCapture() {
    this.play('continentCapture');
  }
  
  playWineFeed() {
    this.play('wineFeed');
  }
  
  playWineDeplete() {
    this.play('wineDeplete');
  }
  
  playMenuSelect() {
    this.play('menuSelect');
  }
  
  playMenuNavigate() {
    this.play('menuNavigate');
  }
  
  playNotification() {
    this.play('notification');
  }
  
  playVictory() {
    this.play('victory');
  }
  
  playGameOver() {
    this.play('gameOver');
  }
  
  playInitialEntry() {
    this.play('initialEntry');
  }
  
  playHighScoreNew() {
    this.play('highScoreNew');
  }
  
  setVolume(volume) {
    this.masterVolume = Math.max(0, Math.min(1, volume));
  }
  
  stopAll() {
    // Note: This doesn't actually stop currently playing sounds
    // in this simple implementation, but could be extended to track
    // active sounds and stop them
    console.log('SFX: Stop all sounds (not implemented)');
  }
}

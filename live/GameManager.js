import { CONFIG } from './config.js';
import { QuestionGenerator } from './questions.js';
import { SurfaceWar } from './SurfaceWar.js';
import { HazardSystem } from './HazardSystem.js';
import { RecruitmentSystem } from './RecruitmentSystem.js';
import { DiagramGenerator } from './DiagramGenerator.js';
import { HighScoreSystem } from './HighScoreSystem.js';
import { InitialsEntryScreen } from './InitialsEntryScreen.js';
import { BuffSystem } from './BuffSystem.js';
import { Phase2System } from './Phase2System.js';
import { Phase1ToPhase2Cutscene } from './Phase1ToPhase2Cutscene.js';

export class GameManager {
  constructor(helpers, player, underground, scene) {
    this.helpers = helpers;
    this.player = player;
    this.underground = underground;
    this.scene = scene;
    this.questionGen = new QuestionGenerator();
    
    // Track Greek letter incarnations (for respawn naming)
    this.greekIncarnations = {};
    
    // Initialize combat and hazard systems
    this.surfaceWar = new SurfaceWar(scene, underground);
    this.hazardSystem = new HazardSystem(scene);
    this.recruitmentSystem = new RecruitmentSystem(scene, player);
    this.buffSystem = new BuffSystem(scene);
    this.phase2System = new Phase2System(scene, this);
    this.diagramGen = new DiagramGenerator();
    this.highScoreSystem = new HighScoreSystem();
    this.initialsScreen = new InitialsEntryScreen();
    
    this.gameStartTime = Date.now();
    this.gameStarted = true; // Track if game is running (vs splash screen)
    this.isPaused = false;
    this.isGameOver = false;
    this.phase1Completed = false; // Prevents Phase 1 rescue from EVER re-triggering after Phase 2 begins/ends!
    this.lastEscapePress = 0; // Track ESC key timing for itch.io fullscreen handling
    this.lastPsionicPulse = 0;
    this.psionicPulseCooldownMs = 25000;
    this.focusedHelperIndex = 0;
    this.unlockedStrata = new Set([0]);
    this.STRATA = [
      { depth: 0,  name: 'Catacomb Vaults',        bonus: 0 },
      { depth: 10, name: 'Nitre Caverns',          bonus: 400 },
      { depth: 20, name: 'Limestone Crypts',       bonus: 600 },
      { depth: 30, name: 'Obsidian Veins',         bonus: 800 },
      { depth: 40, name: 'Basalt Chasms',          bonus: 1000 },
      { depth: 50, name: 'Magma Conduits',         bonus: 1200 },
      { depth: 60, name: "Fortunato's Oubliette",  bonus: 1500 }
    ];
    
    this.currentQuestion = null;
    this.currentHelper = null;
    
    // Arcade-style Scoring
    this.score = 0;                          // Points earned from actions
    this.bonus = CONFIG.INITIAL_BONUS;       // Time bonus (counts down)
    this.lastBonusUpdate = Date.now();
    
    // Answer Streak Range Bonus System
    this.correctAnswerStreak = 0;            // Number of correct answers in a row
    this.wrongAnswerStreak = 0;              // Number of wrong answers in a row
    this.currentAnswerRangeBonus = 0;        // Current range bonus from answers (km)
    
    // House Forces (for Phase 1 preview and Phase 2 balance)
    this.fortunatoStrength = 0;              // Built up in Phase 1, becomes army in Phase 2
    this.montressorStrength = 400 + Math.floor(Math.random() * 200); // 400-600 initial enemy strength
    this.montressorDisplay = document.getElementById('montressor-strength');
    
    // UI elements
    this.questionModal = document.getElementById('question-modal');
    this.questionText = document.getElementById('question-text');
    this.answerButtons = document.getElementById('answer-buttons');
    this.feedback = document.getElementById('feedback');
    this.scoreDisplay = document.getElementById('score-display');
    this.timerDisplay = document.getElementById('timer-display');
    this.helpersProgress = document.getElementById('helpers-progress');
    this.winScreen = document.getElementById('win-screen');
    this.psionicRangeDisplay = document.getElementById('psionic-range');
    this.activeHelpersDisplay = document.getElementById('active-helpers');
    this.notificationsContainer = document.getElementById('notifications');
    
    this.initializeHelperProgressBars();
    this.setupHighScoreButtons();
    this.setupCheatKeys();
  }

  setupHighScoreButtons() {
    const viewBtn = document.getElementById('view-highscores-btn');
    if (viewBtn && !viewBtn.dataset.wired) {
      viewBtn.dataset.wired = '1';
      viewBtn.addEventListener('click', () => {
        this.highScoreSystem.showHighScoreScreen();
      });
    }

    const closeBtn = document.getElementById('close-highscores-btn');
    if (closeBtn && !closeBtn.dataset.wired) {
      closeBtn.dataset.wired = '1';
      closeBtn.addEventListener('click', () => {
        this.highScoreSystem.hideHighScoreScreen();
        if (window.gameInstance?.gameManager?.isGameOver) {
          window.gameInstance.returnToTitle();
        }
      });
    }
  }

  dispose() {
    if (this._globalKeyHandler) {
      window.removeEventListener('keydown', this._globalKeyHandler);
      this._globalKeyHandler = null;
    }
    if (this._phase2TransitionTimer) {
      clearTimeout(this._phase2TransitionTimer);
      this._phase2TransitionTimer = null;
    }
    this.initialsScreen?.hide?.();
  }

  setupCheatKeys() {
    if (this._globalKeyHandler) {
      window.removeEventListener('keydown', this._globalKeyHandler);
    }
    this._globalKeyHandler = (e) => {
      if (!this.gameStarted) return;
      const inPhase2 = Boolean(this.phase2System && this.phase2System.isActive);

      // F2 - Skip to 69km (Phase 1 near-win debug/fast-forward)
      if (e.key === 'F2' && !this.isGameOver && !inPhase2 && !this.phase1Completed) {
        this.activateNearWinCheat();
      }
      
      // F10 - Reset high scores
      if (e.key === 'F10') {
        e.preventDefault();
        if (confirm('Reset ALL high scores? This cannot be undone!')) {
          localStorage.removeItem('highScores');
          this.showNotification('🔄 High scores reset!', 'info');
        }
      }
      
      // P - Pause/Unpause game (not Shift+P which is Psionic Pulse / Wave)
      if ((e.key === 'p' || e.key === 'P') && !e.shiftKey) {
        if (!this.isGameOver && !this.currentQuestion) {
          this.togglePause();
        }
      }

      // Phase 1 interactive tactical commands!
      if (!inPhase2 && !this.phase1Completed && !this.isGameOver && !this.isPaused && !this.currentQuestion) {
        // [F] or [Shift+P] — Phase 1 Psionic Pulse!
        if ((e.key === 'f' || e.key === 'F') || (e.shiftKey && (e.key === 'p' || e.key === 'P'))) {
          e.preventDefault();
          this.triggerPhase1PsionicPulse();
          return;
        }
        // [Tab] — Cycle Focused Helper readout
        if (e.key === 'Tab') {
          e.preventDefault();
          this.cycleFocusedHelper();
          return;
        }
        // [R] — Emergency Psionic Recruit Scan
        if (e.key === 'r' || e.key === 'R') {
          e.preventDefault();
          this.triggerPhase1RecruitScan();
          return;
        }
      }
      
      // ESC - Only handle in Phase 1 here; Phase 2 handles its own ESC (closes menus FIRST!)
      if (e.key === 'Escape' && !inPhase2) {
        this.handleEscapeKey();
      }
    };
    window.addEventListener('keydown', this._globalKeyHandler);
  }

  triggerPhase1PsionicPulse() {
    const now = Date.now();
    const remain = this.psionicPulseCooldownMs - (now - this.lastPsionicPulse);
    if (remain > 0) {
      this.showNotification(`🧠 Psionic Pulse recharging (${(remain / 1000).toFixed(1)}s)...`, 'warning');
      return;
    }
    this.lastPsionicPulse = now;
    window.sfxManager?.rangeExpand();
    const res = this.hazardSystem.triggerPsionicPulse(this.player, this.helpers, this);
    this.showNotification(
      `🧠 PSIONIC PULSE! Pulled ${res.pulled} psychic creature(s), blasted ${res.blasted} beast(s), surged ${res.healed} helper(s)!`,
      'psionic'
    );
  }

  cycleFocusedHelper() {
    const alive = this.helpers.filter(h => !h.isDead);
    if (alive.length === 0) return;
    this.focusedHelperIndex = (this.focusedHelperIndex + 1) % alive.length;
    const h = alive[this.focusedHelperIndex];
    const buffs = this.buffSystem?.getActiveBuffBadges(h) || [];
    const buffStr = buffs.length ? ` · ${buffs.join(' ')}` : '';
    this.showNotification(
      `👁️ Focus: ${h.displayName} [${String(h.type).toUpperCase()} Rk ${h.talentRank}] · ${Math.ceil(h.hp)}/${h.maxHp} HP · DMG ${h.damage.toFixed(0)} · ${h.getCurrentDepth().toFixed(1)}km${buffStr}`,
      'info'
    );
  }

  triggerPhase1RecruitScan() {
    this.recruitmentSystem.checkRecruitment(this.helpers, this);
    const unrec = (this.recruitmentSystem.recruitmentPool || []).filter(r => !r.recruited);
    if (unrec.length === 0 || this.helpers.length >= CONFIG.MAX_HELPERS) {
      this.showNotification(`📡 Full team (${this.helpers.filter(h => !h.isDead).length}/${CONFIG.MAX_HELPERS} helpers active)!`, 'info');
      return;
    }
    const p = this.player.getGridPosition();
    let bestDist = Infinity;
    for (const r of unrec) {
      const d = Math.hypot((r.gridX - p.x) * CONFIG.CELL_SIZE, (r.gridY - p.y) * CONFIG.CELL_SIZE, (r.gridZ - p.z) * CONFIG.CELL_SIZE);
      if (d < bestDist) bestDist = d;
    }
    this.showNotification(
      `📡 Psionic Scan: Range ${Math.round(this.recruitmentSystem.currentPsionicRange)} km · Nearest recruit ${bestDist.toFixed(0)} km away`,
      'psionic'
    );
  }

  togglePause() {
    // Toggle pause state
    this.isPaused = !this.isPaused;
    
    if (this.isPaused) {
      this.showPauseOverlay();
      // Play pause sound
      if (window.sfxManager) {
        window.sfxManager.pauseGame();
      }
      // Pause music
      if (window.musicManager) {
        window.musicManager.pause();
      }
    } else {
      this.hidePauseOverlay();
      // Play unpause sound
      if (window.sfxManager) {
        window.sfxManager.unpauseGame();
      }
      // Resume music
      if (window.musicManager) {
        window.musicManager.resume();
      }
    }
  }

  showPauseOverlay() {
    // Remove existing pause overlay if present
    const existing = document.getElementById('pause-overlay');
    if (existing) existing.remove();
    
    const overlay = document.createElement('div');
    overlay.id = 'pause-overlay';
    overlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.8);
      z-index: 10000;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      font-family: 'Orbitron', sans-serif;
    `;
    
    const pausedText = document.createElement('div');
    pausedText.style.cssText = `
      font-size: 72px;
      color: #00ffff;
      text-shadow: 0 0 30px #00ffff, 0 0 60px #00ffff;
      margin-bottom: 30px;
      letter-spacing: 10px;
    `;
    pausedText.textContent = 'PAUSED';
    
    const instructions = document.createElement('div');
    instructions.style.cssText = `
      font-size: 24px;
      color: #ffffff;
      text-align: center;
    `;
    instructions.innerHTML = `
      Press <span style="color: #00ff00; font-weight: bold;">P</span> to Resume<br>
      Press <span style="color: #ff0000; font-weight: bold;">ESC</span> to Exit
    `;
    
    overlay.appendChild(pausedText);
    overlay.appendChild(instructions);
    document.body.appendChild(overlay);
  }

  hidePauseOverlay() {
    const overlay = document.getElementById('pause-overlay');
    if (overlay) {
      overlay.remove();
    }
  }

  handleEscapeKey() {
    // Don't handle ESC if in certain screens
    if (document.getElementById('initials-entry-screen')?.style.display === 'flex') {
      return; // Let initials entry handle ESC
    }
    if (document.getElementById('highscore-screen')?.style.display === 'block') {
      return; // Let high score screen handle ESC
    }
    if (!this.gameStarted || this.isGameOver) {
      return; // Not during non-gameplay
    }
    
    // Track ESC press timing for itch.io fullscreen handling
    const now = Date.now();
    if (!this.lastEscapePress) {
      this.lastEscapePress = now;
    }
    
    // Check if we're in fullscreen (itch.io or browser fullscreen)
    const isFullscreen = document.fullscreenElement || 
                         document.webkitFullscreenElement || 
                         document.mozFullScreenElement ||
                         document.msFullscreenElement;
    
    // If in fullscreen and this is the first ESC press in last 500ms, let it exit fullscreen
    // The second ESC will then trigger the actual game exit
    if (isFullscreen && (now - this.lastEscapePress) > 500) {
      console.log('ESC pressed: In fullscreen, will exit fullscreen first');
      this.lastEscapePress = now;
      return; // Let browser handle fullscreen exit
    }
    
    // Either not in fullscreen, or this is the second ESC press
    console.log('ESC pressed: Handling game exit');
    this.lastEscapePress = 0; // Reset
    
    // STOP GAMEPLAY IMMEDIATELY
    this.isGameOver = true;
    this.gameStarted = false;
    
    // Pause all helpers
    this.helpers.forEach(h => {
      if (h && !h.isDead) {
        h.pause();
      }
    });
    
    // Calculate current total score
    const currentScore = Math.floor(this.score + this.bonus);
    
    // Check if qualifies for high score
    const qualifiesForHighScore = this.highScoreSystem.isHighScore(currentScore);
    
    if (qualifiesForHighScore) {
      // Go to initials entry with high score music
      console.log('ESC pressed: Qualifying score, going to initials entry');
      
      // Calculate stats for high score entry
      const mathStats = this.questionGen.getStats();
      const aliveHelpers = this.helpers.filter(h => !h.isDead);
      const elapsedTime = Math.floor((Date.now() - this.gameStartTime) / 1000);
      const maxHelpersUsed = this.helpers.reduce((max, h, i) => Math.max(max, i + 1), 1);
      
      // Change music to high score theme
      if (window.musicManager) {
        window.musicManager.playHighScoreMusic();
        console.log('Switched to high score music');
      }
      
      // Hide pause overlay if showing
      this.hidePauseOverlay();
      
      // Show initials entry with proper callback
      this.initialsScreen.onComplete = (initials) => {
        console.log('Initials entry complete:', initials);
        
        // Save the high score
        const timeString = `${Math.floor(elapsedTime / 60)}:${(elapsedTime % 60).toString().padStart(2, '0')}`;
        const rank = this.highScoreSystem.addScore({
          score: currentScore,
          time: elapsedTime,
          timeString: timeString,
          questionsCorrect: mathStats.correct,
          questionsTotal: mathStats.total,
          correctPercentage: mathStats.percentage,
          helpersUsed: maxHelpersUsed,
          initials: initials
        });
        
        this.showNotification(`🏆 HIGH SCORE SAVED! Rank #${rank}`, 'success');
        
        // Hide initials screen and cleanly tear down the 3D scene -> land on High Scores Hall (index 10)!
        this.initialsScreen.hide();
        setTimeout(() => {
          if (window.gameInstance && window.gameInstance.returnToTitle) {
            window.gameInstance.returnToTitle({ startScreen: window.gameInstance.splashScreen.screens.length - 1 });
          }
        }, 450);
      };
      
      this.initialsScreen.show();
    } else {
      // Return to title immediately with Fortunato's Hope music
      console.log('ESC pressed: Not qualifying score, returning to title');
      
      // Hide pause overlay if showing
      this.hidePauseOverlay();
      
      if (window.gameInstance) {
        window.gameInstance.returnToTitle();
      }
    }
  }

  activateNearWinCheat() {
    // Find all Greek-named diggers that are alive
    const greekDiggers = this.helpers.filter(helper => 
      !helper.isDead && 
      helper.greekLetter && 
      helper.type === CONFIG.HELPER_TYPES.DIGGER
    );
    
    if (greekDiggers.length > 0) {
      let boostedCount = 0;
      
      greekDiggers.forEach(helper => {
        // Set them to 69km depth (only 1km to go!)
        // gridY is negative underground, so -69 = 69km deep
        helper.gridY = -69;
        helper.cellsDigged = 69;
        helper.digProgress = 0;
        
        // Update their mesh position
        helper.updateMeshPosition();
        
        boostedCount++;
        console.log(`Cheat activated: ${helper.name} moved to 69km`);
      });
      
      // Update UI to reflect new positions
      this.updateHelperProgressBars();
      
      this.showNotification(`🎮 CHEAT: ${boostedCount} Greek digger${boostedCount > 1 ? 's' : ''} jumped to 69km!`, 'warning');
    } else {
      this.showNotification('No Greek-named diggers to boost!', 'warning');
    }
  }

  showNotification(message, type = 'info') {
    if (!this.notificationsContainer) return;
    const notification = document.createElement('div');
    
    // Phase 2 uses a sleek high-contrast dark card (never unreadable transparent text over sidebar!)
    const isPhase2 = this.phase2System && this.phase2System.isActive;
    const borderCol = type === 'danger' ? '#ff3344' :
                      type === 'success' ? '#00ff66' :
                      type === 'warning' ? '#ffaa00' :
                      type === 'psionic' ? '#cc66ff' :
                      '#00ffff';
    
    notification.style.cssText = `
      background: ${isPhase2 ? 'rgba(6, 14, 24, 0.90)' :
                   type === 'danger' ? 'rgba(180, 18, 28, 0.92)' :
                   type === 'success' ? 'rgba(10, 120, 48, 0.92)' :
                   type === 'warning' ? 'rgba(170, 100, 10, 0.92)' :
                   type === 'psionic' ? 'rgba(95, 25, 145, 0.92)' :
                   'rgba(10, 75, 110, 0.92)'};
      color: ${isPhase2 ? (type === 'danger' ? '#ff8899' : type === 'success' ? '#88ffaa' : type === 'warning' ? '#ffd266' : '#e8f8ff') : '#ffffff'};
      padding: ${isPhase2 ? '7px 11px' : '10px 14px'};
      margin-bottom: 7px;
      border-radius: 7px;
      font-size: ${isPhase2 ? '12px' : '13px'};
      line-height: 1.35;
      pointer-events: auto;
      animation: slideIn 0.25s ease-out;
      box-shadow: 0 3px 12px rgba(0, 0, 0, 0.75);
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-left: 4px solid ${borderCol};
      font-weight: ${isPhase2 ? 'bold' : 'normal'};
    `;
    notification.textContent = message;
    
    this.notificationsContainer.appendChild(notification);
    // Keep at most 4 stacked toasts so the screen stays crystal clear
    while (this.notificationsContainer.children.length > 4) {
      this.notificationsContainer.firstChild.remove();
    }
    
    setTimeout(() => {
      notification.style.animation = 'slideOut 0.25s ease-in';
      setTimeout(() => {
        if (notification.parentNode) {
          notification.parentNode.removeChild(notification);
        }
      }, 260);
    }, isPhase2 ? 4200 : 4800);
  }

  initializeHelperProgressBars() {
    // Start with initial helper
    this.updateHelperProgressBars();
  }

  updateHelperProgressBars() {
    // Clear existing bars
    this.helpersProgress.innerHTML = '';
    
    this.helpers.forEach((helper, index) => {
      if (helper.isDead) return;
      
      const div = document.createElement('div');
      div.className = `helper-progress helper-${index + 1}`;
      
      // Get color based on helper type
      const colorMap = {
        [CONFIG.HELPER_TYPES.DIGGER]: '#ff00ff',
        [CONFIG.HELPER_TYPES.PSIONIC]: '#00ff00',
        [CONFIG.HELPER_TYPES.DEFENDER]: '#ff0000',
        [CONFIG.HELPER_TYPES.ENGINEER]: '#ffff00'
      };
      const color = colorMap[helper.type] || '#ff00ff';
      
      const specLabel = String(helper.type || 'digger').toUpperCase();
      div.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 3px;">
          <div style="display: flex; flex-direction: column;">
            <strong style="color: ${color}; font-size: 13px;">${helper.displayName}</strong>
            <span style="color: ${color}; font-size: 8px; opacity: 0.85; margin-top: 1px;">${specLabel} · RK ${helper.talentRank} (${helper.talentData.description.toUpperCase()})</span>
          </div>
          <span class="helper-depth" id="helper-${helper.name}-depth" style="font-size: 11px;">0.00 km / ${CONFIG.PLAYER_DEPTH} km</span>
        </div>
        <div class="progress-bar">
          <div class="progress-fill" id="helper-${helper.name}-progress" style="width: 0%; background: ${color};"></div>
        </div>
        <div id="helper-${helper.name}-meta" style="display: flex; justify-content: space-between; font-size: 9px; color: #99ddee; margin-top: 2px;">
          <span>HP ${Math.ceil(helper.hp || 100)}/${helper.maxHp || 100}</span>
          <span></span>
        </div>
      `;
      this.helpersProgress.appendChild(div);
    });
  }

  update(deltaTime) {
    if (this.isGameOver) return;
    
    // ALWAYS update UI (even during pause/questions) so display keeps moving
    this.updateUI();
    
    // Don't update game logic if paused (including during questions)
    if (this.isPaused) return;
    
    // Phase 2 update (if active)
    if (this.phase2System && this.phase2System.isActive) {
      this.phase2System.update(deltaTime);
      return; // Phase 2 has its own update loop
    }

    // CRITICAL GUARD: Never re-run Phase 1 digging/rescue checks once Phase 1 has completed!
    if (this.phase1Completed) return;
    
    // Track previous cell positions to detect when a new cell is dug
    if (!this.helperPreviousPositions) {
      this.helperPreviousPositions = new Map();
    }
    
    // Update helpers
    this.helpers.forEach(helper => {
      const currentY = helper.gridY;
      const previousY = this.helperPreviousPositions.get(helper) || 0;
      
      // Check if helper dug a new cell
      if (currentY < previousY) {
        const pos = helper.getGridPosition();
        this.underground.digCell(pos.x, pos.y, pos.z);
        
        // Award points for digging (like Dig Dug!)
        this.addScore(CONFIG.POINTS_PER_CELL_DUG);
        
        // Check if helper should ask a question
        if (helper.cellsDigged > 0 && helper.cellsDigged % CONFIG.QUESTION_INTERVAL === 0 && !this.currentQuestion) {
          this.askQuestion(helper);
        }
      }
      
      this.helperPreviousPositions.set(helper, currentY);
      
      // Check if reached player
      const playerPos = this.player.getGridPosition();
      if (helper.hasReachedTarget(playerPos.y)) {
        console.log(`🎉 RESCUE! ${helper.displayName || helper.name} reached player at gridY=${helper.gridY}, playerY=${playerPos.y}`);
        this.winGame(helper);
      }
      
      // Debug logging every 10km
      const depth = Math.abs(helper.gridY);
      if (depth % 10 === 0 && depth > 0 && depth !== helper.lastLoggedDepth) {
        console.log(`${helper.name} progress: ${depth}km / 70km, gridY=${helper.gridY}, playerY=${playerPos.y}`);
        helper.lastLoggedDepth = depth;
      }
    });
    
    // Update combat and hazard systems
    this.surfaceWar.update(deltaTime, this.helpers, this);
    this.hazardSystem.update(deltaTime, this.helpers, this);
    this.recruitmentSystem.update(deltaTime, this.helpers, this);
    this.buffSystem.update(deltaTime, this.helpers, this);
    
    // Check for game over (all helpers dead)
    const aliveHelpers = this.helpers.filter(h => !h.isDead);
    if (aliveHelpers.length === 0 && !this.isGameOver) {
      this.gameOver();
    }
  }

  askQuestion(helper) {
    this.currentHelper = helper;
    // DON'T pause the helper - let visual animation continue
    // Just pause game logic (isPaused = true below)
    // helper.pause();  // REMOVED - this caused stuck at X.00 display
    this.isPaused = true;
    
    const playerPos = this.player.getGridPosition();
    const helperPos = helper.getGridPosition();
    
    this.currentQuestion = this.questionGen.generateQuestion(helperPos, playerPos);
    
    // Display question
    this.questionText.innerHTML = this.currentQuestion.text;
    this.answerButtons.innerHTML = '';
    this.feedback.className = '';
    this.feedback.style.display = 'none';
    
    this.currentQuestion.answers.forEach((answer, index) => {
      const btn = document.createElement('button');
      btn.className = 'answer-btn';
      const keyLabel = index + 1; // 1-4
      btn.innerHTML = `<span style="color: #ffaa00;">[${keyLabel}]</span> ${answer}`;
      btn.dataset.index = index;
      btn.dataset.answer = String(answer);
      btn.addEventListener('click', () => {
        if (!this.currentQuestionAnswered) {
          this.currentQuestionAnswered = true;
          this.submitAnswer(this.currentQuestion.answers[index], btn);
        }
      });
      this.answerButtons.appendChild(btn);
    });
    
    // Add keyboard handler for answer selection (1-4 keys)
    this.currentQuestionAnswered = false;
    this.answerKeyHandler = (e) => {
      const key = e.key;
      if (['1', '2', '3', '4'].includes(key) && !this.currentQuestionAnswered) {
        const index = parseInt(key) - 1;
        const btn = this.answerButtons.querySelectorAll('.answer-btn')[index];
        if (btn) {
          this.currentQuestionAnswered = true;
          this.submitAnswer(this.currentQuestion.answers[index], btn);
        }
      }
    };
    document.addEventListener('keydown', this.answerKeyHandler);
    
    this.questionModal.classList.add('active');
  }

  submitAnswer(selectedAnswer, btn) {
    const isCorrect = selectedAnswer === this.currentQuestion.correctAnswer;
    
    // Disable all buttons
    const allBtns = this.answerButtons.querySelectorAll('.answer-btn');
    allBtns.forEach(b => b.style.pointerEvents = 'none');
    
    // Show feedback on button
    if (isCorrect) {
      btn.classList.add('correct');
      this.questionGen.recordAnswer(true);
      this.diagramGen.hide();
      
      // Play correct answer sound
      window.sfxManager?.answerCorrect();
      
      // Award points for correct answer
      this.addScore(CONFIG.CORRECT_ANSWER_POINTS);
      
      // Affect House strengths (Phase 1 preparation / Phase 2 live adjustment)
      const fortunatoGain = 8 + Math.floor(Math.random() * 5); // +8-12 per correct answer
      const montressorLoss = 3 + Math.floor(Math.random() * 4); // -3-6 per correct answer
      this.fortunatoStrength += fortunatoGain;
      this.montressorStrength = Math.max(50, this.montressorStrength - montressorLoss); // Min 50
      
      // In Phase 2, directly affect enemy continent strength
      if (this.phase2System && this.phase2System.isActive) {
        // Reduce random enemy continent strength
        const enemyContinents = this.phase2System.continents.filter(c => c.controlledBy === 'enemy');
        if (enemyContinents.length > 0) {
          const targetContinent = enemyContinents[Math.floor(Math.random() * enemyContinents.length)];
          targetContinent.enemyStrength = Math.max(5, targetContinent.enemyStrength - montressorLoss);
        }
      }
      
      // STREAK-BASED RANGE BONUS
      this.correctAnswerStreak++;
      this.wrongAnswerStreak = 0;
      const oldRangeBonus = this.currentAnswerRangeBonus;
      
      if (this.correctAnswerStreak === 1) {
        this.currentAnswerRangeBonus = CONFIG.INITIAL_ANSWER_RANGE_BONUS;
      } else {
        this.currentAnswerRangeBonus = CONFIG.INITIAL_ANSWER_RANGE_BONUS + 
          (CONFIG.STREAK_RANGE_INCREMENT * (this.correctAnswerStreak - 1));
      }
      
      const rangeGain = this.currentAnswerRangeBonus - oldRangeBonus;
      
      // Update recruitment system's range (silent to avoid duplicate notifications)
      this.recruitmentSystem.addAnswerRangeBonus(this.currentAnswerRangeBonus);
      this.recruitmentSystem.expandPsionicRange(this.helpers, this, true);
      
      // Show feedback with streak info
      this.showFeedback(true, this.currentQuestion.explanation, this.correctAnswerStreak, rangeGain);
      
      // Show notification about range expansion (custom notification for answers)
      if (this.correctAnswerStreak === 1) {
        this.showNotification(`📡 Psionic range expanded by +${rangeGain}km! (Total answer bonus: ${this.currentAnswerRangeBonus}km)`, 'psionic');
      } else {
        this.showNotification(`📡 STREAK x${this.correctAnswerStreak}! Range expanded by +${rangeGain}km! (Total answer bonus: ${this.currentAnswerRangeBonus}km)`, 'psionic');
      }
      
      // Apply boost to helper
      if (this.currentHelper) {
        this.currentHelper.applyBoost();
      }
      
      // Boost all other helpers slightly
      this.helpers.forEach(h => {
        if (h !== this.currentHelper) {
          h.applyBoost(3);
        }
      });
      
      // APPLY RANDOM BUFFS TO HELPERS BASED ON STREAK!
      // Random buff for the answering helper (higher chance)
      if (this.currentHelper) {
        this.buffSystem.applyRandomBuff(this.currentHelper, this.correctAnswerStreak, this);
      }
      
      // All helpers (including surface and diggers) can get random buffs
      this.helpers.forEach(helper => {
        if (helper !== this.currentHelper && !helper.isDead) {
          // Lower chance for non-answering helpers
          const helperStreakMod = Math.max(1, Math.floor(this.correctAnswerStreak * 0.5));
          this.buffSystem.applyRandomBuff(helper, helperStreakMod, this);
        }
      });
    } else {
      btn.classList.add('incorrect');
      
      // Play wrong answer sound
      window.sfxManager?.answerWrong();
      
      // Highlight correct answer
      allBtns.forEach(b => {
        if (b.dataset.answer === String(this.currentQuestion.correctAnswer)) {
          b.classList.add('correct');
        }
      });
      
      this.questionGen.recordAnswer(false);
      
      // Show diagram for incorrect answer
      this.showDiagram();
      
      // Lose points for wrong answer
      this.addScore(-CONFIG.WRONG_ANSWER_PENALTY);
      
      // Affect House strengths negatively (Phase 1 preparation / Phase 2 live adjustment)
      const fortunatoLoss = 5 + Math.floor(Math.random() * 4); // -5-8 per wrong answer
      const montressorGain = 4 + Math.floor(Math.random() * 6); // +4-9 per wrong answer
      this.fortunatoStrength = Math.max(0, this.fortunatoStrength - fortunatoLoss);
      this.montressorStrength += montressorGain;
      
      // In Phase 2, directly boost random enemy continent strength
      if (this.phase2System && this.phase2System.isActive) {
        const enemyContinents = this.phase2System.continents.filter(c => c.controlledBy === 'enemy');
        if (enemyContinents.length > 0) {
          const targetContinent = enemyContinents[Math.floor(Math.random() * enemyContinents.length)];
          targetContinent.enemyStrength += montressorGain;
        }
      }
      
      // BREAK STREAK AND RESET RANGE BONUS
      const lostStreak = this.correctAnswerStreak;
      const oldRangeBonus = this.currentAnswerRangeBonus;
      this.correctAnswerStreak = 0;
      this.wrongAnswerStreak = (this.wrongAnswerStreak || 0) + 1;
      this.currentAnswerRangeBonus = CONFIG.RANGE_BONUS_ON_WRONG;
      
      // Update recruitment system's range (silent to avoid duplicate notifications)
      this.recruitmentSystem.addAnswerRangeBonus(this.currentAnswerRangeBonus);
      this.recruitmentSystem.expandPsionicRange(this.helpers, this, true);
      
      if (lostStreak > 0) {
        const rangeLost = oldRangeBonus - this.currentAnswerRangeBonus;
        this.showNotification(`💔 STREAK BROKEN! Range penalty: -${rangeLost}km (Reset to ${this.currentAnswerRangeBonus}km)`, 'danger');
      }
      
      this.showFeedback(false, this.currentQuestion.explanation, 0, 0);
      
      // Slow down the helper
      if (this.currentHelper) {
        this.currentHelper.applySlow(0.6, 5);
      }
    }
    
    // Notify Phase 2 of math answer (if active) for cooldown/battle/auto-attack mechanics
    if (this.phase2System && this.phase2System.isActive) {
      this.phase2System.onMathAnswer(isCorrect, this.correctAnswerStreak);
    }
    
    // Resume after delay (longer if incorrect to view diagram)
    setTimeout(() => {
      this.closeQuestion();
    }, isCorrect ? 3000 : 5000);
  }

  showDiagram() {
    const q = this.currentQuestion;
    if (!q.diagramType || !q.diagramData) return;
    
    switch (q.diagramType) {
      case 'manhattan':
        this.diagramGen.drawManhattanDistance(
          q.diagramData.from,
          q.diagramData.to,
          q.diagramData.correctDistance
        );
        break;
      case 'taxicabCircle':
        this.diagramGen.drawTaxicabCircle(q.diagramData.radius);
        break;
      case 'pathComparison':
        this.diagramGen.drawPathComparison(
          q.diagramData.paths,
          q.diagramData.shortestIndex
        );
        break;
      case 'coordinateDifference':
        this.diagramGen.drawCoordinateDifference(
          q.diagramData.from,
          q.diagramData.to,
          q.diagramData.largest
        );
        break;
    }
  }

  showFeedback(isCorrect, explanation, streak = 0, rangeGain = 0) {
    this.feedback.style.display = 'block';
    this.feedback.classList.add('show');
    
    if (isCorrect) {
      this.feedback.classList.add('correct');
      let streakText = '';
      if (streak === 1) {
        streakText = `<br><br>📡 Psionic range +${rangeGain}km!`;
      } else if (streak > 1) {
        streakText = `<br><br>🔥 STREAK x${streak}! Range +${rangeGain}km!`;
      }
      this.feedback.innerHTML = `<strong>✓ CORRECT!</strong><br>${explanation}<br><br>⚡ Helpers boosted!${streakText}`;
    } else {
      this.feedback.classList.add('incorrect');
      this.feedback.innerHTML = `<strong>✗ INCORRECT</strong><br>${explanation}<br><br>⚠️ Progress slowed...`;
    }
  }

  closeQuestion() {
    this.questionModal.classList.remove('active');
    this.diagramGen.hide();
    
    // Remove keyboard answer handler
    if (this.answerKeyHandler) {
      document.removeEventListener('keydown', this.answerKeyHandler);
      this.answerKeyHandler = null;
    }
    
    if (this.currentHelper) {
      this.currentHelper.resume();
    }
    
    this.currentQuestion = null;
    this.currentHelper = null;
    this.isPaused = false;
  }

  addScore(points) {
    this.score = Math.max(0, this.score + points);
  }

  updatePsionicRangeDisplay() {
    // Force immediate update of psionic range display
    this.psionicRangeDisplay.textContent = `Range: ${this.recruitmentSystem.currentPsionicRange} km`;
  }

  updateUI() {
    const now = Date.now();
    
    // Update bonus (drains over time like Donkey Kong) - BUT ONLY IN PHASE 1!
    if (!this.phase2System || !this.phase2System.isActive) {
      const deltaSeconds = (now - this.lastBonusUpdate) / 1000;
      this.bonus = Math.max(0, this.bonus - (CONFIG.BONUS_DRAIN_PER_SECOND * deltaSeconds));
      this.lastBonusUpdate = now;
    }
    
    // Display score and bonus separately
    this.scoreDisplay.textContent = `SCORE: ${Math.floor(this.score)} + BONUS: ${Math.floor(this.bonus)}`;
    
    // Update timer
    const elapsedSeconds = Math.floor((now - this.gameStartTime) / 1000);
    const minutes = Math.floor(elapsedSeconds / 60);
    const seconds = elapsedSeconds % 60;
    this.timerDisplay.textContent = `Time: ${minutes}:${seconds.toString().padStart(2, '0')}`;
    
    // Update psionic info + Phase 1 pulse status + active geological stratum
    const aliveHelpers = this.helpers.filter(h => !h.isDead);
    const maxDepth = aliveHelpers.reduce((m, h) => Math.max(m, h.getCurrentDepth ? h.getCurrentDepth() : 0), 0);
    const curStratum = [...this.STRATA].reverse().find(s => maxDepth >= s.depth) || this.STRATA[0];
    if (!this.unlockedStrata.has(curStratum.depth) && curStratum.bonus > 0) {
      this.unlockedStrata.add(curStratum.depth);
      this.addScore(curStratum.bonus);
      this.showNotification(`⛏️ STRATUM REACHED: ${curStratum.name} (${curStratum.depth}km)! +${curStratum.bonus} pts`, 'success');
    }
    const pulseRemain = Math.max(0, (this.psionicPulseCooldownMs - (now - this.lastPsionicPulse)) / 1000);
    const pulseTxt = pulseRemain > 0 ? `${pulseRemain.toFixed(0)}s` : 'READY! [F]';
    const absorbedCount = (this.hazardSystem?.psychicCreatures || []).filter(c => c.absorbed).length;
    this.psionicRangeDisplay.textContent = `Range: ${Math.round(this.recruitmentSystem.currentPsionicRange)} km · Pulse: ${pulseTxt}`;
    this.activeHelpersDisplay.textContent = `Helpers: ${aliveHelpers.length}/${CONFIG.MAX_HELPERS} · Psychic Net: ${absorbedCount} · ${curStratum.name}`;
    
    // Update House Montressor strength display
    if (this.montressorDisplay) {
      this.montressorDisplay.textContent = this.montressorStrength;
    }
    
    // Check if helpers list changed
    const currentHelperCount = this.helpers.filter(h => !h.isDead).length;
    if (!this.lastHelperCount || this.lastHelperCount !== currentHelperCount) {
      this.updateHelperProgressBars();
      this.lastHelperCount = currentHelperCount;
    }
    
    // Update individual helper progress
    this.helpers.forEach((helper, index) => {
      if (helper.isDead) return;
      
      const depth = helper.getCurrentDepth();
      const progress = (depth / CONFIG.PLAYER_DEPTH) * 100;
      
      const progressBar = document.getElementById(`helper-${helper.name}-progress`);
      const depthText = document.getElementById(`helper-${helper.name}-depth`);
      
      if (progressBar) {
        progressBar.style.width = `${Math.min(progress, 100)}%`;
      }
      
      if (depthText) {
        depthText.textContent = `${depth.toFixed(2)} km / ${CONFIG.PLAYER_DEPTH} km`;
      }
      const metaEl = document.getElementById(`helper-${helper.name}-meta`);
      if (metaEl) {
        const buffs = this.buffSystem?.getActiveBuffBadges(helper) || [];
        const statusBadge = helper.fighting ? '⚔️ FIGHTING' : buffs.join(' ');
        const hpRatio = (helper.hp || 100) / Math.max(1, helper.maxHp || 100);
        const hpCol = hpRatio > 0.6 ? '#66ff99' : (hpRatio > 0.3 ? '#ffcc44' : '#ff4444');
        metaEl.innerHTML = `<span style="color:${hpCol};">HP ${Math.ceil(helper.hp || 0)}/${helper.maxHp || 100}</span><span style="color:#ffd700;">${statusBadge}</span>`;
      }
    });
  }

  gameOver() {
    this.isGameOver = true;
    
    // Stop all remaining systems
    this.helpers.forEach(h => {
      if (h.mesh) {
        this.scene.remove(h.mesh);
      }
    });
    
    // Calculate final stats (no bonus if you lose!)
    const elapsed = Math.floor((Date.now() - this.gameStartTime) / 1000);
    const finalScore = Math.floor(this.score); // No bonus added when all helpers die
    const stats = this.questionGen.getStats();
    
    // Show game over notification with score info
    this.showNotification('💀 ALL HELPERS KILLED! You remain trapped forever...', 'danger');
    setTimeout(() => {
      this.showNotification(`Final Score: ${finalScore} (NO TIME BONUS - not rescued!)`, 'warning');
    }, 1000);
    
    // Check if this is still a high score despite losing
    const isHighScore = this.highScoreSystem.isHighScore(finalScore);
    console.log(`Game Over: Score ${finalScore}, isHighScore: ${isHighScore}, current scores count: ${this.highScoreSystem.scores.length}, lowest score: ${this.highScoreSystem.scores.length > 0 ? this.highScoreSystem.scores[this.highScoreSystem.scores.length - 1].score : 'N/A'}`);
    
    // Set up escape key handler for ALL game over scenarios
    let hasReturned = false;
    const globalEscapeHandler = (e) => {
      if (e.code === 'Escape' && !hasReturned) {
        hasReturned = true;
        window.removeEventListener('keydown', globalEscapeHandler);
        console.log('Game Over: ESCAPE pressed, forcing return to title');
        if (window.gameInstance && window.gameInstance.returnToTitle) {
          window.gameInstance.returnToTitle();
        }
      }
    };
    window.addEventListener('keydown', globalEscapeHandler);
    
    // Wait before checking high score
    setTimeout(() => {
      if (isHighScore) {
        // Show initials entry for high score
        console.log('Game Over: IS A HIGH SCORE - showing initials entry');
        const minutes = Math.floor(elapsed / 60);
        const seconds = elapsed % 60;
        const timeString = `${minutes}:${seconds.toString().padStart(2, '0')}`;
        const maxHelpersUsed = this.helpers.reduce((max, h, i) => Math.max(max, i + 1), 1);
        
        this.showInitialsEntry(finalScore, elapsed, timeString, stats, maxHelpersUsed);
      } else {
        // Not a high score - return to title after showing score
        console.log('Game Over: Not a high score, returning to title in 3 seconds...');
        this.showNotification('Press SPACE or ESCAPE to return to title, or wait 3 seconds...', 'info');
        
        // Allow pressing space to skip wait
        const skipHandler = (e) => {
          if (e.code === 'Space' && !hasReturned) {
            hasReturned = true;
            window.removeEventListener('keydown', skipHandler);
            window.removeEventListener('keydown', globalEscapeHandler);
            console.log('Game Over: Space pressed, returning to title immediately');
            if (window.gameInstance && window.gameInstance.returnToTitle) {
              window.gameInstance.returnToTitle();
            }
          }
        };
        window.addEventListener('keydown', skipHandler);
        
        setTimeout(() => {
          if (!hasReturned) {
            hasReturned = true;
            window.removeEventListener('keydown', skipHandler);
            window.removeEventListener('keydown', globalEscapeHandler);
            console.log('Game Over: Timeout elapsed, calling returnToTitle now');
            if (window.gameInstance && window.gameInstance.returnToTitle) {
              window.gameInstance.returnToTitle();
            } else {
              console.error('Game Over: window.gameInstance.returnToTitle not found!');
            }
          }
        }, 3000);
      }
    }, 2000);
  }

  winGame(rescuer) {
    if (this.isGameOver || this.phase1Completed) return;
    
    this.isGameOver = true;
    this.phase1Completed = true;

    // Close any lingering Phase 1 question modal and pause/dispose Phase 1 background loops
    if (this.currentQuestion || this.questionModal.classList.contains('active')) {
      this.closeQuestion();
    }
    this.surfaceWar?.dispose();
    this.hazardSystem?.dispose();
    this.buffSystem?.dispose();
    this.recruitmentSystem?.dispose();

    // Hide Phase 1 HUD panels so they never overlap Phase 2
    const infoPanel = document.getElementById('info-panel');
    const psionicPanel = document.getElementById('psionic-panel');
    if (infoPanel) infoPanel.style.display = 'none';
    if (psionicPanel) psionicPanel.style.display = 'none';
    
    // Play Turn of the Screw cutscene music (overrides M key)
    window.musicManager.setPhase('cutscene');
    window.musicManager.disableSkip = true; // Prevent M key during cutscene
    
    // Stop all helpers
    this.helpers.forEach(h => h.pause());
    
    // Player celebration
    this.player.celebrate();
    
    // TRANSITION TO PHASE 2!
    this.transitionToPhase2(rescuer);
  }

  transitionToPhase2(rescuer) {
    // Calculate final Phase 1 stats
    const stats = this.questionGen.getStats();
    
    // Show Phase 1 completion message
    this.showNotification(`🎉 PHASE 1 COMPLETE! Rescued from 70km underground!`, 'success');
    
    // Collect alive helpers and psychic creatures
    const aliveHelpers = this.helpers.filter(h => !h.isDead);
    const psychicCreatures = this.hazardSystem.psychicCreatures.filter(c => c.absorbed);
    
    // Play cinematic cutscene (guarded & cancellable so it can NEVER launch a corrupt extra Phase 2!)
    this._phase2TransitionTimer = setTimeout(() => {
      this._phase2TransitionTimer = null;
      if (!this.gameStarted || this.phase2System?.isActive || this.phase2System?.victoryTriggered) return;

      const cutscene = new Phase1ToPhase2Cutscene(
        this.scene,
        window.gameInstance.camera, // Access main camera
        aliveHelpers,
        psychicCreatures,
        this.underground
      );
      
      // Setup ESC to skip cutscene
      const skipHandler = (e) => {
        if (e.code === 'Escape') {
          cutscene.skip();
          window.removeEventListener('keydown', skipHandler);
        }
      };
      window.addEventListener('keydown', skipHandler);
      
      // Start cutscene
      cutscene.play(() => {
        window.removeEventListener('keydown', skipHandler);
        if (!this.gameStarted || this.phase2System?.isActive || this.phase2System?.victoryTriggered) return;
        
        // Play phase transition sound
        window.sfxManager?.phaseTransition();
        
        // Reset game over flag for Phase 2
        this.isGameOver = false;
        
        // Start Phase 2 with house forces from Phase 1
        this.phase2System.startPhase2(
          aliveHelpers, 
          psychicCreatures, 
          stats,
          this.fortunatoStrength, // Built up from correct answers
          this.montressorStrength  // Depleted from correct answers
        );
      });
    }, 2000);
  }

  showInitialsEntry(finalScore, elapsed, timeString, stats, maxHelpersUsed) {
    // Ensure win screen is hidden before showing initials entry
    this.winScreen.classList.remove('active');
    
    this.initialsScreen.onComplete = (initials) => {
      
      const rank = this.highScoreSystem.addScore({
        score: finalScore,
        time: elapsed,
        timeString: timeString,
        questionsCorrect: stats.correct,
        questionsTotal: stats.asked,
        correctPercentage: stats.percentage,
        helpersUsed: maxHelpersUsed,
        initials: initials
      });
      
      this.showNotification(`🏆 HIGH SCORE SAVED! Rank #${rank}`, 'success');
      
      // Hide initials screen
      this.initialsScreen.hide();
      
      // Return directly to title without showing win screen again
      // (player has already seen the win screen before entering initials)
      setTimeout(() => {
        if (window.gameInstance && window.gameInstance.returnToTitle) {
          window.gameInstance.returnToTitle();
        }
      }, 1000); // Brief delay to show the success notification
    };
    
    this.initialsScreen.show();
  }
}

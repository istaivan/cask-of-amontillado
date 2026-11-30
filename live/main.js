import * as THREE from 'three';
import { CONFIG } from './config.js';
import { Helper } from './Helper.js';
import { Player } from './Player.js';
import { Underground } from './Underground.js';
import { GameManager } from './GameManager.js';
import { Minimap } from './Minimap.js';
import { SplashScreenSystem } from './SplashScreenSystem.js';
import { MusicManager } from './MusicManager.js';
import { SimpleSFX } from './SimpleSFX.js';

class Game {
  constructor() {
    this.gameStarted = false;
    
    // Initialize audio systems first (before splash screen)
    this.musicManager = new MusicManager();
    this.sfxManager = new SimpleSFX();
    
    // Make them globally accessible for other systems
    window.musicManager = this.musicManager;
    window.sfxManager = this.sfxManager;
    
    // Show splash screen first
    this.splashScreen = new SplashScreenSystem();
    this.splashScreen.onGameStart = () => {
      this.startGame();
    };
    
    // Start splash screen music
    this.musicManager.setPhase('splash');
    
    // Setup renderer but don't start game yet
    this.setupRenderer();
    this.setupScene();
    this.setupCamera();
    this.setupLights();
    
    this.clock = new THREE.Clock();
    window.addEventListener('resize', () => this.onResize());
    
    // Start animation loop (but game entities not created yet)
    this.animate();
    
    // Store reference for high score screen to return to title
    window.gameInstance = this;

    // Install browser-keys guard & compact read-only telemetry hook
    this.setupBrowserKeysGuard();
    this.installStateSnapshot();
  }

  setupBrowserKeysGuard() {
    // BROWSER-KEYS playbook rule: prevent Space/Arrows/Tab/PgUp/PgDn/Home/End/Wheel from scrolling or leaving playfield
    const blockKeys = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Home', 'End', 'Tab']);
    window.addEventListener('keydown', (e) => {
      if (!this.gameStarted) return;
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.ctrlKey || e.metaKey || e.key === 'F12') return;
      if (blockKeys.has(e.code) || (e.key === 'Backspace') || (e.altKey && e.code === 'ArrowLeft')) {
        e.preventDefault();
      }
    }, { passive: false });
    window.addEventListener('contextmenu', (e) => {
      if (this.gameStarted) e.preventDefault();
    });
  }

  installStateSnapshot() {
    const game = this;
    Object.defineProperty(window, '__CASK_STATE', {
      configurable: true,
      get() {
        const gm = game.gameManager;
        const p2 = gm?.phase2System;
        const aliveHelpers = (game.helpers || []).filter(h => !h.isDead);
        const mm = game.musicManager;
        return {
          version: CONFIG.VERSION,
          gameStarted: !!game.gameStarted,
          phase: p2 && p2.isActive ? 'phase2' : (game.gameStarted ? 'phase1' : 'splash'),
          score: gm ? Math.floor(gm.score) : 0,
          bonus: gm ? Math.floor(gm.bonus) : 0,
          isPaused: !!gm?.isPaused,
          questionOpen: !!document.getElementById('question-modal')?.classList.contains('active'),
          helpersAlive: aliveHelpers.length,
          deepestKm: aliveHelpers.reduce((m, h) => Math.max(m, h.getCurrentDepth ? h.getCurrentDepth() : 0), 0),
          musicPhase: mm?.currentPhase || null,
          musicTrack: mm?.currentTrackInfo?.name || null,
          musicTrackCount: mm?.getTrackCount ? mm.getTrackCount() : 0,
          phase2: p2 && p2.isActive ? p2.getTelemetrySnapshot() : null
        };
      }
    });
  }

  startGame() {
    if (this.gameStarted) return;
    
    this.gameStarted = true;
    
    // Change music to Phase 1
    this.musicManager.setPhase('phase1');
    
    // Now create game entities
    this.setupEntities();
    this.setupMinimap();
    this.setupGameManager();
  }

  returnToTitle(opts = {}) {
    console.log('returnToTitle: Starting cleanup...');
    if (this.gameManager && typeof this.gameManager.dispose === 'function') {
      this.gameManager.dispose();
    }
    
    // Clean up helpers
    if (this.helpers) {
      this.helpers.forEach(h => {
        if (h.mesh) this.scene.remove(h.mesh);
      });
      this.helpers = null;
    }
    
    // Clean up player
    if (this.player && this.player.mesh) {
      this.scene.remove(this.player.mesh);
      this.player = null;
    }
    
    // Clean up underground terrain
    if (this.underground) {
      // Remove all underground meshes from scene
      this.scene.traverse((object) => {
        if (object.isMesh && object.geometry) {
          object.geometry.dispose();
          if (object.material) {
            if (Array.isArray(object.material)) {
              object.material.forEach(mat => mat.dispose());
            } else {
              object.material.dispose();
            }
          }
        }
      });
      this.underground = null;
    }
    
    // Clean up game manager and its systems
    if (this.gameManager) {
      // Clean up recruitment system visualizations
      if (this.gameManager.recruitmentSystem && this.gameManager.recruitmentSystem.rangeVisualization) {
        this.scene.remove(this.gameManager.recruitmentSystem.rangeVisualization);
      }
      
      // Clean up hazard system creatures
      if (this.gameManager.hazardSystem && this.gameManager.hazardSystem.psychicCreatures) {
        this.gameManager.hazardSystem.psychicCreatures.forEach(creature => {
          if (creature.mesh) this.scene.remove(creature.mesh);
        });
      }
      
      // Clean up buff system visuals
      if (this.gameManager.buffSystem && this.gameManager.buffSystem.buffVisuals) {
        this.gameManager.buffSystem.buffVisuals.forEach((visual, key) => {
          if (visual.ring) visual.ring.geometry?.dispose();
          if (visual.ring) visual.ring.material?.dispose();
        });
        this.gameManager.buffSystem.buffVisuals.clear();
        this.gameManager.buffSystem.activeBuffs.clear();
      }
      
      // Clean up surface war & hazard loops
      if (this.gameManager.surfaceWar) {
        this.gameManager.surfaceWar.dispose?.();
        if (this.gameManager.surfaceWar.tanks) {
          this.gameManager.surfaceWar.tanks.forEach(tank => {
            if (tank.mesh) this.scene.remove(tank.mesh);
          });
        }
        if (this.gameManager.surfaceWar.enemies) {
          this.gameManager.surfaceWar.enemies.forEach(enemy => {
            if (enemy.mesh) this.scene.remove(enemy.mesh);
          });
        }
        if (this.gameManager.surfaceWar.terminators) {
          this.gameManager.surfaceWar.terminators.forEach(term => {
            if (term.mesh) this.scene.remove(term.mesh);
          });
        }
      }
      this.gameManager.hazardSystem?.dispose?.();

      // Clean up Phase 1 & Phase 2 systems completely
      this.gameManager.buffSystem?.dispose?.();
      this.gameManager.recruitmentSystem?.dispose?.();
      if (this.gameManager.phase2System) {
        this.gameManager.phase2System.dispose?.();
      }
      
      this.gameManager = null;
    }
    
    // Clean up minimap
    if (this.minimap) {
      this.minimap = null;
    }
    
    // CRITICAL: Clean up Phase 2 UI elements & inline overrides from minimap & notifications
    const minimapContainer = document.getElementById('minimap');
    if (minimapContainer) {
      minimapContainer.style.maxHeight = '';
      minimapContainer.style.overflowY = '';
      minimapContainer.style.width = '';
      minimapContainer.innerHTML = '<h3>📡 3D Tracker</h3>';
      minimapContainer.style.display = 'block';
    }
    const notifContainer = document.getElementById('notifications');
    if (notifContainer) {
      notifContainer.innerHTML = '';
      notifContainer.style.top = '350px';
      notifContainer.style.bottom = '';
      notifContainer.style.right = '20px';
      notifContainer.style.width = '320px';
    }

    // Remove dynamic Phase 2 overlays (command box, balloon hoax modal, defeat modal, cutscene)
    ['phase2-command-box', 'balloon-hoax-modal', 'phase2-defeat-overlay', 'cutscene-overlay', 'pause-overlay'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.remove();
    });
    document.body.style.cursor = 'default';
    
    // Hide all game UI elements
    const winScreen = document.getElementById('win-screen');
    const phase2Victory = document.getElementById('phase2-victory');
    const highScoreScreen = document.getElementById('highscore-screen');
    const questionModal = document.getElementById('question-modal');
    const initialsScreen = document.getElementById('initials-entry-screen');
    const phase2HUD = document.getElementById('phase2-hud');
    const gameUI = document.getElementById('game-ui');
    const helpersProgress = document.getElementById('helpers-progress');
    const minimap = document.getElementById('minimap');
    const diagramContainer = document.getElementById('diagram-container');
    
    if (winScreen) {
      winScreen.classList.remove('active');
      const escapeHint = winScreen.querySelector('.escape-hint');
      if (escapeHint) escapeHint.remove();
    }
    if (phase2Victory) phase2Victory.style.display = 'none';
    if (highScoreScreen) highScoreScreen.style.display = 'none';
    if (questionModal) questionModal.classList.remove('active');
    if (initialsScreen) initialsScreen.style.display = 'none';
    if (diagramContainer) diagramContainer.style.display = 'none';
    
    // Hide Phase 2 UI
    if (phase2HUD) phase2HUD.style.display = 'none';
    
    // Show Phase 1 UI elements for next game
    const infoPanel = document.getElementById('info-panel');
    const psionicPanel = document.getElementById('psionic-panel');
    if (infoPanel) infoPanel.style.display = 'block';
    if (psionicPanel) psionicPanel.style.display = 'block';
    if (gameUI) gameUI.style.display = 'block';
    if (helpersProgress) helpersProgress.style.display = 'block';
    if (minimap) minimap.style.display = 'block';
    
    // Reset game state flag
    this.gameStarted = false;
    
    // Clear the scene (remove any remaining objects)
    while(this.scene.children.length > 0) { 
      const object = this.scene.children[0];
      if (object.geometry) object.geometry.dispose();
      if (object.material) {
        if (Array.isArray(object.material)) {
          object.material.forEach(mat => mat.dispose());
        } else {
          object.material.dispose();
        }
      }
      this.scene.remove(object);
    }
    
    // Re-setup basic scene components
    this.setupLights();
    
    // Show splash screen (Title index 0 by default, or specific screen e.g. High Scores index 10)
    const targetScreen = (typeof opts === 'object' && opts && typeof opts.startScreen === 'number')
      ? opts.startScreen
      : 0;
    this.splashScreen.show();
    if (targetScreen !== 0) {
      this.splashScreen.showScreen(targetScreen);
    }
    
    // Set appropriate music
    if (targetScreen === this.splashScreen.screens.length - 1) {
      this.musicManager.playHighScoreMusic();
    } else {
      this.musicManager.setPhase('splash');
    }
    
    console.log('returnToTitle: Cleanup complete, showing splash screen index', targetScreen);
  }

  setupRenderer() {
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    document.body.appendChild(this.renderer.domElement);
  }

  setupScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(CONFIG.COLORS.sky);
    this.scene.fog = new THREE.Fog(CONFIG.COLORS.sky, 100, 300);
  }

  setupCamera() {
    this.camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / window.innerHeight,
      0.1,
      500
    );
    
    // Position camera to view the massive cross-section
    this.camera.position.set(80, 50, 80);
    this.camera.lookAt(0, -CONFIG.PLAYER_DEPTH * CONFIG.CELL_SIZE / 2, 0);
  }

  setupLights() {
    // Ambient light for base visibility
    const ambientLight = new THREE.AmbientLight(0x404040, 1);
    this.scene.add(ambientLight);
    
    // Directional light from above (sunlight)
    const sunLight = new THREE.DirectionalLight(0xffffff, 1.5);
    sunLight.position.set(10, 20, 10);
    sunLight.castShadow = true;
    sunLight.shadow.camera.left = -30;
    sunLight.shadow.camera.right = 30;
    sunLight.shadow.camera.top = 30;
    sunLight.shadow.camera.bottom = -30;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    this.scene.add(sunLight);
    
    // Hemisphere light for better underground ambiance
    const hemiLight = new THREE.HemisphereLight(0x8888ff, 0x442200, 0.5);
    this.scene.add(hemiLight);
  }

  setupEntities() {
    // Create underground environment
    this.underground = new Underground(this.scene);
    
    // Create player (trapped person)
    const playerPos = this.underground.getPlayerPosition();
    this.player = new Player(this.scene, playerPos);
    
    // Start with only 1 helper (within initial psionic range)
    this.helpers = [];
    const initialHelper = new Helper(
      Math.floor(CONFIG.GRID_SIZE / 2),
      Math.floor(CONFIG.GRID_SIZE / 2),
      CONFIG.COLORS.digger,
      'Alpha-I',
      'Alpha',
      1
    );
    initialHelper.type = CONFIG.HELPER_TYPES.DIGGER;
    this.helpers.push(initialHelper);
    this.scene.add(initialHelper.mesh);
  }

  setupMinimap() {
    this.minimap = new Minimap();
    this.minimap.initialize(this.player, this.helpers);
  }

  setupGameManager() {
    this.gameManager = new GameManager(this.helpers, this.player, this.underground, this.scene);
    // Initialize Alpha's incarnation counter (since we start with Alpha-I)
    this.gameManager.greekIncarnations['Alpha'] = 1;
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    
    const deltaTime = this.clock.getDelta();
    
    // Only update game if started
    if (this.gameStarted && this.player && this.helpers && this.gameManager) {
      // Update player
      this.player.update(deltaTime);
      
      // Update helpers
      this.helpers.forEach(helper => helper.update(deltaTime));
      
      // Update game manager
      this.gameManager.update(deltaTime);
      
      // Update minimap with ALL entities
      if (this.minimap) {
        this.minimap.updateHelperPositions(this.helpers);
        // Pass hazard system and surface war for entity visualization
        this.minimap.updateEntities(
          this.gameManager.hazardSystem,
          this.gameManager.surfaceWar
        );
        this.minimap.update(deltaTime);
      }
      
      // Gentle camera rotation for dynamic view of the massive underground
      // Only do this in Phase 1 - Phase 2 has its own camera controls
      if (!this.gameManager.phase2System || !this.gameManager.phase2System.isActive) {
        const time = Date.now() * 0.00005; // Slower rotation for epic scale
        const radius = 80;
        this.camera.position.x = Math.cos(time) * radius;
        this.camera.position.z = Math.sin(time) * radius;
        this.camera.lookAt(0, -CONFIG.PLAYER_DEPTH * CONFIG.CELL_SIZE / 2, 0);
      }
    }
    
    // Use Phase 2 camera if active, otherwise use Phase 1 camera
    const activeCamera = (this.gameManager && 
                          this.gameManager.phase2System && 
                          this.gameManager.phase2System.isActive &&
                          this.gameManager.phase2System.phase2Camera) 
                         ? this.gameManager.phase2System.phase2Camera 
                         : this.camera;
    
    this.renderer.render(this.scene, activeCamera);
  }

  onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    
    // Also update Phase 2 camera if it exists
    if (this.gameManager && 
        this.gameManager.phase2System && 
        this.gameManager.phase2System.phase2Camera) {
      this.gameManager.phase2System.phase2Camera.aspect = window.innerWidth / window.innerHeight;
      this.gameManager.phase2System.phase2Camera.updateProjectionMatrix();
    }
    
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }
}

// Start the game
new Game();

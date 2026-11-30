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

  returnToTitle() {
    console.log('returnToTitle: Starting cleanup...');
    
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
      
      // Clean up surface war entities
      if (this.gameManager.surfaceWar) {
        // Clean up tanks
        if (this.gameManager.surfaceWar.tanks) {
          this.gameManager.surfaceWar.tanks.forEach(tank => {
            if (tank.mesh) this.scene.remove(tank.mesh);
          });
        }
        // Clean up enemies
        if (this.gameManager.surfaceWar.enemies) {
          this.gameManager.surfaceWar.enemies.forEach(enemy => {
            if (enemy.mesh) this.scene.remove(enemy.mesh);
          });
        }
        // Clean up terminators
        if (this.gameManager.surfaceWar.terminators) {
          this.gameManager.surfaceWar.terminators.forEach(term => {
            if (term.mesh) this.scene.remove(term.mesh);
          });
        }
      }
      
      // Clean up Phase 2 system
      if (this.gameManager.phase2System) {
        this.gameManager.phase2System.cleanupMouseControls();
      }
      
      this.gameManager = null;
    }
    
    // Clean up minimap
    if (this.minimap) {
      this.minimap = null;
    }
    
    // CRITICAL: Clean up Phase 2 UI elements from minimap container
    const minimapContainer = document.getElementById('minimap');
    if (minimapContainer) {
      // Remove all Phase 2 content but keep the title
      minimapContainer.innerHTML = '<h3>📡 3D Tracker</h3>';
      // Reset to Phase 1 state
      minimapContainer.style.display = 'block';
    }
    
    // Hide all game UI elements
    const winScreen = document.getElementById('win-screen');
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
      // Remove escape hint if it exists
      const escapeHint = winScreen.querySelector('.escape-hint');
      if (escapeHint) escapeHint.remove();
    }
    if (highScoreScreen) highScoreScreen.style.display = 'none';
    if (questionModal) questionModal.classList.remove('active');
    if (initialsScreen) initialsScreen.style.display = 'none';
    if (diagramContainer) diagramContainer.style.display = 'none';
    
    // Hide Phase 2 UI
    if (phase2HUD) phase2HUD.style.display = 'none';
    
    // Show Phase 1 UI elements for next game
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
    
    // Show splash screen
    this.splashScreen.show();
    
    // Return music to splash screen
    this.musicManager.setPhase('splash');
    
    console.log('returnToTitle: Cleanup complete, showing splash screen');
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

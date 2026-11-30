import { HighScoreSystem } from './HighScoreSystem.js';
import { GAME_VERSION } from './config.js';

export class SplashScreenSystem {
  constructor() {
    this.currentScreen = 0;
    this.screens = ['title', 'commands', 'instructions', 'psionic', 'math1', 'math2', 'scoring', 'phase2intro', 'phase2combat', 'phase2strategy', 'highscores'];
    this.isActive = true;
    this.onGameStart = null;
    this.highScoreSystem = new HighScoreSystem();
    this.autoScrollInterval = null;
    this.autoScrollSpeed = 0.5; // pixels per frame (slow, smooth scrolling)
    this.autoScrollPaused = false;
    this.autoScrollPauseTimeout = null;
    this.atBottomPaused = false;
    
    this.createSplashScreens();
    this.setupKeyboardControls();
    this.setupScrollPauseDetection();
    this.animateTitleScreen();
    this.startAutoScroll();
  }

  createSplashScreens() {
    // Add CSS for scrolling animation - FIXED VERSION
    const scrollStyle = document.createElement('style');
    scrollStyle.textContent = `
      /* Scrolling container setup */
      .splash-scroll-container {
        height: calc(100vh - 180px); /* Leave space for music player at bottom */
        overflow: hidden;
        position: relative;
        width: 100%;
        max-width: 900px;
      }
      
      /* Scrolling content wrapper */
      .splash-scroll-wrapper {
        display: flex;
        flex-direction: column;
        animation: slowScrollUp 90s linear infinite;
      }
      
      @keyframes slowScrollUp {
        0% {
          transform: translateY(0);
        }
        100% {
          transform: translateY(-50%); /* Move by half since we duplicate content */
        }
      }
      
      /* Pause on hover */
      .splash-scroll-container:hover .splash-scroll-wrapper {
        animation-play-state: paused;
      }
      
      /* Make content fit better and clear music panel */
      .splash-screen h1 {
        margin-bottom: 15px;
      }
      
      .splash-screen h2 {
        margin: 20px 0 10px 0;
      }
    `;
    document.head.appendChild(scrollStyle);
    
    // Create container
    const container = document.createElement('div');
    container.id = 'splash-container';
    container.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      z-index: 10000;
      background: linear-gradient(180deg, #0a0a0a 0%, #1a0a0a 50%, #0a0a0a 100%);
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
    `;
    document.body.appendChild(container);
    this.container = container;
    
    this.createTitleScreen();
    this.createCommandReferenceScreen(); // NEW: Complete command reference
    this.createInstructionsScreen();
    this.createPsionicScreen();
    this.createMathScreen1();
    this.createMathScreen2();
    this.createScoringScreen();
    this.createPhase2IntroScreen();
    this.createPhase2CombatScreen();
    this.createPhase2StrategyScreen();
    this.createHighScoresScreen();
    
    this.showScreen(0);
  }

  createTitleScreen() {
    const screen = document.createElement('div');
    screen.id = 'title-screen';
    screen.className = 'splash-screen';
    screen.style.cssText = `
      display: none;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      width: 100%;
      height: 100%;
      text-align: center;
      transform: scale(1.33);
      transform-origin: center center;
    `;
    
    screen.innerHTML = `
      <div style="margin-bottom: 20px;">
        <svg width="700" height="280" viewBox="0 0 800 400" style="max-width: 85vw; max-height: 35vh;">
          <!-- Wine Cask -->
          <ellipse cx="250" cy="200" rx="80" ry="40" fill="#8B4513" stroke="#654321" stroke-width="3"/>
          <rect x="170" y="160" width="160" height="80" fill="#A0522D" stroke="#654321" stroke-width="3"/>
          <ellipse cx="250" cy="160" rx="80" ry="40" fill="#A0522D" stroke="#654321" stroke-width="3"/>
          <ellipse cx="250" cy="180" rx="70" ry="35" fill="#6B3410"/>
          <path d="M 180 170 Q 250 190 320 170" stroke="#8B4513" stroke-width="4" fill="none"/>
          <path d="M 180 210 Q 250 230 320 210" stroke="#8B4513" stroke-width="4" fill="none"/>
          
          <!-- Wine Glass -->
          <path d="M 240 250 L 230 280 L 270 280 L 260 250 Z" fill="#8B0000" stroke="#4a0000" stroke-width="2"/>
          <ellipse cx="250" cy="250" rx="15" ry="8" fill="#a00000"/>
          <line x1="230" y1="280" x2="270" y2="280" stroke="#4a0000" stroke-width="3"/>
          
          <!-- Brick Wall -->
          <g id="brick-wall">
            ${this.generateBrickWall(500, 120, 250, 180)}
          </g>
          
          <!-- Title Text -->
          <text x="400" y="80" font-family="Orbitron, sans-serif" font-size="52" font-weight="bold" 
                fill="#8B0000" text-anchor="middle" stroke="#4a0000" stroke-width="2">
            CASK OF
          </text>
          <text x="400" y="130" font-family="Orbitron, sans-serif" font-size="48" font-weight="bold" 
                fill="#8B0000" text-anchor="middle" stroke="#4a0000" stroke-width="2">
            AMONTILLADO
          </text>
          
          <!-- Subtitle -->
          <text x="400" y="160" font-family="Orbitron, sans-serif" font-size="16" 
                fill="#ffaa00" text-anchor="middle" style="font-style: italic;">
            A Mathematical Descent into Madness
          </text>
          
          <!-- Copyright with bobbing letters -->
          ${this.createBobbingCopyright()}
        </svg>
      </div>
      
      <div style="background: rgba(139, 0, 0, 0.3); padding: 10px 25px; border: 3px solid #8B0000; border-radius: 10px; margin-top: 5px;">
        <p style="font-size: 12px; color: #8B0000; margin: 2px 0; letter-spacing: 2px;">
          VERSION ${GAME_VERSION}
        </p>
        <p style="font-size: 16px; color: #ffaa00; margin: 5px 0; animation: pulse 2s infinite;">
          Press SPACE to Start
        </p>
        <p style="font-size: 13px; color: #aaa; margin: 5px 0;">
          Press C to view Complete Command Reference
        </p>
        <p style="font-size: 13px; color: #aaa; margin: 5px 0;">
          Press X to view Instructions • Press H to view High Scores
        </p>
        <p style="font-size: 11px; color: #888; margin: 8px 0 0 0;">
          Phase 1: 1-4 math · F/Shift+P pulse · Tab focus · R scan | Phase 2: A/B attack · G garrison · U unorthodox · T doctrine · R recall · W wine
        </p>
      </div>
    `;
    
    this.container.appendChild(screen);
  }

  generateBrickWall(x, y, width, height) {
    let bricks = '';
    const brickWidth = 35;
    const brickHeight = 15;
    const rows = Math.ceil(height / brickHeight);
    const cols = Math.ceil(width / brickWidth);
    
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const offsetX = row % 2 === 0 ? 0 : brickWidth / 2;
        const bx = x + col * brickWidth + offsetX;
        const by = y + row * brickHeight;
        
        const shade = Math.random() * 30 + 70;
        const color = `rgb(${shade}, ${Math.floor(shade * 0.3)}, ${Math.floor(shade * 0.2)})`;
        
        bricks += `<rect x="${bx}" y="${by}" width="${brickWidth - 2}" height="${brickHeight - 2}" 
                         fill="${color}" stroke="#333" stroke-width="1"/>`;
      }
    }
    
    return bricks;
  }

  createBobbingCopyright() {
    const text = '© 2026 Douglas P. Stoothoff';
    const startX = 400 - (text.length * 6);
    let svg = '';
    
    for (let i = 0; i < text.length; i++) {
      const x = startX + i * 12;
      const delay = i * 0.1;
      
      svg += `
        <text x="${x}" y="350" font-family="Orbitron, sans-serif" font-size="14" 
              fill="#666" text-anchor="middle">
          <animate attributeName="y" values="350;345;350" dur="2s" begin="${delay}s" repeatCount="indefinite"/>
          ${text[i]}
        </text>
      `;
    }
    
    return svg;
  }

  createCommandReferenceScreen() {
    const screen = document.createElement('div');
    screen.id = 'commands-screen';
    screen.className = 'splash-screen';
    screen.style.cssText = `
      display: none;
      flex-direction: column;
      align-items: center;
      padding: 20px;
      overflow: hidden;
    `;
    
    // Fixed title (doesn't scroll)
    const title = document.createElement('h1');
    title.style.cssText = 'color: #8B0000; font-size: 28px; margin-bottom: 10px; text-shadow: 2px 2px 4px #000;';
    title.textContent = '📋 COMPLETE COMMAND REFERENCE';
    
    // Scrolling container
    const scrollContainer = document.createElement('div');
    scrollContainer.className = 'splash-scroll-container';
    
    // Scrolling wrapper with duplicated content
    const scrollWrapper = document.createElement('div');
    scrollWrapper.className = 'splash-scroll-wrapper';
    
    const contentHTML = `
      <div style="max-width: 1200px; margin-bottom: 30px;">
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">
          <div style="background: rgba(0, 100, 0, 0.2); padding: 20px; border-radius: 10px; border: 2px solid #00ff00;">
            <h2 style="color: #00ff00; margin-bottom: 15px;">🏔️ PHASE 1: UNDERGROUND</h2>
            
            <h3 style="color: #ffaa00; margin: 10px 0 5px 0; font-size: 16px;">Excavation & Math Buffs:</h3>
            <p style="margin: 3px 0; font-size: 13px;"><strong>1-4 Keys / Click</strong> - Answer Taxicab Geometry math</p>
            <p style="margin: 3px 0; font-size: 13px; color: #aaa;"><em>Correct streaks grant Armor, Shield, Wide Shot & Homing Missiles!</em></p>
            
            <h3 style="color: #ffaa00; margin: 15px 0 5px 0; font-size: 16px;">Tactical Catacomb Commands:</h3>
            <p style="margin: 3px 0; font-size: 13px;"><strong>F</strong> or <strong>Shift+P</strong> - Psionic Pulse (pulls creatures, blasts beasts, heals helpers)</p>
            <p style="margin: 3px 0; font-size: 13px;"><strong>Tab</strong> - Cycle & inspect active helper stats/HP/buffs</p>
            <p style="margin: 3px 0; font-size: 13px;"><strong>R</strong> - Psionic Recruit Scan (ping nearest recruit distance)</p>
            
            <h3 style="color: #ffaa00; margin: 15px 0 5px 0; font-size: 16px;">7 Geological Strata (0 → 70 km):</h3>
            <p style="margin: 3px 0; font-size: 13px; color: #aaa;"><em>Break through strata for bonus points; absorb psychic creatures into your persistent network for Phase 2!</em></p>
          </div>
          
          <div style="background: rgba(0, 0, 100, 0.2); padding: 20px; border-radius: 10px; border: 2px solid #00aaff;">
            <h2 style="color: #00aaff; margin-bottom: 15px;">🌍 PHASE 2: CONQUEST</h2>
            
            <h3 style="color: #ffaa00; margin: 10px 0 5px 0; font-size: 16px;">Right-Pane Tactical Decisions & Combat:</h3>
            <p style="margin: 3px 0; font-size: 13px;"><strong>A</strong>, <strong>B</strong>, or <strong>Shift+A</strong> - Open Attack Decision Box (Select general → target)</p>
            <p style="margin: 3px 0; font-size: 13px;"><strong>G</strong> - Garrison Manager (assign/recall continent defense)</p>
            <p style="margin: 3px 0; font-size: 13px;"><strong>U</strong> - Unorthodox deployment (target weakest enemy)</p>
            <p style="margin: 3px 0; font-size: 13px;"><strong>T</strong> - Cycle Tactical Doctrine (Blitzkrieg / Schwerpunkt / Kesselschlacht)</p>
            <p style="margin: 3px 0; font-size: 13px;"><strong>R</strong> - Recall orbital general (costs wine by altitude)</p>
            <p style="margin: 3px 0; font-size: 13px;"><strong>W</strong> - Feed wine to battle creatures (frenzy boost)</p>
            <p style="margin: 3px 0; font-size: 13px;"><strong>Drag / Arrows / Q-E / Wheel</strong> - Rotate & zoom 3D globe</p>
            <p style="margin: 3px 0; font-size: 13px;"><strong>1-9 / ←→ / ↑↓ / Enter / Click / Esc</strong> - Drive Right-Pane Decisions</p>
            
            <h3 style="color: #ffaa00; margin: 15px 0 5px 0; font-size: 16px;">Psionic Powers & Mid-Game Crisis:</h3>
            <p style="margin: 3px 0; font-size: 13px;"><strong>Shift+P</strong> - Psionic wave (+250K troops!)</p>
            <p style="margin: 3px 0; font-size: 13px; color: #aaa;"><em>At 50% liberation, beware Field Marshal Marmaduke Hammerhead's Cosmic Dirigible!</em></p>
            
            <h3 style="color: #ffaa00; margin: 15px 0 5px 0; font-size: 16px;">Victory Condition:</h3>
            <p style="margin: 3px 0; font-size: 13px;">Liberate all 7 continents (100% planetary liberation)</p>
            <p style="margin: 3px 0; font-size: 13px; color: #aaa;"><em>Coordinate neighboring generals, flank from 2+ fronts, and protect garrisons!</em></p>
          </div>
        </div>
        
        <div style="margin-top: 20px; background: rgba(139, 0, 0, 0.2); padding: 15px; border-radius: 10px; border: 2px solid #ff6600;">
          <h2 style="color: #ff6600; margin-bottom: 10px;">🎮 GLOBAL COMMANDS (Both Phases)</h2>
          <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 15px; font-size: 13px;">
            <div>
              <p style="margin: 2px 0;"><strong>M</strong> - Next music track</p>
              <p style="margin: 2px 0;"><strong>Shift+M</strong> - Previous track</p>
            </div>
            <div>
              <p style="margin: 2px 0;"><strong>C</strong> - Command reference</p>
              <p style="margin: 2px 0;"><strong>X</strong> - View instructions</p>
            </div>
            <div>
              <p style="margin: 2px 0;"><strong>H</strong> - View high scores</p>
              <p style="margin: 2px 0;"><strong>F10</strong> - Reset scores (Y/N)</p>
            </div>
            <div>
              <p style="margin: 2px 0;"><strong>Mouse Drag</strong> - Rotate view</p>
              <p style="margin: 2px 0;"><strong>Mouse Wheel</strong> - Zoom in/out</p>
            </div>
          </div>
        </div>
        
        <p style="margin-top: 20px; font-size: 14px; color: #888; text-align: center;">
          Press SPACE to continue • Press X for full story
        </p>
      </div>
    `;
    
    // Add content twice for seamless loop
    scrollWrapper.innerHTML = contentHTML + contentHTML;
    scrollContainer.appendChild(scrollWrapper);
    
    screen.appendChild(title);
    screen.appendChild(scrollContainer);
    this.container.appendChild(screen);
  }

  createInstructionsScreen() {
    const screen = document.createElement('div');
    screen.id = 'instructions-screen';
    screen.className = 'splash-screen';
    screen.style.cssText = `
      display: none;
      flex-direction: column;
      align-items: center;
      padding: 20px;
      overflow: hidden;
    `;
    
    // Fixed title (doesn't scroll)
    const title = document.createElement('h1');
    title.style.cssText = 'color: #8B0000; font-size: 28px; margin-bottom: 10px; text-shadow: 2px 2px 4px #000;';
    title.textContent = '📖 THE STORY';
    
    // Scrolling container
    const scrollContainer = document.createElement('div');
    scrollContainer.className = 'splash-scroll-container';
    
    // Scrolling wrapper with duplicated content
    const scrollWrapper = document.createElement('div');
    scrollWrapper.className = 'splash-scroll-wrapper';
    
    const contentHTML = `
      <div style="max-width: 700px; background: rgba(139, 0, 0, 0.2); padding: 20px; border: 3px solid #8B0000; border-radius: 15px; margin-bottom: 20px;">
        <p style="font-size: 14px; line-height: 1.6; color: #ffaa00; font-style: italic; margin-bottom: 15px;">
          "The thousand injuries of Fortunato I had borne as I best could, but when he ventured upon insult, I vowed revenge..."
        </p>
        <p style="font-size: 13px; line-height: 1.5; color: #ddd;">
          You are trapped 70 kilometers deep in the catacombs, lured by the promise of the rare Amontillado wine.
          The walls were bricked around you by your enemy, Montresor.
        </p>
        <p style="font-size: 13px; line-height: 1.5; color: #ddd; margin-top: 10px;">
          Your only hope: Three loyal helpers who must dig through the earth to reach you. But they face deadly perils:
          surface wars, underground creatures, falling rocks, and floods.
        </p>
      </div>

      <h2 style="color: #ffaa00; font-size: 24px; margin: 20px 0 10px 0;">🧠 PSIONIC POWERS</h2>
      <div style="max-width: 700px; background: rgba(0, 255, 0, 0.1); padding: 18px; border: 2px solid #00ff00; border-radius: 10px; margin-bottom: 20px;">
        <p style="font-size: 13px; line-height: 1.5; color: #ddd;">
          <strong style="color: #00ff00;">Your Mental Reach:</strong> Limited to 15 km initially<br>
          <strong style="color: #00ff00;">Expand Range:</strong> Recruit Psionic helpers (+3 km each)<br>
          <strong style="color: #00ff00;">Guide Them:</strong> Answer math questions correctly for speed boosts<br>
          <strong style="color: #00ff00;">Taxicab Geometry:</strong> Distance = |Δx| + |Δy| + |Δz|
        </p>
      </div>

      <h2 style="color: #ffaa00; font-size: 24px; margin: 20px 0 10px 0;">👥 HELPER TYPES</h2>
      <div style="max-width: 700px; display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 20px;">
        <div style="background: rgba(255, 0, 255, 0.2); padding: 12px; border: 2px solid #ff00ff; border-radius: 8px;">
          <strong style="color: #ff00ff; font-size: 15px;">🟣 DIGGER</strong>
          <p style="color: #ddd; font-size: 12px; margin-top: 8px;">Standard excavation<br>Reliable progress</p>
        </div>
        <div style="background: rgba(0, 255, 0, 0.2); padding: 12px; border: 2px solid #00ff00; border-radius: 8px;">
          <strong style="color: #00ff00; font-size: 15px;">🟢 PSIONIC</strong>
          <p style="color: #ddd; font-size: 12px; margin-top: 8px;">Expands range +3km<br>Unlock more helpers</p>
        </div>
        <div style="background: rgba(255, 0, 0, 0.2); padding: 12px; border: 2px solid #ff0000; border-radius: 8px;">
          <strong style="color: #ff0000; font-size: 15px;">🔴 DEFENDER</strong>
          <p style="color: #ddd; font-size: 12px; margin-top: 8px;">Combat specialist<br>Defeats enemies instantly</p>
        </div>
        <div style="background: rgba(255, 255, 0, 0.2); padding: 12px; border: 2px solid #ffff00; border-radius: 8px;">
          <strong style="color: #ffff00; font-size: 15px;">🟡 ENGINEER</strong>
          <p style="color: #ddd; font-size: 12px; margin-top: 8px;">Clears hazards<br>Removes obstacles & floods</p>
        </div>
      </div>

      <div style="margin-top: 20px; margin-bottom: 30px;">
        <p style="font-size: 14px; color: #ffaa00;">
          Press X to continue...
        </p>
      </div>
    `;
    
    // Add content twice for seamless loop
    scrollWrapper.innerHTML = contentHTML + contentHTML;
    scrollContainer.appendChild(scrollWrapper);
    
    screen.appendChild(title);
    screen.appendChild(scrollContainer);
    this.container.appendChild(screen);
  }

  createPsionicScreen() {
    const screen = document.createElement('div');
    screen.id = 'psionic-screen';
    screen.className = 'splash-screen';
    screen.style.cssText = `
      display: none;
      flex-direction: column;
      align-items: center;
      padding: 20px;
      overflow: hidden;
    `;
    
    // Fixed title
    const title = document.createElement('h1');
    title.style.cssText = 'color: #8B0000; font-size: 28px; margin-bottom: 10px; text-shadow: 2px 2px 4px #000;';
    title.textContent = '🧠 PSIONIC MECHANICS';
    
    // Scrolling container
    const scrollContainer = document.createElement('div');
    scrollContainer.className = 'splash-scroll-container';
    
    const scrollWrapper = document.createElement('div');
    scrollWrapper.className = 'splash-scroll-wrapper';
    
    const contentHTML = `
      <div style="max-width: 700px; background: rgba(0, 255, 0, 0.1); padding: 20px; border: 3px solid #00ff00; border-radius: 15px; margin-bottom: 20px;">
        <h2 style="color: #00ff00; font-size: 22px; margin-bottom: 15px;">📡 Range Expansion Rules</h2>
        <div style="font-size: 14px; line-height: 1.7; color: #ddd;">
          <p><strong style="color: #00ff00;">Base Range:</strong> 15 km initially</p>
          <p><strong style="color: #00ff00;">Psionic Helpers:</strong> +3 km each (anywhere)</p>
          <p><strong style="color: #ffff00;">🆕 ANY Helper Inside Range:</strong> +3 km each</p>
          <p><strong style="color: #9966ff;">Psychic Creatures:</strong> +2 km each (absorbed)</p>
          <p><strong style="color: #ff00ff;">🔥 Answer Streak:</strong> +5 km first correct, then +2 km per streak!</p>
          <p style="margin-left: 15px; color: #ff6666; font-size: 13px;">⚠️ Wrong answer resets streak bonus to 5 km</p>
        </div>
      </div>

      <div style="max-width: 700px; background: rgba(153, 102, 255, 0.1); padding: 20px; border: 3px solid #9966ff; border-radius: 15px; margin-bottom: 20px;">
        <h2 style="color: #9966ff; font-size: 22px; margin-bottom: 15px;">🔮 Psychic Creatures</h2>
        <div style="font-size: 13px; line-height: 1.6; color: #ddd;">
          <p><strong style="color: #9966ff;">8 Types of Friendly Creatures:</strong></p>
          <p style="margin-left: 15px;">Memory Moss • Thoughtmole • Dreamslug • Whispergrub<br>
          Mindshroom • Echorat • Visionbat • Psyworm</p>
          <p style="margin-top: 12px;"><strong style="color: #9966ff;">Spawn Rate:</strong> Increases as helpers dig deeper and recruit more</p>
          <p><strong style="color: #9966ff;">Effect:</strong> Wander underground, absorbed when entering your range</p>
          <p><strong style="color: #ffff00;">Visual:</strong> Purple glowing creatures with particle trails + rainbow range expansion!</p>
        </div>
      </div>

      <div style="max-width: 700px; background: rgba(255, 255, 0, 0.1); padding: 18px; border: 3px solid #ffff00; border-radius: 15px; margin-bottom: 20px;">
        <h2 style="color: #ffff00; font-size: 20px; margin-bottom: 12px;">⚡ Psionic Wave Power</h2>
        <div style="font-size: 13px; line-height: 1.6; color: #ddd;">
          <p style="margin-bottom: 8px;"><strong style="color: #00ff00;">Press Shift+P</strong> to unleash psionic wave:</p>
          <p style="margin-left: 15px;">• <strong>Phase 1:</strong> Convert enemies, boost allies</p>
          <p style="margin-left: 15px;">• <strong>Phase 2:</strong> +250K troops, may trigger enemy attacks!</p>
        </div>
      </div>

      <div style="max-width: 700px; background: rgba(255, 255, 0, 0.1); padding: 18px; border: 3px solid #ffff00; border-radius: 15px; margin-bottom: 20px;">
        <h2 style="color: #ffff00; font-size: 20px; margin-bottom: 12px;">💡 Strategy Tips</h2>
        <div style="font-size: 13px; line-height: 1.6; color: #ddd;">
          <p>• Recruit Psionic helpers early to expand range faster</p>
          <p>• 🔥 Keep your answer streak alive! Each correct adds +2 km to your range</p>
          <p>• As ANY helper enters your range, it creates a positive feedback loop</p>
          <p>• Deeper helpers = more psychic creatures spawn</p>
          <p>• More helpers = more psychic creatures spawn</p>
          <p>• Watch for the rainbow animation when range expands!</p>
        </div>
      </div>

      <div style="margin-top: 20px; margin-bottom: 30px;">
        <p style="font-size: 14px; color: #ffaa00;">Press X to continue...</p>
      </div>
    `;
    
    // Duplicate content for seamless loop
    scrollWrapper.innerHTML = contentHTML + contentHTML;
    scrollContainer.appendChild(scrollWrapper);
    
    screen.appendChild(title);
    screen.appendChild(scrollContainer);
    this.container.appendChild(screen);
  }

  createMathScreen1() {
    const screen = document.createElement('div');
    screen.id = 'math1-screen';
    screen.className = 'splash-screen';
    screen.style.cssText = `
      display: none;
      flex-direction: column;
      align-items: center;
      padding: 27px;
      overflow: hidden;
    `;
    
    // Fixed title
    const title = document.createElement('h1');
    title.style.cssText = 'color: #8B0000; font-size: 32px; margin-bottom: 13px; text-shadow: 1px 1px 3px #000;';
    title.textContent = '📐 TAXICAB GEOMETRY - Part 1';
    
    // Scrolling container
    const scrollContainer = document.createElement('div');
    scrollContainer.className = 'splash-scroll-container';
    
    const scrollWrapper = document.createElement('div');
    scrollWrapper.className = 'splash-scroll-wrapper';
    
    const contentHTML = `
      <div style="max-width: 603px; background: rgba(0, 255, 255, 0.1); padding: 20px; border: 2px solid #00ffff; border-radius: 10px; margin-bottom: 20px;">
        <h2 style="color: #00ffff; font-size: 21px; margin-bottom: 13px;">What is Manhattan Distance?</h2>
        <p style="font-size: 12px; line-height: 1.8; color: #ddd; margin-bottom: 13px;">
          Unlike straight-line distance, taxicab geometry measures distance as if you were driving through city blocks.
          You can only move horizontally or vertically (or in 3D: along X, Y, Z axes).
        </p>
        
        <svg width="536" height="200" viewBox="0 0 800 300" style="background: rgba(0,0,0,0.5); border-radius: 7px; margin: 13px 0;">
          ${this.createGrid(50, 50, 700, 200, 50)}
          <circle cx="100" cy="150" r="12" fill="#00ff00" stroke="#fff" stroke-width="3"/>
          <text x="100" y="180" fill="#00ff00" font-size="18" text-anchor="middle" font-weight="bold">A (1,3)</text>
          <circle cx="500" cy="50" r="12" fill="#ff0000" stroke="#fff" stroke-width="3"/>
          <text x="500" y="35" fill="#ff0000" font-size="18" text-anchor="middle" font-weight="bold">B (9,5)</text>
          <line x1="100" y1="150" x2="500" y2="50" stroke="#666" stroke-width="3" stroke-dasharray="10,5"/>
          <text x="300" y="90" fill="#666" font-size="16" text-anchor="middle">❌ Can't dig diagonally!</text>
          <path d="M 100 150 L 500 150 L 500 50" stroke="#ffff00" stroke-width="5" fill="none"/>
          <text x="300" y="170" fill="#ffff00" font-size="18" text-anchor="middle" font-weight="bold">✓ Taxicab: 8 + 2 = 10 blocks</text>
        </svg>
        
        <div style="background: rgba(255,255,0,0.2); padding: 13px; border-radius: 7px; margin-top: 13px;">
          <h3 style="color: #ffff00; font-size: 16px; margin-bottom: 10px;">📏 The Formula</h3>
          <p style="font-size: 15px; color: #fff; text-align: center; font-family: monospace; margin: 10px 0;">
            Distance = |Δx| + |Δy| + |Δz|
          </p>
          <p style="font-size: 12px; color: #ddd; text-align: center;">
            (Absolute differences in each coordinate)
          </p>
          <p style="font-size: 13px; color: #00ffff; text-align: center; margin-top: 10px;">
            Example: |9-1| + |5-3| = 8 + 2 = <strong style="color: #ffff00;">10</strong>
          </p>
        </div>
      </div>

      <div style="margin-top: 20px;">
        <p style="font-size: 12px; color: #ffaa00;">
          Press X to continue...
        </p>
      </div>
    `;
    
    // Duplicate for seamless scroll
    scrollWrapper.innerHTML = contentHTML + contentHTML;
    scrollContainer.appendChild(scrollWrapper);
    
    screen.appendChild(title);
    screen.appendChild(scrollContainer);
    this.container.appendChild(screen);
  }

  createMathScreen2() {
    const screen = document.createElement('div');
    screen.id = 'math2-screen';
    screen.className = 'splash-screen';
    screen.style.cssText = `
      display: none;
      flex-direction: column;
      align-items: center;
      padding: 27px;
      overflow: hidden;
    `;
    
    const title = document.createElement('h1');
    title.style.cssText = 'color: #8B0000; font-size: 32px; margin-bottom: 13px; text-shadow: 1px 1px 3px #000;';
    title.textContent = '📐 TAXICAB GEOMETRY - Part 2';
    
    const scrollContainer = document.createElement('div');
    scrollContainer.className = 'splash-scroll-container';
    
    const scrollWrapper = document.createElement('div');
    scrollWrapper.className = 'splash-scroll-wrapper';
    
    const contentHTML = `
      <div style="max-width: 603px; background: rgba(0, 255, 255, 0.1); padding: 20px; border: 2px solid #00ffff; border-radius: 10px; margin-bottom: 20px;">
        <h2 style="color: #00ffff; font-size: 21px; margin-bottom: 13px;">Taxicab "Circles"</h2>
        <p style="font-size: 12px; line-height: 1.8; color: #ddd; margin-bottom: 13px;">
          In taxicab geometry, a "circle" (all points at equal distance) looks like a diamond!
        </p>
        
        <svg width="536" height="268" viewBox="0 0 800 400" style="background: rgba(0,0,0,0.5); border-radius: 7px; margin: 13px 0;">
          ${this.createGrid(200, 50, 400, 300, 50)}
          <circle cx="400" cy="200" r="10" fill="#ffff00" stroke="#fff" stroke-width="3"/>
          <text x="400" y="235" fill="#ffff00" font-size="18" text-anchor="middle" font-weight="bold">Center (5,5)</text>
          <path d="M 400 50 L 550 200 L 400 350 L 250 200 Z" stroke="#00ff00" stroke-width="4" fill="none"/>
          <text x="600" y="200" fill="#00ff00" font-size="20" font-weight="bold">Radius = 3</text>
          <circle cx="400" cy="50" r="8" fill="#00ff00"/>
          <text x="430" y="55" fill="#fff" font-size="14">(5,8)</text>
          <circle cx="550" cy="200" r="8" fill="#00ff00"/>
          <text x="560" y="205" fill="#fff" font-size="14">(8,5)</text>
          <circle cx="400" cy="350" r="8" fill="#00ff00"/>
          <text x="430" y="355" fill="#fff" font-size="14">(5,2)</text>
          <circle cx="250" cy="200" r="8" fill="#00ff00"/>
          <text x="180" y="205" fill="#fff" font-size="14">(2,5)</text>
          <text x="400" y="390" fill="#00ffff" font-size="16" text-anchor="middle">All points are exactly 3 "blocks" from center</text>
        </svg>
        
        <div style="background: rgba(255,0,255,0.2); padding: 13px; border-radius: 7px; margin-top: 13px;">
          <h3 style="color: #ff00ff; font-size: 16px; margin-bottom: 10px;">❓ Question Types You'll See</h3>
          <ul style="font-size: 12px; color: #ddd; line-height: 1.8;">
            <li><strong style="color: #00ffff;">Calculate Distance:</strong> Given two points, find Manhattan distance</li>
            <li><strong style="color: #00ff00;">Compare Paths:</strong> Which path through waypoints is shortest?</li>
            <li><strong style="color: #ffff00;">Coordinate Differences:</strong> Which coordinate differs most?</li>
            <li><strong style="color: #ff00ff;">Taxicab Circles:</strong> Which points are equidistant?</li>
            <li><strong style="color: #ffa500;">3D Distance:</strong> Add the Z-axis for underground depth!</li>
          </ul>
        </div>
      </div>

      <div style="margin-top: 20px;">
        <p style="font-size: 12px; color: #ffaa00;">Press X to continue...</p>
      </div>
    `;
    
    scrollWrapper.innerHTML = contentHTML + contentHTML;
    scrollContainer.appendChild(scrollWrapper);
    
    screen.appendChild(title);
    screen.appendChild(scrollContainer);
    this.container.appendChild(screen);
  }

  createGrid(x, y, width, height, spacing) {
    let grid = '';
    for (let i = x; i <= x + width; i += spacing) {
      grid += `<line x1="${i}" y1="${y}" x2="${i}" y2="${y + height}" stroke="#333" stroke-width="1"/>`;
    }
    for (let j = y; j <= y + height; j += spacing) {
      grid += `<line x1="${x}" y1="${j}" x2="${x + width}" y2="${j}" stroke="#333" stroke-width="1"/>`;
    }
    return grid;
  }

  createScoringScreen() {
    const screen = document.createElement('div');
    screen.id = 'scoring-screen';
    screen.className = 'splash-screen';
    screen.style.cssText = `
      display: none;
      flex-direction: column;
      align-items: center;
      padding: 20px;
      overflow: hidden;
    `;
    
    // Fixed title
    const title = document.createElement('h1');
    title.style.cssText = 'color: #8B0000; font-size: 36px; margin-bottom: 15px; text-shadow: 2px 2px 4px #000;';
    title.textContent = '💰 SCORING SYSTEM';
    
    // Scrolling container
    const scrollContainer = document.createElement('div');
    scrollContainer.className = 'splash-scroll-container';
    
    const scrollWrapper = document.createElement('div');
    scrollWrapper.className = 'splash-scroll-wrapper';
    
    const contentHTML = `
      <div style="max-width: 650px; background: rgba(255, 255, 0, 0.1); padding: 20px; border: 3px solid #ffff00; border-radius: 15px; margin-bottom: 20px;">
        <div style="font-size: 14px; line-height: 1.7; color: #ddd;">
          <p><strong style="color: #ffaa00;">ARCADE STYLE:</strong> Score + Time Bonus</p>
          <hr style="border-color: rgba(255,255,255,0.2); margin: 12px 0;">
          <p><strong style="color: #00ff00;">Digging:</strong> +10 pts per cell (like Dig Dug!)</p>
          <p><strong style="color: #00ff00;">Correct Answer:</strong> +500 points</p>
          <p><strong style="color: #ff0000;">Wrong Answer:</strong> -200 points</p>
          <p><strong style="color: #00ff00;">Recruit Helper:</strong> +100 points</p>
          <p><strong style="color: #00ff00;">Defeat Creature:</strong> +150 points</p>
          <p><strong style="color: #00ff00;">Clear Obstacle:</strong> +100 points</p>
          <p><strong style="color: #00ff00;">Drain Flood:</strong> +100 points</p>
          <p><strong style="color: #9966ff;">Psychic Creature:</strong> +200 points</p>
          <hr style="border-color: rgba(255,255,255,0.2); margin: 12px 0;">
          <p><strong style="color: #ffff00;">TIME BONUS:</strong> Starts at 10,000</p>
          <p style="font-size: 12px; color: #aaa;">Drains 5 pts/sec (like Donkey Kong)</p>
          <p style="font-size: 12px; color: #aaa;">Added to score ONLY if rescued!</p>
        </div>
      </div>

      <h2 style="color: #ffaa00; font-size: 24px; margin: 20px 0 15px 0;">⚠️ DANGERS</h2>
      <div style="max-width: 650px;">
        <div style="background: rgba(255, 0, 0, 0.2); padding: 15px; border: 2px solid #ff0000; border-radius: 10px; margin-bottom: 12px;">
          <strong style="color: #ff0000; font-size: 16px;">⚔️ Surface War</strong>
          <p style="color: #ddd; margin-top: 8px; font-size: 12px;">Enemies attack every 15 seconds. 30% kill chance on surface helpers.</p>
        </div>
        <div style="background: rgba(255, 102, 0, 0.2); padding: 15px; border: 2px solid #ff6600; border-radius: 10px; margin-bottom: 12px;">
          <strong style="color: #ff6600; font-size: 16px;">🦎 Underground Creatures</strong>
          <p style="color: #ddd; margin-top: 8px; font-size: 12px;">Appear below 30km. Helpers must fight for 5-10 seconds. 50% survival chance.</p>
        </div>
        <div style="background: rgba(128, 128, 128, 0.2); padding: 15px; border: 2px solid #888; border-radius: 10px; margin-bottom: 12px;">
          <strong style="color: #888; font-size: 16px;">🪨 Falling Obstacles</strong>
          <p style="color: #ddd; margin-top: 8px; font-size: 12px;">Boulders fall randomly. 40% crush chance unless you have an Engineer.</p>
        </div>
        <div style="background: rgba(0, 136, 255, 0.2); padding: 15px; border: 2px solid #0088ff; border-radius: 10px; margin-bottom: 12px;">
          <strong style="color: #0088ff; font-size: 16px;">💧 Flooding</strong>
          <p style="color: #ddd; margin-top: 8px; font-size: 12px;">Water breakthrough zones. 30% drowning chance unless Engineer drains it.</p>
        </div>
      </div>

      <div style="margin-top: 20px; margin-bottom: 30px;">
        <p style="font-size: 14px; color: #ffaa00;">Press X to continue...</p>
      </div>
    `;
    
    // Duplicate for seamless loop
    scrollWrapper.innerHTML = contentHTML + contentHTML;
    scrollContainer.appendChild(scrollWrapper);
    
    screen.appendChild(title);
    screen.appendChild(scrollContainer);
    this.container.appendChild(screen);
  }

  createPhase2IntroScreen() {
    const screen = document.createElement('div');
    screen.id = 'phase2intro-screen';
    screen.className = 'splash-screen';
    screen.style.cssText = `
      display: none;
      flex-direction: column;
      align-items: center;
      padding: 27px;
      overflow: hidden;
    `;
    
    const title = document.createElement('h1');
    title.style.cssText = 'color: #00ff00; font-size: 32px; margin-bottom: 13px; text-shadow: 0 0 13px rgba(0, 255, 0, 0.8);';
    title.textContent = '🌍 PHASE 2: PLANETARY LIBERATION';
    
    const scrollContainer = document.createElement('div');
    scrollContainer.className = 'splash-scroll-container';
    
    const scrollWrapper = document.createElement('div');
    scrollWrapper.className = 'splash-scroll-wrapper';
    
    const contentHTML = `
      <div style="max-width: 536px; background: rgba(0, 255, 0, 0.1); padding: 20px; border: 2px solid #00ff00; border-radius: 10px; margin-bottom: 13px;">
        <h2 style="color: #ffff00; font-size: 21px; margin-bottom: 13px;">The Story Continues...</h2>
        <div style="font-size: 12px; line-height: 1.8; color: #ddd;">
          <p style="margin-bottom: 10px;"><strong style="color: #00ffff;">After your rescue from 70km underground...</strong></p>
          <p style="margin-bottom: 10px;">You discover the planet's surface is under <strong style="color: #ff0000;">military occupation</strong>!</p>
          <p style="margin-bottom: 10px;">Your rescuers were <strong style="color: #ffaa00;">rebel resistance fighters</strong> all along.</p>
          <p style="margin-bottom: 10px;">Deep underground exposure gave you <strong style="color: #9966ff;">powerful psychic abilities</strong>.</p>
          <p>Now your team must <strong style="color: #00ff00;">LIBERATE THE PLANET</strong>!</p>
        </div>
      </div>

      <div style="max-width: 536px; background: rgba(255, 255, 0, 0.1); padding: 17px; border: 2px solid #ffff00; border-radius: 10px; margin-bottom: 13px;">
        <h2 style="color: #ffff00; font-size: 19px; margin-bottom: 10px;">⚡ The Great Transformation</h2>
        <div style="font-size: 11px; line-height: 1.8; color: #ddd;">
          <p style="margin-bottom: 8px;"><strong style="color: #ff00ff;">🤖 Helpers → War Machines</strong><br>
          <span style="font-size: 10px; color: #aaa;">60% become towering Mechas, 40% become Heavy Tanks</span></p>
          <p style="margin-bottom: 8px;"><strong style="color: #9966ff;">👾 Psychic Creatures → Battle Warriors</strong><br>
          <span style="font-size: 10px; color: #aaa;">Each gains armored plating and combat abilities</span></p>
          <p><strong style="color: #00ffff;">🧠 You → Strategic Commander</strong><br>
          <span style="font-size: 10px; color: #aaa;">Your math skills power the entire war effort!</span></p>
        </div>
      </div>

      <div style="max-width: 536px; background: rgba(0, 255, 255, 0.1); padding: 17px; border: 2px solid #00ffff; border-radius: 10px; margin-bottom: 13px;">
        <h2 style="color: #00ffff; font-size: 19px; margin-bottom: 10px;">📊 Combat Effectiveness</h2>
        <div style="font-size: 11px; line-height: 1.8; color: #ddd;">
          <p style="margin-bottom: 8px;">Your <strong style="color: #ffff00;">Phase 1 math accuracy</strong> determines your war power!</p>
          <p style="margin-bottom: 8px;"><strong style="color: #ffaa00;">Formula:</strong> Combat Power = 1.0 + (Math Accuracy %)</p>
          <hr style="border-color: rgba(255,255,255,0.2); margin: 10px 0;">
          <p style="margin-bottom: 5px;"><strong style="color: #ff6600;">50% correct</strong> → 1.5x combat power</p>
          <p style="margin-bottom: 5px;"><strong style="color: #ffaa00;">75% correct</strong> → 1.75x combat power</p>
          <p><strong style="color: #00ff00;">100% correct</strong> → <span style="font-size: 13px;">2.0x DOUBLE POWER!</span></p>
        </div>
      </div>

      <div style="max-width: 536px; background: rgba(255, 0, 0, 0.1); padding: 17px; border: 2px solid #ff0000; border-radius: 10px; margin-bottom: 13px;">
        <h2 style="color: #ff0000; font-size: 19px; margin-bottom: 10px;">⚠️ The Treacherous Climb</h2>
        <div style="font-size: 11px; line-height: 1.8; color: #ddd;">
          <p style="margin-bottom: 8px;">As you capture more territory, <strong style="color: #ff0000;">enemies fight back harder</strong>!</p>
          <p style="margin-bottom: 8px;"><strong style="color: #ffaa00;">Difficulty Bias:</strong> Increases up to 40% as you approach 100% conquest</p>
          <p>Victory must be <strong style="color: #00ff00;">earned</strong> - the final push is the hardest!</p>
        </div>
      </div>

      <div style="margin-top: 20px;">
        <p style="font-size: 12px; color: #ffaa00;">Press X to continue...</p>
      </div>
    `;
    
    scrollWrapper.innerHTML = contentHTML + contentHTML;
    scrollContainer.appendChild(scrollWrapper);
    
    screen.appendChild(title);
    screen.appendChild(scrollContainer);
    this.container.appendChild(screen);
  }

  createPhase2CombatScreen() {
    const screen = document.createElement('div');
    screen.id = 'phase2combat-screen';
    screen.className = 'splash-screen';
    screen.style.cssText = `
      display: none;
      flex-direction: column;
      align-items: center;
      padding: 27px;
      overflow: hidden;
    `;
    
    const title = document.createElement('h1');
    title.style.cssText = 'color: #ff00ff; font-size: 32px; margin-bottom: 13px; text-shadow: 0 0 13px rgba(255, 0, 255, 0.8);';
    title.textContent = '⚔️ COMBAT SYSTEM';
    
    const scrollContainer = document.createElement('div');
    scrollContainer.className = 'splash-scroll-container';
    
    const scrollWrapper = document.createElement('div');
    scrollWrapper.className = 'splash-scroll-wrapper';
    
    const contentHTML = `
      <div style="max-width: 536px; background: rgba(255, 0, 255, 0.1); padding: 17px; border: 2px solid #ff00ff; border-radius: 10px; margin-bottom: 13px;">
        <h2 style="color: #ff00ff; font-size: 19px; margin-bottom: 10px;">🎮 Rock-Paper-Scissors Warfare</h2>
        <div style="font-size: 11px; line-height: 1.7; color: #ddd;">
          <p style="margin-bottom: 8px;">Each unit type has <strong style="color: #00ff00;">strengths</strong> and <strong style="color: #ff0000;">weaknesses</strong>:</p>
          <p style="margin-bottom: 5px;"><strong style="color: #ffaa00;">Strong Against:</strong> <span style="color: #00ff00;">1.5x damage</span> (50% bonus)</p>
          <p style="margin-bottom: 5px;"><strong style="color: #ffaa00;">Weak Against:</strong> <span style="color: #ff0000;">0.7x damage</span> (30% penalty)</p>
          <p><strong style="color: #ffaa00;">Neutral:</strong> 1.0x damage (normal)</p>
        </div>
      </div>

      <div style="max-width: 536px; background: rgba(255, 0, 0, 0.1); padding: 17px; border: 2px solid #ff0000; border-radius: 10px; margin-bottom: 13px;">
        <h2 style="color: #ff0000; font-size: 19px; margin-bottom: 10px;">🤖 MECHAS (Bipedal)</h2>
        <div style="font-size: 11px; line-height: 1.7; color: #ddd;">
          <p style="margin-bottom: 7px;"><strong>Stats:</strong> HP 100 | ATK 25 | DEF 20 | RNG 15km</p>
          <p style="margin-bottom: 5px;">✅ <strong style="color: #00ff00;">Strong:</strong> Infantry, Artillery</p>
          <p style="margin-bottom: 5px;">❌ <strong style="color: #ff0000;">Weak:</strong> Air units, Naval</p>
          <p style="font-size: 9px; color: #aaa;">Best for: Frontline assault, versatile combat</p>
        </div>
      </div>

      <div style="max-width: 536px; background: rgba(0, 255, 0, 0.1); padding: 17px; border: 2px solid #00ff00; border-radius: 10px; margin-bottom: 13px;">
        <h2 style="color: #00ff00; font-size: 19px; margin-bottom: 10px;">🚜 TANKS (Armored)</h2>
        <div style="font-size: 11px; line-height: 1.7; color: #ddd;">
          <p style="margin-bottom: 7px;"><strong>Stats:</strong> HP 80 | ATK 30 | DEF 30 | RNG 20km</p>
          <p style="margin-bottom: 5px;">✅ <strong style="color: #00ff00;">Strong:</strong> Mechas, Ground troops</p>
          <p style="margin-bottom: 5px;">❌ <strong style="color: #ff0000;">Weak:</strong> Air units, Fast creatures</p>
          <p style="font-size: 9px; color: #aaa;">Best for: Heavy firepower, defensive positions</p>
        </div>
      </div>

      <div style="max-width: 536px; background: rgba(153, 102, 255, 0.1); padding: 17px; border: 2px solid #9966ff; border-radius: 10px; margin-bottom: 13px;">
        <h2 style="color: #9966ff; font-size: 19px; margin-bottom: 10px;">👾 BATTLE CREATURES (8 Types)</h2>
        <div style="font-size: 10px; line-height: 1.6; color: #ddd;">
          <p style="margin-bottom: 7px;"><strong>Base Stats:</strong> HP 60 | ATK 20 | DEF 15 | RNG 10km</p>
          <hr style="border-color: rgba(255,255,255,0.2); margin: 8px 0;">
          <p style="margin-bottom: 4px;"><strong style="color: #ffaa00;">Support:</strong> Buffs allies | vs Mechas/Tanks</p>
          <p style="margin-bottom: 4px;"><strong style="color: #ffaa00;">Burrower:</strong> Underground attacks | vs Artillery/Bases</p>
          <p style="margin-bottom: 4px;"><strong style="color: #ffaa00;">Tank:</strong> Heavy armor | vs Infantry/Creatures</p>
          <p style="margin-bottom: 4px;"><strong style="color: #ffaa00;">Scout:</strong> Fast detection | vs Air/Stealth</p>
          <p style="margin-bottom: 4px;"><strong style="color: #ffaa00;">Artillery:</strong> Long range | vs Bases/Fortified</p>
          <p style="margin-bottom: 4px;"><strong style="color: #ffaa00;">Skirmisher:</strong> Hit & run | vs Infantry/Scouts</p>
          <p style="margin-bottom: 4px;"><strong style="color: #ffaa00;">Flyer:</strong> Air superiority | vs Ground/Artillery</p>
          <p><strong style="color: #ffaa00;">Assault:</strong> Direct combat | vs Infantry/Mechas</p>
        </div>
      </div>

      <div style="max-width: 536px; background: rgba(0, 255, 255, 0.1); padding: 17px; border: 2px solid #00ffff; border-radius: 10px; margin-bottom: 13px;">
        <h2 style="color: #00ffff; font-size: 19px; margin-bottom: 10px;">🎮 Combat Commands</h2>
        <div style="font-size: 11px; line-height: 1.8; color: #ddd;">
          <p style="margin-bottom: 5px;"><strong style="color: #ffaa00;">B</strong> or <strong style="color: #ffaa00;">A</strong> - Select general and attack territory</p>
          <p style="margin-bottom: 5px;"><strong style="color: #ffaa00;">U</strong> - Unorthodox deployment (weakest target)</p>
          <p style="margin-bottom: 5px;"><strong style="color: #ffaa00;">←/→</strong> - Cycle targets | <strong style="color: #ffaa00;">Enter</strong> - Confirm</p>
          <p><strong style="color: #ffaa00;">Shift+P</strong> - Psionic wave (+250K troops!)</p>
        </div>
      </div>

      <div style="max-width: 536px; background: rgba(0, 255, 255, 0.1); padding: 17px; border: 2px solid #00ffff; border-radius: 10px; margin-bottom: 13px;">
        <h2 style="color: #00ffff; font-size: 19px; margin-bottom: 10px;">🎓 Math Still Matters!</h2>
        <div style="font-size: 11px; line-height: 1.8; color: #ddd;">
          <p style="margin-bottom: 8px;">Questions continue during Phase 2 with <strong style="color: #ffff00;">same benefits</strong>:</p>
          <p style="margin-bottom: 5px;">✅ Correct → <strong style="color: #00ff00;">Combat buffs</strong> (Armor, Shield, Wide Shot, Homing)</p>
          <p style="margin-bottom: 5px;">✅ Streaks → <strong style="color: #ffaa00;">Stronger & longer buffs</strong></p>
          <p>❌ Wrong → <strong style="color: #ff0000;">Weakened forces</strong> (broken streak)</p>
        </div>
      </div>

      <div style="margin-top: 13px;">
        <p style="font-size: 12px; color: #ffaa00;">Press X to continue...</p>
      </div>
    `;
    
    scrollWrapper.innerHTML = contentHTML + contentHTML;
    scrollContainer.appendChild(scrollWrapper);
    
    screen.appendChild(title);
    screen.appendChild(scrollContainer);
    this.container.appendChild(screen);
  }

  createPhase2StrategyScreen() {
    const screen = document.createElement('div');
    screen.id = 'phase2strategy-screen';
    screen.className = 'splash-screen';
    screen.style.cssText = `
      display: none;
      flex-direction: column;
      align-items: center;
      padding: 27px;
      overflow: hidden;
    `;
    
    const title = document.createElement('h1');
    title.style.cssText = 'color: #ffff00; font-size: 32px; margin-bottom: 13px; text-shadow: 0 0 13px rgba(255, 255, 0, 0.8);';
    title.textContent = '🎯 STRATEGY & VICTORY';
    
    const scrollContainer = document.createElement('div');
    scrollContainer.className = 'splash-scroll-container';
    
    const scrollWrapper = document.createElement('div');
    scrollWrapper.className = 'splash-scroll-wrapper';
    
    const contentHTML = `
      <div style="max-width: 536px; background: rgba(0, 255, 0, 0.1); padding: 17px; border: 2px solid #00ff00; border-radius: 10px; margin-bottom: 13px;">
        <h2 style="color: #00ff00; font-size: 19px; margin-bottom: 10px;">🌍 The Planet</h2>
        <div style="font-size: 11px; line-height: 1.8; color: #ddd;">
          <p style="margin-bottom: 8px;"><strong style="color: #00ffff;">Spherical world</strong> with 5-7 major continents</p>
          <p style="margin-bottom: 8px;"><strong style="color: #ffaa00;">Goal:</strong> Capture ALL continents (100% conquest)</p>
          <p style="margin-bottom: 8px;"><strong style="color: #ffff00;">+5000 points</strong> per continent liberated!</p>
          <p><strong style="color: #9966ff;">Bonus:</strong> +50% of Phase 1 score for Phase 2 victory</p>
        </div>
      </div>

      <div style="max-width: 536px; background: rgba(255, 165, 0, 0.1); padding: 17px; border: 2px solid #ffaa00; border-radius: 10px; margin-bottom: 13px;">
        <h2 style="color: #ffaa00; font-size: 19px; margin-bottom: 10px;">🎲 Random Events</h2>
        <div style="font-size: 11px; line-height: 1.7; color: #ddd;">
          <p style="margin-bottom: 8px;"><strong>30% chance every 45 seconds</strong></p>
          <hr style="border-color: rgba(255,255,255,0.2); margin: 8px 0;">
          <p style="margin-bottom: 5px;"><strong style="color: #00ff00;">☀️ Positive:</strong></p>
          <p style="font-size: 10px; color: #aaa; margin-bottom: 5px; padding-left: 13px;">Solar Flare (+30% attack), Sympathizers (-30% enemy strength), Supply Drop (+30 HP)</p>
          <p style="margin-bottom: 5px;"><strong style="color: #ff0000;">⚠️ Negative:</strong></p>
          <p style="font-size: 10px; color: #aaa; margin-bottom: 5px; padding-left: 13px;">Ion Storm (-50% range), Enemy Reinforcements (+20 strength), Equipment Malfunction (-20 HP)</p>
          <p style="margin-bottom: 5px;"><strong style="color: #00ffff;">🎭 Mixed:</strong></p>
          <p style="font-size: 10px; color: #aaa; padding-left: 13px;">Diplomatic Incident (random buff or debuff)</p>
        </div>
      </div>

      <div style="max-width: 536px; background: rgba(255, 0, 255, 0.1); padding: 17px; border: 2px solid #ff00ff; border-radius: 10px; margin-bottom: 13px;">
        <h2 style="color: #ff00ff; font-size: 19px; margin-bottom: 10px;">🚀 Reinforcements</h2>
        <div style="font-size: 11px; line-height: 1.8; color: #ddd;">
          <p style="margin-bottom: 8px;"><strong style="color: #ffaa00;">Much rarer</strong> than Phase 1!</p>
          <p style="margin-bottom: 8px;">Check every <strong style="color: #00ffff;">60 seconds</strong>, only <strong style="color: #ffaa00;">20% chance</strong> (1/5 of Phase 1)</p>
          <p>Can get: Mechas, Tanks, or Battle Creatures</p>
        </div>
      </div>

      <div style="max-width: 536px; background: rgba(255, 255, 0, 0.1); padding: 17px; border: 2px solid #ffff00; border-radius: 10px; margin-bottom: 13px;">
        <h2 style="color: #ffff00; font-size: 19px; margin-bottom: 10px;">💡 Pro Tips</h2>
        <div style="font-size: 11px; line-height: 1.7; color: #ddd;">
          <p style="margin-bottom: 7px;"><strong style="color: #00ffff;">Early Game (0-30%):</strong></p>
          <p style="font-size: 10px; color: #aaa; margin-bottom: 8px; padding-left: 13px;">Attack weakest continents first, build streak, preserve forces</p>
          <p style="margin-bottom: 7px;"><strong style="color: #ffaa00;">Mid Game (30-70%):</strong></p>
          <p style="font-size: 10px; color: #aaa; margin-bottom: 8px; padding-left: 13px;">Difficulty increasing, manage multiple fronts, answer carefully</p>
          <p style="margin-bottom: 7px;"><strong style="color: #ff0000;">Late Game (70-100%):</strong></p>
          <p style="font-size: 10px; color: #aaa; padding-left: 13px;">MAXIMUM DIFFICULTY! Every answer counts, expect losses, strategic deployment critical</p>
        </div>
      </div>

      <div style="max-width: 536px; background: rgba(0, 255, 0, 0.1); padding: 17px; border: 2px solid #00ff00; border-radius: 10px; margin-bottom: 13px;">
        <h2 style="color: #00ff00; font-size: 21px; margin-bottom: 10px; text-align: center;">🏆 TOTAL VICTORY</h2>
        <div style="font-size: 12px; line-height: 1.9; color: #ddd; text-align: center;">
          <p style="margin-bottom: 10px;">Capture all continents → <strong style="color: #ffff00;">PLANET LIBERATED!</strong></p>
          <p style="margin-bottom: 10px;"><strong style="color: #00ffff;">Final Score</strong> = Phase 1 + Phase 2 Bonus + Continent Points</p>
          <p style="font-size: 13px; color: #ffaa00;">Potential: <strong style="color: #00ff00;">50,000+</strong> points!</p>
        </div>
      </div>

      <div style="margin-top: 13px;">
        <p style="font-size: 12px; color: #ffaa00;">Press X to continue...</p>
      </div>
    `;
    
    scrollWrapper.innerHTML = contentHTML + contentHTML;
    scrollContainer.appendChild(scrollWrapper);
    
    screen.appendChild(title);
    screen.appendChild(scrollContainer);
    this.container.appendChild(screen);
  }

  createHighScoresScreen() {
    const screen = document.createElement('div');
    screen.id = 'highscores-screen';
    screen.className = 'splash-screen';
    screen.style.cssText = `
      display: none;
      flex-direction: column;
      align-items: center;
      padding: 20px;
      overflow: hidden;
    `;
    
    // Fixed title
    const title = document.createElement('h1');
    title.style.cssText = 'color: #8B0000; font-size: 28px; margin-bottom: 10px; text-shadow: 2px 2px 4px #000;';
    title.textContent = '🏆 HIGH SCORES';
    
    // Scrolling container
    const scrollContainer = document.createElement('div');
    scrollContainer.className = 'splash-scroll-container';
    
    const scrollWrapper = document.createElement('div');
    scrollWrapper.className = 'splash-scroll-wrapper';
    
    // Content will be populated dynamically, but we need structure
    const content1 = document.createElement('div');
    content1.style.cssText = 'width: 100%; max-width: 700px;';
    content1.innerHTML = `
      <div id="splash-highscore-list"></div>
      <div style="margin-top: 20px; margin-bottom: 30px;">
        <p style="font-size: 14px; color: #ffaa00; text-align: center;">Press X to return to title...</p>
        <p style="font-size: 12px; color: #666; margin-top: 10px; text-align: center;">Press F10 to reset high scores</p>
      </div>
    `;
    
    // Duplicate for seamless loop
    const content2 = document.createElement('div');
    content2.style.cssText = 'width: 100%; max-width: 700px;';
    content2.innerHTML = `
      <div id="splash-highscore-list-dup"></div>
      <div style="margin-top: 20px; margin-bottom: 30px;">
        <p style="font-size: 14px; color: #ffaa00; text-align: center;">Press X to return to title...</p>
        <p style="font-size: 12px; color: #666; margin-top: 10px; text-align: center;">Press F10 to reset high scores</p>
      </div>
    `;
    
    scrollWrapper.appendChild(content1);
    scrollWrapper.appendChild(content2);
    scrollContainer.appendChild(scrollWrapper);
    
    screen.appendChild(title);
    screen.appendChild(scrollContainer);
    this.container.appendChild(screen);
  }

  showScreen(index) {
    const screens = this.container.querySelectorAll('.splash-screen');
    screens.forEach((screen, i) => {
      screen.style.display = i === index ? 'flex' : 'none';
      // Reset scroll position when switching screens
      if (i === index) {
        screen.scrollTop = 0;
      }
    });
    
    this.currentScreen = index;
    
    // Resume auto-scrolling when switching screens
    this.autoScrollPaused = false;
    this.atBottomPaused = false;
    if (this.autoScrollPauseTimeout) {
      clearTimeout(this.autoScrollPauseTimeout);
      this.autoScrollPauseTimeout = null;
    }
    
    // Update high scores when showing that screen
    if (this.screens[index] === 'highscores') {
      this.updateHighScoresList();
    }
  }

  updateHighScoresList() {
    const container = document.getElementById('splash-highscore-list');
    const containerDup = document.getElementById('splash-highscore-list-dup');
    const scores = this.highScoreSystem.getScores();
    
    if (scores.length === 0) {
      const emptyMessage = '<p style="text-align: center; color: #888; font-size: 18px; margin-top: 50px;">No high scores yet. Be the first!</p>';
      if (container) container.innerHTML = emptyMessage;
      if (containerDup) containerDup.innerHTML = emptyMessage;
      return;
    }
    
    let html = '';
    scores.forEach((entry, index) => {
      const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `#${index + 1}`;
      const borderColor = index === 0 ? '#ffd700' : index === 1 ? '#c0c0c0' : index === 2 ? '#cd7f32' : '#8B0000';
      
      html += `
        <div style="background: rgba(139, 0, 0, 0.3); border: 2px solid ${borderColor}; border-radius: 10px; 
                    padding: 15px; margin-bottom: 12px; display: flex; justify-content: space-between; align-items: center;">
          <div style="font-size: 24px;">${medal}</div>
          <div style="flex: 1; margin-left: 15px;">
            <div style="font-size: 18px; color: #ffff00; font-weight: bold;">${entry.initials || '???'} - ${entry.score.toLocaleString()} pts</div>
            <div style="font-size: 12px; color: #aaa; margin-top: 4px;">
              Time: ${entry.timeString} | Questions: ${entry.questionsCorrect}/${entry.questionsTotal} (${entry.correctPercentage}%) | Helpers: ${entry.helpersUsed}
            </div>
          </div>
        </div>
      `;
    });
    
    // Populate both containers for seamless scrolling
    if (container) container.innerHTML = html;
    if (containerDup) containerDup.innerHTML = html;
  }

  setupKeyboardControls() {
    this.keyHandler = (e) => {
      if (!this.isActive) return;
      
      // Get the currently visible screen
      const currentScreenElement = document.getElementById(`${this.screens[this.currentScreen]}-screen`);
      
      // Handle scrolling for non-title screens
      if (this.currentScreen !== 0) {
        if (e.code === 'ArrowUp') {
          e.preventDefault();
          this.pauseAutoScroll();
          currentScreenElement.scrollBy({ top: -100, behavior: 'smooth' });
          return;
        } else if (e.code === 'ArrowDown') {
          e.preventDefault();
          this.pauseAutoScroll();
          currentScreenElement.scrollBy({ top: 100, behavior: 'smooth' });
          return;
        } else if (e.code === 'PageUp') {
          e.preventDefault();
          this.pauseAutoScroll();
          currentScreenElement.scrollBy({ top: -400, behavior: 'smooth' });
          return;
        } else if (e.code === 'PageDown') {
          e.preventDefault();
          this.pauseAutoScroll();
          currentScreenElement.scrollBy({ top: 400, behavior: 'smooth' });
          return;
        } else if (e.code === 'Home') {
          e.preventDefault();
          this.pauseAutoScroll();
          currentScreenElement.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        } else if (e.code === 'End') {
          e.preventDefault();
          this.pauseAutoScroll();
          currentScreenElement.scrollTo({ top: currentScreenElement.scrollHeight, behavior: 'smooth' });
          return;
        }
      }
      
      if (e.code === 'Space') {
        e.preventDefault();
        window.sfxManager?.menuSelect();
        if (this.currentScreen === 0) {
          this.startGame();
        }
      } else if (e.code === 'KeyC') {
        e.preventDefault();
        window.sfxManager?.menuNavigate();
        this.showScreen(1); // Command reference is screen 1
      } else if (e.code === 'KeyX') {
        e.preventDefault();
        window.sfxManager?.menuNavigate();
        this.nextScreen();
      } else if (e.code === 'KeyH') {
        e.preventDefault();
        window.sfxManager?.menuNavigate();
        this.showScreen(10); // High scores is last screen
      } else if (e.key === 'F10') {
        e.preventDefault();
        this.resetHighScores();
      }
    };
    
    window.addEventListener('keydown', this.keyHandler);
  }

  setupScrollPauseDetection() {
    // Pause auto-scroll when user uses mouse wheel or touches screen
    this.wheelHandler = () => {
      if (this.isActive && this.currentScreen !== 0) {
        this.pauseAutoScroll();
      }
    };
    
    window.addEventListener('wheel', this.wheelHandler, { passive: true });
  }

  resetHighScores() {
    // Create custom confirmation dialog (keyboard only - Y/N)
    const confirmDialog = document.createElement('div');
    confirmDialog.style.cssText = `
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: rgba(139, 0, 0, 0.95);
      border: 4px solid #ff0000;
      border-radius: 15px;
      padding: 30px;
      z-index: 20000;
      text-align: center;
      min-width: 400px;
      pointer-events: none;
    `;
    
    confirmDialog.innerHTML = `
      <h2 style="color: #ffff00; margin-bottom: 20px; font-size: 24px;">⚠️ RESET HIGH SCORES?</h2>
      <p style="color: #fff; margin-bottom: 30px; font-size: 18px;">This cannot be undone!</p>
      <p style="color: #00ff00; font-size: 20px; margin-bottom: 10px;">Press Y to confirm</p>
      <p style="color: #ff6666; font-size: 20px;">Press N to cancel</p>
    `;
    
    document.body.appendChild(confirmDialog);
    
    // Keyboard handler for Y/N
    const keyHandler = (e) => {
      if (e.key === 'y' || e.key === 'Y') {
        this.highScoreSystem.clearScores();
        this.updateHighScoresList(); // Update display in real-time
        document.body.removeChild(confirmDialog);
        window.removeEventListener('keydown', keyHandler);
        
        // Show confirmation
        const successMsg = document.createElement('div');
        successMsg.style.cssText = confirmDialog.style.cssText;
        successMsg.innerHTML = `
          <h2 style="color: #00ff00; font-size: 24px;">✓ HIGH SCORES RESET</h2>
        `;
        document.body.appendChild(successMsg);
        setTimeout(() => document.body.removeChild(successMsg), 2000);
      } else if (e.key === 'n' || e.key === 'N' || e.key === 'Escape') {
        document.body.removeChild(confirmDialog);
        window.removeEventListener('keydown', keyHandler);
      }
    };
    
    window.addEventListener('keydown', keyHandler);
  }

  showTemporaryMessage(text) {
    const msg = document.createElement('div');
    msg.style.cssText = `
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: rgba(0, 255, 0, 0.9);
      color: white;
      padding: 20px 40px;
      border-radius: 10px;
      font-size: 20px;
      z-index: 20000;
      font-family: Orbitron, sans-serif;
    `;
    msg.textContent = text;
    document.body.appendChild(msg);
    
    setTimeout(() => {
      document.body.removeChild(msg);
    }, 2000);
  }

  nextScreen() {
    const wasOnHighScores = this.screens[this.currentScreen] === 'highscores';
    
    this.currentScreen = (this.currentScreen + 1) % this.screens.length;
    this.showScreen(this.currentScreen);
    
    // When leaving high scores screen and going back to title, switch to title music AND clean up game
    if (wasOnHighScores && this.currentScreen === 0) {
      // Clean up any remaining game state from previous play
      if (window.gameInstance && window.gameInstance.returnToTitle) {
        console.log('Leaving high scores: Calling returnToTitle to clean up game state');
        // Note: returnToTitle() will call setPhase('splash') which is what we want now
        window.gameInstance.returnToTitle();
      } else if (window.musicManager) {
        // Fallback if gameInstance not available
        window.musicManager.setPhase('splash');
      }
    }
  }

  startGame() {
    this.hide();
    if (this.onGameStart) {
      this.onGameStart();
    }
  }

  animateTitleScreen() {
    // Add CSS animation for pulsing
    const style = document.createElement('style');
    style.textContent = `
      @keyframes pulse {
        0%, 100% { opacity: 1; transform: scale(1); }
        50% { opacity: 0.7; transform: scale(1.05); }
      }
    `;
    document.head.appendChild(style);
  }

  pauseAutoScroll() {
    // Pause auto-scrolling for 5 seconds after user interaction
    this.autoScrollPaused = true;
    
    // Clear any existing timeout
    if (this.autoScrollPauseTimeout) {
      clearTimeout(this.autoScrollPauseTimeout);
    }
    
    // Resume after 5 seconds
    this.autoScrollPauseTimeout = setTimeout(() => {
      this.autoScrollPaused = false;
    }, 5000);
  }

  startAutoScroll() {
    // Use requestAnimationFrame for smooth scrolling
    const scroll = () => {
      if (!this.isActive) {
        // Stop auto-scrolling when splash screens are hidden
        this.autoScrollInterval = null;
        return;
      }

      // Don't auto-scroll the title screen (index 0) or when paused
      if (this.currentScreen !== 0 && !this.autoScrollPaused && !this.atBottomPaused) {
        const currentScreenElement = document.getElementById(`${this.screens[this.currentScreen]}-screen`);

        if (currentScreenElement) {
          // Check if we're at the bottom
          const atBottom = currentScreenElement.scrollTop + currentScreenElement.clientHeight >= currentScreenElement.scrollHeight - 1;
          
          if (atBottom && !this.atBottomPaused) {
            // If at bottom, pause and schedule reset
            this.atBottomPaused = true;
            setTimeout(() => {
              if (currentScreenElement && this.isActive && this.currentScreen !== 0) {
                currentScreenElement.scrollTop = 0;
                this.atBottomPaused = false;
              }
            }, 2000); // 2 second pause at bottom before resetting
          } else if (!atBottom) {
            // Slowly scroll down
            currentScreenElement.scrollTop += this.autoScrollSpeed;
          }
        }
      }

      // Continue the animation loop
      this.autoScrollInterval = requestAnimationFrame(scroll);
    };

    // Start the scroll loop
    this.autoScrollInterval = requestAnimationFrame(scroll);
  }

  stopAutoScroll() {
    if (this.autoScrollInterval) {
      cancelAnimationFrame(this.autoScrollInterval);
      this.autoScrollInterval = null;
    }
  }

  hide() {
    this.isActive = false;
    this.container.style.display = 'none';
    this.stopAutoScroll();
  }

  show() {
    this.isActive = true;
    this.container.style.display = 'flex';
    this.showScreen(0);
    this.startAutoScroll();
  }
}

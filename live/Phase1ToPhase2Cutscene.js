import * as THREE from 'three';
import { CONFIG } from './config.js';

export class Phase1ToPhase2Cutscene {
  constructor(scene, camera, helpers, psychicCreatures, underground) {
    this.scene = scene;
    this.camera = camera;
    this.helpers = helpers;
    this.psychicCreatures = psychicCreatures;
    this.underground = underground;
    this.isPlaying = false;
    this.onComplete = null;
    
    // Cutscene elements
    this.shaftMeshes = [];
    this.characterMeshes = [];
    this.transformationEffects = [];
    this.enemyForces = [];
    
    // Timing
    this.startTime = 0;
    this.currentPhase = 0;
    this.phases = [
      { name: 'emergence', duration: 3000 },      // 0-3s: Characters emerge from shafts
      { name: 'gathering', duration: 2000 },      // 3-5s: Group together on surface
      { name: 'transformation', duration: 4000 }, // 5-9s: Transform into war machines
      { name: 'confrontation', duration: 3000 },  // 9-12s: Face enemy forces
      { name: 'battleStart', duration: 2000 }     // 12-14s: Begin engagement
    ];
  }

  play(onComplete) {
    this.isPlaying = true;
    this.onComplete = onComplete;
    this.startTime = Date.now();
    this.currentPhase = 0;
    
    // Hide Phase 1 UI
    const gameUI = document.getElementById('game-ui');
    if (gameUI) gameUI.style.display = 'none';
    
    // Show cutscene overlay
    this.showCutsceneOverlay();
    
    // Create shaft exit points
    this.createShaftExits();
    
    // Position camera for cinematic view
    this.setupCutsceneCamera();
    
    // Start animation loop
    this.animate();
  }

  showCutsceneOverlay() {
    const overlay = document.createElement('div');
    overlay.id = 'cutscene-overlay';
    overlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.3);
      z-index: 5000;
      pointer-events: none;
    `;
    
    // Cutscene text
    const textBox = document.createElement('div');
    textBox.id = 'cutscene-text';
    textBox.style.cssText = `
      position: absolute;
      bottom: 120px;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(0, 0, 0, 0.9);
      padding: 20px 40px;
      border: 3px solid #00ff00;
      border-radius: 10px;
      color: #00ff00;
      font-family: 'Orbitron', sans-serif;
      font-size: 24px;
      text-align: center;
      box-shadow: 0 0 30px rgba(0, 255, 0, 0.7);
      max-width: 80%;
    `;
    textBox.textContent = 'Emerging from the depths...';
    
    overlay.appendChild(textBox);
    document.body.appendChild(overlay);
    
    this.textBox = textBox;
  }

  createShaftExits() {
    // Create visible shaft openings where helpers emerged
    const shaftPositions = this.helpers.map(helper => {
      return {
        x: helper.mesh.position.x,
        z: helper.mesh.position.z
      };
    });
    
    // Remove duplicates (helpers in same shaft)
    const uniqueShafts = [];
    shaftPositions.forEach(pos => {
      const exists = uniqueShafts.find(u => 
        Math.abs(u.x - pos.x) < 5 && Math.abs(u.z - pos.z) < 5
      );
      if (!exists) {
        uniqueShafts.push(pos);
      }
    });
    
    // Create shaft visual
    uniqueShafts.forEach(pos => {
      // Dark shaft opening
      const shaftGeometry = new THREE.CylinderGeometry(2, 2, 10, 16, 1, true);
      const shaftMaterial = new THREE.MeshBasicMaterial({
        color: 0x1a1a1a,
        side: THREE.DoubleSide
      });
      const shaft = new THREE.Mesh(shaftGeometry, shaftMaterial);
      shaft.position.set(pos.x, -5, pos.z);
      this.scene.add(shaft);
      this.shaftMeshes.push(shaft);
      
      // Glowing rim
      const rimGeometry = new THREE.TorusGeometry(2, 0.2, 8, 32);
      const rimMaterial = new THREE.MeshBasicMaterial({
        color: 0xffaa00,
        emissive: 0xffaa00,
        emissiveIntensity: 1
      });
      const rim = new THREE.Mesh(rimGeometry, rimMaterial);
      rim.position.set(pos.x, 0, pos.z);
      rim.rotation.x = Math.PI / 2;
      this.scene.add(rim);
      this.shaftMeshes.push(rim);
      
      // Light emanating from shaft
      const light = new THREE.PointLight(0xffaa00, 5, 20);
      light.position.set(pos.x, 0, pos.z);
      this.scene.add(light);
      this.shaftMeshes.push(light);
    });
  }

  setupCutsceneCamera() {
    // Cinematic camera angle
    // Start: Looking at surface from distance
    // Animate to orbital view over cutscene
    this.initialCameraPos = this.camera.position.clone();
    this.initialCameraTarget = new THREE.Vector3(0, 0, 0);
    
    // Set to cinematic angle
    this.camera.position.set(30, 20, 30);
    this.camera.lookAt(0, 0, 0);
  }

  updatePhaseText(phase) {
    if (!this.textBox) return;
    
    const texts = {
      'emergence': 'Emerging from 70km underground...',
      'gathering': 'The rescue team assembles...',
      'transformation': '⚡ TRANSFORMATION INITIATED ⚡',
      'confrontation': '🌍 Surface forces detected! Prepare for battle!',
      'battleStart': '🚀 PHASE 2: PLANETARY LIBERATION BEGINS!'
    };
    
    this.textBox.textContent = texts[phase] || '';
    
    // Pulse effect for important messages
    if (phase === 'transformation' || phase === 'battleStart') {
      this.textBox.style.animation = 'pulse 1s infinite';
    }
  }

  animate() {
    if (!this.isPlaying) return;
    
    const elapsed = Date.now() - this.startTime;
    const frameTime = elapsed / 1000; // seconds
    
    // Determine current phase
    let totalTime = 0;
    let newPhase = this.currentPhase;
    for (let i = 0; i < this.phases.length; i++) {
      totalTime += this.phases[i].duration;
      if (elapsed < totalTime) {
        newPhase = i;
        break;
      }
    }
    
    // Phase change
    if (newPhase !== this.currentPhase) {
      this.currentPhase = newPhase;
      this.onPhaseChange(this.phases[newPhase].name);
    }
    
    // Update based on current phase
    switch (this.phases[this.currentPhase].name) {
      case 'emergence':
        this.updateEmergence(frameTime);
        break;
      case 'gathering':
        this.updateGathering(frameTime);
        break;
      case 'transformation':
        this.updateTransformation(frameTime);
        break;
      case 'confrontation':
        this.updateConfrontation(frameTime);
        break;
      case 'battleStart':
        this.updateBattleStart(frameTime);
        break;
    }
    
    // Check if cutscene complete
    if (elapsed > totalTime) {
      this.complete();
      return;
    }
    
    // Continue animation
    requestAnimationFrame(() => this.animate());
  }

  onPhaseChange(phaseName) {
    console.log('Cutscene Phase:', phaseName);
    this.updatePhaseText(phaseName);
    
    if (phaseName === 'transformation') {
      this.createTransformationEffects();
    } else if (phaseName === 'confrontation') {
      this.spawnEnemyForces();
    }
  }

  updateEmergence(time) {
    // Helpers and creatures rise from shafts
    // Animate their Y position from underground to surface
    this.helpers.forEach((helper, i) => {
      if (helper.mesh && !helper.isDead) {
        const targetY = 2; // Surface level
        const startY = -10; // Underground
        const progress = Math.min((time - i * 0.2) / 2, 1); // Stagger emergence
        
        if (progress > 0) {
          helper.mesh.position.y = startY + (targetY - startY) * this.easeOut(progress);
        }
      }
    });
    
    // Psychic creatures also emerge
    this.psychicCreatures.forEach((creature, i) => {
      if (creature.mesh) {
        const targetY = 2;
        const startY = -10;
        const progress = Math.min((time - 1 - i * 0.15) / 2, 1);
        
        if (progress > 0) {
          creature.mesh.position.y = startY + (targetY - startY) * this.easeOutCubic(progress);
        }
      }
    });
    
    // Camera slowly rises
    this.camera.position.y = 20 + time * 2;
  }

  updateGathering(time) {
    // Characters move to center and form groups
    const centerPoint = new THREE.Vector3(0, 2, 0);
    
    this.helpers.forEach((helper, i) => {
      if (helper.mesh && !helper.isDead) {
        // Move toward center in formation
        const angle = (i / this.helpers.length) * Math.PI * 2;
        const radius = 10;
        const targetPos = new THREE.Vector3(
          Math.cos(angle) * radius,
          2,
          Math.sin(angle) * radius
        );
        
        helper.mesh.position.lerp(targetPos, 0.05);
        
        // Face center
        helper.mesh.lookAt(centerPoint);
      }
    });
    
    // Creatures form outer ring
    this.psychicCreatures.forEach((creature, i) => {
      if (creature.mesh) {
        const angle = (i / this.psychicCreatures.length) * Math.PI * 2;
        const radius = 15;
        const targetPos = new THREE.Vector3(
          Math.cos(angle) * radius,
          2,
          Math.sin(angle) * radius
        );
        
        creature.mesh.position.lerp(targetPos, 0.05);
      }
    });
    
    // Camera orbits around
    const orbitAngle = time * 0.5;
    this.camera.position.x = Math.cos(orbitAngle) * 40;
    this.camera.position.z = Math.sin(orbitAngle) * 40;
    this.camera.lookAt(centerPoint);
  }

  createTransformationEffects() {
    // Flash of light
    const flash = new THREE.PointLight(0xffffff, 20, 100);
    flash.position.set(0, 10, 0);
    this.scene.add(flash);
    
    setTimeout(() => {
      this.scene.remove(flash);
    }, 200);
    
    // Energy rings around each character
    [...this.helpers, ...this.psychicCreatures].forEach(unit => {
      if (!unit.mesh || unit.isDead) return;
      
      for (let i = 0; i < 5; i++) {
        setTimeout(() => {
          const ringGeometry = new THREE.TorusGeometry(2 + i, 0.2, 8, 32);
          const ringMaterial = new THREE.MeshBasicMaterial({
            color: 0x00ffff,
            transparent: true,
            opacity: 0.8
          });
          const ring = new THREE.Mesh(ringGeometry, ringMaterial);
          ring.position.copy(unit.mesh.position);
          ring.rotation.x = Math.PI / 2;
          this.scene.add(ring);
          
          // Animate ring expanding and fading
          const startTime = Date.now();
          const animate = () => {
            const elapsed = (Date.now() - startTime) / 1000;
            ring.scale.setScalar(1 + elapsed * 2);
            ring.material.opacity = 0.8 * (1 - elapsed / 0.5);
            
            if (elapsed < 0.5) {
              requestAnimationFrame(animate);
            } else {
              this.scene.remove(ring);
            }
          };
          animate();
        }, i * 200);
      }
    });
  }

  updateTransformation(time) {
    // Helpers transform into mechas/tanks (visual change)
    // Scale up and show mechanical parts appearing
    this.helpers.forEach(helper => {
      if (helper.mesh && !helper.isDead) {
        const scaleProgress = Math.min(time / 2, 1);
        const targetScale = 1.5; // Mechas/tanks are bigger
        helper.mesh.scale.setScalar(1 + (targetScale - 1) * this.easeOutCubic(scaleProgress));
        
        // Rotate for dramatic effect
        helper.mesh.rotation.y += 0.05;
      }
    });
    
    // Creatures get armor (visual enhancement)
    this.psychicCreatures.forEach(creature => {
      if (creature.mesh) {
        // Pulsing glow
        const pulse = Math.sin(time * 5) * 0.5 + 0.5;
        if (creature.light) {
          creature.light.intensity = 3 + pulse * 2;
        }
      }
    });
    
    // Camera zooms in dramatically
    const targetPos = new THREE.Vector3(15, 25, 15);
    this.camera.position.lerp(targetPos, 0.02);
    this.camera.lookAt(0, 2, 0);
  }

  spawnEnemyForces() {
    // Enemy tanks and soldiers appear on horizon
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const radius = 40;
      
      // Enemy tank
      const tankGeometry = new THREE.BoxGeometry(2, 1, 3);
      const tankMaterial = new THREE.MeshStandardMaterial({
        color: 0x333333,
        emissive: 0xff0000,
        emissiveIntensity: 0.3
      });
      const tank = new THREE.Mesh(tankGeometry, tankMaterial);
      tank.position.set(
        Math.cos(angle) * radius,
        1,
        Math.sin(angle) * radius
      );
      tank.lookAt(0, 1, 0);
      this.scene.add(tank);
      this.enemyForces.push(tank);
      
      // Red warning light
      const light = new THREE.PointLight(0xff0000, 3, 10);
      light.position.copy(tank.position);
      light.position.y += 2;
      this.scene.add(light);
      this.enemyForces.push(light);
    }
  }

  updateConfrontation(time) {
    // Enemies advance slowly
    this.enemyForces.forEach((enemy, i) => {
      if (enemy.isMesh) {
        const direction = new THREE.Vector3(0, 0, 0).sub(enemy.position).normalize();
        enemy.position.add(direction.multiplyScalar(0.1));
      }
    });
    
    // Camera pulls back to show both sides
    const targetPos = new THREE.Vector3(0, 40, 60);
    this.camera.position.lerp(targetPos, 0.03);
    this.camera.lookAt(0, 0, 0);
    
    // Dramatic music cue (would go here if audio)
  }

  updateBattleStart(time) {
    // Final zoom to orbital view
    const targetPos = new THREE.Vector3(0, 60, 80);
    this.camera.position.lerp(targetPos, 0.05);
    this.camera.lookAt(0, -50, 0); // Look toward planet
    
    // Fade text to Phase 2 message
    if (this.textBox) {
      this.textBox.style.color = '#00ff00';
      this.textBox.style.borderColor = '#00ff00';
      this.textBox.style.fontSize = '32px';
    }
  }

  easeOut(t) {
    return t * t * (3 - 2 * t); // Smooth ease out
  }

  easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  complete() {
    this.isPlaying = false;
    
    // Clean up cutscene elements
    this.shaftMeshes.forEach(mesh => this.scene.remove(mesh));
    this.enemyForces.forEach(mesh => this.scene.remove(mesh));
    
    // Remove overlay
    const overlay = document.getElementById('cutscene-overlay');
    if (overlay) overlay.remove();
    
    // Wait for Turn of the Screw to finish playing before starting Phase 2
    const waitForMusic = () => {
      const audio = window.musicManager?.audio;
      if (audio && !audio.paused && !audio.ended) {
        // Music still playing - wait
        requestAnimationFrame(waitForMusic);
      } else {
        // Music finished or not playing - re-enable M key and start Phase 2
        if (window.musicManager) window.musicManager.disableSkip = false;
        if (this.onComplete) this.onComplete();
      }
    };
    
    waitForMusic();
  }

  skip() {
    // Allow player to skip cutscene with ESC
    this.complete();
  }
}

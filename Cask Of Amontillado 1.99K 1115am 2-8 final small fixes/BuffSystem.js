import * as THREE from 'three';
import { CONFIG } from './config.js';

export class BuffSystem {
  constructor(scene) {
    this.scene = scene;
    this.activeBuffs = new Map(); // Map of helper -> array of active buffs
    this.buffVisuals = new Map(); // Visual effects for buffs
  }

  // Apply random buff to a helper based on streak
  applyRandomBuff(helper, streak, gameManager) {
    if (!helper || helper.isDead) return;

    // Calculate buff chance based on streak
    const buffChance = Math.min(
      CONFIG.BUFF_CHANCE_BASE + (streak * CONFIG.BUFF_CHANCE_PER_STREAK),
      0.8 // Max 80% chance
    );

    if (Math.random() > buffChance) {
      return; // No buff this time
    }

    // Pick random buff type
    const buffTypes = Object.values(CONFIG.BUFF_TYPES);
    const buffType = buffTypes[Math.floor(Math.random() * buffTypes.length)];

    // Calculate duration based on streak
    const duration = CONFIG.BUFF_DURATION_BASE + (streak * CONFIG.BUFF_DURATION_PER_STREAK);

    // Create buff object
    const buff = {
      type: buffType,
      streak: streak,
      startTime: Date.now(),
      duration: duration * 1000, // Convert to milliseconds
      helper: helper
    };

    // Apply buff effects based on type
    switch (buffType) {
      case CONFIG.BUFF_TYPES.ARMOR:
        this.applyArmorBuff(helper, buff, gameManager);
        break;
      case CONFIG.BUFF_TYPES.SHIELD:
        this.applyShieldBuff(helper, buff, gameManager);
        break;
      case CONFIG.BUFF_TYPES.WIDE_SHOT:
        this.applyWideShotBuff(helper, buff, gameManager);
        break;
      case CONFIG.BUFF_TYPES.HOMING_MISSILE:
        this.applyHomingMissileBuff(helper, buff, gameManager);
        break;
    }

    // Store buff
    if (!this.activeBuffs.has(helper)) {
      this.activeBuffs.set(helper, []);
    }
    this.activeBuffs.get(helper).push(buff);

    // Auto-remove after duration
    setTimeout(() => {
      this.removeBuff(helper, buff, gameManager);
    }, buff.duration);
  }

  applyArmorBuff(helper, buff, gameManager) {
    const damageReduction = Math.min(
      CONFIG.ARMOR_REDUCTION_BASE + (buff.streak * CONFIG.ARMOR_REDUCTION_PER_STREAK),
      0.9 // Max 90% reduction
    );

    helper.armorReduction = damageReduction;

    // Visual: Golden shield glow
    this.createBuffVisual(helper, 0xffd700, 'armor');

    const percent = Math.floor(damageReduction * 100);
    gameManager.showNotification(
      `🛡️ ${helper.name} gained ARMOR! (${percent}% damage reduction for ${Math.floor(buff.duration/1000)}s)`,
      'success'
    );
  }

  applyShieldBuff(helper, buff, gameManager) {
    const shieldDuration = CONFIG.SHIELD_DURATION_BASE + (buff.streak * CONFIG.SHIELD_DURATION_PER_STREAK);
    
    helper.invulnerable = true;
    buff.duration = shieldDuration * 1000; // Override duration for shield

    // Visual: Cyan energy shield
    this.createBuffVisual(helper, 0x00ffff, 'shield');

    gameManager.showNotification(
      `🔰 ${helper.name} gained SHIELD! (Invulnerable for ${shieldDuration}s)`,
      'success'
    );
  }

  applyWideShotBuff(helper, buff, gameManager) {
    const targets = CONFIG.WIDE_SHOT_TARGETS_BASE + Math.floor(buff.streak / 2);
    
    helper.wideShotTargets = targets;

    // Visual: Multi-colored burst effect
    this.createBuffVisual(helper, 0xff6600, 'wide_shot');

    gameManager.showNotification(
      `🎯 ${helper.name} gained WIDE SHOT! (Hits ${targets} targets for ${Math.floor(buff.duration/1000)}s)`,
      'success'
    );

    // Start auto-shooting while buff is active
    this.startAutoShooting(helper, buff, gameManager);
  }

  applyHomingMissileBuff(helper, buff, gameManager) {
    const hitChance = Math.min(
      CONFIG.HOMING_CHANCE_BASE + (buff.streak * CONFIG.HOMING_CHANCE_PER_STREAK),
      0.97 // Max 97% hit chance
    );

    helper.homingMissileChance = hitChance;

    // Visual: Purple tracking reticle
    this.createBuffVisual(helper, 0xff00ff, 'homing');

    const percent = Math.floor(hitChance * 100);
    gameManager.showNotification(
      `🚀 ${helper.name} gained HOMING MISSILES! (${percent}% accuracy for ${Math.floor(buff.duration/1000)}s)`,
      'success'
    );

    // Start auto-shooting while buff is active
    this.startAutoShooting(helper, buff, gameManager);
  }

  startAutoShooting(helper, buff, gameManager) {
    // Helper shoots at enemies periodically while buff is active
    const shootInterval = setInterval(() => {
      if (helper.isDead || !this.activeBuffs.has(helper)) {
        clearInterval(shootInterval);
        return;
      }

      // Check if buff still active
      const helperBuffs = this.activeBuffs.get(helper) || [];
      if (!helperBuffs.includes(buff)) {
        clearInterval(shootInterval);
        return;
      }

      // Find targets to shoot
      this.helperShootEnemies(helper, gameManager);

    }, 1500); // Shoot every 1.5 seconds
  }

  helperShootEnemies(helper, gameManager) {
    if (!helper || helper.isDead || !helper.mesh) return;

    const surfaceWar = gameManager.surfaceWar;
    if (!surfaceWar) return;

    // Collect all potential targets
    const targets = [];

    // Ground soldiers
    surfaceWar.enemies.forEach(enemy => {
      if (enemy.mesh) {
        targets.push({ type: 'soldier', obj: enemy, pos: enemy.mesh.position });
      }
    });

    // Tanks (can shoot back at tanks!)
    surfaceWar.tanks.forEach(tank => {
      if (tank.mesh) {
        targets.push({ type: 'tank', obj: tank, pos: tank.mesh.position });
      }
    });

    // Terminators (underground)
    surfaceWar.terminators.forEach(term => {
      if (!term.isDead && term.mesh) {
        targets.push({ type: 'terminator', obj: term, pos: term.mesh.position });
      }
    });

    if (targets.length === 0) return;

    // Sort by distance
    targets.sort((a, b) => {
      const distA = helper.mesh.position.distanceTo(a.pos);
      const distB = helper.mesh.position.distanceTo(b.pos);
      return distA - distB;
    });

    // Determine how many targets to shoot
    let numTargets = 1;
    if (helper.wideShotTargets) {
      numTargets = Math.min(helper.wideShotTargets, targets.length);
    }

    // Shoot targets
    for (let i = 0; i < numTargets; i++) {
      const target = targets[i];
      this.shootTarget(helper, target, gameManager);
    }
  }

  shootTarget(helper, target, gameManager) {
    const surfaceWar = gameManager.surfaceWar;

    // Create projectile
    const startPos = helper.mesh.position.clone();
    startPos.y += 1; // Fire from above helper

    // Determine hit chance
    let hitChance = 0.5; // Base 50% accuracy
    if (helper.homingMissileChance) {
      hitChance = helper.homingMissileChance;
    }

    // Visual projectile color based on buff type
    let projectileColor = 0xffff00;
    if (helper.homingMissileChance) {
      projectileColor = 0xff00ff; // Purple for homing
    } else if (helper.wideShotTargets) {
      projectileColor = 0xff6600; // Orange for wide shot
    }

    // Fire projectile
    surfaceWar.createTracerBullet(startPos, target.pos.clone());

    // Check for hit after projectile travel time
    setTimeout(() => {
      if (Math.random() < hitChance) {
        // HIT!
        this.handleTargetHit(target, gameManager);
      }
    }, 200); // Match tracer bullet duration
  }

  handleTargetHit(target, gameManager) {
    const surfaceWar = gameManager.surfaceWar;

    switch (target.type) {
      case 'soldier':
        // Kill soldier
        if (target.obj.mesh) {
          surfaceWar.createExplosion(target.obj.mesh.position);
          surfaceWar.scene.remove(target.obj.mesh);
          
          const index = surfaceWar.enemies.indexOf(target.obj);
          if (index > -1) {
            surfaceWar.enemies.splice(index, 1);
          }

          gameManager.addScore(CONFIG.SURFACE_KILL_POINTS);
          gameManager.showNotification(`💥 Ground soldier destroyed! +${CONFIG.SURFACE_KILL_POINTS}`, 'success');
        }
        break;

      case 'tank':
        // Damage/destroy tank
        if (!target.obj.damaged) {
          target.obj.damaged = true;
          // First hit - damage tank
          gameManager.showNotification(`🎯 Tank damaged!`, 'warning');
        } else {
          // Second hit - destroy tank
          surfaceWar.createExplosion(target.obj.mesh.position);
          surfaceWar.scene.remove(target.obj.mesh);
          
          const index = surfaceWar.tanks.indexOf(target.obj);
          if (index > -1) {
            surfaceWar.tanks.splice(index, 1);
          }

          // Calculate Mark-scaled points
          const basePoints = CONFIG.TANK_KILL_POINTS;
          const markLevel = target.obj.mark || 1;
          const markBonus = (markLevel - 1) * 0.02;
          const totalPoints = Math.floor(basePoints * (1 + markBonus));
          
          gameManager.addScore(totalPoints);
          
          const markRoman = surfaceWar.toRoman ? surfaceWar.toRoman(markLevel) : 'I';
          gameManager.showNotification(`💥 TANK Mark ${markRoman} DESTROYED! +${totalPoints} pts`, 'success');
        }
        break;

      case 'terminator':
        // Kill terminator
        if (!target.obj.isDead) {
          surfaceWar.killTerminator(target.obj, gameManager);
        }
        break;
    }
  }

  removeBuff(helper, buff, gameManager) {
    if (!this.activeBuffs.has(helper)) return;

    const helperBuffs = this.activeBuffs.get(helper);
    const index = helperBuffs.indexOf(buff);
    if (index > -1) {
      helperBuffs.splice(index, 1);
    }

    // Clean up buff effects
    switch (buff.type) {
      case CONFIG.BUFF_TYPES.ARMOR:
        delete helper.armorReduction;
        break;
      case CONFIG.BUFF_TYPES.SHIELD:
        delete helper.invulnerable;
        break;
      case CONFIG.BUFF_TYPES.WIDE_SHOT:
        delete helper.wideShotTargets;
        break;
      case CONFIG.BUFF_TYPES.HOMING_MISSILE:
        delete helper.homingMissileChance;
        break;
    }

    // Remove visual
    this.removeBuffVisual(helper, buff.type);

    if (!helper.isDead) {
      gameManager.showNotification(`⏱️ ${helper.name}'s ${buff.type} buff expired`, 'info');
    }
  }

  createBuffVisual(helper, color, buffType) {
    if (!helper.mesh) return;

    // Create glowing ring around helper
    const ringGeometry = new THREE.TorusGeometry(1.5, 0.1, 8, 16);
    const ringMaterial = new THREE.MeshBasicMaterial({
      color: color,
      transparent: true,
      opacity: 0.6
    });
    const ring = new THREE.Mesh(ringGeometry, ringMaterial);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0;

    helper.mesh.add(ring);

    // Add pulsing light
    const light = new THREE.PointLight(color, 3, 8);
    light.position.y = 1;
    helper.mesh.add(light);

    // Store visual reference
    const visualKey = `${helper.name}_${buffType}`;
    this.buffVisuals.set(visualKey, { ring, light, startTime: Date.now() });

    // Animate ring rotation and pulse
    const animate = () => {
      if (!this.buffVisuals.has(visualKey)) return;

      ring.rotation.z += 0.05;
      const pulse = Math.sin(Date.now() * 0.005) * 0.5 + 0.5;
      ring.material.opacity = 0.4 + pulse * 0.4;
      light.intensity = 2 + pulse * 2;

      requestAnimationFrame(animate);
    };
    animate();
  }

  removeBuffVisual(helper, buffType) {
    const visualKey = `${helper.name}_${buffType}`;
    
    if (this.buffVisuals.has(visualKey)) {
      const visual = this.buffVisuals.get(visualKey);
      
      if (visual.ring && helper.mesh) {
        helper.mesh.remove(visual.ring);
      }
      if (visual.light && helper.mesh) {
        helper.mesh.remove(visual.light);
      }

      this.buffVisuals.delete(visualKey);
    }
  }

  // Check if helper has active buff
  hasBuff(helper, buffType) {
    if (!this.activeBuffs.has(helper)) return false;
    
    const helperBuffs = this.activeBuffs.get(helper);
    return helperBuffs.some(buff => buff.type === buffType);
  }

  // Get damage reduction for helper
  getDamageReduction(helper) {
    if (helper.invulnerable) return 1.0; // 100% reduction (invulnerable)
    if (helper.armorReduction) return helper.armorReduction;
    return 0; // No reduction
  }

  update(deltaTime, helpers, gameManager) {
    // Clean up buffs for dead helpers
    helpers.forEach(helper => {
      if (helper.isDead && this.activeBuffs.has(helper)) {
        const buffs = this.activeBuffs.get(helper);
        buffs.forEach(buff => this.removeBuff(helper, buff, gameManager));
        this.activeBuffs.delete(helper);
      }
    });
  }
}

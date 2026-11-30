# PHASE2SYSTEM CRITICAL UPDATES FOR V3.82

## 1. Update startPhase2() to record starting forces
Add after line that sets fortunatoSoldiers and montressorSoldiers:

```javascript
// Record starting forces for Montressor creature trigger (25% threshold)
const totalMontressorStart = this.montressorSoldiers + 
  (this.montressorStartStrength || 500) / 100;
this.montressorStartForces = totalMontressorStart;

console.log(`Montressor will unlock creatures at 25% (${(totalMontressorStart * 0.25).toFixed(1)} forces)`);
```

## 2. Add to update() function - Cooldown timer
Add after updateWineProduction(deltaTime):

```javascript
// Update psionic cooldown timer
if (this.psionicCooldownRemaining > 0) {
  this.psionicCooldownRemaining -= deltaTime;
}

// Check Montressor creature trigger (at 25% forces)
this.checkMontressorCreatureTrigger();

// Spawn creatures (Fortunato always, Montressor after trigger)
this.updateCreatureSpawning(deltaTime);
```

## 3. Add checkMontressorCreatureTrigger() function
Insert before achieveVictory():

```javascript
checkMontressorCreatureTrigger() {
  if (this.montressorCreaturesEnabled) return; // Already triggered
  
  const currentForces = this.getTotalMontressorForces();
  const forcePercent = currentForces / Math.max(1, this.montressorStartForces);
  
  if (forcePercent <= 0.25) {
    this.montressorCreaturesEnabled = true;
    
    // Montressor creatures spawn 1.5x faster than Fortunato's base rate
    this.montressorCreatureRate = this.fortunatoCreatureRate * 1.5;
    
    // Fortunato's creature recruitment slows significantly
    this.fortunatoCreatureRate *= 0.3; // 70% reduction
    
    this.gameManager.showNotification(
      '⚠️ MONTRESSOR ADAPTS! Enemy forces now spawning battle creatures!',
      'danger'
    );
    
    window.sfxManager?.hazardAlert();
    
    console.log(`🔴 Montressor creatures enabled! Forces at ${(forcePercent * 100).toFixed(1)}%`);
  }
}
```

## 4. Add updateCreatureSpawning() function
Insert after checkMontressorCreatureTrigger():

```javascript
updateCreatureSpawning(deltaTime) {
  const now = Date.now();
  const timeSinceLastSpawn = (now - this.lastCreatureSpawn) / 1000;
  
  // Base spawn interval: 30 seconds
  const baseInterval = 30;
  
  // Fortunato creature spawning (modded by correct answers)
  const mathMod = Math.max(0, this.gameManager.correctAnswerStreak) / 10;
  const fortunatoInterval = baseInterval / (this.fortunatoCreatureRate * (1 + mathMod));
  
  if (timeSinceLastSpawn >= fortunatoInterval && this.battleCreatures.length < 20) {
    this.spawnFortunatoCreature();
    this.lastCreatureSpawn = now;
  }
  
  // Montressor creature spawning (after enabled)
  if (this.montressorCreaturesEnabled) {
    const montressorInterval = baseInterval / this.montressorCreatureRate;
    
    if (timeSinceLastSpawn >= montressorInterval) {
      this.spawnMontressorCreature();
    }
  }
}
```

## 5. Update triggerPsionicWave() to use cooldown timer
Replace the cooldown check:

```javascript
triggerPsionicWave() {
  // Check cooldown timer
  if (this.psionicCooldownRemaining > 0) {
    this.gameManager.showNotification(
      `🧠 Psionic Wave cooldown: ${this.psionicCooldownRemaining.toFixed(1)}s`,
      'warning'
    );
    return;
  }
  
  // Reset cooldown
  this.psionicCooldownRemaining = this.psionicBaseCooldown;
  
  // Rest of function...
}
```

## 6. Add onMathAnswer() function for battle triggering
Insert after triggerPsionicWave():

```javascript
onMathAnswer(isCorrect) {
  // Affect psionic cooldown
  if (isCorrect) {
    // Reduce cooldown by 5 seconds per correct
    this.psionicCooldownRemaining = Math.max(0, this.psionicCooldownRemaining - 5);
    
    // Streak bonus: additional 2 seconds per streak level
    const streakBonus = this.gameManager.correctAnswerStreak * 2;
    this.psionicCooldownRemaining = Math.max(0, this.psionicCooldownRemaining - streakBonus);
    
    if (streakBonus > 0) {
      this.gameManager.showNotification(
        `⚡ Streak bonus! -${streakBonus}s psionic cooldown`,
        'psionic'
      );
    }
  } else {
    // Increase cooldown by 10 seconds
    this.psionicCooldownRemaining += 10;
    
    // Penalty increases with wrong streak  
    if (this.gameManager.wrongAnswerStreak) {
      const penalty = this.gameManager.wrongAnswerStreak * 5;
      this.psionicCooldownRemaining += penalty;
    }
  }
  
  // Trigger battles based on math answers
  const baseChance = 0.25; // 25%
  const streak = isCorrect ? 
    this.gameManager.correctAnswerStreak : 
    this.gameManager.wrongAnswerStreak;
  const streakMultiplier = 1 + (streak * 0.3); // +30% per streak level
  const battleChance = Math.min(0.95, baseChance * streakMultiplier);
  
  if (Math.random() < battleChance) {
    // Trigger battle within 1-3 seconds
    const delay = 1000 + Math.random() * 2000;
    setTimeout(() => {
      if (this.isActive) {
        this.triggerRandomBattle();
      }
    }, delay);
    
    this.gameManager.showNotification(
      `⚔️ Your answer provokes a battle! (${(battleChance * 100).toFixed(0)}% chance)`,
      'info'
    );
  }
}

triggerRandomBattle() {
  // Find an enemy or contested continent
  const targets = this.continents.filter(c => 
    c.controlledBy === 'enemy' || c.controlledBy === 'contested'
  );
  
  if (targets.length === 0) return;
  
  const target = targets[Math.floor(Math.random() * targets.length)];
  
  // Force units to attack this continent
  const availableForces = [
    ...this.playerMechas.filter(m => m.health > 0 && !m.continent),
    ...this.playerTanks.filter(t => t.health > 0 && !t.continent)
  ].slice(0, 3); // Send up to 3 units
  
  availableForces.forEach(unit => {
    unit.continent = target;
    unit.isMovingToTarget = true;
    
    if (target.controlledBy !== 'contested') {
      target.controlledBy = 'contested';
      target.controlProgress = 0;
    }
  });
  
  if (availableForces.length > 0) {
    this.gameManager.showNotification(
      `⚔️ Battle at ${target.originalName}! ${availableForces.length} units deployed`,
      'info'
    );
  }
}
```

## 7. Update processCombat() to reduce soldier counts
Add after damage to player forces:

```javascript
// Damage to Fortunato soldiers
if (enemyPower > 0 && this.fortunatoSoldiers > 0) {
  const soldierLosses = enemyPower * damageRate * 0.005; // 0.5% per tick
  this.fortunatoSoldiers = Math.max(0, this.fortunatoSoldiers - soldierLosses);
}

// Damage to Montressor soldiers  
if (playerPower > 0 && this.montressorSoldiers > 0) {
  const enemySoldierLosses = playerPower * damageRate * 0.005;
  this.montressorSoldiers = Math.max(0, this.montressorSoldiers - enemySoldierLosses);
}
```

## 8. Update updatePhase2UI() to show cooldown timer
Replace soldiers-count display:

```javascript
const soldiersDisplay = document.getElementById('soldiers-count');
if (soldiersDisplay) {
  // ... existing code ...
  
  // Add cooldown timer
  const cooldownText = this.psionicCooldownRemaining > 0 ?
    `⏱️ ${this.psionicCooldownRemaining.toFixed(1)}s` :
    `🧠 READY!`;
    
  soldiersDisplay.innerHTML += `<br><span style="font-size: 11px;">${cooldownText}</span>`;
}
```

## 9. Add M key handler in setupMouseControls()
Add to the onKeyDown function:

```javascript
// M - Shuffle music
if (e.key === 'm' || e.key === 'M') {
  e.preventDefault();
  if (window.musicManager) {
    window.musicManager.skipToNextTrack();
    this.gameManager.showNotification('🎵 Music shuffled', 'info');
  }
}
```

## 10. Call onMathAnswer() from GameManager
In GameManager.js, in the submitAnswer() function, add:

```javascript
// Notify Phase 2 of math answer (if active)
if (this.phase2System && this.phase2System.isActive) {
  this.phase2System.onMathAnswer(isCorrect);
}
```

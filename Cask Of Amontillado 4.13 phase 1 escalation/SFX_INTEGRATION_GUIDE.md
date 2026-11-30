# SFX Integration Guide

This guide shows where to add sound effect calls in the existing game files.

## GameManager.js

### In recruitHelper() method
After successfully recruiting a helper:
```javascript
// Play recruitment sound
window.sfxManager?.playHelperRecruit();
```

### In handleCorrectAnswer() method
When answer is correct:
```javascript
// Play correct answer sound
window.sfxManager?.playAnswerCorrect();
```

### In handleWrongAnswer() method
When answer is wrong:
```javascript
// Play wrong answer sound
window.sfxManager?.playAnswerWrong();
```

### In expandPsionicRange() method
When range expands:
```javascript
// Play range expansion sound
window.sfxManager?.playRangeExpand();
```

## HazardSystem.js

### In checkAnimalSpawns() method
When animal spawns:
```javascript
// Play animal attack sound
window.sfxManager?.playAnimalAttack({
  x: helper.x,
  y: helper.depth,
  z: helper.z
});
```

### In spawnObstacle() method
When obstacle spawned:
```javascript
// Play obstacle sound
window.sfxManager?.playObstacleHit({
  x: helper.x,
  y: helper.depth,
  z: helper.z
});
```

### In clearObstacle() method
When obstacle cleared:
```javascript
// Play clear sound
window.sfxManager?.playObstacleClear({
  x: helper.x,
  y: helper.depth,
  z: helper.z
});
```

### In spawnFlood() method
When flood occurs:
```javascript
// Play flood warning
window.sfxManager?.playFloodWarning({
  x: helper.x,
  y: helper.depth,
  z: helper.z
});
```

### In drainFlood() method
When flood drained:
```javascript
// Play drain sound
window.sfxManager?.playFloodDrain({
  x: helper.x,
  y: helper.depth,
  z: helper.z
});
```

### In spawnPsychicCreature() method
When psychic creature appears:
```javascript
// Play psychic appear sound
window.sfxManager?.playPsychicAppear({
  x: creature.position.x,
  y: creature.position.y,
  z: creature.position.z
});
```

When psychic buff applied:
```javascript
// Play psychic buff sound
window.sfxManager?.playPsychicBuff();
```

## Helper.js

### In dig() method
When digging:
```javascript
// Play dig sound occasionally (every few digs to avoid spam)
if (Math.random() < 0.1) { // 10% chance per dig
  window.sfxManager?.playDig({
    x: this.x,
    y: this.depth,
    z: this.z
  });
}
```

When dig completes a cell:
```javascript
// Play dig complete sound
window.sfxManager?.playDigComplete({
  x: this.x,
  y: this.depth,
  z: this.z
});
```

## SurfaceWar.js

### In spawnEnemy() method
When enemy spawns:
```javascript
// Play enemy spawn sound
window.sfxManager?.playEnemySpawn();
```

### In enemyShoot() method
When enemy shoots:
```javascript
// Play enemy shoot sound
window.sfxManager?.playEnemyShoot();
```

### In spawnTank() method
When tank spawns:
```javascript
// Play enemy spawn sound (or add specific tank spawn sound)
window.sfxManager?.playEnemySpawn();
```

### In tankFire() method
When tank fires:
```javascript
// Play tank fire sound
window.sfxManager?.playTankFire();
```

### In spawnTerminator() method
When terminator spawns:
```javascript
// Play enemy spawn sound (or add specific terminator spawn sound)
window.sfxManager?.playEnemySpawn();
```

### In terminatorShoot() method
When terminator shoots:
```javascript
// Play terminator shoot sound
window.sfxManager?.playTerminatorShoot();
```

### When helper killed
Anywhere a helper is killed:
```javascript
// Play explosion and helper death
window.sfxManager?.playExplosion({
  x: helper.x,
  y: helper.depth,
  z: helper.z
});
window.sfxManager?.playHelperDeath({
  x: helper.x,
  y: helper.depth,
  z: helper.z
});
```

## BuffSystem.js

### When buff activates
In activateBuff() method:
```javascript
// Play general buff activation
window.sfxManager?.playBuffActivate();

// Then play specific buff sound
switch(buffType) {
  case 'armor':
    window.sfxManager?.playArmorOn();
    break;
  case 'shield':
    window.sfxManager?.playShieldUp();
    break;
  case 'homing_missile':
    window.sfxManager?.playHomingLock();
    break;
  case 'wide_shot':
    window.sfxManager?.playWideShot();
    break;
}
```

## Phase2System.js

### In startPhase2() method
When Phase 2 starts:
```javascript
// Change music to Phase 2
window.musicManager?.setPhase('phase2');
```

### In deployUnit() method
When deploying units:
```javascript
// Play unit deploy sound
window.sfxManager?.playUnitDeploy();
```

### In captureTerritory() method
When capturing territory:
```javascript
// Play territory capture sound
window.sfxManager?.playTerritoryCapture();
```

### In captureContinent() method
When capturing a continent:
```javascript
// Play continent capture sound
window.sfxManager?.playContinentCapture();
```

### In feedWine() method
When feeding wine:
```javascript
// Play wine feed sound
window.sfxManager?.playWineFeed();
```

When wine depleted:
```javascript
// Play wine deplete warning
window.sfxManager?.playWineDeplete();
```

### In checkVictory() method
When victory achieved:
```javascript
// Play victory sound
window.sfxManager?.playVictory();
```

## SplashScreenSystem.js

### In navigation methods
When pressing X or Space:
```javascript
// Play menu navigation sound
window.sfxManager?.playMenuNavigate();
```

### When viewing high scores
```javascript
// Change music to high score theme
window.musicManager?.setPhase('highscore');
```

### When returning to title from high scores
```javascript
// Return music to splash
window.musicManager?.setPhase('splash');
```

## InitialsEntryScreen.js

### When entering each initial
```javascript
// Play initial entry sound
window.sfxManager?.playInitialEntry();
```

### When achieving new high score
```javascript
// Play new high score fanfare
window.sfxManager?.playHighScoreNew();
```

### When submitting initials
Keep music playing (don't change phase) so it continues into high score list

## UI Elements

### Question Modal
When modal appears:
```javascript
// Play question appear sound
window.sfxManager?.playQuestionAppear();
```

### Notifications
When showing notification:
```javascript
// Play notification sound
window.sfxManager?.playNotification();
```

## Testing

After adding these SFX calls, test:
1. Start the game and verify sounds play for each action
2. Check that sounds don't overlap too much (adjust timing if needed)
3. Verify spatial audio works for 3D positioned sounds
4. Test volume controls
5. Ensure sounds don't interfere with music

## Performance Notes

- Sounds are loaded on-demand and cached
- Spatial audio adds some processing overhead
- Consider limiting simultaneous sound effects (max 5-10 at once)
- Use the optional position parameter sparingly for performance

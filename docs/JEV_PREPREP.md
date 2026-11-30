# JEV PREPREP — Cask of Amontillado

*2026-09-19 18:46 · 28 files, 18,605 lines under the web root · model claude-sonnet-5 · cap $5.00 a sweep · ZERO spent (this is analysis)*

A slice is one function, one bounded question, one JSON answer, one additive file with a deterministic
twin. Ranked by how decision-shaped the code is (branches, listed options, rolls). The PROMPT under each
is the form polyjev will put to Jev at sweep time; STATE and OPTIONS are filled from the running game then.

## The slices

### 1. `decide:Phase2System.selectRandomStrategy` — score 4.5 · worst $0.0140

- **where:** `live/Phase2System.js` line 3013, `selectRandomStrategy` · 0 branches, 0 listed options, 1 rolls
- **why Jev:** the code decides for a non-player and a policy could weigh more than it does
- **the ask:** Given this state, which of the listed options should this actor take, and why in one sentence?
- **answer shape:** `{"choice": "<one of the option ids>", "confidence": 0.0, "reason": "<one sentence>"}`
- **prompt:** ~803 tokens in, 400 out max

<details><summary>the code as Jev would see it</summary>

```js
  
  selectRandomStrategy() {
    // Different AI strategies for each game session
    const strategies = [
      {
        name: 'Blitzkrieg',
        description: 'Fast concentrated assault on nearest targets',
        splitChance: 0.1, // Rarely splits
        speedBonus: 1.5,
        targetPreference: 'nearest'
      },
      {
        name: 'Hammer and Anvil',
        description: 'Split into two groups, pincer attacks',
        splitChance: 0.8, // Almost always splits into 2 groups
        speedBonus: 1.0,
        targetPreference: 'flank',
        splitCount: 2
      },
      {
        name: 'Three-Prong Offensive',
        description: 'Divide into three strike forces',
        splitChance: 0.9,
        speedBonus: 0.8,
        targetPreference: 'spread',
        splitCount: 3
      },
      {
        name: 'Reserve Defense',
        description: 'Split forces, keep reserves at base',
        splitChance: 0.7,
        speedBonus: 1.2,
        targetPreference: 'defensive',
        reservePercentage: 0.3 // Keep 30% in reserve
      },
      {
        name: 'Asymmetric Warfare',
        description: 'Small harassment units, main force waits',
        splitChance: 0.85,
        speedBonus: 1.3,
        targetPreference: 'harass',
        harassPercentage: 0.25 // 25% harass, 75% main force
      }
    ];
    
    return strategies[Math.floor(Math.random() * strategies.le
  …
```

</details>

### 2. `decide:SplashScreenSystem.createPhase2StrategyScreen` — score 2.5 · worst $0.0140

- **where:** `live/SplashScreenSystem.js` line 915, `createPhase2StrategyScreen` · 0 branches, 0 listed options, 0 rolls
- **why Jev:** the code decides for a non-player and a policy could weigh more than it does
- **the ask:** Given this state, which of the listed options should this actor take, and why in one sentence?
- **answer shape:** `{"choice": "<one of the option ids>", "confidence": 0.0, "reason": "<one sentence>"}`
- **prompt:** ~807 tokens in, 400 out max

<details><summary>the code as Jev would see it</summary>

```js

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
          <p style="margin-bottom: 8px;"><strong style="color: #ffaa00;">Goal:</strong> Capture ALL continents (100% conquest)</p
  …
```

</details>

### 3. `tune:Phase2System.renderBalanceDiagrams` — score 1.85 · worst $0.0118

- **where:** `live/Phase2System.js` line 2179, `renderBalanceDiagrams` · 1 branches, 0 listed options, 0 rolls
- **why Jev:** a number the designer set by hand could be set by the situation
- **the ask:** Given these readings, propose one value within the stated bounds and the single reason.
- **answer shape:** `{"value": 0, "bounds": [0, 0], "reason": "<one sentence>"}`
- **prompt:** ~367 tokens in, 400 out max

<details><summary>the code as Jev would see it</summary>

```js

  renderBalanceDiagrams() {
    if (!this.minimap) return;
    
    this.renderWineScales();
    this.renderForceHistogram();
  }
```

</details>

### 4. `speak:SimpleSFX.answerCorrect` — score 1.5 · worst $0.0120

- **where:** `live/SimpleSFX.js` line 98, `answerCorrect` · 0 branches, 0 listed options, 0 rolls
- **why Jev:** the code puts words in a mouth; Jev could choose among the house's own lines by situation
- **the ask:** From this house's own line table, pick the line that fits this situation, or say none fits.
- **answer shape:** `{"lineId": "<id or none>", "reason": "<one sentence>"}`
- **prompt:** ~392 tokens in, 400 out max

<details><summary>the code as Jev would see it</summary>

```js
  
  answerCorrect() {
    // Happy ascending arpeggio
    const notes = [523, 659, 784]; // C, E, G
    notes.forEach((freq, i) => {
      setTimeout(() => this.playTone(freq, 0.15, 'sine', 0.5), i * 80);
    });
  }
```

</details>

### 5. `speak:SimpleSFX.answerWrong` — score 1.5 · worst $0.0120

- **where:** `live/SimpleSFX.js` line 106, `answerWrong` · 0 branches, 0 listed options, 0 rolls
- **why Jev:** the code puts words in a mouth; Jev could choose among the house's own lines by situation
- **the ask:** From this house's own line table, pick the line that fits this situation, or say none fits.
- **answer shape:** `{"lineId": "<id or none>", "reason": "<one sentence>"}`
- **prompt:** ~390 tokens in, 400 out max

<details><summary>the code as Jev would see it</summary>

```js
  
  answerWrong() {
    // Descending sad tone
    const now = this.audioContext.currentTime;
    this.playTone(400, 0.2, 'sawtooth', 0.4);
    setTimeout(() => this.playTone(300, 0.2, 'sawtooth', 0.3), 100);
  }
```

</details>

## Learnings for polyjev (recursive — read back before the next game)

- 5 candidate places across 28 files: decide 2, speak 2, tune 1
- 1 decisions are ROLLED (rng inside) — the cheapest, safest slices: Jev replaces a coin, the coin stays as the fallback. First candidates: decide:Phase2System.selectRandomStrategy
- worst case per question at claude-sonnet-5: $0.0118–$0.0140; a $5 sweep buys 356+ questions of the dearest shape

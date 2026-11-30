export class HighScoreSystem {
  constructor() {
    this.scores = this.loadScores();
    this.maxScores = 20; // Expanded to 20 slots
  }

  getDefaultScores() {
    // Create 20 placeholder scores like arcade games (VS Super Mario Bros style)
    const initials = ['AAA', 'BBB', 'CCC', 'DDD', 'EEE', 'FFF', 'GGG', 'HHH', 'III', 'JJJ',
                      'KKK', 'LLL', 'MMM', 'NNN', 'OOO', 'PPP', 'QQQ', 'RRR', 'SSS', 'TTT'];
    
    // Scores decrease from 1st to 20th place
    // 1st: 100,000, 2nd: 90,000, ..., 19th: 1,500, 20th: 500
    const baseScores = [
      100000, 90000, 80000, 70000, 60000,  // 1-5
      50000, 40000, 35000, 30000, 25000,   // 6-10
      20000, 15000, 12000, 10000, 8000,    // 11-15
      6000, 4000, 2500, 1500, 500          // 16-20
    ];
    
    return initials.map((name, index) => ({
      score: baseScores[index],
      time: 300 - (index * 10), // Vary times: 300s down to 110s
      timeString: this.formatTime(300 - (index * 10)),
      questionsCorrect: 10 - Math.floor(index / 2),
      questionsTotal: 10,
      correctPercentage: 100 - (index * 5),
      helpersUsed: Math.min(5, 1 + Math.floor(index / 4)),
      initials: name,
      date: new Date(2026, 0, 1 + index).toISOString(), // Different dates
      timestamp: Date.now() - (20 - index) * 86400000 // Spread over 20 days
    }));
  }

  formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }

  loadScores() {
    const saved = localStorage.getItem('taxicabRescueHighScores');
    console.log('HighScoreSystem.loadScores: Raw localStorage value:', saved);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        console.log('HighScoreSystem.loadScores: Parsed', parsed.length, 'scores');
        return parsed;
      } catch (e) {
        console.error('HighScoreSystem.loadScores: Parse error:', e);
        return this.getDefaultScores();
      }
    }
    console.log('HighScoreSystem.loadScores: No scores in localStorage, returning defaults');
    return this.getDefaultScores();
  }

  saveScores() {
    localStorage.setItem('taxicabRescueHighScores', JSON.stringify(this.scores));
  }

  addScore(scoreData) {
    // Reload scores to ensure we have latest data
    this.scores = this.loadScores();
    console.log('HighScoreSystem.addScore: Loaded', this.scores.length, 'existing scores');
    
    const entry = {
      score: scoreData.score,
      time: scoreData.time,
      timeString: scoreData.timeString,
      questionsCorrect: scoreData.questionsCorrect,
      questionsTotal: scoreData.questionsTotal,
      correctPercentage: scoreData.correctPercentage,
      helpersUsed: scoreData.helpersUsed,
      initials: scoreData.initials || '???',
      date: new Date().toISOString(),
      timestamp: Date.now()
    };

    console.log('HighScoreSystem.addScore: Adding new score entry:', entry);
    this.scores.push(entry);
    
    // Sort by score (descending)
    this.scores.sort((a, b) => b.score - a.score);
    
    // Keep only top scores
    if (this.scores.length > this.maxScores) {
      this.scores = this.scores.slice(0, this.maxScores);
    }
    
    console.log('HighScoreSystem.addScore: Now have', this.scores.length, 'scores total');
    this.saveScores();
    console.log('HighScoreSystem.addScore: Saved to localStorage');
    
    // Return rank (1-indexed)
    const rank = this.scores.findIndex(s => s.timestamp === entry.timestamp) + 1;
    console.log('HighScoreSystem.addScore: Rank is', rank);
    return rank;
  }

  getScores() {
    return this.scores;
  }

  isHighScore(score) {
    // ALWAYS reload scores from localStorage to ensure we have latest data
    // (in case scores were cleared with F10 after this instance was created)
    this.scores = this.loadScores();
    
    // If we don't have 20 scores yet, any score qualifies
    if (this.scores.length < this.maxScores) {
      return true;
    }
    // Otherwise, score must be higher than the 20th place score
    const lowestScore = this.scores[this.scores.length - 1].score;
    return score > lowestScore;
  }

  displayHighScores() {
    // Reload scores to ensure we have latest data
    this.scores = this.loadScores();
    console.log('HighScoreSystem.displayHighScores: Loaded', this.scores.length, 'scores from localStorage');
    console.log('HighScoreSystem.displayHighScores: Scores:', JSON.stringify(this.scores, null, 2));
    
    const container = document.getElementById('highscore-list');
    container.innerHTML = '';

    if (this.scores.length === 0) {
      console.log('HighScoreSystem.displayHighScores: No scores to display');
      container.innerHTML = '<p style="text-align: center; color: #888; font-size: 18px;">No high scores yet. Be the first!</p>';
      return;
    }
    
    console.log('HighScoreSystem.displayHighScores: Rendering', this.scores.length, 'score entries');

    this.scores.forEach((entry, index) => {
      const div = document.createElement('div');
      div.style.cssText = `
        background: ${index === 0 ? 'rgba(255, 215, 0, 0.15)' : 
                     index === 1 ? 'rgba(192, 192, 192, 0.15)' :
                     index === 2 ? 'rgba(205, 127, 50, 0.15)' :
                     'rgba(0, 255, 255, 0.05)'};
        border: 2px solid ${index === 0 ? '#ffd700' : 
                            index === 1 ? '#c0c0c0' :
                            index === 2 ? '#cd7f32' :
                            '#00ffff'};
        border-radius: 8px;
        padding: 10px 15px;
        margin-bottom: 8px;
        position: relative;
      `;

      const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `#${index + 1}`;
      const date = new Date(entry.date);
      const dateString = date.toLocaleDateString();

      div.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 5px;">
          <div style="display: flex; align-items: center; gap: 12px;">
            <span style="font-size: 20px; font-weight: bold; color: ${index < 3 ? '#ffff00' : '#00ffff'}; min-width: 40px;">
              ${medal}
            </span>
            <span style="font-size: 20px; font-weight: bold; color: ${index < 3 ? '#ffff00' : '#00ffff'}; font-family: 'Orbitron', monospace;">
              ${entry.initials || '???'}
            </span>
          </div>
          <span style="font-size: 22px; font-weight: bold; color: #ffff00;">
            ${entry.score.toLocaleString()}
          </span>
        </div>
        <div style="display: flex; justify-content: space-between; font-size: 11px; color: #aaa;">
          <span><strong style="color: #00ffff;">Time:</strong> ${entry.timeString}</span>
          <span><strong style="color: #00ffff;">Q:</strong> ${entry.questionsCorrect}/${entry.questionsTotal}</span>
          <span><strong style="color: #00ffff;">Helpers:</strong> ${entry.helpersUsed}</span>
          <span style="color: #666;">${dateString}</span>
        </div>
      `;

      container.appendChild(div);
    });
  }

  showHighScoreScreen() {
    const screen = document.getElementById('highscore-screen');
    this.displayHighScores();
    screen.style.display = 'block';
  }

  hideHighScoreScreen() {
    const screen = document.getElementById('highscore-screen');
    screen.style.display = 'none';
  }

  clearScores() {
    console.log('HighScoreSystem: Clearing all scores and resetting to defaults');
    this.scores = this.getDefaultScores();
    this.saveScores();
    console.log('HighScoreSystem: Default scores restored');
  }
}

// Talent Rank System - Inspired by Edgar Allan Poe's Literary Era (1840s)
// Named after Poe's rivals and literary feuds

export const TALENT_RANKS = {
  // Rank 1-10 (lowest to highest)
  // Names inspired by Poe's literary disputes and 1840s language
  
  1: {
    name: "Longfellow",      // Henry Wadsworth Longfellow - Poe accused him of plagiarism
    effectiveness: 1.00,      // Base effectiveness
    phaseBonus: 0.00,
    visualScale: 1.0,
    glowIntensity: 0.3,
    description: "A neophyte of modest ability"
  },
  2: {
    name: "Griswold",        // Rufus Griswold - Poe's literary executor who defamed him
    effectiveness: 1.05,
    phaseBonus: 0.02,
    visualScale: 1.05,
    glowIntensity: 0.35,
    description: "One who shows promise"
  },
  3: {
    name: "Osgood",          // Frances Sargent Osgood - Poet who corresponded with Poe
    effectiveness: 1.10,
    phaseBonus: 0.04,
    visualScale: 1.10,
    glowIntensity: 0.4,
    description: "A practitioner of considerable merit"
  },
  4: {
    name: "Willis",          // Nathaniel Parker Willis - Friend and publisher
    effectiveness: 1.15,
    phaseBonus: 0.06,
    visualScale: 1.15,
    glowIntensity: 0.45,
    description: "A skilled artificer"
  },
  5: {
    name: "Chivers",         // Thomas Holley Chivers - Poet accused of imitating Poe
    effectiveness: 1.20,
    phaseBonus: 0.08,
    visualScale: 1.20,
    glowIntensity: 0.5,
    description: "An adept of refined technique"
  },
  6: {
    name: "Whitman",         // Walt Whitman - Contemporary poet
    effectiveness: 1.25,
    phaseBonus: 0.10,
    visualScale: 1.25,
    glowIntensity: 0.55,
    description: "A master of the craft"
  },
  7: {
    name: "Emerson",         // Ralph Waldo Emerson - Transcendentalist Poe criticized
    effectiveness: 1.30,
    phaseBonus: 0.12,
    visualScale: 1.30,
    glowIntensity: 0.6,
    description: "A virtuoso of remarkable prowess"
  },
  8: {
    name: "Hawthorne",       // Nathaniel Hawthorne - Praised by Poe
    effectiveness: 1.35,
    phaseBonus: 0.15,
    visualScale: 1.35,
    glowIntensity: 0.7,
    description: "A luminary of exceptional talent"
  },
  9: {
    name: "Melville",        // Herman Melville - Contemporary author
    effectiveness: 1.40,
    phaseBonus: 0.18,
    visualScale: 1.40,
    glowIntensity: 0.8,
    description: "A paragon of sublime ability"
  },
  10: {
    name: "Ravenskald",      // "Raven-singer" - Poe's most famous work
    effectiveness: 1.50,
    phaseBonus: 0.22,
    visualScale: 1.50,
    glowIntensity: 1.0,
    description: "A transcendent genius"
  }
};

export function selectTalentRank() {
  // Weighted probability - lower ranks more common
  // Similar to Mark system: 0.75^(n-1) for ranks
  const probabilities = [];
  
  for (let n = 1; n <= 10; n++) {
    probabilities.push(Math.pow(0.75, n - 1));
  }
  
  // Normalize
  const total = probabilities.reduce((sum, p) => sum + p, 0);
  const normalized = probabilities.map(p => p / total);
  
  // Select
  const random = Math.random();
  let cumulative = 0;
  for (let i = 0; i < normalized.length; i++) {
    cumulative += normalized[i];
    if (random <= cumulative) {
      return i + 1;
    }
  }
  
  return 1;
}

export function getTalentRankData(rank) {
  return TALENT_RANKS[rank] || TALENT_RANKS[1];
}

export function formatHelperName(baseName, talentRank) {
  const rankData = getTalentRankData(talentRank);
  return `${baseName} (${rankData.name})`;
}

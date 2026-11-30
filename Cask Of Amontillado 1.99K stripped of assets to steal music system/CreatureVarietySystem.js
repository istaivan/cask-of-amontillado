// Underground Creature Variety System
// 20 distinct creature types with rank prefixes and scaling

export const CREATURE_TYPES = {
  // Type 1: Thoughtmole (psychic burrower)
  thoughtmole: {
    name: 'Thoughtmole',
    shapes: ['sphere', 'elongated'], // Body shape
    baseSize: 0.6,
    baseColor: 0x9966ff,
    eyeColor: 0xff00ff,
    glowIntensity: 0.5,
    basePoints: 100,
    baseHP: 50,
    rankPrefixes: ['Young', 'Adult', 'Elder', 'Ancient', 'Primordial']
  },
  
  // Type 2: Mudskipper (amphibious hybrid)
  mudskipper: {
    name: 'Mudskipper',
    shapes: ['flat', 'finned'],
    baseSize: 0.5,
    baseColor: 0x8B4513,
    eyeColor: 0xffaa00,
    glowIntensity: 0.3,
    basePoints: 80,
    baseHP: 40,
    rankPrefixes: ['Newt', 'Mature', 'Greater', 'Titanic', 'Abyssal']
  },
  
  // Type 3: Stonegnawer (rock-eating rodent)
  stonegnawer: {
    name: 'Stonegnawer',
    shapes: ['chunky', 'armored'],
    baseSize: 0.7,
    baseColor: 0x666666,
    eyeColor: 0xff6600,
    glowIntensity: 0.4,
    basePoints: 120,
    baseHP: 80,
    rankPrefixes: ['Lesser', 'Common', 'Greater', 'Dire', 'Colossal']
  },
  
  // Type 4: Gloomcrawler (spider-like)
  gloomcrawler: {
    name: 'Gloomcrawler',
    shapes: ['spider', 'multi-legged'],
    baseSize: 0.8,
    baseColor: 0x2a2a2a,
    eyeColor: 0x00ff00,
    glowIntensity: 0.6,
    basePoints: 150,
    baseHP: 60,
    rankPrefixes: ['Broodling', 'Webspinner', 'Matriarch', 'Queen', 'Empress']
  },
  
  // Type 5: Caveshrieker (bat variant)
  caveshrieker: {
    name: 'Caveshrieker',
    shapes: ['winged', 'membrane'],
    baseSize: 0.5,
    baseColor: 0x4a0e0e,
    eyeColor: 0xff0000,
    glowIntensity: 0.7,
    basePoints: 90,
    baseHP: 35,
    rankPrefixes: ['Fledgling', 'Hunter', 'Ravager', 'Horror', 'Nightmare']
  },
  
  // Type 6: Tunnelworm (giant worm)
  tunnelworm: {
    name: 'Tunnelworm',
    shapes: ['segmented', 'worm'],
    baseSize: 1.2,
    baseColor: 0xaa6644,
    eyeColor: 0x000000,
    glowIntensity: 0.2,
    basePoints: 200,
    baseHP: 120,
    rankPrefixes: ['Hatchling', 'Burrower', 'Devourer', 'Behemoth', 'Leviathan']
  },
  
  // Type 7: Riftlizard (chameleon predator)
  riftlizard: {
    name: 'Riftlizard',
    shapes: ['reptilian', 'agile'],
    baseSize: 0.7,
    baseColor: 0x44aa44,
    eyeColor: 0xffff00,
    glowIntensity: 0.4,
    basePoints: 110,
    baseHP: 55,
    rankPrefixes: ['Juvenile', 'Stalker', 'Veteran', 'Alpha', 'Apex']
  },
  
  // Type 8: Depthstrider (centipede)
  depthstrider: {
    name: 'Depthstrider',
    shapes: ['many-legged', 'articulated'],
    baseSize: 1.0,
    baseColor: 0xff4400,
    eyeColor: 0xffffff,
    glowIntensity: 0.5,
    basePoints: 140,
    baseHP: 70,
    rankPrefixes: ['Scuttler', 'Runner', 'Strider', 'Galloper', 'Thunderer']
  },
  
  // Type 9: Crystalmite (crystalline insect)
  crystalmite: {
    name: 'Crystalmite',
    shapes: ['crystalline', 'faceted'],
    baseSize: 0.4,
    baseColor: 0x00ffff,
    eyeColor: 0xffffff,
    glowIntensity: 0.9,
    basePoints: 160,
    baseHP: 45,
    rankPrefixes: ['Shard', 'Cluster', 'Prism', 'Geode', 'Diamond']
  },
  
  // Type 10: Shadowstalker (stealth predator)
  shadowstalker: {
    name: 'Shadowstalker',
    shapes: ['feline', 'sleek'],
    baseSize: 0.8,
    baseColor: 0x1a1a1a,
    eyeColor: 0x8800ff,
    glowIntensity: 0.8,
    basePoints: 180,
    baseHP: 65,
    rankPrefixes: ['Prowler', 'Hunter', 'Assassin', 'Phantom', 'Specter']
  },
  
  // Type 11: Moldfiend (fungal creature)
  moldfiend: {
    name: 'Moldfiend',
    shapes: ['fungal', 'amorphous'],
    baseSize: 0.9,
    baseColor: 0x556b2f,
    eyeColor: 0x00ff00,
    glowIntensity: 0.3,
    basePoints: 130,
    baseHP: 90,
    rankPrefixes: ['Spore', 'Bloom', 'Colony', 'Infestation', 'Plague']
  },
  
  // Type 12: Quaketurtle (armored digger)
  quaketurtle: {
    name: 'Quaketurtle',
    shapes: ['armored', 'dome'],
    baseSize: 1.0,
    baseColor: 0x8b7355,
    eyeColor: 0x654321,
    glowIntensity: 0.2,
    basePoints: 170,
    baseHP: 150,
    rankPrefixes: ['Hatchling', 'Shell-bearer', 'Fortress', 'Bastion', 'Earthshaker']
  },
  
  // Type 13: Veinleech (parasitic)
  veinleech: {
    name: 'Veinleech',
    shapes: ['worm', 'sucker'],
    baseSize: 0.3,
    baseColor: 0x8b0000,
    eyeColor: 0xff0000,
    glowIntensity: 0.6,
    basePoints: 70,
    baseHP: 30,
    rankPrefixes: ['Larva', 'Bloodsucker', 'Drainer', 'Gorger', 'Plague-bringer']
  },
  
  // Type 14: Dreamslug (psychic mollusk)
  dreamslug: {
    name: 'Dreamslug',
    shapes: ['slug', 'soft'],
    baseSize: 0.6,
    baseColor: 0xda70d6,
    eyeColor: 0xff69b4,
    glowIntensity: 0.7,
    basePoints: 95,
    baseHP: 40,
    rankPrefixes: ['Crawler', 'Mind-toucher', 'Illusionist', 'Dream-weaver', 'Nightmare-lord']
  },
  
  // Type 15: Whispergrub (acoustic hunter)
  whispergrub: {
    name: 'Whispergrub',
    shapes: ['grub', 'ribbed'],
    baseSize: 0.5,
    baseColor: 0xffd700,
    eyeColor: 0xffa500,
    glowIntensity: 0.4,
    basePoints: 85,
    baseHP: 45,
    rankPrefixes: ['Chirper', 'Caller', 'Screamer', 'Howler', 'Banshee']
  },
  
  // Type 16: Mindshroom (telepathic fungus)
  mindshroom: {
    name: 'Mindshroom',
    shapes: ['mushroom', 'cap'],
    baseSize: 0.7,
    baseColor: 0x9370db,
    eyeColor: 0xee82ee,
    glowIntensity: 0.5,
    basePoints: 125,
    baseHP: 55,
    rankPrefixes: ['Spore', 'Tendril', 'Network', 'Hivemind', 'Overmind']
  },
  
  // Type 17: Echorat (sonar rodent)
  echorat: {
    name: 'Echorat',
    shapes: ['rodent', 'ears'],
    baseSize: 0.4,
    baseColor: 0xa0522d,
    eyeColor: 0xdaa520,
    glowIntensity: 0.3,
    basePoints: 75,
    baseHP: 35,
    rankPrefixes: ['Squeaker', 'Chitterer', 'Swarm', 'Pack-lord', 'Rat-king']
  },
  
  // Type 18: Visionbat (prophetic flyer)
  visionbat: {
    name: 'Visionbat',
    shapes: ['bat', 'wings'],
    baseSize: 0.6,
    baseColor: 0x483d8b,
    eyeColor: 0x7fff00,
    glowIntensity: 0.8,
    basePoints: 105,
    baseHP: 40,
    rankPrefixes: ['Flicker', 'Seer', 'Oracle', 'Prophet', 'Omniscient']
  },
  
  // Type 19: Psyworm (mental parasite)
  psyworm: {
    name: 'Psyworm',
    shapes: ['worm', 'pulsing'],
    baseSize: 0.8,
    baseColor: 0xff1493,
    eyeColor: 0xff00ff,
    glowIntensity: 0.7,
    basePoints: 135,
    baseHP: 50,
    rankPrefixes: ['Hatchling', 'Mind-borer', 'Thought-eater', 'Ego-drinker', 'Soul-render']
  },
  
  // Type 20: Memorymoss (absorbing growth)
  memorymoss: {
    name: 'Memorymoss',
    shapes: ['moss', 'spreading'],
    baseSize: 0.5,
    baseColor: 0x00fa9a,
    eyeColor: 0x98fb98,
    glowIntensity: 0.4,
    basePoints: 115,
    baseHP: 60,
    rankPrefixes: ['Patch', 'Growth', 'Colony', 'Archive', 'Chronicler']
  }
};

export function selectCreatureType() {
  const types = Object.keys(CREATURE_TYPES);
  return types[Math.floor(Math.random() * types.length)];
}

export function selectCreatureRank() {
  // Similar to Mark system: weighted toward lower ranks
  // Rank 0-4 (matches 5 prefix levels)
  const probabilities = [];
  for (let n = 0; n < 5; n++) {
    probabilities.push(Math.pow(0.7, n));
  }
  
  const total = probabilities.reduce((sum, p) => sum + p, 0);
  const normalized = probabilities.map(p => p / total);
  
  const random = Math.random();
  let cumulative = 0;
  for (let i = 0; i < normalized.length; i++) {
    cumulative += normalized[i];
    if (random <= cumulative) {
      return i;
    }
  }
  return 0;
}

export function getCreatureFullName(typeKey, rank) {
  const type = CREATURE_TYPES[typeKey];
  if (!type) return 'Unknown Creature';
  
  const prefix = type.rankPrefixes[rank] || type.rankPrefixes[0];
  return `${prefix} ${type.name}`;
}

export function getCreatureStats(typeKey, rank) {
  const type = CREATURE_TYPES[typeKey];
  if (!type) return { points: 100, hp: 50 };
  
  // Scale by rank: each rank adds 50% to base
  const rankMultiplier = 1.0 + (rank * 0.5);
  
  return {
    points: Math.floor(type.basePoints * rankMultiplier),
    hp: Math.floor(type.baseHP * rankMultiplier),
    size: type.baseSize * (1.0 + rank * 0.2),
    color: type.baseColor,
    eyeColor: type.eyeColor,
    glowIntensity: type.glowIntensity * (1.0 + rank * 0.1)
  };
}

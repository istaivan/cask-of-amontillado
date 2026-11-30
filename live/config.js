// Game configuration and constants
// Belt stamp: GAME_VERSION is the single source of truth (title + zips).
export const GAME_VERSION = '5.24';

export const CONFIG = {
  // Version (mirrored for systems that only import CONFIG)
  VERSION: GAME_VERSION,

  // Phase 2 recall (R) — also lives in tools/wasm/cask_kernel.c
  RECALL_WINE_BASE: 5,
  RECALL_WINE_PER_25KM: 1,
  MECHA_REPAIR_HP_PER_SEC: 4.0,

  // Grid configuration
  GRID_SIZE: 100,       // Width and length of underground grid (100km)
  GRID_DEPTH: 80,       // How deep the grid goes (80km deep)
  CELL_SIZE: 1,         // Size of each voxel cell (1km per cell - original v3.79 setting)
  
  // Player (trapped person)
  PLAYER_DEPTH: 70,     // How deep underground the player is (70km!)
  INITIAL_PSIONIC_RANGE: 15, // Starting psychic range in km
  PSIONIC_RANGE_INCREASE: 3, // Range increase per psionic helper contribution
  
  // Helpers
  INITIAL_HELPERS: 1,   // Start with only 1 helper in range
  MAX_HELPERS: 6,       // Maximum helpers that can be recruited
  HELPER_DIG_SPEED: 0.3,  // Cells per second (0.3 km/s - original v3.79 speed)
  HELPER_BOOSTED_SPEED: 0.6,  // Speed when boosted (2x normal)
  BOOST_DURATION: 8,    // Seconds
  
  // Helper Types
  HELPER_TYPES: {
    DIGGER: 'digger',       // Standard digger
    PSIONIC: 'psionic',     // Increases recruitment range
    DEFENDER: 'defender',    // Protects against enemies
    ENGINEER: 'engineer'     // Clears obstacles
  },
  
  // Greek Alphabet for Helper Names (all 24 letters)
  GREEK_ALPHABET: [
    'Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon', 'Zeta',
    'Eta', 'Theta', 'Iota', 'Kappa', 'Lambda', 'Mu',
    'Nu', 'Xi', 'Omicron', 'Pi', 'Rho', 'Sigma',
    'Tau', 'Upsilon', 'Phi', 'Chi', 'Psi', 'Omega'
  ],
  
  // Questions
  QUESTION_INTERVAL: 8, // Helpers dig this many cells before question (8 cells × 1km = 8km at 0.3 km/s = ~27 seconds)
  QUESTION_TIMEOUT: 30, // Seconds before auto-fail
  
  // Range Bonus from Correct Answers (Streak System)
  INITIAL_ANSWER_RANGE_BONUS: 5,  // First correct answer: +5km
  STREAK_RANGE_INCREMENT: 2,       // Each additional correct: +2km more
  RANGE_BONUS_ON_WRONG: 5,         // Reset back to 5km on any wrong answer
  
  // Surface War
  ENEMY_SPAWN_INTERVAL: 15, // Seconds between enemy attacks
  ENEMY_KILL_CHANCE: 0.3,   // 30% chance to kill a helper
  UNDERGROUND_PROTECTION: 0.95, // 95% protection when below surface
  
  // Terminator Bots
  TERMINATOR_SPAWN_INTERVAL: 45, // Spawn terminator every 45 seconds
  TERMINATOR_DIG_SPEED: 0.1,      // 66% slower than helpers (0.1 vs 0.3)
  TERMINATOR_SHOT_ACCURACY: 0.15, // Only 15% accurate
  TERMINATOR_SHOT_INTERVAL: 3,    // Shoots every 3 seconds
  TERMINATOR_KILL_CHANCE: 0.25,   // 25% kill chance if shot lands
  
  // Underground Hazards
  ANIMAL_SPAWN_DEPTH: 30,   // Animals appear below this depth
  ANIMAL_SPAWN_CHANCE: 0.15, // 15% chance per helper per check
  ANIMAL_CHECK_INTERVAL: 10, // Check for animals every 10 seconds
  
  OBSTACLE_SPAWN_CHANCE: 0.2, // 20% chance of obstacle
  FLOOD_SPAWN_CHANCE: 0.1,    // 10% chance of flooding
  HAZARD_CHECK_INTERVAL: 120, // Check for hazards every 120 seconds (2 minutes)
  
  // Psychic Creatures (neutral/friendly)
  PSYCHIC_CREATURE_BASE_SPAWN_CHANCE: 0.08, // Base 8% chance per check
  PSYCHIC_CREATURE_CHECK_INTERVAL: 2,       // Check every 2 seconds (10x more often!)
  PSYCHIC_CREATURE_RANGE_BOOST: 2,          // +2km to psionic range per creature
  PSYCHIC_CREATURE_NAMES: [
    'Memory Moss',
    'Thoughtmole',
    'Dreamslug',
    'Whispergrub',
    'Mindshroom',
    'Echorat',
    'Visionbat',
    'Psyworm'
  ],
  
  // Scoring (Arcade Style)
  INITIAL_BONUS: 10000,        // Starting time bonus (counts down like Donkey Kong)
  BONUS_DRAIN_PER_SECOND: 5,   // How fast bonus drains
  
  // Points earned from actions
  POINTS_PER_CELL_DUG: 10,     // Points per cell dug (like Dig Dug)
  CORRECT_ANSWER_POINTS: 500,  // Correct math answer
  WRONG_ANSWER_PENALTY: 200,   // Lose points for wrong answer
  
  // Event bonuses
  HELPER_RECRUITED_POINTS: 100,
  CREATURE_DEFEATED_POINTS: 150,
  OBSTACLE_CLEARED_POINTS: 100,
  FLOOD_DRAINED_POINTS: 100,
  PSYCHIC_CREATURE_POINTS: 200,
  SURFACE_KILL_POINTS: 50,        // Kill ground soldier
  TANK_KILL_POINTS: 200,           // Kill tank
  TERMINATOR_KILL_POINTS: 300,     // Kill terminator (already used)
  
  // Visual
  CAMERA_DISTANCE: 80,
  CAMERA_HEIGHT: 50,
  
  // Math Buff System
  BUFF_CHANCE_BASE: 0.3,            // 30% base chance per correct answer
  BUFF_CHANCE_PER_STREAK: 0.05,     // +5% chance per streak (max 80% at streak 10+)
  BUFF_DURATION_BASE: 10,            // Base 10 seconds
  BUFF_DURATION_PER_STREAK: 2,       // +2 seconds per streak level
  
  BUFF_TYPES: {
    ARMOR: 'armor',                  // Reduces damage taken
    SHIELD: 'shield',                // Temporary invulnerability
    WIDE_SHOT: 'wide_shot',          // Shoot multiple targets
    HOMING_MISSILE: 'homing_missile' // Lock-on missiles
  },
  
  // Buff power scales with streak
  ARMOR_REDUCTION_BASE: 0.5,         // 50% damage reduction at streak 1
  ARMOR_REDUCTION_PER_STREAK: 0.05,  // +5% per streak (max 90% at streak 8+)
  
  SHIELD_DURATION_BASE: 3,           // 3 seconds invulnerability
  SHIELD_DURATION_PER_STREAK: 1,     // +1 second per streak
  
  WIDE_SHOT_TARGETS_BASE: 2,         // Hit 2 targets at once
  WIDE_SHOT_TARGETS_PER_STREAK: 1,   // +1 target per 2 streak levels
  
  HOMING_CHANCE_BASE: 0.7,           // 70% hit chance
  HOMING_CHANCE_PER_STREAK: 0.03,    // +3% per streak (max 97% at streak 9+)
  
  // Phase 2: Planetary Conquest
  PHASE2_ALLY_SPAWN_INTERVAL: 60,    // Check every 60 seconds
  PHASE2_ALLY_SPAWN_CHANCE: 0.2,     // 20% chance (1/5 of Phase 1)
  PHASE2_EVENT_INTERVAL: 45,         // Random events every 45 seconds
  PHASE2_EVENT_CHANCE: 0.3,          // 30% chance of event
  PHASE2_MAX_DIFFICULTY_BIAS: 0.4,   // Max 40% difficulty increase at 100% progress
  CONTINENT_CAPTURED_POINTS: 5000,   // Huge bonus for capturing continent
  PHASE2_VICTORY_SCORE_MULTIPLIER: 0.5, // 50% score bonus for Phase 2 completion
  
  // Colors
  COLORS: {
    dirt: 0x8B4513,
    darkDirt: 0x3a1f0f,
    player: 0x00ffff,
    digger: 0xff00ff,
    psionic: 0x00ff00,
    defender: 0xff0000,
    engineer: 0xffff00,
    enemy: 0xff0000,
    animal: 0xff6600,
    obstacle: 0x666666,
    flood: 0x0088ff,
    tunnel: 0x1a1a1a,
    sky: 0x0a0a1a,
    psionicRange: 0x00ffff,
    psychicCreature: 0x9966ff,
    terminator: 0x333333 // Dark metallic
  }
};

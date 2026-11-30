// Emberfall Isle — tuning constants. One place holds every number the
// survival rules use, so balancing the game means editing this file only.
export const VIEW = { width: 1280, height: 800 };

export const WORLD = { width: 2200, height: 1600 };

export const DAY = {
  lengthSeconds: 100,
  daySeconds: 68,
  daysToRescue: 5,
};

export const PLAYER = {
  radius: 20,
  speed: 235,
  maxHealth: 100,
  maxHunger: 100,
  hungerDrainPerSecond: 0.62,
  nightHungerMultiplier: 1.5,
  rainHungerMultiplier: 1.25,
  starveDamagePerSecond: 2.5,
  coldDamagePerSecond: 1.5,
  coldRadius: 240,
  gatherRange: 92,
  gatherSeconds: 0.45,
  attackRange: 74,
  attackArcRadians: 1.9,
  attackCooldownSeconds: 0.38,
  punchDamage: 12,
  spearDamage: 34,
  healNearShelterPerSecond: 2,
  healNearFirePerSecond: 1,
};

export const WOLF = {
  radius: 18,
  speed: 205,
  maxHealth: 50,
  biteDamage: 12,
  biteRange: 34,
  biteCooldownSeconds: 1.0,
  senseRadius: 620,
  fireRepelRadius: 150,
  fireAvoidRadius: 230,
  nightSpawn: [1, 1, 2, 2, 3],
};

export const RESOURCE = {
  treeHits: 3,
  woodPerHit: 2,
  rockHits: 3,
  stonePerHit: 2,
  bushHits: 1,
  berriesPerHit: 3,
  bushRegrowSeconds: 45,
  treeRegrowSeconds: 120,
};

export const RECIPES = {
  campfire: { wood: 5, stone: 3, fiber: 0, berries: 0, label: 'Campfire', key: '1' },
  shelter: { wood: 8, stone: 0, fiber: 4, berries: 0, label: 'Shelter', key: '2' },
  spear: { wood: 3, stone: 0, fiber: 2, berries: 0, label: 'Spear', key: '3' },
};

export const SCORE = {
  perDay: 1000,
  perGather: 10,
  perWolf: 150,
  perBuild: 100,
  perBerryEaten: 5,
};

export const START_INVENTORY = { wood: 0, stone: 0, fiber: 2, berries: 2 };

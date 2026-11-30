// Emberfall Isle — the island itself: its trees, rocks and berry bushes,
// the day/night clock, the weather, the campfires and shelters the player
// builds, and the score. Pure logic: no canvas, no DOM, so the same code
// runs in the browser and in a headless playtest.
import { DAY, RESOURCE, SCORE, WOLF, WORLD } from './config.js';
import { makeRandom } from './random.js';

export const KIND_TREE = 'tree';
export const KIND_ROCK = 'rock';
export const KIND_BUSH = 'bush';

export const EVENT_NONE = 0;
export const EVENT_DAWN = 1;
export const EVENT_DUSK = 2;
export const EVENT_RESCUED = 4;
export const EVENT_WOLF_SLAIN = 8;

const ISLAND_CENTRE = { x: WORLD.width / 2, y: WORLD.height / 2 };
const ISLAND_RADIUS_X = 1010;
const ISLAND_RADIUS_Y = 720;

function islandEdge(x, y) {
  const dx = (x - ISLAND_CENTRE.x) / ISLAND_RADIUS_X;
  const dy = (y - ISLAND_CENTRE.y) / ISLAND_RADIUS_Y;
  return dx * dx + dy * dy;
}

export function onLand(x, y) {
  return islandEdge(x, y) < 0.94;
}

export function onBeach(x, y) {
  const e = islandEdge(x, y);
  return e >= 0.94 && e < 1.08;
}

function scatter(random, count, margin, avoidPond) {
  const spots = [];
  let guard = 0;
  while (spots.length < count && guard < count * 40) {
    guard += 1;
    const x = random.range(margin, WORLD.width - margin);
    const y = random.range(margin, WORLD.height - margin);
    if (!onLand(x, y)) continue;
    if (avoidPond && Math.hypot(x - 1520, y - 560) < 190) continue;
    if (spots.some((s) => Math.hypot(s.x - x, s.y - y) < 74)) continue;
    spots.push({ x, y });
  }
  return spots;
}

export function createWorld(seed) {
  const random = makeRandom(seed);
  const state = {
    seed,
    timeSeconds: 0,
    day: 1,
    isNight: false,
    raining: false,
    rainAmount: 0,
    score: 0,
    gathered: 0,
    wolvesSlain: 0,
    built: 0,
    berriesEaten: 0,
    rescued: false,
    over: false,
    resources: [],
    structures: [],
    wolves: [],
    particles: [],
    toasts: [],
    lightning: 0,
    nextWolfId: 1,
    wolvesOut: false,
  };
  for (const spot of scatter(random, 64, 90, true)) {
    state.resources.push({ id: state.resources.length, kind: KIND_TREE, x: spot.x, y: spot.y, hits: RESOURCE.treeHits, maxHits: RESOURCE.treeHits, regrowIn: 0, sway: random.range(0, Math.PI * 2) });
  }
  for (const spot of scatter(random, 34, 90, true)) {
    state.resources.push({ id: state.resources.length, kind: KIND_ROCK, x: spot.x, y: spot.y, hits: RESOURCE.rockHits, maxHits: RESOURCE.rockHits, regrowIn: 0, sway: random.range(0, Math.PI * 2) });
  }
  for (const spot of scatter(random, 26, 90, true)) {
    state.resources.push({ id: state.resources.length, kind: KIND_BUSH, x: spot.x, y: spot.y, hits: RESOURCE.bushHits, maxHits: RESOURCE.bushHits, regrowIn: 0, sway: random.range(0, Math.PI * 2) });
  }
  state.pond = { x: 1520, y: 560, radius: 150 };
  // A new day starts dry; rain is rolled at each dawn.
  state.raining = false;
  return state;
}

export function dayProgress(state) {
  return (state.timeSeconds % DAY.lengthSeconds) / DAY.lengthSeconds;
}

export function daylight(state) {
  // 1 in full day, 0 in deep night, smooth at the edges.
  const p = dayProgress(state);
  const dayEnd = DAY.daySeconds / DAY.lengthSeconds;
  if (p < dayEnd - 0.06) return 1;
  if (p < dayEnd + 0.02) return 1 - (p - (dayEnd - 0.06)) / 0.08;
  if (p < 0.96) return 0;
  return (p - 0.96) / 0.04;
}

export function timeOfDayLabel(state) {
  const p = dayProgress(state);
  const dayEnd = DAY.daySeconds / DAY.lengthSeconds;
  if (p < 0.04) return 'Dawn';
  if (p < dayEnd - 0.06) return 'Day';
  if (p < dayEnd + 0.02) return 'Dusk';
  return 'Night';
}

export function addToast(state, text, seconds = 4) {
  state.toasts.push({ text, left: seconds });
  if (state.toasts.length > 3) state.toasts.shift();
}

export function addScore(state, points) {
  state.score += points;
}

export function nearestResource(state, x, y, maxDistance) {
  let best = null;
  let bestDistance = maxDistance;
  for (const resource of state.resources) {
    if (resource.hits <= 0) continue;
    const d = Math.hypot(resource.x - x, resource.y - y);
    if (d < bestDistance) {
      bestDistance = d;
      best = resource;
    }
  }
  return best;
}

export function nearestWolf(state, x, y, maxDistance) {
  let best = null;
  let bestDistance = maxDistance;
  for (const wolf of state.wolves) {
    if (wolf.health <= 0) continue;
    const d = Math.hypot(wolf.x - x, wolf.y - y);
    if (d < bestDistance) {
      bestDistance = d;
      best = wolf;
    }
  }
  return best;
}

export function nearestFire(state, x, y) {
  let best = Infinity;
  for (const structure of state.structures) {
    if (structure.kind !== 'campfire') continue;
    best = Math.min(best, Math.hypot(structure.x - x, structure.y - y));
  }
  return best;
}

export function nearestShelter(state, x, y) {
  let best = Infinity;
  for (const structure of state.structures) {
    if (structure.kind !== 'shelter') continue;
    best = Math.min(best, Math.hypot(structure.x - x, structure.y - y));
  }
  return best;
}

export function spawnParticles(state, x, y, kind, count) {
  for (let i = 0; i < count; i += 1) {
    state.particles.push({
      x, y, kind,
      vx: (Math.random() - 0.5) * 140,
      vy: -Math.random() * 120 - 20,
      life: 0.6 + Math.random() * 0.5,
      age: 0,
      size: 2 + Math.random() * 3,
    });
  }
  if (state.particles.length > 420) state.particles.splice(0, state.particles.length - 420);
}

function rollWeather(state, random) {
  state.raining = random.chance(0.35);
  state.rainAmount = state.raining ? random.range(0.5, 1) : 0;
  if (state.raining) addToast(state, 'Rain moves in — hunger drains faster', 4);
}

function spawnNightWolves(state, random) {
  const count = WOLF.nightSpawn[Math.min(state.day - 1, WOLF.nightSpawn.length - 1)];
  for (let i = 0; i < count; i += 1) {
    const angle = random.range(0, Math.PI * 2);
    const x = ISLAND_CENTRE.x + Math.cos(angle) * 880;
    const y = ISLAND_CENTRE.y + Math.sin(angle) * 620;
    state.wolves.push({
      id: state.nextWolfId,
      x, y,
      health: WOLF.maxHealth,
      biteIn: random.range(0.4, 1.2),
      howlIn: random.range(0, 0.5),
      flash: 0,
    });
    state.nextWolfId += 1;
  }
  addToast(state, count === 1 ? 'Something howls in the dark…' : `${count} ember wolves hunt tonight!`, 5);
}

function pruneWolves(state) {
  state.wolves = state.wolves.filter((wolf) => wolf.health > 0);
}

// Advance the clock, the weather, regrowth and the wolf roster by dt
// seconds. Returns an event bitmask (dawn, dusk, rescued).
export function stepWorld(state, dt, random) {
  let events = EVENT_NONE;
  const wasNight = state.isNight;
  const previousDay = state.day;
  state.timeSeconds += dt;
  state.day = Math.floor(state.timeSeconds / DAY.lengthSeconds) + 1;
  state.isNight = dayProgress(state) >= DAY.daySeconds / DAY.lengthSeconds;

  if (state.day !== previousDay) {
    events |= EVENT_DAWN;
    state.score += SCORE.perDay;
    rollWeather(state, random);
    if (state.day > DAY.daysToRescue) {
      state.rescued = true;
      events |= EVENT_RESCUED;
    } else {
      addToast(state, `Day ${state.day} — rescue in ${DAY.daysToRescue - state.day + 1} days`, 4);
    }
  }
  if (state.isNight && !wasNight) {
    events |= EVENT_DUSK;
  }
  // Wolves come out at dusk, as the light fails — a little before full
  // night, so the threat is already on screen while you can still see it.
  const duskStart = DAY.daySeconds / DAY.lengthSeconds - 0.06;
  if (!state.wolvesOut && dayProgress(state) >= duskStart && state.day <= DAY.daysToRescue && !state.rescued) {
    state.wolvesOut = true;
    events |= EVENT_DUSK;
    spawnNightWolves(state, random);
  }
  if (!state.isNight && wasNight) {
    // Dawn burns the night off: surviving wolves melt back into the trees.
    state.wolves = [];
    state.wolvesOut = false;
  }
  if (state.isNight && random.chance(dt * 0.12)) state.lightning = 0.25;
  if (state.lightning > 0) state.lightning = Math.max(0, state.lightning - dt);

  for (const resource of state.resources) {
    if (resource.hits <= 0 && resource.regrowIn > 0) {
      resource.regrowIn -= dt;
      if (resource.regrowIn <= 0) {
        resource.hits = resource.maxHits;
        resource.regrowIn = 0;
      }
    }
  }
  for (const toast of state.toasts) toast.left -= dt;
  state.toasts = state.toasts.filter((toast) => toast.left > 0);
  for (const particle of state.particles) {
    particle.age += dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 60 * dt;
  }
  state.particles = state.particles.filter((particle) => particle.age < particle.life);
  pruneWolves(state);
  return events;
}

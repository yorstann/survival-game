// Emberfall Isle — Mara, the castaway: moving, gathering, eating, building
// and fighting. Pure logic, no canvas: the browser and the headless
// playtest drive the same step function.
import { PLAYER, RESOURCE, SCORE, WOLF } from './config.js';
import {
  addScore, addToast, nearestFire, nearestResource, nearestShelter, nearestWolf,
  onLand, spawnParticles,
} from './world.js';

export function createPlayer() {
  return {
    x: 1100,
    y: 900,
    facing: 0,
    moving: false,
    health: PLAYER.maxHealth,
    hunger: PLAYER.maxHunger,
    inventory: { wood: 0, stone: 0, fiber: 2, berries: 2 },
    hasSpear: false,
    gatherTarget: null,
    gatherIn: 0,
    attackIn: 0,
    swing: 0,
    hurtFlash: 0,
    steps: 0,
  };
}

function clampToIsland(player) {
  if (!onLand(player.x, player.y)) {
    const cx = 1100;
    const cy = 800;
    const dx = player.x - cx;
    const dy = player.y - cy;
    const len = Math.hypot(dx, dy) || 1;
    player.x = cx + (dx / len) * 990;
    player.y = cy + (dy / len) * 690;
  }
  // The pond is wade-proof: walking into it pushes the player back out.
  const pondDx = player.x - 1520;
  const pondDy = player.y - 560;
  const pondDistance = Math.hypot(pondDx, pondDy);
  if (pondDistance < 165) {
    const push = 165 - pondDistance;
    player.x += (pondDx / (pondDistance || 1)) * push;
    player.y += (pondDy / (pondDistance || 1)) * push;
  }
}

export function movePlayer(player, dx, dy, dt) {
  if (dx === 0 && dy === 0) {
    player.moving = false;
    return;
  }
  const len = Math.hypot(dx, dy);
  player.x += (dx / len) * PLAYER.speed * dt;
  player.y += (dy / len) * PLAYER.speed * dt;
  player.facing = Math.atan2(dy, dx);
  player.moving = true;
  player.steps += dt;
  clampToIsland(player);
}

export function gatherTick(player, world, dt) {
  const target = player.gatherTarget;
  if (!target || target.hits <= 0) {
    player.gatherTarget = null;
    player.gatherIn = 0;
    return null;
  }
  if (Math.hypot(target.x - player.x, target.y - player.y) > PLAYER.gatherRange + 30) {
    player.gatherTarget = null;
    player.gatherIn = 0;
    return null;
  }
  player.gatherIn -= dt;
  if (player.gatherIn > 0) return null;
  player.gatherIn = PLAYER.gatherSeconds;
  target.hits -= 1;
  let got = null;
  if (target.kind === 'tree') {
    player.inventory.wood += RESOURCE.woodPerHit;
    got = { kind: 'wood', amount: RESOURCE.woodPerHit };
  } else if (target.kind === 'rock') {
    player.inventory.stone += RESOURCE.stonePerHit;
    got = { kind: 'stone', amount: RESOURCE.stonePerHit };
  } else {
    player.inventory.berries += RESOURCE.berriesPerHit;
    player.inventory.fiber += 1;
    got = { kind: 'berries', amount: RESOURCE.berriesPerHit };
    target.regrowIn = RESOURCE.bushRegrowSeconds;
  }
  if (target.kind === 'tree' && target.hits <= 0) target.regrowIn = RESOURCE.treeRegrowSeconds;
  if (target.kind === 'rock' && target.hits <= 0) target.regrowIn = RESOURCE.treeRegrowSeconds;
  world.gathered += 1;
  addScore(world, SCORE.perGather);
  spawnParticles(world, target.x, target.y - 10, got.kind, 8);
  if (target.hits <= 0) addToast(world, target.kind === 'tree' ? 'Tree felled — it will regrow' : target.kind === 'rock' ? 'Rock worked out — it will regrow' : 'Bush picked clean — berries regrow', 3);
  return got;
}

export function startGather(player, world) {
  const target = nearestResource(world, player.x, player.y, PLAYER.gatherRange);
  if (!target) return false;
  player.gatherTarget = target;
  player.gatherIn = PLAYER.gatherSeconds;
  return true;
}

export function eatBerry(player, world) {
  if (player.inventory.berries <= 0) return false;
  if (player.hunger >= PLAYER.maxHunger && player.health >= PLAYER.maxHealth) return false;
  player.inventory.berries -= 1;
  player.hunger = Math.min(PLAYER.maxHunger, player.hunger + 25);
  player.health = Math.min(PLAYER.maxHealth, player.health + 5);
  world.berriesEaten += 1;
  addScore(world, SCORE.perBerryEaten);
  spawnParticles(world, player.x, player.y - 14, 'berries', 6);
  return true;
}

export function attack(player, world) {
  if (player.attackIn > 0) return false;
  player.attackIn = PLAYER.attackCooldownSeconds;
  player.swing = 0.22;
  const damage = player.hasSpear ? PLAYER.spearDamage : PLAYER.punchDamage;
  const wolf = nearestWolf(world, player.x, player.y, PLAYER.attackRange + WOLF.radius);
  if (!wolf) return true;
  const angleTo = Math.atan2(wolf.y - player.y, wolf.x - player.x);
  let diff = angleTo - player.facing;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  if (Math.abs(diff) > PLAYER.attackArcRadians / 2 + 0.35) return true;
  wolf.health -= damage;
  wolf.flash = 0.25;
  const push = 90;
  wolf.x += Math.cos(angleTo) * push * 0.3;
  wolf.y += Math.sin(angleTo) * push * 0.3;
  spawnParticles(world, wolf.x, wolf.y, 'hit', 10);
  if (wolf.health <= 0) {
    world.wolvesSlain += 1;
    addScore(world, SCORE.perWolf);
    player.inventory.fiber += 2;
    addToast(world, 'Wolf driven off! +2 hide fibre', 3);
  }
  return true;
}

export function hurtPlayer(player, world, damage) {
  player.health -= damage;
  player.hurtFlash = 0.35;
  spawnParticles(world, player.x, player.y - 10, 'hit', 8);
  if (player.health <= 0) {
    player.health = 0;
    world.over = true;
    addToast(world, 'Mara did not survive the isle…', 6);
  }
}

// Hunger, cold, starvation and shelter rest, once per tick.
export function stepNeeds(player, world, dt) {
  if (world.over || world.rescued) return;
  let drain = PLAYER.hungerDrainPerSecond;
  if (world.isNight) drain *= PLAYER.nightHungerMultiplier;
  if (world.raining) drain *= PLAYER.rainHungerMultiplier;
  player.hunger = Math.max(0, player.hunger - drain * dt);
  if (player.hunger <= 0) {
    player.health -= PLAYER.starveDamagePerSecond * dt;
    if (player.health <= 0) {
      player.health = 0;
      world.over = true;
    }
  }
  const fireDistance = nearestFire(world, player.x, player.y);
  const shelterDistance = nearestShelter(world, player.x, player.y);
  if (world.isNight && fireDistance > PLAYER.coldRadius) {
    player.health -= PLAYER.coldDamagePerSecond * dt;
    if (player.health <= 0) {
      player.health = 0;
      world.over = true;
    }
  }
  if (shelterDistance < 170 && player.health < PLAYER.maxHealth) {
    player.health = Math.min(PLAYER.maxHealth, player.health + PLAYER.healNearShelterPerSecond * dt);
  } else if (fireDistance < 200 && player.health < PLAYER.maxHealth) {
    player.health = Math.min(PLAYER.maxHealth, player.health + PLAYER.healNearFirePerSecond * dt);
  }
  if (player.attackIn > 0) player.attackIn -= dt;
  if (player.swing > 0) player.swing -= dt;
  if (player.hurtFlash > 0) player.hurtFlash -= dt;
}

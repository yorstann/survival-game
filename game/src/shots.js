// Emberfall Isle — the screenshot scenes behind ?shot=day|dusk|night|rescue.
// Each one plays the real rules forward from a fresh world for a fixed
// number of seconds, steered by the same autopilot a new player could
// follow, so every frame is what a short game really looks like and the
// same seed always gives the same frame. The autopilot is exported so the
// headless playtest can run whole games with it too.
import { PLAYER, RECIPES } from './config.js';
import { createPlayer, attack, eatBerry, gatherTick, movePlayer, startGather, stepNeeds } from './player.js';
import { craft } from './crafting.js';
import { stepWolves } from './wolves.js';
import { createWorld, daylight, nearestResource, nearestWolf, stepWorld } from './world.js';
import { makeRandom } from './random.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

const STEP = 1 / 30;

/** One autopilot decision: where to walk, what to gather, what to craft. */
export function autopilotAction(player, world) {
  const wolf = nearestWolf(world, player.x, player.y, 300);
  const fire = nearestCampfire(world, player);
  const fireDistance = fire ? Math.hypot(fire.x - player.x, fire.y - player.y) : Infinity;
  if (player.hunger < 65 && player.inventory.berries > 0) eatBerry(player, world);
  if (world.structures.filter((s) => s.kind === 'campfire').length === 0) {
    if (player.inventory.wood >= RECIPES.campfire.wood && player.inventory.stone >= RECIPES.campfire.stone) {
      craft(player, world, 'campfire');
    }
  }
  if (!player.hasSpear && player.inventory.wood >= RECIPES.spear.wood && player.inventory.fiber >= RECIPES.spear.fiber) {
    craft(player, world, 'spear');
  }
  if (world.day >= 2 && world.structures.filter((s) => s.kind === 'shelter').length === 0
    && player.inventory.wood >= RECIPES.shelter.wood && player.inventory.fiber >= RECIPES.shelter.fiber) {
    craft(player, world, 'shelter');
  }
  if (world.isNight || daylight(world) < 0.75) {
    // Dusk and night: get to the firelight first and hold it. A wolf cannot
    // reach a player standing by the fire, so chasing one into the dark is
    // the only way to get bitten — strike only when it comes into range.
    if (fire) {
      if (fireDistance > 130) return { dx: fire.x - player.x, dy: fire.y - player.y };
      if (wolf) {
        const distance = Math.hypot(wolf.x - player.x, wolf.y - player.y);
        if (player.hasSpear && distance < PLAYER.attackRange) {
          player.facing = Math.atan2(wolf.y - player.y, wolf.x - player.x);
          attack(player, world);
        }
        return { dx: 0, dy: 0 };
      }
      const near = nearestResource(world, player.x, player.y, 200);
      if (near && Math.hypot(near.x - fire.x, near.y - fire.y) < 210) {
        const distance = Math.hypot(near.x - player.x, near.y - player.y);
        if (distance < 60) {
          if (!player.gatherTarget) startGather(player, world);
          return { dx: 0, dy: 0 };
        }
        return { dx: near.x - player.x, dy: near.y - player.y };
      }
      return { dx: 0, dy: 0 };
    }
    // No fire to hold: outrun the wolves and keep gathering.
    if (wolf) return { dx: player.x - wolf.x, dy: player.y - wolf.y };
  }
  if (wolf && player.hasSpear) {
    const distance = Math.hypot(wolf.x - player.x, wolf.y - player.y);
    if (distance < PLAYER.attackRange) {
      player.facing = Math.atan2(wolf.y - player.y, wolf.x - player.x);
      attack(player, world);
      return { dx: 0, dy: 0 };
    }
    return { dx: wolf.x - player.x, dy: wolf.y - player.y };
  }
  if (wolf && !player.hasSpear) {
    if (fire) return { dx: fire.x - player.x, dy: fire.y - player.y };
    return { dx: player.x - wolf.x, dy: player.y - wolf.y };
  }
  const target = nearestResource(world, player.x, player.y, 1400);
  if (!target) return { dx: 0, dy: 0 };
  const distance = Math.hypot(target.x - player.x, target.y - player.y);
  if (distance < 60) {
    if (!player.gatherTarget) startGather(player, world);
    return { dx: 0, dy: 0 };
  }
  return { dx: target.x - player.x, dy: target.y - player.y };
}

function nearestCampfire(world, player) {
  let best = null;
  let bestDistance = Infinity;
  for (const structure of world.structures) {
    if (structure.kind !== 'campfire') continue;
    const d = Math.hypot(structure.x - player.x, structure.y - player.y);
    if (d < bestDistance) {
      bestDistance = d;
      best = structure;
    }
  }
  return best;
}

/** Advance one real game tick: world clock, needs, wolves, one pilot move. */
export function autopilotStep(player, world, random) {
  stepWorld(world, STEP, random);
  stepNeeds(player, world, STEP);
  stepWolves(player, world, STEP);
  const action = autopilotAction(player, world);
  movePlayer(player, action.dx, action.dy, STEP);
  gatherTick(player, world, STEP);
  if (player.gatherTarget) {
    const target = player.gatherTarget;
    player.facing = Math.atan2(target.y - player.y, target.x - player.x);
  }
}

/** Play forward `seconds` of game time and report whether it ended. */
export function playForward(player, world, seconds, seed) {
  const random = makeRandom(seed);
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    autopilotStep(player, world, random);
    if (world.over || world.rescued) break;
  }
  return { over: world.over, rescued: world.rescued, day: world.day, score: world.score };
}

/**
 * Set `world` and `player` to the named scene (day, dusk, night or rescue;
 * any other name is the title scene) and return the screen to draw.
 */
export function stageShot(name, world, player, seed = 7) {
  const fresh = createWorld(seed);
  Object.assign(world, fresh);
  const freshPlayer = createPlayer();
  Object.assign(player, freshPlayer);
  if (name === 'day') {
    playForward(player, world, 42, seed);
    return { screen: SCREEN_PLAY, best: world.score };
  }
  if (name === 'dusk') {
    playForward(player, world, 66, seed);
    return { screen: SCREEN_PLAY, best: world.score };
  }
  if (name === 'night') {
    playForward(player, world, 82, seed);
    return { screen: SCREEN_PLAY, best: world.score };
  }
  if (name === 'rescue') {
    const result = playForward(player, world, 560, seed);
    if (result.rescued) return { screen: SCREEN_WIN, best: world.score };
    if (result.over) return { screen: SCREEN_OVER, best: world.score };
    return { screen: SCREEN_PLAY, best: world.score };
  }
  playForward(player, world, 8, seed);
  return { screen: SCREEN_TITLE, best: 0 };
}

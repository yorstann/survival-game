// Emberfall Isle — crafting: what a campfire, a shelter and a spear cost,
// whether the player can afford one, and where it lands.
import { RECIPES, SCORE } from './config.js';
import { addScore, addToast, onLand, spawnParticles } from './world.js';

export function canAfford(player, recipeName) {
  const recipe = RECIPES[recipeName];
  if (!recipe) return false;
  if (recipeName === 'spear' && player.hasSpear) return false;
  return player.inventory.wood >= recipe.wood
    && player.inventory.stone >= recipe.stone
    && player.inventory.fiber >= recipe.fiber
    && player.inventory.berries >= recipe.berries;
}

export function recipeCostText(recipeName) {
  const recipe = RECIPES[recipeName];
  const parts = [];
  if (recipe.wood > 0) parts.push(`${recipe.wood} wood`);
  if (recipe.stone > 0) parts.push(`${recipe.stone} stone`);
  if (recipe.fiber > 0) parts.push(`${recipe.fiber} fibre`);
  if (recipe.berries > 0) parts.push(`${recipe.berries} berries`);
  return parts.join(' + ');
}

function payFor(player, recipeName) {
  const recipe = RECIPES[recipeName];
  player.inventory.wood -= recipe.wood;
  player.inventory.stone -= recipe.stone;
  player.inventory.fiber -= recipe.fiber;
  player.inventory.berries -= recipe.berries;
}

function placementFree(world, x, y) {
  if (!onLand(x, y)) return false;
  for (const structure of world.structures) {
    if (Math.hypot(structure.x - x, structure.y - y) < 70) return false;
  }
  for (const resource of world.resources) {
    if (resource.hits > 0 && Math.hypot(resource.x - x, resource.y - y) < 46) return false;
  }
  return true;
}

export function craft(player, world, recipeName) {
  if (!canAfford(player, recipeName)) return false;
  if (recipeName === 'spear') {
    payFor(player, recipeName);
    player.hasSpear = true;
    addScore(world, SCORE.perBuild);
    addToast(world, 'Spear crafted — click a wolf to strike!', 4);
    spawnParticles(world, player.x, player.y - 10, 'craft', 12);
    return true;
  }
  // Fires and shelters go down just ahead of the player, in the direction
  // they face, nudged until the spot is clear of trees and other builds.
  const angle = player.facing;
  let placed = null;
  for (let distance = 64; distance <= 160; distance += 16) {
    const x = player.x + Math.cos(angle) * distance;
    const y = player.y + Math.sin(angle) * distance;
    if (placementFree(world, x, y)) {
      placed = { x, y };
      break;
    }
  }
  if (!placed) {
    addToast(world, 'No clear ground here — step aside and try again', 3);
    return false;
  }
  payFor(player, recipeName);
  world.structures.push({
    kind: recipeName,
    x: placed.x,
    y: placed.y,
    flame: Math.random() * Math.PI * 2,
  });
  world.built += 1;
  addScore(world, SCORE.perBuild);
  addToast(world, recipeName === 'campfire' ? 'Campfire lit — wolves keep their distance' : 'Shelter raised — rest near it to heal', 4);
  spawnParticles(world, placed.x, placed.y - 10, 'craft', 14);
  return true;
}

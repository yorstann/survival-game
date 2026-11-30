// Emberfall Isle — the ember wolves: they hunt at night, circle the
// campfire light, and bite anything that wanders out of it.
import { PLAYER, WOLF } from './config.js';
import { hurtPlayer } from './player.js';
import { nearestFire } from './world.js';

function stepWolf(wolf, player, world, dt) {
  if (wolf.flash > 0) wolf.flash -= dt;
  if (wolf.howlIn > 0) wolf.howlIn -= dt;
  const dx = player.x - wolf.x;
  const dy = player.y - wolf.y;
  const distance = Math.hypot(dx, dy) || 1;
  const fireDistance = nearestFire(world, wolf.x, wolf.y);
  // Firelight is a wall: a wolf will not step inside the repel radius of
  // a campfire, and skirts the wider avoid radius instead of charging in.
  let tx = dx / distance;
  let ty = dy / distance;
  if (fireDistance < WOLF.fireAvoidRadius) {
    const nearest = { x: wolf.x, y: wolf.y };
    let best = Infinity;
    for (const structure of world.structures) {
      if (structure.kind !== 'campfire') continue;
      const d = Math.hypot(structure.x - wolf.x, structure.y - wolf.y);
      if (d < best) {
        best = d;
        nearest.x = structure.x;
        nearest.y = structure.y;
      }
    }
    const awayX = wolf.x - nearest.x;
    const awayY = wolf.y - nearest.y;
    const awayLen = Math.hypot(awayX, awayY) || 1;
    const blend = fireDistance < WOLF.fireRepelRadius ? 1 : 0.65;
    tx = tx * (1 - blend) + (awayX / awayLen) * blend;
    ty = ty * (1 - blend) + (awayY / awayLen) * blend;
    const tl = Math.hypot(tx, ty) || 1;
    tx /= tl;
    ty /= tl;
  }
  if (distance > WOLF.senseRadius && fireDistance >= WOLF.fireAvoidRadius) {
    // Too far to smell the player: drift toward the island's heart.
    tx = (1100 - wolf.x) / (Math.hypot(1100 - wolf.x, 800 - wolf.y) || 1);
    ty = (800 - wolf.y) / (Math.hypot(1100 - wolf.x, 800 - wolf.y) || 1);
  }
  const speed = WOLF.speed * (distance < 240 ? 1.12 : 1);
  wolf.x += tx * speed * dt;
  wolf.y += ty * speed * dt;
  wolf.facing = Math.atan2(ty, tx);
  if (wolf.biteIn > 0) wolf.biteIn -= dt;
  if (distance < WOLF.biteRange + PLAYER.radius && wolf.biteIn <= 0) {
    wolf.biteIn = WOLF.biteCooldownSeconds;
    hurtPlayer(player, world, WOLF.biteDamage);
  }
}

export function stepWolves(player, world, dt) {
  for (const wolf of world.wolves) {
    if (wolf.health > 0) stepWolf(wolf, player, world, dt);
  }
}

// Emberfall Isle — everything the eye sees: the island, the sea, the
// trees and the campfire light, the wolves with their ember eyes, and the
// HUD in the same hand-painted art. All art is drawn in code; the game
// ships no image files.
import { DAY, PLAYER, RECIPES, VIEW, WOLF } from './config.js';
import { daylight, timeOfDayLabel } from './world.js';
import { canAfford, recipeCostText } from './crafting.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

const SAND = '#e6c886';
const SAND_DARK = '#d9b96f';
const GRASS = '#69a84f';
const GRASS_DARK = '#4e8a3c';
const GRASS_LIGHT = '#7fb85e';
const WATER = '#2f6f8f';
const WATER_DEEP = '#235a75';
const TREE_TRUNK = '#6b4a2f';
const TREE_LEAF = '#2f7a33';
const TREE_LEAF_LIGHT = '#4da34a';
const ROCK = '#8d9299';
const ROCK_DARK = '#6e737a';
const BERRY = '#c0392b';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, fraction, fill, back) {
  ctx.fillStyle = back;
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  const fw = Math.max(0, Math.min(1, fraction)) * (w - 4);
  if (fw > 0) {
    ctx.fillStyle = fill;
    roundRect(ctx, x + 2, y + 2, fw, h - 4, (h - 4) / 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(20, 26, 18, 0.55)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.stroke();
}

function drawHeart(ctx, x, y, size, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(x, y + size * 0.32);
  ctx.bezierCurveTo(x - size * 0.55, y - size * 0.28, x - size * 0.1, y - size * 0.62, x, y - size * 0.18);
  ctx.bezierCurveTo(x + size * 0.1, y - size * 0.62, x + size * 0.55, y - size * 0.28, x, y + size * 0.32);
  ctx.fill();
}

function drawBerryIcon(ctx, x, y, r) {
  ctx.fillStyle = BERRY;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e74c3c';
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.35, 0, Math.PI * 2);
  ctx.fill();
}

function drawWoodIcon(ctx, x, y, size) {
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(x - size / 2, y - size / 4, size, size / 2);
  ctx.fillStyle = '#c89b62';
  ctx.beginPath();
  ctx.arc(x + size / 2, y, size / 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6b4a2f';
  ctx.beginPath();
  ctx.arc(x + size / 2, y, size / 8, 0, Math.PI * 2);
  ctx.fill();
}

function drawStoneIcon(ctx, x, y, size) {
  ctx.fillStyle = ROCK;
  ctx.beginPath();
  ctx.moveTo(x - size / 2, y + size / 4);
  ctx.lineTo(x - size / 5, y - size / 3);
  ctx.lineTo(x + size / 3, y - size / 4);
  ctx.lineTo(x + size / 2, y + size / 4);
  ctx.closePath();
  ctx.fill();
}

function drawFibreIcon(ctx, x, y, size) {
  ctx.strokeStyle = '#7fb85e';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + i * size * 0.28, y + size * 0.32);
    ctx.quadraticCurveTo(x + i * size * 0.4, y - size * 0.2, x + i * size * 0.12, y - size * 0.38);
    ctx.stroke();
  }
}

function drawTree(ctx, resource, time) {
  const sway = Math.sin(time * 0.9 + resource.sway) * 3;
  ctx.fillStyle = TREE_TRUNK;
  ctx.fillRect(resource.x - 4, resource.y - 6, 8, 22);
  ctx.fillStyle = TREE_LEAF;
  ctx.beginPath();
  ctx.arc(resource.x + sway, resource.y - 22, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = TREE_LEAF_LIGHT;
  ctx.beginPath();
  ctx.arc(resource.x - 8 + sway, resource.y - 30, 16, 0, Math.PI * 2);
  ctx.fill();
  if (resource.hits < resource.maxHits) {
    ctx.strokeStyle = 'rgba(255, 240, 200, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(resource.x - 14, resource.y - 44);
    ctx.lineTo(resource.x - 8, resource.y - 34);
    ctx.stroke();
  }
}

function drawRock(ctx, resource) {
  ctx.fillStyle = ROCK_DARK;
  ctx.beginPath();
  ctx.ellipse(resource.x, resource.y + 4, 24, 14, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = ROCK;
  ctx.beginPath();
  ctx.ellipse(resource.x - 3, resource.y, 20, 13, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.ellipse(resource.x - 8, resource.y - 5, 8, 4, -0.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawBush(ctx, resource, time) {
  const bob = Math.sin(time * 1.4 + resource.sway) * 1.5;
  ctx.fillStyle = '#2e6b2f';
  ctx.beginPath();
  ctx.arc(resource.x, resource.y + bob, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3f8a3d';
  ctx.beginPath();
  ctx.arc(resource.x - 8, resource.y - 4 + bob, 12, 0, Math.PI * 2);
  ctx.fill();
  if (resource.hits > 0) {
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2 + resource.sway;
      drawBerryIcon(ctx, resource.x + Math.cos(a) * 11, resource.y + Math.sin(a) * 8 + bob, 4);
    }
  }
}

function drawCampfire(ctx, structure, time) {
  ctx.fillStyle = '#7a6a55';
  ctx.beginPath();
  ctx.ellipse(structure.x, structure.y + 8, 26, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5d4a33';
  ctx.fillRect(structure.x - 22, structure.y + 2, 44, 6);
  ctx.fillRect(structure.x - 22, structure.y + 2, 6, 6);
  const flicker = 1 + Math.sin(time * 9 + structure.flame) * 0.12 + Math.sin(time * 23) * 0.06;
  const flameHeight = 30 * flicker;
  ctx.fillStyle = '#e67e22';
  ctx.beginPath();
  ctx.moveTo(structure.x - 12, structure.y + 4);
  ctx.quadraticCurveTo(structure.x - 14, structure.y - flameHeight, structure.x, structure.y - flameHeight - 8);
  ctx.quadraticCurveTo(structure.x + 14, structure.y - flameHeight, structure.x + 12, structure.y + 4);
  ctx.fill();
  ctx.fillStyle = '#f7c948';
  ctx.beginPath();
  ctx.moveTo(structure.x - 7, structure.y + 4);
  ctx.quadraticCurveTo(structure.x - 8, structure.y - flameHeight * 0.55, structure.x, structure.y - flameHeight * 0.62);
  ctx.quadraticCurveTo(structure.x + 8, structure.y - flameHeight * 0.55, structure.x + 7, structure.y + 4);
  ctx.fill();
}

function drawShelter(ctx, structure) {
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(structure.x - 34, structure.y - 8, 68, 8);
  ctx.fillStyle = '#a9713a';
  ctx.beginPath();
  ctx.moveTo(structure.x - 38, structure.y - 6);
  ctx.lineTo(structure.x, structure.y - 44);
  ctx.lineTo(structure.x + 38, structure.y - 6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#6b4a2f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(structure.x - 26, structure.y - 18);
  ctx.lineTo(structure.x + 26, structure.y - 18);
  ctx.moveTo(structure.x - 14, structure.y - 30);
  ctx.lineTo(structure.x + 14, structure.y - 30);
  ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.moveTo(structure.x - 14, structure.y - 6);
  ctx.lineTo(structure.x, structure.y - 26);
  ctx.lineTo(structure.x + 14, structure.y - 6);
  ctx.closePath();
  ctx.fill();
}

function drawWolf(ctx, wolf, time) {
  const bob = Math.sin(time * 8 + wolf.id) * 2;
  ctx.save();
  ctx.translate(wolf.x, wolf.y + bob);
  ctx.rotate(wolf.facing || 0);
  ctx.fillStyle = wolf.flash > 0 ? '#5a5a66' : '#2b2b33';
  ctx.beginPath();
  ctx.ellipse(0, 0, 26, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(18, -8);
  ctx.lineTo(30, -14);
  ctx.lineTo(28, -2);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(18, 8);
  ctx.lineTo(30, 14);
  ctx.lineTo(28, 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2b2b33';
  ctx.beginPath();
  ctx.moveTo(-20, -6);
  ctx.lineTo(-30, -12);
  ctx.lineTo(-26, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ff7a2f';
  ctx.beginPath();
  ctx.arc(16, -5, 2.6, 0, Math.PI * 2);
  ctx.arc(16, 5, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (wolf.health < WOLF.maxHealth) {
    bar(ctx, wolf.x - 20, wolf.y - 34 + bob, 40, 6, wolf.health / WOLF.maxHealth, '#e74c3c', 'rgba(0,0,0,0.5)');
  }
}

function drawPlayer(ctx, player, time) {
  const bob = player.moving ? Math.sin(player.steps * 14) * 2 : Math.sin(time * 2) * 1;
  ctx.save();
  ctx.translate(player.x, player.y + bob);
  if (player.hurtFlash > 0) ctx.globalAlpha = 0.55 + 0.45 * Math.sin(time * 40);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 18 - bob, 18, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3d6b8e';
  ctx.beginPath();
  ctx.arc(0, 0, PLAYER.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(0, -4, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4a2f1d';
  ctx.beginPath();
  ctx.arc(0, -8, 11, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2b2b33';
  ctx.beginPath();
  ctx.arc(-4, -5, 1.8, 0, Math.PI * 2);
  ctx.arc(4, -5, 1.8, 0, Math.PI * 2);
  ctx.fill();
  // Facing: a small nose and the spear or fists toward the aim.
  const fx = Math.cos(player.facing);
  const fy = Math.sin(player.facing);
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(fx * 12, fy * 12 - 4, 4, 0, Math.PI * 2);
  ctx.fill();
  if (player.hasSpear) {
    const swing = player.swing > 0 ? Math.sin((0.22 - player.swing) / 0.22 * Math.PI) * 0.9 : 0;
    const angle = player.facing + swing;
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * 8 - Math.sin(angle) * 4, Math.sin(angle) * 8 + Math.cos(angle) * 4 - 4);
    ctx.lineTo(Math.cos(angle) * 44, Math.sin(angle) * 44 - 4);
    ctx.stroke();
    ctx.fillStyle = '#cfd6dd';
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * 52, Math.sin(angle) * 52 - 4);
    ctx.lineTo(Math.cos(angle) * 42 - Math.sin(angle) * 5, Math.sin(angle) * 42 + Math.cos(angle) * 5 - 4);
    ctx.lineTo(Math.cos(angle) * 42 + Math.sin(angle) * 5, Math.sin(angle) * 42 - Math.cos(angle) * 5 - 4);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawIsland(ctx, world, camera, time) {
  const { x: cx, y: cy } = camera;
  // Sea.
  ctx.fillStyle = WATER;
  ctx.fillRect(cx, cy, VIEW.width, VIEW.height);
  // Wave dots drift across the visible sea in screen space, so the water
  // is alive wherever the camera sits.
  ctx.fillStyle = WATER_DEEP;
  for (let i = 0; i < 46; i += 1) {
    const wx = ((i * 317 + time * 14) % (VIEW.width + 80)) - 40;
    const wy = ((i * 211 + Math.sin(time * 0.8 + i) * 8) % (VIEW.height + 80)) - 40;
    ctx.beginPath();
    ctx.arc(wx, wy, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Sand rim, then grass.
  ctx.fillStyle = SAND;
  ctx.beginPath();
  ctx.ellipse(1100 - cx, 800 - cy, 1080, 790, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = GRASS;
  ctx.beginPath();
  ctx.ellipse(1100 - cx, 800 - cy, 1010, 720, 0, 0, Math.PI * 2);
  ctx.fill();
  // Grass tufts.
  ctx.fillStyle = GRASS_DARK;
  for (let i = 0; i < 90; i += 1) {
    const gx = ((i * 491) % 2100) + 50;
    const gy = ((i * 389) % 1500) + 50;
    if (Math.hypot((gx - 1100) / 1010, (gy - 800) / 720) > 0.95) continue;
    ctx.fillRect(gx - cx, gy - cy, 3, 9);
    ctx.fillRect(gx - cx + 5, gy - cy + 2, 3, 8);
  }
  ctx.fillStyle = GRASS_LIGHT;
  for (let i = 0; i < 50; i += 1) {
    const gx = ((i * 733) % 2000) + 100;
    const gy = ((i * 571) % 1400) + 100;
    if (Math.hypot((gx - 1100) / 1010, (gy - 800) / 720) > 0.95) continue;
    ctx.beginPath();
    ctx.arc(gx - cx, gy - cy, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  // The pond.
  ctx.fillStyle = '#4a90b5';
  ctx.beginPath();
  ctx.arc(world.pond.x - cx, world.pond.y - cy, world.pond.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.ellipse(world.pond.x - cx - 30, world.pond.y - cy - 20 + Math.sin(time) * 3, 46, 12, -0.3, 0, Math.PI * 2);
  ctx.fill();
  // Rain streaks fall over everything on land.
  if (world.raining) {
    ctx.strokeStyle = 'rgba(200, 220, 255, 0.35)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 70; i += 1) {
      const rx = ((i * 173 + time * 260) % (VIEW.width + 40)) - 20;
      const ry = ((i * 97 + time * 520) % (VIEW.height + 40)) - 20;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 16);
      ctx.stroke();
    }
  }
}

function drawNightOverlay(ctx, world, player, camera) {
  const light = daylight(world);
  if (light >= 0.98 && world.lightning <= 0) return;
  const darkness = (1 - light) * 0.62;
  // The dark is painted on an offscreen layer first: punching light holes
  // with destination-out there leaves the island underneath untouched.
  if (!drawNightOverlay.layer) {
    drawNightOverlay.layer = document.createElement('canvas');
    drawNightOverlay.layer.width = VIEW.width;
    drawNightOverlay.layer.height = VIEW.height;
  }
  const layer = drawNightOverlay.layer;
  const lctx = layer.getContext('2d');
  lctx.clearRect(0, 0, VIEW.width, VIEW.height);
  lctx.fillStyle = `rgba(8, 14, 44, ${darkness})`;
  lctx.fillRect(0, 0, VIEW.width, VIEW.height);
  lctx.globalCompositeOperation = 'destination-out';
  const holes = [{ x: player.x - camera.x, y: player.y - camera.y, r: 190 }];
  for (const structure of world.structures) {
    if (structure.kind === 'campfire') holes.push({ x: structure.x - camera.x, y: structure.y - camera.y, r: 230 });
  }
  for (const hole of holes) {
    const gradient = lctx.createRadialGradient(hole.x, hole.y, 20, hole.x, hole.y, hole.r);
    gradient.addColorStop(0, 'rgba(0,0,0,0.95)');
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = gradient;
    lctx.beginPath();
    lctx.arc(hole.x, hole.y, hole.r, 0, Math.PI * 2);
    lctx.fill();
  }
  lctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(layer, 0, 0);
  if (world.lightning > 0) {
    ctx.fillStyle = `rgba(220, 230, 255, ${world.lightning * 0.9})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
  // Fireflies drift through the dark.
  if (light < 0.4) {
    ctx.fillStyle = 'rgba(247, 201, 72, 0.85)';
    for (let i = 0; i < 24; i += 1) {
      const fx = ((i * 211 + Math.sin(0.7 + i) * 40) % VIEW.width + VIEW.width) % VIEW.width;
      const fy = ((i * 157 + Math.cos(0.5 + i) * 30) % VIEW.height + VIEW.height) % VIEW.height;
      ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(0.7 + i * 2));
      ctx.beginPath();
      ctx.arc(fx, fy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

function drawParticles(ctx, world, camera) {
  for (const particle of world.particles) {
    const age = particle.age / particle.life;
    ctx.globalAlpha = 1 - age;
    ctx.fillStyle = particle.kind === 'wood' ? '#a9713a' : particle.kind === 'stone' ? '#9aa0a6' : particle.kind === 'berries' ? '#e74c3c' : particle.kind === 'craft' ? '#f7c948' : '#ffd166';
    ctx.beginPath();
    ctx.arc(particle.x - camera.x, particle.y - camera.y, particle.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, world, player, screen) {
  const light = daylight(world);
  const night = light < 0.5;
  ctx.textBaseline = 'middle';
  // Top bar.
  ctx.fillStyle = 'rgba(12, 18, 12, 0.55)';
  roundRect(ctx, 12, 10, 330, 66, 12);
  ctx.fill();
  drawHeart(ctx, 36, 32, 22, '#e74c3c');
  ctx.fillStyle = '#fff';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('HEALTH', 52, 24);
  bar(ctx, 52, 32, 200, 12, player.health / PLAYER.maxHealth, player.health > 30 ? '#e74c3c' : '#ff5a3c', 'rgba(255,255,255,0.18)');
  drawBerryIcon(ctx, 36, 58, 8);
  ctx.fillText('HUNGER', 52, 50);
  bar(ctx, 52, 58, 200, 12, player.hunger / PLAYER.maxHunger, '#f39c12', 'rgba(255,255,255,0.18)');
  ctx.fillStyle = '#fff';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.ceil(player.health)}`, 258, 38);
  ctx.fillText(`${Math.ceil(player.hunger)}`, 258, 64);
  // Day clock, top centre.
  ctx.fillStyle = 'rgba(12, 18, 12, 0.55)';
  roundRect(ctx, VIEW.width / 2 - 130, 10, 260, 66, 12);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '700 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`DAY ${world.day}  ·  ${timeOfDayLabel(world)}`, VIEW.width / 2, 30);
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillStyle = night ? '#9fb7ff' : '#ffd166';
  ctx.fillText(world.rescued ? 'RESCUE BOAT ON ITS WAY' : `Rescue in ${DAY.daysToRescue - world.day + 1} day${DAY.daysToRescue - world.day + 1 === 1 ? '' : 's'}`, VIEW.width / 2, 52);
  // Sun/moon track along the bottom of the pill: the dot rides a thin line
  // of its own, clear of both text lines above it.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(VIEW.width / 2 - 100, 68);
  ctx.lineTo(VIEW.width / 2 + 100, 68);
  ctx.stroke();
  const progress = (world.timeSeconds % DAY.lengthSeconds) / DAY.lengthSeconds;
  const arcX = VIEW.width / 2 - 100 + progress * 200;
  ctx.fillStyle = night ? '#dfe8ff' : '#ffd166';
  ctx.beginPath();
  ctx.arc(arcX, 68, 6, 0, Math.PI * 2);
  ctx.fill();
  // Score, top right.
  ctx.fillStyle = 'rgba(12, 18, 12, 0.55)';
  roundRect(ctx, VIEW.width - 212, 10, 200, 66, 12);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.font = '700 22px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${world.score}`, VIEW.width - 28, 30);
  ctx.fillStyle = '#fff';
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillText(`SCORE  ·  ${world.wolvesSlain} wolves driven off`, VIEW.width - 28, 54);
  // Inventory, bottom left.
  ctx.fillStyle = 'rgba(12, 18, 12, 0.55)';
  roundRect(ctx, 12, VIEW.height - 62, 300, 50, 12);
  ctx.fill();
  const items = [
    { draw: drawWoodIcon, count: player.inventory.wood, label: 'Wood' },
    { draw: drawStoneIcon, count: player.inventory.stone, label: 'Stone' },
    { draw: drawFibreIcon, count: player.inventory.fiber, label: 'Fibre' },
    { draw: drawBerryIcon, count: player.inventory.berries, label: 'Berries' },
  ];
  items.forEach((item, i) => {
    const x = 44 + i * 72;
    item.draw(ctx, x, VIEW.height - 37, 18);
    ctx.fillStyle = '#fff';
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${item.count}`, x + 14, VIEW.height - 37);
  });
  // Craft bar, bottom centre.
  const craftNames = ['campfire', 'shelter', 'spear'];
  craftNames.forEach((name, i) => {
    const recipe = RECIPES[name];
    const affordable = canAfford(player, name);
    const x = VIEW.width / 2 - 165 + i * 112;
    ctx.fillStyle = affordable ? 'rgba(247, 201, 72, 0.9)' : 'rgba(12, 18, 12, 0.55)';
    roundRect(ctx, x, VIEW.height - 62, 104, 50, 10);
    ctx.fill();
    ctx.fillStyle = affordable ? '#1d2b1a' : 'rgba(255,255,255,0.75)';
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`[${recipe.key}] ${recipe.label}`, x + 52, VIEW.height - 46);
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillStyle = affordable ? '#3d2b12' : 'rgba(255,255,255,0.6)';
    ctx.fillText(recipeCostText(name), x + 52, VIEW.height - 28);
  });
  // Hint, bottom right — only while playing; the end screens say their own thing.
  if (screen === SCREEN_PLAY) {
    ctx.fillStyle = 'rgba(12, 18, 12, 0.55)';
    roundRect(ctx, VIEW.width - 262, VIEW.height - 62, 250, 50, 12);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('WASD move · Click gather / strike', VIEW.width - 137, VIEW.height - 46);
    ctx.fillText('E eat berry · 1/2/3 craft · H help', VIEW.width - 137, VIEW.height - 28);
  }
  // Toasts.
  world.toasts.forEach((toast, i) => {
    ctx.globalAlpha = Math.min(1, toast.left);
    ctx.fillStyle = 'rgba(12, 18, 12, 0.7)';
    const w = ctx.measureText(toast.text).width + 36;
    roundRect(ctx, VIEW.width / 2 - w / 2, 92 + i * 34, w, 26, 13);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(toast.text, VIEW.width / 2, 106 + i * 34);
    ctx.globalAlpha = 1;
  });
}

function drawTitle(ctx, world, player, time) {
  ctx.fillStyle = 'rgba(10, 16, 30, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('A SURVIVAL GAME  ·  MAKE.FUN', VIEW.width / 2, 168);
  ctx.fillStyle = '#fff';
  ctx.font = '700 84px Georgia, serif';
  ctx.fillText('EMBERFALL ISLE', VIEW.width / 2, 252);
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillText('Shipwrecked at dawn. Rescue comes in five days — if the isle lets you live that long.', VIEW.width / 2, 300);
  ctx.fillStyle = 'rgba(12, 18, 12, 0.72)';
  roundRect(ctx, VIEW.width / 2 - 330, 340, 660, 190, 14);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '600 15px system-ui, sans-serif';
  const lines = [
    'Gather wood, stone, fibre and berries — click a tree, a rock or a bush.',
    'Craft a campfire (1), a shelter (2) and a spear (3). Fire keeps the wolves away.',
    'Eat berries with E. Hunger falls faster at night, and the cold bites without fire.',
    'Survive 5 days and nights. At dawn on day 6 the rescue boat arrives.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 372 + i * 30));
  ctx.fillStyle = '#ffd166';
  ctx.font = '700 22px Georgia, serif';
  const blink = 0.6 + 0.4 * Math.sin(time * 3);
  ctx.globalAlpha = blink;
  ctx.fillText('CLICK OR PRESS ENTER TO BEGIN', VIEW.width / 2, 586);
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText('WASD / arrows to move · mouse to gather and fight · H for help · M to mute', VIEW.width / 2, 622);
}

function drawEndScreen(ctx, world, player, won) {
  ctx.fillStyle = won ? 'rgba(10, 40, 26, 0.55)' : 'rgba(30, 8, 8, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = '700 64px Georgia, serif';
  ctx.fillText(won ? 'RESCUED!' : 'THE ISLE CLAIMS YOU', VIEW.width / 2, 280);
  ctx.fillStyle = '#fff';
  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillText(
    won ? 'The boat found Mara at dawn on day six — alive, fed, and a little bit legendary.'
      : 'Mara’s fire went out on the isle. The wolves keep the story now.',
    VIEW.width / 2, 330,
  );
  ctx.fillStyle = 'rgba(12, 18, 12, 0.72)';
  roundRect(ctx, VIEW.width / 2 - 250, 370, 500, 150, 14);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText(`SCORE  ${world.score}`, VIEW.width / 2, 404);
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillText(`Days survived: ${world.day}  ·  Gathered: ${world.gathered}  ·  Wolves driven off: ${world.wolvesSlain}  ·  Built: ${world.built}`, VIEW.width / 2, 438);
  ctx.fillText(`Berries eaten: ${world.berriesEaten}`, VIEW.width / 2, 468);
  ctx.fillStyle = '#ffd166';
  ctx.font = '700 20px Georgia, serif';
  const blink = 0.78 + 0.22 * Math.sin(Date.now() / 300);
  ctx.globalAlpha = blink;
  ctx.fillText('PRESS R TO PLAY AGAIN', VIEW.width / 2, 580);
  ctx.globalAlpha = 1;
  void player;
}

export function drawHelpOverlay(ctx) {
  ctx.fillStyle = 'rgba(8, 12, 8, 0.78)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = '700 34px Georgia, serif';
  ctx.fillText('HOW TO SURVIVE', VIEW.width / 2, 190);
  ctx.fillStyle = '#fff';
  ctx.font = '600 16px system-ui, sans-serif';
  const lines = [
    'Move — WASD or arrow keys. Gather — click a tree, rock or bush, or walk close and click.',
    'Fight — click a wolf (a spear hits much harder). Eat — E eats a berry (+25 hunger).',
    'Build — 1 campfire (5 wood + 3 stone): light and warmth, wolves will not cross it.',
    '2 shelter (8 wood + 4 fibre): rest beside it to heal. 3 spear (3 wood + 2 fibre).',
    'Night — hunger drains faster and the cold bites away from fire. Wolves hunt from dusk.',
    'Win — stay alive until dawn on day 6, when the rescue boat arrives.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 250 + i * 34));
  ctx.fillStyle = '#ffd166';
  ctx.font = '700 18px Georgia, serif';
  ctx.fillText('PRESS H TO CLOSE', VIEW.width / 2, 500);
}

// Draw one frame. `camera` is the top-left of the viewport in world space.
export function render(ctx, world, player, camera, screen, time, showHelp) {
  ctx.save();
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawIsland(ctx, world, camera, time);
  // Structures and resources, sorted so nearer things draw over farther ones.
  const drawables = [];
  for (const resource of world.resources) {
    if (resource.hits > 0) drawables.push({ y: resource.y, draw: () => {
      if (resource.kind === 'tree') drawTree(ctx, resource, time);
      else if (resource.kind === 'rock') drawRock(ctx, resource);
      else drawBush(ctx, resource, time);
    } });
  }
  for (const structure of world.structures) {
    drawables.push({ y: structure.y, draw: () => {
      if (structure.kind === 'campfire') drawCampfire(ctx, structure, time);
      else drawShelter(ctx, structure);
    } });
  }
  for (const wolf of world.wolves) {
    if (wolf.health > 0) drawables.push({ y: wolf.y, draw: () => drawWolf(ctx, wolf, time) });
  }
  drawables.push({ y: player.y, draw: () => drawPlayer(ctx, player, time) });
  drawables.sort((a, b) => a.y - b.y);
  ctx.save();
  ctx.translate(-camera.x, -camera.y);
  for (const item of drawables) item.draw();
  ctx.restore();
  drawParticles(ctx, world, camera);
  drawNightOverlay(ctx, world, player, camera);
  drawHud(ctx, world, player, screen);
  if (screen === SCREEN_TITLE) drawTitle(ctx, world, player, time);
  if (screen === SCREEN_OVER) drawEndScreen(ctx, world, player, false);
  if (screen === SCREEN_WIN) drawEndScreen(ctx, world, player, true);
  if (showHelp && screen === SCREEN_PLAY) drawHelpOverlay(ctx);
  ctx.restore();
}

export function cameraFor(player) {
  return {
    x: Math.max(0, Math.min(2200 - VIEW.width, player.x - VIEW.width / 2)),
    y: Math.max(0, Math.min(1600 - VIEW.height, player.y - VIEW.height / 2)),
  };
}

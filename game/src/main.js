// Emberfall Isle — the game loop: screens, input, the clock and the frame.
// Loads the world, the player and the renderer, and hands the browser one
// canvas that plays with no network request.
import { VIEW } from './config.js';
import { createPlayer, attack, eatBerry, gatherTick, movePlayer, startGather, stepNeeds } from './player.js';
import { craft } from './crafting.js';
import { stepWolves } from './wolves.js';
import { createWorld, daylight, stepWorld } from './world.js';
import { makeRandom } from './random.js';
import { attachInput, consumeClick, consumePress, createInput, endFrame, moveVector } from './input.js';
import { createAudio, playSound } from './audio.js';
import { cameraFor, render, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '7') || 7;
const shotName = params.get('shot');
const random = makeRandom(seed * 7919 + 13);

let world = createWorld(seed);
let player = createPlayer();
let screen = SCREEN_TITLE;
let showHelp = false;
let moveTarget = null;
let time = 0;
let last = performance.now();
let announced = '';

const input = createInput();
attachInput(input, canvas);
const audio = createAudio();

function setScreen(next) {
  screen = next;
  if (next === SCREEN_OVER) playSound(audio, 'lose');
  if (next === SCREEN_WIN) playSound(audio, 'win');
}

function resetGame() {
  world = createWorld(seed);
  player = createPlayer();
  moveTarget = null;
  showHelp = false;
  setScreen(SCREEN_TITLE);
  announce('Emberfall Isle. Press Enter or click to begin.');
}

function announce(text) {
  if (text === announced) return;
  announced = text;
  status.textContent = text;
}

function startGame() {
  setScreen(SCREEN_PLAY);
  announce(`Day 1. Gather wood, stone and berries. Rescue in 5 days. Health ${Math.ceil(player.health)}, hunger ${Math.ceil(player.hunger)}.`);
}

// A canvas click: the craft bar crafts, a wolf is struck, a resource is
// gathered, otherwise the player walks to the spot that was clicked.
function handleClick() {
  const x = input.mouse.x;
  const y = input.mouse.y;
  if (y > VIEW.height - 62 && y < VIEW.height - 12 && x > VIEW.width / 2 - 165 && x < VIEW.width / 2 + 171) {
    const index = Math.floor((x - (VIEW.width / 2 - 165)) / 112);
    const names = ['campfire', 'shelter', 'spear'];
    if (names[index] && craft(player, world, names[index])) playSound(audio, 'craft');
    return;
  }
  const camera = cameraFor(player);
  const wx = x + camera.x;
  const wy = y + camera.y;
  const wolf = world.wolves.find((w) => w.health > 0 && Math.hypot(w.x - wx, w.y - wy) < 46);
  if (wolf) {
    player.facing = Math.atan2(wolf.y - player.y, wolf.x - player.x);
    attack(player, world);
    playSound(audio, 'chop');
    return;
  }
  const resource = world.resources.find((r) => r.hits > 0 && Math.hypot(r.x - wx, r.y - wy) < 52);
  if (resource) {
    moveTarget = { x: resource.x, y: resource.y, gather: resource };
    return;
  }
  moveTarget = { x: wx, y: wy, gather: null };
}

function step(dt) {
  const events = stepWorld(world, dt, random);
  if (events & 4) {
    setScreen(SCREEN_WIN);
    return;
  }
  stepNeeds(player, world, dt);
  stepWolves(player, world, dt);
  if (world.over) {
    setScreen(SCREEN_OVER);
    return;
  }
  const vector = moveVector(input);
  if (vector.dx !== 0 || vector.dy !== 0) {
    moveTarget = null;
    movePlayer(player, vector.dx, vector.dy, dt);
  } else if (moveTarget) {
    const dx = moveTarget.x - player.x;
    const dy = moveTarget.y - player.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 24) {
      if (moveTarget.gather && moveTarget.gather.hits > 0) {
        if (!player.gatherTarget) startGather(player, world);
      } else {
        moveTarget = null;
      }
    } else {
      movePlayer(player, dx, dy, dt);
    }
  }
  if (player.gatherTarget) {
    const before = player.inventory.wood + player.inventory.stone + player.inventory.berries;
    const got = gatherTick(player, world, dt);
    const after = player.inventory.wood + player.inventory.stone + player.inventory.berries;
    if (got) playSound(audio, got.kind === 'wood' || got.kind === 'stone' ? 'chop' : 'pickup');
    void before;
    void after;
  }
  if (consumePress(input, 'e')) {
    if (eatBerry(player, world)) playSound(audio, 'eat');
  }
  if (consumePress(input, '1')) {
    if (craft(player, world, 'campfire')) playSound(audio, 'craft');
  }
  if (consumePress(input, '2')) {
    if (craft(player, world, 'shelter')) playSound(audio, 'craft');
  }
  if (consumePress(input, '3')) {
    if (craft(player, world, 'spear')) playSound(audio, 'craft');
  }
  if (consumeClick(input)) handleClick();
  if (consumePress(input, 'h')) showHelp = !showHelp;
  if (consumePress(input, 'm')) audio.muted = !audio.muted;
  if (player.gatherTarget) {
    const target = player.gatherTarget;
    player.facing = Math.atan2(target.y - player.y, target.x - player.x);
  }
  announce(`Day ${world.day}, ${world.isNight ? 'night' : 'day'}. Health ${Math.ceil(player.health)}, hunger ${Math.ceil(player.hunger)}, score ${world.score}.`);
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  time += dt;
  if (screen === SCREEN_TITLE) {
    if (consumePress(input, 'enter') || consumeClick(input)) startGame();
    // The title lives over the island as it is: the world clock stays put
    // until the player starts, so idling on the title can never end the game.
  } else if (screen === SCREEN_PLAY) {
    if (consumePress(input, 'enter')) {
      // Enter pauses nothing; it only starts from the title.
    }
    step(dt);
  } else if (screen === SCREEN_OVER || screen === SCREEN_WIN) {
    if (consumePress(input, 'r') || consumeClick(input)) resetGame();
  }
  const camera = cameraFor(player);
  render(ctx, world, player, camera, screen, time, showHelp);
  endFrame(input);
  requestAnimationFrame(frame);
}

// A ?shot= URL stages a real played scene instead of the title screen, so
// screenshots are renders of the game's own code at a fixed seed. Without
// one, the game opens on the title screen over a fresh island.
if (shotName) {
  const staged = stageShot(shotName, world, player, seed);
  screen = staged.screen;
  window.__emberShot = { shot: shotName, screen, score: staged.best, day: world.day };
} else {
  resetGame();
}

// A small handle for the headless playtest: it reads the live state and can
// start, reset or step the game from the test driver.
window.__ember = {
  get world() { return world; },
  get player() { return player; },
  get screen() { return screen; },
  get time() { return time; },
  start: startGame,
  reset: resetGame,
  step: (dt) => step(dt),
};
requestAnimationFrame(frame);

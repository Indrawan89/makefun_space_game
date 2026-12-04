// The game loop: title → play → win/lose, plus the ?shot= hook the
// screenshot scenes use. In shot mode the world is staged synchronously
// and drawn once; in play mode a fixed-step loop drives the world and
// the sounds follow the events each tick raises.

import { CONFIG } from './config.js';
import { createWorld, stepWorld } from './world.js';
import { createInput, clearEdgeFlags } from './input.js';
import { createAudio } from './audio.js';
import { drawGame } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number.parseInt(params.get('seed') ?? '7', 10) || 7;

const audio = createAudio();
const input = createInput(canvas);

/** Play the sounds for one tick's events. */
function soundFor(events) {
  for (const event of events) {
    if (event === 'scan') audio.playScanBlip();
    else if (event === 'discover') audio.playDiscoveryChime();
    else if (event === 'collect') audio.playCollectPing();
    else if (event === 'alarm') audio.playAlarm();
    else if (event === 'win') audio.playWinFanfare();
    else if (event === 'lose') audio.playLoseDrone();
  }
}

// --- Screenshot mode: stage the scene, draw one frame, stop. ---------
if (shotName) {
  const world = stageShot(shotName, seed);
  // A fixed clock keeps the blink states identical every staging.
  drawGame(ctx, world, 1000, false);
  document.title = `shot-ready:${shotName}`;
  window.__shotDone = true;
} else {
  // --- Play mode: the live game. ------------------------------------
  let world = createWorld(seed);
  let last = performance.now();
  let acc = 0;
  const DT = 1 / 60;

  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    const thrusting = Math.hypot(input.thrustX, input.thrustY) > 0.05;

    if (world.state === 'title') {
      if (input.start) {
        audio.unlock();
        world.state = 'play';
      }
      drawGame(ctx, world, now, false);
      clearEdgeFlags(input);
      return;
    }

    if (world.state === 'win' || world.state === 'lose') {
      if (input.restart) {
        world = createWorld(seed);
        world.state = 'title';
      }
      drawGame(ctx, world, now, false);
      clearEdgeFlags(input);
      return;
    }

    acc += elapsed;
    while (acc >= DT) {
      stepWorld(world, input, DT);
      soundFor(world.events);
      acc -= DT;
      if (world.state !== 'play') break;
    }
    clearEdgeFlags(input);
    drawGame(ctx, world, now, thrusting);
  }

  requestAnimationFrame(frame);
}

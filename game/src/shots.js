// The autopilot that stages screenshot scenes. It plays the real rules:
// the same stepWorld, scanPulse and collectAt a human pilot uses, driven
// by a simple route controller, stepped in fixed ticks from a fixed seed.
// A staged frame is therefore a genuine moment of play, never a painting.

import { CONFIG } from './config.js';
import { createWorld, stepWorld, surveyProgress } from './world.js';

/** A route controller: fly at the next uncharted planet, or the station when the tanks run low. */
function autopilotInput(world) {
  const ship = world.ship;
  let tx;
  let ty;
  if (ship.fuel < 30) {
    tx = world.station.x;
    ty = world.station.y;
  } else {
    let best = null;
    let bestD = Infinity;
    for (const planet of world.planets) {
      if (planet.surveyed) continue;
      const d = Math.hypot(planet.x - ship.x, planet.y - ship.y);
      if (d < bestD) {
        bestD = d;
        best = planet;
      }
    }
    if (!best) {
      tx = ship.x;
      ty = ship.y;
    } else {
      tx = best.x;
      ty = best.y;
    }
  }
  // Proportional controller: aim for a velocity toward the target, capped,
  // easing off as the ship closes in, and brake when overshooting. The
  // autopilot flies at a surveyor's cruise, not flat out, so a staged run
  // takes about as long as a careful human pilot's.
  const dx = tx - ship.x;
  const dy = ty - ship.y;
  const d = Math.hypot(dx, dy);
  const want = Math.min(120, d * 0.9);
  const wantVx = d > 1 ? (dx / d) * want : 0;
  const wantVy = d > 1 ? (dy / d) * want : 0;
  let ax = (wantVx - ship.vx) * 1.4;
  let ay = (wantVy - ship.vy) * 1.4;
  const mag = Math.hypot(ax, ay);
  if (mag > CONFIG.ship.thrust) {
    ax = (ax / mag) * CONFIG.ship.thrust;
    ay = (ay / mag) * CONFIG.ship.thrust;
  }
  const thrustX = mag > 8 ? ax / CONFIG.ship.thrust : 0;
  const thrustY = mag > 8 ? ay / CONFIG.ship.thrust : 0;

  // Scan whenever a planet is in pulse range with something hidden;
  // collect whenever a revealed find is close enough to touch.
  let scan = false;
  let collect = false;
  for (const planet of world.planets) {
    const pd = Math.hypot(planet.x - ship.x, planet.y - ship.y);
    if (pd <= CONFIG.scan.range + planet.radius && planet.finds.some((f) => !f.revealed)) scan = true;
    if (pd <= planet.radius + CONFIG.collectMargin && planet.finds.some((f) => f.revealed && !f.collected)) collect = true;
  }
  return { thrustX, thrustY, scan, collect };
}

/** The four staged scenes, each a target of play, not a picture. */
const SCENES = {
  // Eight seconds in: first planet in range, first find in the log.
  start: { seconds: 8, untilWin: false },
  // Twenty-six seconds in: two planets charted, credits on the board.
  play: { seconds: 26, untilWin: false },
  // Seventy seconds in: most of the map charted, log full of finds.
  survey: { seconds: 70, untilWin: false },
  // Played through to the win screen, however long the route takes.
  end: { seconds: 175, untilWin: true },
};

/**
 * Stage one named scene from a seed and return the world at that moment.
 * The world is stepped in fixed 1/60s ticks; nothing here uses wall time,
 * so the same scene and seed always stage the same frame.
 */
export function stageShot(name, seed) {
  const scene = SCENES[name] ?? SCENES.play;
  const world = createWorld(seed);
  world.state = 'play';
  const dt = 1 / 60;
  const steps = Math.round(scene.seconds / dt);
  for (let i = 0; i < steps; i++) {
    if (world.state !== 'play') break;
    if (scene.untilWin && surveyProgress(world) >= 7) break;
    stepWorld(world, autopilotInput(world), dt);
  }
  // The win screen needs the state to have settled; the loop above stops
  // the tick the seventh planet is charted, which is exactly the win tick.
  return world;
}

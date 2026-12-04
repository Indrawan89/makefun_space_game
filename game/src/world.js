// The survey simulation: one world, one fixed clock, no rendering here.
// createWorld builds the map from a seed; stepWorld advances it one tick;
// scanPulse and collectAt are the two verbs the pilot uses on a planet;
// surveyProgress counts the charted planets for the HUD and the win check.

import { CONFIG, PLANET_DEFS, TEXT } from './config.js';
import { mulberry32, range, intIn } from './random.js';

/** Build a fresh survey run. The seed fixes every planet, star and find. */
export function createWorld(seed) {
  const rng = mulberry32(seed);
  const margin = 260;

  // Scatter the planets so no two sit on top of each other and none
  // crowds the station at the west edge of the map.
  const placed = [];
  const planets = PLANET_DEFS.map((def, index) => {
    let x = 0;
    let y = 0;
    for (let tries = 0; tries < 200; tries++) {
      x = range(rng, margin, CONFIG.worldWidth - margin);
      y = range(rng, margin, CONFIG.worldHeight - margin);
      const clearOfStation = Math.hypot(x - 300, y - 800) > 420;
      const clearOfOthers = placed.every(
        (p) => Math.hypot(x - p.x, y - p.y) > 430,
      );
      if (clearOfStation && clearOfOthers) break;
    }
    const planet = {
      id: index,
      name: def.name,
      color: def.color,
      dark: def.dark,
      ring: def.ring,
      fuelGiant: !!def.fuelGiant,
      x,
      y,
      radius: intIn(rng, 44, 66),
      // Surface speckle, seeded so the planet always looks the same.
      spots: Array.from({ length: 9 }, () => ({
        dx: range(rng, -0.6, 0.6),
        dy: range(rng, -0.6, 0.6),
        r: range(rng, 0.06, 0.16),
      })),
      finds: def.finds.map((f) => ({
        kind: f.kind,
        label: f.label,
        credits: f.credits,
        revealed: false,
        collected: false,
      })),
      surveyed: false,
      beacon: false, // an anomaly find lights this planet's beacon
    };
    placed.push(planet);
    return planet;
  });

  // Three parallax star layers, each star a fixed point in the world.
  const starLayers = [0.25, 0.5, 0.85].map((depth, layer) => ({
    depth,
    stars: Array.from({ length: 90 + layer * 40 }, () => ({
      x: range(rng, 0, CONFIG.worldWidth),
      y: range(rng, 0, CONFIG.worldHeight),
      r: range(rng, 0.6, 1.6 + layer * 0.7),
      warm: rng() < 0.3,
      twinkle: range(rng, 0, Math.PI * 2),
    })),
  }));

  return {
    seed,
    time: 0,
    timeLeft: CONFIG.runSeconds,
    state: 'title', // title | play | win | lose
    loseReason: null,
    ship: {
      x: 300,
      y: 800,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      fuel: CONFIG.fuel.max,
    },
    station: { x: 300, y: 800, radius: 46 },
    planets,
    starLayers,
    credits: 0,
    log: [],
    scanCooldown: 0,
    scanRings: [], // expanding rings, {x, y, age}
    particles: [], // bursts, {x, y, vx, vy, age, life, color}
    strandedTime: 0,
    alarmOn: false,
    beaconTarget: null, // planet id an anomaly pointed at, or null
    events: [], // this tick's sounds: 'scan' | 'discover' | 'collect' | 'alarm' | 'win' | 'lose'
  };
}

/** Distance between two points. */
function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** Append a line to the discovery log, newest first, capped. */
export function addLogEntry(world, text) {
  world.log.unshift({ text, at: Math.round(world.time) });
  if (world.log.length > CONFIG.logLines) world.log.length = CONFIG.logLines;
}

/** How many of the seven planets are fully charted. */
export function surveyProgress(world) {
  return world.planets.filter((p) => p.surveyed).length;
}

/** The nearest planet with uncharted finds, or null when all are done. */
function nearestUncharted(world) {
  let best = null;
  let bestD = Infinity;
  for (const p of world.planets) {
    if (p.surveyed) continue;
    const d = dist(world.ship.x, world.ship.y, p.x, p.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

/** The nearest planet with a revealed find waiting to be collected. */
function nearestCollectable(world) {
  let best = null;
  let bestD = Infinity;
  for (const p of world.planets) {
    const waiting = p.finds.some((f) => f.revealed && !f.collected);
    if (!waiting) continue;
    const d = dist(world.ship.x, world.ship.y, p.x, p.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

/** A burst of sparks at a point, for a discovery landing. */
function burst(world, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + 0.3;
    const speed = 60 + (i % 5) * 26;
    world.particles.push({
      x,
      y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      age: 0,
      life: 0.7 + (i % 3) * 0.15,
      color,
    });
  }
}

/**
 * Fire the scan pulse. Every planet inside the ring gives up its next
 * hidden find, which the pilot still has to fly in and collect.
 */
export function scanPulse(world) {
  if (world.state !== 'play') return [];
  if (world.scanCooldown > 0) return [];
  if (world.ship.fuel < CONFIG.fuel.scanCost) return [];
  world.ship.fuel -= CONFIG.fuel.scanCost;
  world.scanCooldown = CONFIG.scan.cooldownSeconds;
  world.scanRings.push({ x: world.ship.x, y: world.ship.y, age: 0 });
  world.events.push('scan');
  const revealed = [];
  for (const planet of world.planets) {
    if (dist(world.ship.x, world.ship.y, planet.x, planet.y) > CONFIG.scan.range + planet.radius) continue;
    const hidden = planet.finds.find((f) => !f.revealed);
    if (!hidden) continue;
    hidden.revealed = true;
    revealed.push({ planet: planet.name, kind: hidden.kind, label: hidden.label });
    addLogEntry(world, `Scan: ${hidden.label} — ${planet.name}`);
    burst(world, planet.x, planet.y, planet.color, 10);
  }
  if (revealed.length > 0) world.events.push('discover');
  return revealed;
}

/**
 * Collect the revealed find of a planet close enough to touch.
 * A relic tops the tanks up; an anomaly lights a beacon on the farthest
 * uncharted planet, pointing the next leg of the route.
 */
export function collectAt(world) {
  if (world.state !== 'play') return null;
  const planet = nearestCollectable(world);
  if (!planet) return null;
  if (dist(world.ship.x, world.ship.y, planet.x, planet.y) > planet.radius + CONFIG.collectMargin) return null;
  const find = planet.finds.find((f) => f.revealed && !f.collected);
  if (!find) return null;
  find.collected = true;
  world.credits += find.credits;
  world.events.push('collect');
  burst(world, world.ship.x, world.ship.y, '#ffd34d', 16);
  if (find.kind === 'relic') {
    world.ship.fuel = Math.min(CONFIG.fuel.max, world.ship.fuel + CONFIG.relicFuelBonus);
    addLogEntry(world, `Relic: ${find.label} — +${find.credits} cr, +${CONFIG.relicFuelBonus} fuel`);
  } else if (find.kind === 'anomaly') {
    addLogEntry(world, `Anomaly: ${find.label} — +${find.credits} cr`);
    const far = world.planets
      .filter((p) => !p.surveyed && p !== planet)
      .sort((a, b) => dist(world.ship.x, world.ship.y, b.x, b.y) - dist(world.ship.x, world.ship.y, a.x, a.y))[0];
    if (far) {
      far.beacon = true;
      world.beaconTarget = far.id;
      addLogEntry(world, `Beacon lit: ${far.name} glows on the far edge`);
    }
  } else {
    addLogEntry(world, `Collected: ${find.label} — +${find.credits} cr`);
  }
  if (planet.finds.every((f) => f.collected)) {
    planet.surveyed = true;
    addLogEntry(world, `${planet.name} charted ${surveyProgress(world)}/7`);
    if (surveyProgress(world) >= 7) {
      world.state = 'win';
      world.events.push('win');
      addLogEntry(world, 'All seven planets charted — survey complete');
    }
  }
  return { planet: planet.name, kind: find.kind, label: find.label };
}

/** Is the ship close enough to a refill source to take on fuel? */
function refillRate(world) {
  if (dist(world.ship.x, world.ship.y, world.station.x, world.station.y) <= CONFIG.stationDockRadius) {
    return CONFIG.fuel.stationRefillPerSecond;
  }
  for (const planet of world.planets) {
    if (!planet.fuelGiant) continue;
    if (dist(world.ship.x, world.ship.y, planet.x, planet.y) <= planet.radius + CONFIG.giantDockMargin) {
      return CONFIG.fuel.giantRefillPerSecond;
    }
  }
  return 0;
}

/**
 * Advance the world one fixed tick. `input` is {thrustX, thrustY, scan,
 * collect} for this tick; the caller clears the edge flags after each tick.
 */
export function stepWorld(world, input, dt) {
  world.events.length = 0;
  if (world.state !== 'play') return;
  world.time += dt;
  world.timeLeft -= dt;
  if (world.scanCooldown > 0) world.scanCooldown -= dt;

  const ship = world.ship;
  const thrustMag = Math.min(1, Math.hypot(input.thrustX, input.thrustY));
  if (thrustMag > 0.05 && ship.fuel > 0) {
    const ax = (input.thrustX / Math.max(1, Math.hypot(input.thrustX, input.thrustY))) * CONFIG.ship.thrust * thrustMag;
    const ay = (input.thrustY / Math.max(1, Math.hypot(input.thrustX, input.thrustY))) * CONFIG.ship.thrust * thrustMag;
    ship.vx += ax * dt;
    ship.vy += ay * dt;
    ship.fuel = Math.max(0, ship.fuel - CONFIG.fuel.thrustPerSecond * thrustMag * dt);
    const targetAngle = Math.atan2(ay, ax);
    let diff = targetAngle - ship.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    ship.angle += Math.max(-CONFIG.ship.turnRate * dt, Math.min(CONFIG.ship.turnRate * dt, diff));
  }

  // Drag and the speed cap, then move, then bounce softly off the map edge.
  const dragFactor = Math.exp(-CONFIG.ship.drag * dt);
  ship.vx *= dragFactor;
  ship.vy *= dragFactor;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > CONFIG.ship.maxSpeed) {
    ship.vx = (ship.vx / speed) * CONFIG.ship.maxSpeed;
    ship.vy = (ship.vy / speed) * CONFIG.ship.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  const edge = 40;
  if (ship.x < edge) { ship.x = edge; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > CONFIG.worldWidth - edge) { ship.x = CONFIG.worldWidth - edge; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < edge) { ship.y = edge; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > CONFIG.worldHeight - edge) { ship.y = CONFIG.worldHeight - edge; ship.vy = -Math.abs(ship.vy) * 0.5; }

  // Refill, or drift toward the ADRIFT clock when the tanks are dry.
  const refill = refillRate(world);
  if (refill > 0) {
    ship.fuel = Math.min(CONFIG.fuel.max, ship.fuel + refill * dt);
    world.strandedTime = 0;
  } else if (ship.fuel <= 0) {
    const farFromStation = dist(ship.x, ship.y, world.station.x, world.station.y) > CONFIG.stationSafeRadius;
    if (farFromStation) {
      world.strandedTime += dt;
      if (world.strandedTime >= CONFIG.strandedSeconds) {
        world.state = 'lose';
        world.loseReason = 'adrift';
        world.events.push('lose');
        addLogEntry(world, TEXT.loseAdrfitTitle + ' — out of fuel, far from help');
        return;
      }
    }
  } else {
    world.strandedTime = 0;
  }

  if (input.scan) scanPulse(world);
  if (input.collect) collectAt(world);

  const lowFuel = ship.fuel <= CONFIG.fuel.lowAt;
  if (lowFuel && !world.alarmOn) world.events.push('alarm');
  world.alarmOn = lowFuel;

  for (const ring of world.scanRings) ring.age += dt;
  world.scanRings = world.scanRings.filter((r) => r.age < CONFIG.scan.ringLifetimeSeconds);
  for (const p of world.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.96;
    p.vy *= 0.96;
  }
  world.particles = world.particles.filter((p) => p.age < p.life);

  if (world.timeLeft <= 0) {
    world.timeLeft = 0;
    if (world.state === 'play') {
      world.state = 'lose';
      world.loseReason = 'time';
      world.events.push('lose');
      addLogEntry(world, TEXT.loseTimeTitle + ' — the survey window closed');
    }
  }
}

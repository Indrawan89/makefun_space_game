// Everything the eye sees: the starfield, the planets, the ship, the
// station, the scan rings and the whole interface — HUD, log panel,
// hints, title and end screens. Rendering never touches the simulation;
// it only reads the world and the clock.

import { CONFIG, TEXT } from './config.js';
import { surveyProgress } from './world.js';

/** Clamp a camera so the view never shows past the map's edge. */
function cameraFor(world) {
  const w = CONFIG.viewWidth;
  const h = CONFIG.viewHeight;
  const halfW = w / 2;
  const halfH = h / 2;
  const x = Math.max(halfW, Math.min(CONFIG.worldWidth - halfW, world.ship.x));
  const y = Math.max(halfH, Math.min(CONFIG.worldHeight - halfH, world.ship.y));
  return { x, y };
}

/** Draw the deep-space backdrop: gradient, two nebulae, parallax stars. */
function drawBackdrop(ctx, world, cam, now) {
  const w = CONFIG.viewWidth;
  const h = CONFIG.viewHeight;
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, CONFIG.palette.spaceTop);
  grad.addColorStop(1, CONFIG.palette.spaceBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Two soft nebula blobs, fixed in the world so they drift with the map.
  const neb = (x, y, r, color) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  neb(700 - cam.x * 0.4 + 320, 420 - cam.y * 0.4 + 200, 420, CONFIG.palette.nebulaA);
  neb(1800 - cam.x * 0.4 + 320, 1100 - cam.y * 0.4 + 200, 520, CONFIG.palette.nebulaB);

  for (const layer of world.starLayers) {
    for (const star of layer.stars) {
      const sx = star.x - cam.x * layer.depth + w / 2 - 0;
      const sy = star.y - cam.y * layer.depth + h / 2;
      // Wrap stars around the view so the field never runs out.
      const wx = ((sx % w) + w) % w;
      const wy = ((sy % h) + h) % h;
      const tw = 0.55 + 0.45 * Math.sin(now / 700 + star.twinkle);
      ctx.globalAlpha = tw;
      ctx.fillStyle = star.warm ? CONFIG.palette.starWarm : CONFIG.palette.starWhite;
      ctx.beginPath();
      ctx.arc(wx, wy, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

/** A small panel with a soft edge, for HUD blocks and the log. */
function panel(ctx, x, y, w, h) {
  ctx.fillStyle = CONFIG.palette.hudPanel;
  ctx.strokeStyle = CONFIG.palette.hudEdge;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
}

/** The station: a ringed dock with a blinking beacon light. */
function drawStation(ctx, world, cam, now) {
  const sx = world.station.x - cam.x + CONFIG.viewWidth / 2;
  const sy = world.station.y - cam.y + CONFIG.viewHeight / 2;
  const r = world.station.radius;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.strokeStyle = CONFIG.palette.stationRing;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = CONFIG.palette.stationHull;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2c3e5e';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
  ctx.fill();
  const blink = Math.sin(now / 350) > 0;
  ctx.fillStyle = blink ? '#ff5d5d' : '#7a2a2a';
  ctx.beginPath();
  ctx.arc(0, -r - 8, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = CONFIG.palette.hudText;
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(TEXT.stationName, 0, r + 24);
  ctx.restore();
}

/** One planet: shaded sphere, surface speckle, ring where it has one. */
function drawPlanet(ctx, planet, cam, now) {
  const px = planet.x - cam.x + CONFIG.viewWidth / 2;
  const py = planet.y - cam.y + CONFIG.viewHeight / 2;
  const r = planet.radius;
  ctx.save();
  ctx.translate(px, py);
  if (planet.ring) {
    ctx.strokeStyle = 'rgba(220, 230, 255, 0.5)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.7, r * 0.45, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  const g = ctx.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.1, 0, 0, r);
  g.addColorStop(0, planet.color);
  g.addColorStop(1, planet.dark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  for (const spot of planet.spots) {
    ctx.beginPath();
    ctx.arc(spot.dx * r, spot.dy * r, spot.r * r, 0, Math.PI * 2);
    ctx.fill();
  }
  // A beacon pulses on a planet an anomaly pointed at.
  if (planet.beacon) {
    const pulse = 0.5 + 0.5 * Math.sin(now / 300);
    ctx.strokeStyle = `rgba(255, 211, 77, ${0.35 + 0.5 * pulse})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r + 12 + pulse * 6, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Surveyed planets wear a small gold tick.
  if (planet.surveyed) {
    ctx.strokeStyle = CONFIG.palette.hudGold;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-10, 2);
    ctx.lineTo(-2, 10);
    ctx.lineTo(14, -8);
    ctx.stroke();
  }
  ctx.fillStyle = CONFIG.palette.hudText;
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(planet.name.toUpperCase(), 0, -r - 12);
  const waiting = planet.finds.filter((f) => f.revealed && !f.collected).length;
  if (waiting > 0) {
    ctx.fillStyle = CONFIG.palette.hudGold;
    ctx.font = 'bold 12px monospace';
    ctx.fillText(`${waiting} find${waiting > 1 ? 's' : ''} — press E`, 0, r + 22);
  }
  ctx.restore();
}

/** The survey ship: a dart with a trim stripe and a thrust flame. */
export function drawShip(ctx, world, cam, thrusting, now) {
  const ship = world.ship;
  const sx = ship.x - cam.x + CONFIG.viewWidth / 2;
  const sy = ship.y - cam.y + CONFIG.viewHeight / 2;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle);
  if (thrusting) {
    const flick = 14 + 6 * Math.sin(now / 55);
    ctx.fillStyle = CONFIG.palette.shipFlame;
    ctx.beginPath();
    ctx.moveTo(-12, 5);
    ctx.lineTo(-12 - flick, 0);
    ctx.lineTo(-12, -5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = CONFIG.palette.shipBody;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, 10);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, -10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = CONFIG.palette.shipTrim;
  ctx.fillRect(-2, -2, 8, 4);
  ctx.restore();
}

/** Expanding scan rings and discovery sparks. */
function drawEffects(ctx, world, cam) {
  for (const ring of world.scanRings) {
    const progress = ring.age / CONFIG.scan.ringLifetimeSeconds;
    const rx = ring.x - cam.x + CONFIG.viewWidth / 2;
    const ry = ring.y - cam.y + CONFIG.viewHeight / 2;
    ctx.strokeStyle = `rgba(120, 220, 255, ${1 - progress})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(rx, ry, CONFIG.scan.range * progress, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const p of world.particles) {
    const alpha = 1 - p.age / p.life;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x - cam.x + CONFIG.viewWidth / 2, p.y - cam.y + CONFIG.viewHeight / 2, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** The top bar: fuel gauge, credits, clock, planets charted. */
function drawHud(ctx, world, now) {
  const w = CONFIG.viewWidth;
  panel(ctx, 16, 14, w - 32, 54);
  const y = 32;
  ctx.textBaseline = 'middle';

  // Fuel gauge.
  ctx.fillStyle = CONFIG.palette.hudDim;
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('FUEL', 30, y - 8);
  const fuelW = 210;
  const fuelFrac = world.ship.fuel / CONFIG.fuel.max;
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(30, y + 2, fuelW, 12);
  const lowFuel = world.ship.fuel <= CONFIG.fuel.lowAt;
  ctx.fillStyle = lowFuel && Math.sin(now / 200) > 0 ? '#ff8a8a' : CONFIG.palette.hudFuel;
  ctx.fillRect(30, y + 2, fuelW * fuelFrac, 12);
  ctx.fillStyle = CONFIG.palette.hudText;
  ctx.font = 'bold 16px monospace';
  ctx.fillText(`${Math.ceil(world.ship.fuel)}`, 248, y + 6);

  // Credits.
  ctx.fillStyle = CONFIG.palette.hudGold;
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`CREDITS ${world.credits}`, 330, y + 4);

  // Timer.
  const t = Math.max(0, Math.ceil(world.timeLeft));
  const mm = Math.floor(t / 60);
  const ss = String(t % 60).padStart(2, '0');
  ctx.fillStyle = t <= 30 ? '#ff8a8a' : CONFIG.palette.hudText;
  ctx.font = 'bold 20px monospace';
  ctx.fillText(`TIME ${mm}:${ss}`, 560, y + 4);

  // Planets charted.
  ctx.fillStyle = CONFIG.palette.hudText;
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`PLANETS ${surveyProgress(world)}/7`, w - 30, y + 4);
  ctx.textBaseline = 'alphabetic';

  // Warnings under the bar.
  let warn = null;
  if (world.strandedTime > 0) warn = TEXT.strandedWarning;
  else if (lowFuel) warn = TEXT.fuelAlarm;
  if (warn) {
    ctx.fillStyle = Math.sin(now / 200) > 0 ? '#ff8a8a' : '#ffb0b0';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(warn, w / 2, 92);
  }

  // Blinking SCAN prompt while the pulse is ready.
  if (world.scanCooldown <= 0 && world.state === 'play' && Math.sin(now / 400) > 0) {
    ctx.fillStyle = CONFIG.palette.hudGold;
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(TEXT.scanPrompt, w / 2, CONFIG.viewHeight - 52);
  }
}

/** The discovery log, newest first, down the right edge. */
function drawLog(ctx, world) {
  const w = CONFIG.viewWidth;
  const x = w - 316;
  const y = 84;
  const lineH = 20;
  const h = 34 + CONFIG.logLines * lineH;
  panel(ctx, x, y, 300, h);
  ctx.fillStyle = CONFIG.palette.hudGold;
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('— SHIP LOG —', x + 14, y + 22);
  ctx.font = '12px monospace';
  const rows = world.log.length > 0 ? world.log : [{ text: 'No finds yet. Scan near a planet.', at: 0 }];
  rows.forEach((entry, i) => {
    ctx.fillStyle = i === 0 ? CONFIG.palette.hudText : CONFIG.palette.hudDim;
    const line = entry.text.length > 34 ? entry.text.slice(0, 33) + '…' : entry.text;
    ctx.fillText(line, x + 14, y + 44 + i * lineH);
  });
}

/** The bottom hint line: the controls, always on screen while playing. */
function drawHints(ctx) {
  ctx.fillStyle = CONFIG.palette.hudDim;
  ctx.font = '12px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(TEXT.controls, CONFIG.viewWidth / 2, CONFIG.viewHeight - 18);
}

/** Title screen over a live starfield: name, fiction, controls. */
export function drawTitleScreen(ctx, world, now) {
  const w = CONFIG.viewWidth;
  const h = CONFIG.viewHeight;
  ctx.fillStyle = 'rgba(4, 8, 24, 0.55)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = CONFIG.palette.hudGold;
  ctx.font = 'bold 64px monospace';
  ctx.fillText(TEXT.gameTitle, w / 2, h / 2 - 84);
  ctx.fillStyle = CONFIG.palette.hudText;
  ctx.font = 'bold 26px monospace';
  ctx.fillText(TEXT.gameSubtitle, w / 2, h / 2 - 44);
  ctx.fillStyle = CONFIG.palette.hudDim;
  ctx.font = '16px monospace';
  ctx.fillText(TEXT.startLine, w / 2, h / 2 + 2);
  ctx.fillText(TEXT.controls, w / 2, h / 2 + 34);
  if (Math.sin(now / 400) > 0) {
    ctx.fillStyle = CONFIG.palette.hudText;
    ctx.font = 'bold 18px monospace';
    ctx.fillText('— PRESS ENTER OR CLICK TO LAUNCH —', w / 2, h / 2 + 92);
  }
}

/** Win/lose screen: the verdict, the run's numbers, restart hint. */
export function drawEndScreen(ctx, world) {
  const w = CONFIG.viewWidth;
  const h = CONFIG.viewHeight;
  ctx.fillStyle = 'rgba(4, 8, 24, 0.66)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  const win = world.state === 'win';
  ctx.fillStyle = win ? CONFIG.palette.hudGold : '#ff8a8a';
  ctx.font = 'bold 52px monospace';
  ctx.fillText(win ? TEXT.winTitle : world.loseReason === 'adrift' ? TEXT.loseAdrfitTitle : TEXT.loseTimeTitle, w / 2, h / 2 - 70);
  ctx.fillStyle = CONFIG.palette.hudText;
  ctx.font = '18px monospace';
  ctx.fillText(win ? TEXT.winLine : world.loseReason === 'adrift' ? TEXT.loseAdriftLine : TEXT.loseTimeLine, w / 2, h / 2 - 28);
  ctx.font = 'bold 22px monospace';
  ctx.fillText(`CREDITS ${world.credits}    PLANETS ${surveyProgress(world)}/7    TIME LEFT ${Math.max(0, Math.ceil(world.timeLeft))}s`, w / 2, h / 2 + 26);
  ctx.fillStyle = CONFIG.palette.hudDim;
  ctx.font = '15px monospace';
  ctx.fillText('Press R to fly again', w / 2, h / 2 + 70);
}

/** One frame: backdrop, station, planets, ship, effects, HUD, log, hints. */
export function drawGame(ctx, world, now, thrusting) {
  const cam = cameraFor(world);
  drawBackdrop(ctx, world, cam, now);
  drawStation(ctx, world, cam, now);
  for (const planet of world.planets) drawPlanet(ctx, planet, cam, now);
  drawEffects(ctx, world, cam);
  drawShip(ctx, world, cam, thrusting, now);
  drawHud(ctx, world, now);
  drawLog(ctx, world);
  drawHints(ctx);
  if (world.state === 'title') drawTitleScreen(ctx, world, now);
  if (world.state === 'win' || world.state === 'lose') drawEndScreen(ctx, world);
}

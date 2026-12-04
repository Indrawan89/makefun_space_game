// ASTRA DRIFT — Starlight Survey: every tunable number in one place.
// Nothing here is read from the network; the palette, the planets and the
// tuning all live in this file so a balance change touches one spot.

export const CONFIG = {
  // The survey map, in world pixels. The camera follows the ship inside it.
  worldWidth: 2400,
  worldHeight: 1600,

  // Canvas the game draws on.
  viewWidth: 1280,
  viewHeight: 800,

  // One run lasts three minutes; the clock is the second resource.
  runSeconds: 180,

  // The survey ship.
  ship: {
    radius: 14,
    thrust: 260, // px/s^2 while a thrust key is held
    maxSpeed: 250, // px/s
    drag: 0.55, // velocity kept per second while coasting (exponential)
    turnRate: 7, // radians/s the nose chases the velocity heading
  },

  // Fuel: thrust drinks it, the station and the gas giant refill it.
  fuel: {
    max: 100,
    thrustPerSecond: 5,
    scanCost: 3,
    stationRefillPerSecond: 30,
    giantRefillPerSecond: 15,
    lowAt: 25, // HUD alarm below this
  },

  // The scan pulse: one press, a ring out to this radius, fuel cost above.
  scan: {
    range: 280,
    cooldownSeconds: 1.2,
    ringLifetimeSeconds: 0.9,
  },

  // Collecting needs to be close: inside a planet's rim plus this margin.
  collectMargin: 52,

  // Out of fuel and far from help: this many seconds adrift ends the run.
  strandedSeconds: 5,
  stationSafeRadius: 520, // inside this, an empty tank is not yet fatal
  stationDockRadius: 150, // inside this, the tanks refill
  giantDockMargin: 60, // past a gas giant's rim, its tanks refill too

  // Credits each kind of find is worth.
  credits: {
    mineral: 60,
    anomaly: 120,
    relic: 150,
  },
  relicFuelBonus: 30, // a relic find also tops the tanks up by this much

  // How many log lines the side panel keeps.
  logLines: 7,

  // Palette: deep space, warm station lights, one colour per planet.
  palette: {
    spaceTop: '#070b1e',
    spaceBottom: '#0d1230',
    nebulaA: 'rgba(88, 60, 180, 0.20)',
    nebulaB: 'rgba(20, 120, 140, 0.16)',
    starWhite: '#ffffff',
    starWarm: '#ffe9b0',
    starCool: '#bcd6ff',
    hudPanel: 'rgba(4, 8, 24, 0.72)',
    hudEdge: 'rgba(140, 200, 255, 0.45)',
    hudText: '#dfeaff',
    hudDim: '#8fa3c8',
    hudGold: '#ffd34d',
    hudFuel: '#37e08a',
    hudFuelLow: '#ff5d5d',
    shipBody: '#e8eef7',
    shipTrim: '#ffb02e',
    shipFlame: '#ff9a3c',
    stationRing: '#ffd34d',
    stationHull: '#9fb4d8',
  },
};

// The seven survey targets. Names, colours and find tables are original;
// the gas giant Zephra is the one planet that also refills the tanks.
export const PLANET_DEFS = [
  {
    name: 'Virelia',
    color: '#e86a5a',
    dark: '#8e2f26',
    ring: false,
    finds: [
      { kind: 'mineral', label: 'Ferrite veins', credits: 60 },
      { kind: 'anomaly', label: 'Signal under the dust', credits: 120 },
    ],
  },
  {
    name: 'Kessho',
    color: '#7ec8f2',
    dark: '#2c5f86',
    ring: false,
    finds: [
      { kind: 'mineral', label: 'Glacier ice cores', credits: 60 },
      { kind: 'relic', label: 'Frozen beacon shard', credits: 150 },
    ],
  },
  {
    name: 'Tarnok',
    color: '#c98a4b',
    dark: '#6e4423',
    ring: true,
    finds: [
      { kind: 'mineral', label: 'Basalt plateaus', credits: 60 },
      { kind: 'mineral', label: 'Copper dunes', credits: 60 },
    ],
  },
  {
    name: 'Solmara',
    color: '#f2d06b',
    dark: '#8a6d1f',
    ring: false,
    finds: [
      { kind: 'anomaly', label: 'Solar flare archive', credits: 120 },
      { kind: 'mineral', label: 'Helium pockets', credits: 60 },
    ],
  },
  {
    name: 'Yndra',
    color: '#9d7bea',
    dark: '#4c2f86',
    ring: true,
    finds: [
      { kind: 'relic', label: 'Choir-stone monolith', credits: 150 },
      { kind: 'anomaly', label: 'Gravity ripple', credits: 120 },
    ],
  },
  {
    name: 'Pellos',
    color: '#5ec98a',
    dark: '#256b45',
    ring: false,
    finds: [
      { kind: 'mineral', label: 'Spore forests', credits: 60 },
      { kind: 'anomaly', label: 'Bioluminescent tide', credits: 120 },
    ],
  },
  {
    name: 'Zephra',
    color: '#e8a2c8',
    dark: '#7e3c63',
    ring: true,
    fuelGiant: true,
    finds: [
      { kind: 'mineral', label: 'Hydrogen scoops', credits: 60 },
      { kind: 'relic', label: 'Storm-eye vault', credits: 150 },
    ],
  },
];

// Text the game shows on its screens. Kept here so the fiction reads the
// same everywhere: station name, win/lose lines, the first-run hints.
export const TEXT = {
  gameTitle: 'ASTRA DRIFT',
  gameSubtitle: 'Starlight Survey',
  stationName: 'PORT MERIDIAN',
  startLine: 'Survey all 7 planets before the clock runs out.',
  controls: 'WASD / arrows — thrust    SPACE / click — scan    E — collect    R — restart',
  winTitle: 'SURVEY COMPLETE',
  winLine: 'All seven planets charted. Port Meridian salutes you, Surveyor.',
  loseAdrfitTitle: 'ADRIFT',
  loseAdriftLine: 'Tanks dry, far from help. The drift keeps the ship now.',
  loseTimeTitle: 'TIME UP',
  loseTimeLine: 'The survey window closed with planets still uncharted.',
  scanPrompt: 'SCAN READY — SPACE',
  fuelAlarm: 'LOW FUEL — reach Port Meridian or Zephra',
  strandedWarning: 'STRANDED — drifting without fuel',
};

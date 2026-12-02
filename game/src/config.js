// DUSKLINE RALLY — tuning constants. One place for every number that shapes how the race feels.
export const STEP = 1 / 60; // fixed simulation step, seconds

// Canvas the game draws into (screenshots are 1280x720).
export const VIEW = { width: 1280, height: 720 };

// The mountain circuit lives in world units; the camera follows the player car.
export const WORLD = { width: 3600, height: 2400 };

// Race rules.
export const RACE = {
  laps: 3,
  cars: 6, // player + 5 rivals
  countdownSeconds: 3,
  // Lap time shown in km/h: 1 world unit is about 0.09 m, so speed * 0.32 reads like a rally car.
  speedToKmh: 0.32,
};

// Car handling. Top speed is world units per second; accel is units per second squared.
export const CAR = {
  length: 44,
  width: 22,
  radius: 17, // collision circle
  accel: 300,
  brake: 520,
  reverseAccel: 180,
  reverseMax: 140,
  drag: 0.55, // per-second drag on forward speed
  offTrackDrag: 1.9, // extra drag on grass/gravel
  offTrackTop: 0.48, // top-speed fraction off the road
  steerRate: 2.6, // radians per second at full lock, scaled down with speed
  grip: 7.5, // per-second rate lateral velocity bleeds away on tarmac
  grassGrip: 3.2, // ... on grass
  driftGrip: 2.4, // ... while the handbrake is held
  driftSpeed: 300, // speed above which hard steering starts a slide
  engineIdle: 52, // Hz at standstill
  engineTop: 210, // Hz at top speed
};

// Per-car character: top speed, acceleration, grip and cornering nerve. Rivals differ on purpose.
export const DRIVERS = [
  { name: 'YOU', color: '#ffcf3d', roof: '#1c2430', top: 545, accel: 1.0, grip: 1.0, nerve: 1.0, body: 'hatch' },
  { name: 'MIRA', color: '#ff5d5d', roof: '#2a1214', top: 552, accel: 0.98, grip: 1.02, nerve: 0.97, body: 'coupe' },
  { name: 'JUNO', color: '#4dd8ff', roof: '#0e2430', top: 540, accel: 1.02, grip: 0.98, nerve: 1.0, body: 'hatch' },
  { name: 'KATO', color: '#7dff6a', roof: '#142a12', top: 548, accel: 0.99, grip: 1.0, nerve: 0.94, body: 'pickup' },
  { name: 'SABLE', color: '#c98bff', roof: '#241430', top: 535, accel: 1.04, grip: 0.96, nerve: 1.02, body: 'coupe' },
  { name: 'ORIN', color: '#ff8a3d', roof: '#2a1a10', top: 542, accel: 1.0, grip: 1.01, nerve: 0.9, body: 'wagon' },
];

// Track shape: control points of the closed mountain loop. The start/finish straight is the
// top edge (first point); the west side packs a switchback staircase of hairpins; the east side
// sweeps downhill with a kink.
export const TRACK_POINTS = [
  [1800, 300], [2400, 330], [2900, 450], [3200, 780], [3250, 1150],
  [3000, 1480], [3180, 1800], [2750, 2050], [2100, 2160], [1500, 2060],
  [1100, 1950], [800, 1750], [620, 1500], [790, 1330], [580, 1180],
  [770, 1000], [600, 780], [850, 560], [1200, 400], [1500, 330],
];
export const TRACK = {
  width: 112,
  samples: 840, // centreline samples around the loop
  edge: '#e8e4d8', // painted edge lines
  tarmac: '#3a3f4a',
  tarmacAlt: '#343943',
  shoulder: '#20242e',
  kerbA: '#e33f2f',
  kerbB: '#f2f0e6',
};

// Night palette.
export const NIGHT = {
  ground: '#0d1520', // pine forest floor
  groundAlt: '#0e1824',
  fog: 'rgba(13, 21, 32, 0.55)',
  headlight: 'rgba(255, 236, 170, 0.20)',
  tree: '#12251a',
  treeEdge: '#1d3a28',
  rock: '#2c3440',
  cliff: '#3d2f28', // the cliff-face band on the east sweeps
};

// HUD colours.
export const HUD = {
  panel: 'rgba(8, 12, 20, 0.72)',
  panelEdge: 'rgba(255, 255, 255, 0.16)',
  text: '#f4f1e6',
  dim: '#9aa5b5',
  accent: '#ffcf3d',
  danger: '#ff5d5d',
  good: '#7dff6a',
};

// The mountain circuit: a closed Catmull-Rom spline through TRACK_POINTS, sampled into a
// centreline the cars, the camera and the minimap all share. Also answers "where on the track
// is this point?" — the nearest centreline sample, its distance off the road, and how sharp the
// road ahead is, which is what braking zones are built from.
import { TRACK, TRACK_POINTS, WORLD } from './config.js';

/** Catmull-Rom interpolation between p1 and p2, with p0 and p3 as neighbours. */
function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

function buildCentreline() {
  const pts = TRACK_POINTS;
  const n = pts.length;
  const per = Math.max(8, Math.round(TRACK.samples / n));
  const line = [];
  for (let i = 0; i < n; i += 1) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    for (let j = 0; j < per; j += 1) line.push(catmullRom(p0, p1, p2, p3, j / per));
  }
  // Cumulative distance along the loop, and a heading per sample.
  const dist = [0];
  for (let i = 1; i <= line.length; i += 1) {
    const a = line[i - 1];
    const b = line[i % line.length];
    dist.push(dist[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const length = dist[line.length];
  const angle = line.map((p, i) => {
    const q = line[(i + 1) % line.length];
    return Math.atan2(q[1] - p[1], q[0] - p[0]);
  });
  return { points: line, dist, length, angle };
}

const centre = buildCentreline();
export const TRACK_LENGTH = centre.length;
export const CENTRE = centre.points;
export const CENTRE_DIST = centre.dist;
export const CENTRE_ANGLE = centre.angle;

/** Distance along the loop of sample `i` (0..length). */
export function sampleDistance(i) {
  return CENTRE_DIST[((i % CENTRE.length) + CENTRE.length) % CENTRE.length];
}

/** Centreline point + heading `ahead` world units past sample `i`. */
export function pointAhead(i, ahead) {
  const target = sampleDistance(i) + ahead;
  let lo = 0;
  let hi = CENTRE.length - 1;
  // Binary search: dist is monotonic around the loop.
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (CENTRE_DIST[mid] < target) lo = mid + 1;
    else hi = mid;
  }
  const idx = lo % CENTRE.length;
  return { x: CENTRE[idx][0], y: CENTRE[idx][1], angle: CENTRE_ANGLE[idx], index: idx };
}

/**
 * Nearest centreline sample to (x, y). Starts the search at `hint` (the car's last sample)
 * and scans a window around it, so it stays cheap and never jumps across the loop.
 */
export function nearestSample(x, y, hint) {
  const n = CENTRE.length;
  // A null hint means "anywhere on the loop": scan it all (used once, while scattering decor).
  const span = hint === null || hint === undefined ? n : 60;
  const start = hint === null || hint === undefined ? 0 : hint;
  let best = start;
  let bestD = Infinity;
  for (let k = -span; k <= span; k += 1) {
    const i = (hint + k + n) % n;
    const p = CENTRE[i];
    const d = (p[0] - x) * (p[0] - x) + (p[1] - y) * (p[1] - y);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return { index: best, distance: Math.sqrt(bestD) };
}

/** True when (x, y) is on the tarmac (inside the track's half width). */
export function onTrack(x, y, hint) {
  const near = nearestSample(x, y, hint);
  return { ...near, onRoad: near.distance <= TRACK.width / 2 };
}

/** How sharply the road bends `ahead` units past sample `i`, as radians per unit. */
export function curvatureAhead(i, ahead) {
  const a = pointAhead(i, ahead * 0.4);
  const b = pointAhead(i, ahead);
  let d = b.angle - a.angle;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return d / Math.max(1, ahead * 0.6);
}

/** Start/finish pose: sample 0 is on the top straight, heading east along it. */
export function startPose(slot) {
  // Grid slots: two columns, staggered rows behind the line.
  const col = slot % 2;
  const row = Math.floor(slot / 2);
  const base = pointAhead(0, -70 - row * 64);
  const nx = Math.cos(base.angle + Math.PI / 2);
  const ny = Math.sin(base.angle + Math.PI / 2);
  const lateral = (col === 0 ? -1 : 1) * TRACK.width * 0.22;
  return { x: base.x + nx * lateral, y: base.y + ny * lateral, angle: base.angle };
}

/** Decorations seeded once: pines and boulders scattered off the road, never on it. */
export function scatterDecor(rng, count) {
  const items = [];
  let guard = 0;
  while (items.length < count && guard < count * 40) {
    guard += 1;
    const x = 60 + rng() * (WORLD.width - 120);
    const y = 60 + rng() * (WORLD.height - 120);
    const near = nearestSample(x, y, null);
    if (near.distance < TRACK.width / 2 + 70) continue;
    items.push({
      x,
      y,
      kind: rng() < 0.72 ? 'pine' : 'rock',
      size: 14 + rng() * 26,
      shade: rng(),
    });
  }
  return items;
}

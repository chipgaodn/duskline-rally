// Rival drivers: each follows the racing line, brakes for the corner ahead, and is rubber-banded
// to the player so the field stays close for the whole race. The same steering drives the
// autopilot that plays the player's car in the screenshot scenes.
import { CAR, RACE } from './config.js';
import { CENTRE_ANGLE, curvatureAhead, pointAhead, sampleDistance, TRACK_LENGTH } from './track.js';

function wrapAngle(a) {
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a < -Math.PI) a += 2 * Math.PI;
  return a;
}

/**
 * Steer `car` toward a point `lookahead` units up the road, at the target speed the corner ahead
 * allows. `pace` scales the target speed: rivals get a rubber-band pace, the autopilot gets 1.
 */
export function driveCar(car, dt, pace) {
  const speed = Math.abs(car.speed);
  const look = 90 + speed * 0.55;
  // Each car holds its own line through the corner: inside on entry, out on exit.
  const lane = car.lane ?? 0;
  const target = pointAhead(car.sample, look);
  const nx = Math.cos(target.angle + Math.PI / 2);
  const ny = Math.sin(target.angle + Math.PI / 2);
  const tx = target.x + nx * lane;
  const ty = target.y + ny * lane;
  const wantAngle = Math.atan2(ty - car.y, tx - car.x);
  const diff = wrapAngle(wantAngle - car.angle);
  const steer = Math.max(-1, Math.min(1, diff * 2.2));

  // Braking zone: the corner ahead caps the speed; brake early, not in it.
  // Corner speed from lateral grip: v = sqrt(a_lat / curvature), a_lat ~ 700 u/s^2.
  const curve = Math.abs(curvatureAhead(car.sample, 150 + speed * 0.5));
  const cornerSpeed = curve < 0.0002 ? car.spec.top : Math.min(car.spec.top, Math.sqrt(700 / curve));
  const targetSpeed = Math.min(car.spec.top, cornerSpeed * car.spec.nerve) * pace;
  const throttle = speed < targetSpeed ? 1 : 0;
  const brake = speed > targetSpeed + 25 ? 1 : 0;
  // A hard corner at speed is a drift corner: handbrake through the hairpins.
  const drift = Math.abs(diff) > 0.55 && speed > CAR.driftSpeed;
  return { throttle, brake, steer, drift };
}

/** Rubber-band pace for a rival: slower when it pulls away, quicker when it falls behind. */
export function rivalPace(car, playerProgress) {
  const gap = playerProgress - car.progress; // positive: the player is ahead
  if (gap > 500) return 1.09;
  if (gap > 250) return 1.05;
  if (gap < -500) return 0.9;
  if (gap < -250) return 0.95;
  return 1.0;
}

/** Assign each rival a fixed lane offset so the field fans out instead of queuing. */
export function assignLanes(cars) {
  const lanes = [-26, 24, -14, 12, 0];
  cars.forEach((car, i) => {
    car.lane = car.isPlayer ? 0 : lanes[i % lanes.length];
  });
}

/** How far along the loop a car is, in total raced distance (laps included). */
export function raceDistance(car) {
  return car.lap * TRACK_LENGTH + sampleDistance(car.sample);
}

/** Sort cars by raced distance, furthest first; returns the order. */
export function raceOrder(cars) {
  return [...cars].sort((a, b) => raceDistance(b) - raceDistance(a));
}

export { RACE };

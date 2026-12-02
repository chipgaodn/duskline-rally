// Car physics: a top-down arcade model with real drift. Each car carries a forward speed and a
// velocity vector; steering turns the nose, grip bleeds the sideways slide away, and the
// handbrake (or hard steering at speed) drops the grip so the tail steps out. Off the road the
// car loses grip and top speed, so the grass punishes a missed braking zone.
import { CAR } from './config.js';
import { onTrack } from './track.js';

/**
 * Advance one car one fixed step. `ctl` is { throttle 0..1, brake 0..1, steer -1..1, drift }.
 * Returns flags the renderer and audio use: whether the car is sliding, and whether it is off
 * the road this step.
 */
export function stepCar(car, ctl, dt) {
  const spec = car.spec;
  const top = spec.top * (car.offRoad ? CAR.offTrackTop : 1);
  const grip = car.offRoad ? CAR.grassGrip : ctl.drift ? CAR.driftGrip : CAR.grip * spec.grip;

  // Longitudinal: throttle, brake, reverse, drag.
  if (ctl.throttle > 0) car.speed += CAR.accel * spec.accel * ctl.throttle * dt;
  if (ctl.brake > 0) {
    if (car.speed > 20) car.speed -= CAR.brake * ctl.brake * dt;
    else car.speed -= CAR.reverseAccel * ctl.brake * dt; // brake doubles as reverse at a crawl
  }
  car.speed -= car.speed * CAR.drag * dt;
  if (car.offRoad) car.speed -= car.speed * CAR.offTrackDrag * dt;
  if (car.speed > top) car.speed = top;
  if (car.speed < -CAR.reverseMax) car.speed = -CAR.reverseMax;
  if (Math.abs(car.speed) < 4 && ctl.throttle === 0 && ctl.brake === 0) car.speed = 0;

  // Steering: less lock the faster the car goes, and none at a standstill.
  const speedFactor = Math.min(1, Math.abs(car.speed) / 170);
  const lock = 1 / (1 + Math.abs(car.speed) / 260);
  car.angle += ctl.steer * CAR.steerRate * lock * speedFactor * dt * Math.sign(car.speed || 1);

  // Velocity: forward component follows the nose, lateral component decays with grip.
  const fx = Math.cos(car.angle);
  const fy = Math.sin(car.angle);
  const forward = car.vx * fx + car.vy * fy;
  let lx = car.vx - forward * fx;
  let ly = car.vy - forward * fy;
  const decay = Math.max(0, 1 - grip * dt);
  lx *= decay;
  ly *= decay;
  const fwd = forward + (car.speed - forward) * Math.min(1, 10 * dt);
  car.vx = fwd * fx + lx;
  car.vy = fwd * fy + ly;
  car.x += car.vx * dt;
  car.y += car.vy * dt;

  // Off-road test against the centreline, from the car's last known sample.
  const near = onTrack(car.x, car.y, car.sample);
  car.sample = near.index;
  car.offRoad = !near.onRoad;
  car.offDist = near.distance;

  // Sliding when the sideways velocity is a real share of the motion.
  const lateral = Math.hypot(lx, ly);
  car.sliding = lateral > 70 && Math.abs(car.speed) > CAR.driftSpeed * 0.7;
  car.lateral = lateral;
  return car;
}

/** Push two overlapping cars apart and scrub a little speed off both, like a door-bang. */
export function collideCars(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.hypot(dx, dy);
  const min = CAR.radius * 2 - 4;
  if (d >= min || d === 0) return;
  const push = (min - d) / 2;
  const nx = dx / d;
  const ny = dy / d;
  a.x -= nx * push;
  a.y -= ny * push;
  b.x += nx * push;
  b.y += ny * push;
  const along = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  if (along < 0) {
    a.vx += nx * along * 0.4;
    a.vy += ny * along * 0.4;
    b.vx -= nx * along * 0.4;
    b.vy -= ny * along * 0.4;
  }
  a.speed *= 0.985;
  b.speed *= 0.985;
}

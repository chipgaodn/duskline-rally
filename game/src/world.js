// Race state: the countdown, the laps, the clock, the positions and the finish. One world holds
// the cars, the decor and the race phase; stepping it is the whole game, which is what makes
// the screenshot scenes deterministic — the same seed, the same number of steps, the same frame.
import { CAR, RACE, STEP, TRACK } from './config.js';
import { makeCar } from './car.js';
import { collideCars, stepCar } from './physics.js';
import { assignLanes, driveCar, raceDistance, raceOrder, rivalPace } from './opponents.js';
import { CENTRE_DIST, CENTRE, scatterDecor, TRACK_LENGTH } from './track.js';
import { mulberry32 } from './random.js';

export const PHASE_TITLE = 'title';
export const PHASE_COUNTDOWN = 'countdown';
export const PHASE_RACE = 'race';
export const PHASE_FINISHED = 'finished';

export function makeWorld(seed) {
  const rng = mulberry32(seed);
  const cars = [];
  for (let i = 0; i < RACE.cars; i += 1) cars.push(makeCar(i, i));
  assignLanes(cars);
  return {
    seed,
    cars,
    player: cars[0],
    phase: PHASE_TITLE,
    clock: 0, // race clock, runs only while racing
    countdown: RACE.countdownSeconds,
    countdownShown: 3,
    paused: false,
    decor: scatterDecor(rng, 150),
    message: '',
    messageUntil: 0,
    results: null, // finish order once the player finishes
    elapsed: 0, // total stepped time, including the title
  };
}

/** Put every car back on the grid and the race back to the countdown. */
export function resetRace(world) {
  const fresh = makeWorld(world.seed);
  world.cars = fresh.cars;
  world.player = fresh.cars[0];
  world.phase = PHASE_COUNTDOWN;
  world.clock = 0;
  world.countdown = RACE.countdownSeconds;
  world.countdownShown = 3;
  world.paused = false;
  world.message = '';
  world.results = null;
}

function flashMessage(world, text, seconds) {
  world.message = text;
  world.messageUntil = world.clock + seconds;
}

/** Advance the world one fixed step. `ctl` drives the player; rivals drive themselves. */
export function stepWorld(world, ctl, dt) {
  world.elapsed += dt;
  if (world.paused) return;
  if (world.phase === PHASE_TITLE) {
    // The grid idles on the title screen: cars sit still, the world breathes.
    return;
  }
  if (world.phase === PHASE_COUNTDOWN) {
    world.countdown -= dt;
    const shown = Math.ceil(world.countdown);
    if (shown !== world.countdownShown) world.countdownShown = shown;
    if (world.countdown <= 0) {
      world.phase = PHASE_RACE;
      world.clock = 0;
      world.cars.forEach((car) => { car.lapStart = 0; });
    }
    return;
  }
  if (world.phase === PHASE_FINISHED) {
    // Finished cars cruise on; the results screen is already up. The clock keeps running so
    // the stragglers' finish times are real. Rivals still racing cross the line late and join
    // the table.
    world.clock += dt;
    world.cars.forEach((car) => {
      if (!car.finished) {
        const ai = driveCar(car, dt, 0.85);
        stepCar(car, ai, dt);
        checkLap(world, car);
      }
    });
    if (world.results) {
      const order = raceOrder(world.cars);
      world.results = order.map((car) => ({
        name: car.name,
        color: car.spec.color,
        finished: car.finished,
        time: car.finishTime,
        bestLap: car.bestLap,
        isPlayer: car.isPlayer,
      }));
    }
    return;
  }

  // Racing.
  world.clock += dt;
  const player = world.player;
  stepCar(player, ctl, dt);
  checkLap(world, player);

  world.cars.forEach((car) => {
    if (car.isPlayer) return;
    const ai = driveCar(car, dt, rivalPace(car, player.progress));
    stepCar(car, ai, dt);
    checkLap(world, car);
  });

  // Positions from raced distance.
  const order = raceOrder(world.cars);
  order.forEach((car, i) => { car.place = i + 1; });
  world.cars.forEach((car) => { car.progress = raceDistance(car); });

  // Door-bangs.
  for (let i = 0; i < world.cars.length; i += 1) {
    for (let j = i + 1; j < world.cars.length; j += 1) collideCars(world.cars[i], world.cars[j]);
  }

  // Skid marks while sliding or on the grass.
  world.cars.forEach((car) => {
    if (car.sliding || (car.offRoad && Math.abs(car.speed) > 120)) {
      car.skid.push({ x: car.x, y: car.y, angle: car.angle, life: 1 });
      if (car.skid.length > 90) car.skid.shift();
    }
    car.skid.forEach((mark) => { mark.life -= dt * 0.25; });
    car.skid = car.skid.filter((mark) => mark.life > 0);
  });

  // Final lap callout.
  if (player.lap === RACE.laps - 1 && player.lapTimes.length === RACE.laps - 1 && world.message !== 'FINAL LAP') {
    flashMessage(world, 'FINAL LAP', 3);
  }

  if (player.finished && !world.results) {
    world.phase = PHASE_FINISHED;
    const order2 = raceOrder(world.cars);
    world.results = order2.map((car) => ({
      name: car.name,
      color: car.spec.color,
      finished: car.finished,
      time: car.finishTime,
      bestLap: car.bestLap,
      isPlayer: car.isPlayer,
    }));
  }
}

/**
 * Lap counting: a lap counts when the car crosses the start line moving forward, having passed
 * the mid-loop checkpoint since the last crossing. The mid-loop arm stops a car farming the
 * line by reversing over it, and the direction check stops a wrong-way crossing.
 */
function checkLap(world, car) {
  const prev = car.prevSample;
  car.prevSample = car.sample;
  const s = CENTRE_DIST[car.sample];
  if (!car.halfLapSeen && s > TRACK_LENGTH * 0.45 && s < TRACK_LENGTH * 0.6) car.halfLapSeen = true;
  const wrapped = prev > CENTRE.length * 0.92 && car.sample < CENTRE.length * 0.08;
  const unwrapped = prev < CENTRE.length * 0.08 && car.sample > CENTRE.length * 0.92;
  if (wrapped && car.halfLapSeen) {
    car.halfLapSeen = false;
    const lapTime = world.clock - car.lapStart;
    car.lapTimes.push(lapTime);
    if (car.bestLap === null || lapTime < car.bestLap) car.bestLap = lapTime;
    car.lap += 1;
    car.lapStart = world.clock;
    if (car.lap >= RACE.laps && !car.finished) {
      car.finished = true;
      car.finishTime = world.clock;
      if (car.isPlayer) flashMessage(world, 'FINISH!', 4);
    }
  }
  if (unwrapped) {
    car.wrongWay = true;
    if (car.isPlayer) flashMessage(world, 'WRONG WAY', 2);
  } else if (car.wrongWay && s > TRACK_LENGTH * 0.05) {
    car.wrongWay = false;
  }
}

/** Format seconds as M:SS.mmm for the lap-time readouts. */
export function formatTime(seconds) {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) return '--:--.---';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(3).padStart(6, '0')}`;
}

/** Lap the player is on, 1-based, for the HUD. */
export function currentLap(car) {
  return Math.min(RACE.laps, car.lap + 1);
}

export { CAR, STEP, TRACK };

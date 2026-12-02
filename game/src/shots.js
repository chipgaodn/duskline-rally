// Screenshot scenes behind ?shot=start|race|drift|finish. Each one plays the real rules forward
// from a fresh world for a fixed number of steps, the player's car steered by the same driving
// code the rivals use, so the frame is what a short race really looks like and the same seed
// always gives the same frame.
import { STEP } from './config.js';
import { driveCar } from './opponents.js';
import { PHASE_COUNTDOWN, PHASE_FINISHED, PHASE_RACE, stepWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const SAMPLE = STEP;
/** The player autopilot: the same cornering driver the rivals use, at full pace. */
function autopilot(world) {
  return driveCar(world.player, STEP, 1.0);
}

/** Run the world forward `seconds` of race time (countdown included), autopilot driving. */
function runFor(world, seconds, stopAtFinish = true) {
  const steps = Math.round(seconds / SAMPLE);
  for (let i = 0; i < steps; i += 1) {
    stepWorld(world, autopilot(world), SAMPLE);
    if (stopAtFinish && world.phase === PHASE_FINISHED) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * - start: the title screen, cars on the grid, the whole mountain loop behind it.
 * - race: lap 2, mid-pack, chasing through the sweepers.
 * - drift: lap 3, the player sliding through the west hairpins.
 * - finish: the results screen after the player takes the flag.
 */
export function stageShot(name, world) {
  if (name === 'race') {
    world.phase = PHASE_COUNTDOWN;
    runFor(world, 3 + 30); // countdown + lap 1 and into lap 2, on the fast top straight
    return { screen: SCREEN_PLAY };
  }
  if (name === 'drift') {
    world.phase = PHASE_COUNTDOWN;
    runFor(world, 3 + 64); // lap 3, at the west hairpins
    return { screen: SCREEN_PLAY };
  }
  if (name === 'finish') {
    world.phase = PHASE_COUNTDOWN;
    runFor(world, 3 + 600); // run until the flag; the loop stops at the finish
    runFor(world, 20, false); // let the stragglers cross the line too, so the table fills in
    return { screen: world.phase === PHASE_FINISHED ? SCREEN_OVER : SCREEN_PLAY };
  }
  return { screen: SCREEN_TITLE };
}

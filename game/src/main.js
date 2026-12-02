// DUSKLINE RALLY — entry point. Wires the canvas, the input, the audio and the race loop, and
// stages the screenshot scenes when the page is opened with ?shot=start|race|drift|finish.
import { STEP, VIEW } from './config.js';
import { makeAudio } from './audio.js';
import { makeInput } from './input.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import {
  PHASE_COUNTDOWN,
  PHASE_FINISHED,
  PHASE_RACE,
  PHASE_TITLE,
  makeWorld,
  resetRace,
  stepWorld,
} from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = VIEW.width * dpr;
  canvas.height = VIEW.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');
const world = makeWorld(seed);
const input = makeInput(canvas);
const audio = makeAudio();
let screen = null;

if (shot) {
  // A screenshot scene: stage it, draw one frame, and stop. Deterministic by seed.
  fitCanvas();
  screen = stageShot(shot, world).screen;
  render(ctx, world, screen);
  window.__shotReady = true;
} else {
  fitCanvas();
  window.addEventListener('resize', fitCanvas);
  let last = performance.now();
  let acc = 0;

  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dt;
    const wasTitle = world.phase === PHASE_TITLE;

    // One-shot keys.
    if (input.wasPressed('Enter')) {
      audio.unlock();
      if (world.phase === PHASE_TITLE) resetRace(world);
      else if (world.phase === PHASE_FINISHED) resetRace(world);
    }
    if (input.wasPressed('KeyP') && (world.phase === PHASE_RACE || world.paused)) {
      world.paused = !world.paused;
    }
    if (input.wasPressed('KeyR')) {
      audio.unlock();
      resetRace(world);
    }
    if (input.wasPressed('KeyM')) audio.toggleMute();
    // Click (or a held mouse button) also starts the race from the title.
    if (world.phase === PHASE_TITLE && input.mouseThrottle) {
      audio.unlock();
      resetRace(world);
      input.mouseThrottle = false;
    }

    const ctl = world.phase === PHASE_RACE && !world.paused ? input.drive() : { throttle: 0, brake: 0, steer: 0, drift: false };
    while (acc >= STEP) {
      stepWorld(world, ctl, STEP);
      acc -= STEP;
    }

    // The countdown beeps once, as the lights go out.
    if (wasTitle && world.phase === PHASE_COUNTDOWN) audio.countdown();
    if (world.phase === PHASE_FINISHED && !world._fanfared) {
      world._fanfared = true;
      audio.fanfare();
    }

    audio.update(world.player.speed, world.player.spec.top, world.player.sliding, world.player.offRoad, world.phase === PHASE_RACE);
    render(ctx, world, null);

    // Screen-reader status line.
    if (world.phase === PHASE_RACE) {
      status.textContent = `Lap ${world.player.lap + 1} of 3, position ${world.player.place} of 6, ${Math.round(Math.abs(world.player.speed) * 0.32)} kilometres per hour.`;
    } else if (world.phase === PHASE_TITLE) {
      status.textContent = 'Duskline Rally. Press Enter to race.';
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Test hook: the live game state, for the play-test driver.
window.__duskline = { world, input, audio };

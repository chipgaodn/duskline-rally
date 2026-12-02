// Keyboard and mouse input. The car is driven with WASD or the arrow keys (Space is the
// handbrake); the mouse steers toward the pointer and holding the button is the throttle, so
// the game is playable either way. P pauses, R restarts, M mutes, Enter starts the race.
export function makeInput(canvas) {
  const input = {
    up: false,
    down: false,
    left: false,
    right: false,
    drift: false,
    mouseSteer: 0, // -1..1 from the pointer's horizontal offset
    mouseThrottle: false,
    mouseActive: false,
    pressed: new Set(), // keys pressed since the last poll, for one-shot actions
  };

  const KEYMAP = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    Space: 'drift',
  };

  function onKeyDown(e) {
    const name = KEYMAP[e.code];
    if (name) {
      input[name] = true;
      e.preventDefault();
    }
    if (['Enter', 'KeyP', 'KeyR', 'KeyM'].includes(e.code)) input.pressed.add(e.code);
    if (e.code === 'Space') e.preventDefault();
  }

  function onKeyUp(e) {
    const name = KEYMAP[e.code];
    if (name) input[name] = false;
  }

  function onMouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5; // -0.5..0.5
    input.mouseSteer = Math.max(-1, Math.min(1, x * 2.4));
    input.mouseActive = true;
  }

  function onMouseDown(e) {
    if (e.button === 0) input.mouseThrottle = true;
    input.mouseActive = true;
  }

  function onMouseUp(e) {
    if (e.button === 0) input.mouseThrottle = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  /** Driving controls for this frame: keyboard wins, mouse fills in when it is the only input. */
  input.drive = function drive() {
    const keys = input.up || input.down || input.left || input.right;
    if (keys) {
      return {
        throttle: input.up ? 1 : 0,
        brake: input.down ? 1 : 0,
        steer: (input.left ? -1 : 0) + (input.right ? 1 : 0),
        drift: input.drift,
      };
    }
    if (input.mouseActive) {
      return {
        throttle: input.mouseThrottle ? 1 : 0,
        brake: 0,
        steer: input.mouseSteer,
        drift: false,
      };
    }
    return { throttle: 0, brake: 0, steer: 0, drift: false };
  };

  /** True once when `code` was pressed since the last call, then clears it. */
  input.wasPressed = function wasPressed(code) {
    if (input.pressed.has(code)) {
      input.pressed.delete(code);
      return true;
    }
    return false;
  };

  input.clearPressed = function clearPressed() {
    input.pressed.clear();
  };

  return input;
}

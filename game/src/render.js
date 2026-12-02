// All drawing: the night mountain, the track, the cars with their headlights, the skid marks,
// the HUD (lap, speed, position, minimap, lap times) and the title / countdown / results
// screens. One canvas, no images: every shape is drawn from the world state, so a screenshot
// is always a true frame of the game.
import { CAR, HUD, NIGHT, RACE, TRACK, VIEW, WORLD } from './config.js';
import { CENTRE, CENTRE_ANGLE, CENTRE_DIST, TRACK_LENGTH, curvatureAhead } from './track.js';
import { currentLap, formatTime, PHASE_COUNTDOWN, PHASE_FINISHED, PHASE_RACE, PHASE_TITLE } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const CAM_ZOOM = 0.92;
const MINIMAP = { x: 1030, y: 545, w: 220, h: 150 };

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** The track's bounding box, for the minimap and the title-screen overview. */
function trackBounds() {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of CENTRE) {
    if (p[0] < minX) minX = p[0];
    if (p[0] > maxX) maxX = p[0];
    if (p[1] < minY) minY = p[1];
    if (p[1] > maxY) maxY = p[1];
  }
  return { minX, minY, maxX, maxY };
}
const BOUNDS = trackBounds();

function mapToRect(x, y, rect) {
  const sx = rect.w / (BOUNDS.maxX - BOUNDS.minX);
  const sy = rect.h / (BOUNDS.maxY - BOUNDS.minY);
  const s = Math.min(sx, sy);
  const ox = rect.x + (rect.w - (BOUNDS.maxX - BOUNDS.minX) * s) / 2;
  const oy = rect.y + (rect.h - (BOUNDS.maxY - BOUNDS.minY) * s) / 2;
  return [ox + (x - BOUNDS.minX) * s, oy + (y - BOUNDS.minY) * s];
}

/** Stroke the centreline path once, at the given width and colour. */
function strokeCentre(ctx, width, color) {
  ctx.beginPath();
  ctx.moveTo(CENTRE[0][0], CENTRE[0][1]);
  for (let i = 1; i < CENTRE.length; i += 1) ctx.lineTo(CENTRE[i][0], CENTRE[i][1]);
  ctx.closePath();
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
}

/** The start/finish line: a checkered band across the road at sample 0. */
function drawStartLine(ctx) {
  const p = CENTRE[0];
  const a = CENTRE_ANGLE[0];
  const nx = Math.cos(a + Math.PI / 2);
  const ny = Math.sin(a + Math.PI / 2);
  const half = TRACK.width / 2;
  const squares = 8;
  for (let i = 0; i < squares; i += 1) {
    const t0 = -half + (i * TRACK.width) / squares;
    const t1 = -half + ((i + 1) * TRACK.width) / squares;
    ctx.fillStyle = i % 2 === 0 ? '#f2f0e6' : '#14161c';
    ctx.beginPath();
    ctx.moveTo(p[0] + nx * t0, p[1] + ny * t0);
    ctx.lineTo(p[0] + nx * t1, p[1] + ny * t1);
    ctx.lineTo(p[0] + Math.cos(a) * 14 + nx * t1, p[1] + Math.sin(a) * 14 + ny * t1);
    ctx.lineTo(p[0] + Math.cos(a) * 14 + nx * t0, p[1] + Math.sin(a) * 14 + ny * t0);
    ctx.closePath();
    ctx.fill();
  }
}

/** Chevron arrows painted on the sharpest corners, so braking zones read at a glance. */
function drawChevrons(ctx) {
  ctx.fillStyle = 'rgba(255, 207, 61, 0.85)';
  for (let i = 0; i < CENTRE.length; i += 12) {
    const curve = Math.abs(curvatureAhead(i, 120));
    if (curve < 0.0016) continue;
    const p = CENTRE[i];
    const a = CENTRE_ANGLE[i];
    ctx.save();
    ctx.translate(p[0], p[1]);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(-14, -16);
    ctx.lineTo(2, 0);
    ctx.lineTo(-14, 16);
    ctx.lineTo(-6, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

/** Pines and boulders scattered off the road. */
function drawDecor(ctx, cam, decor) {
  for (const d of decor) {
    if (d.x < cam.x - 60 || d.x > cam.x + VIEW.width / CAM_ZOOM + 60) continue;
    if (d.y < cam.y - 60 || d.y > cam.y + VIEW.height / CAM_ZOOM + 60) continue;
    if (d.kind === 'pine') {
      ctx.fillStyle = d.shade < 0.5 ? NIGHT.tree : NIGHT.treeEdge;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y - d.size);
      ctx.lineTo(d.x - d.size * 0.55, d.y + d.size * 0.5);
      ctx.lineTo(d.x + d.size * 0.55, d.y + d.size * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.arc(d.x, d.y + d.size * 0.5, d.size * 0.3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = NIGHT.rock;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.size * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.beginPath();
      ctx.arc(d.x - d.size * 0.12, d.y - d.size * 0.14, d.size * 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** Skid marks: short dark dashes that fade with the mark's life. */
function drawSkids(ctx, cars) {
  for (const car of cars) {
    for (const mark of car.skid) {
      ctx.save();
      ctx.translate(mark.x, mark.y);
      ctx.rotate(mark.angle);
      ctx.fillStyle = `rgba(8, 8, 10, ${0.5 * mark.life})`;
      ctx.fillRect(-14, -9, 26, 4);
      ctx.fillRect(-14, 5, 26, 4);
      ctx.restore();
    }
  }
}

/** One car, drawn top-down: body silhouette by type, roof, windshield, spoiler, headlights. */
function drawCar(ctx, car) {
  const L = CAR.length;
  const W = CAR.width;
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);
  // Shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  roundRect(ctx, -L / 2 + 3, -W / 2 + 4, L, W, 7);
  ctx.fill();
  // Body.
  ctx.fillStyle = car.spec.color;
  roundRect(ctx, -L / 2, -W / 2, L, W, 7);
  ctx.fill();
  // Nose stripe.
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(L / 2 - 8, -W / 2 + 3, 4, W - 6);
  // Roof and glass, shaped by the body type.
  ctx.fillStyle = car.spec.roof;
  const body = car.spec.body;
  if (body === 'pickup') {
    roundRect(ctx, -L / 2 + 6, -W / 2 + 3, 12, W - 6, 3);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(-L / 2 + 20, -W / 2 + 3, L / 2 - 4, W - 6);
  } else if (body === 'wagon') {
    roundRect(ctx, -L / 2 + 4, -W / 2 + 3, L - 14, W - 6, 4);
    ctx.fill();
  } else if (body === 'coupe') {
    roundRect(ctx, -L / 2 + 12, -W / 2 + 3, 16, W - 6, 5);
    ctx.fill();
  } else {
    // hatch
    roundRect(ctx, -L / 2 + 8, -W / 2 + 3, 18, W - 6, 5);
    ctx.fill();
  }
  // Spoiler on the racier shapes.
  if (body === 'coupe' || body === 'hatch') {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(-L / 2 - 2, -W / 2, 4, W);
  }
  // Headlights: two bright dots at the nose.
  ctx.fillStyle = '#fff6c8';
  ctx.beginPath();
  ctx.arc(L / 2 - 1, -W / 2 + 5, 2.6, 0, Math.PI * 2);
  ctx.arc(L / 2 - 1, W / 2 - 5, 2.6, 0, Math.PI * 2);
  ctx.fill();
  // Tail lights.
  ctx.fillStyle = '#ff2e2e';
  ctx.fillRect(-L / 2, -W / 2 + 4, 2.5, 4);
  ctx.fillRect(-L / 2, W / 2 - 8, 2.5, 4);
  ctx.restore();

  // Headlight beam: a soft cone of light ahead of the car.
  const beamLen = 260;
  const spread = 0.42;
  const grad = ctx.createRadialGradient(car.x, car.y, 20, car.x, car.y, beamLen);
  grad.addColorStop(0, 'rgba(255, 238, 180, 0.20)');
  grad.addColorStop(1, 'rgba(255, 238, 180, 0)');
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(beamLen, -Math.tan(spread) * beamLen);
  ctx.lineTo(beamLen, Math.tan(spread) * beamLen);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** The world, seen through a camera that follows the player. */
function drawWorld(ctx, world) {
  const player = world.player;
  const cam = {
    x: Math.max(0, Math.min(WORLD.width - VIEW.width / CAM_ZOOM, player.x - VIEW.width / CAM_ZOOM / 2)),
    y: Math.max(0, Math.min(WORLD.height - VIEW.height / CAM_ZOOM, player.y - VIEW.height / CAM_ZOOM / 2)),
  };
  ctx.save();
  ctx.scale(CAM_ZOOM, CAM_ZOOM);
  ctx.translate(-cam.x, -cam.y);
  // Night ground.
  ctx.fillStyle = NIGHT.ground;
  ctx.fillRect(cam.x - 10, cam.y - 10, VIEW.width / CAM_ZOOM + 20, VIEW.height / CAM_ZOOM + 20);
  // Faint ground texture: darker patches.
  ctx.fillStyle = NIGHT.groundAlt;
  for (let i = 0; i < 40; i += 1) {
    const gx = ((i * 613) % WORLD.width);
    const gy = ((i * 397) % WORLD.height);
    if (gx < cam.x - 200 || gx > cam.x + VIEW.width / CAM_ZOOM + 200) continue;
    if (gy < cam.y - 200 || gy > cam.y + VIEW.height / CAM_ZOOM + 200) continue;
    ctx.beginPath();
    ctx.ellipse(gx, gy, 180, 120, (i % 5) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // The road: shoulder, tarmac, edge lines, start line, chevrons.
  strokeCentre(ctx, TRACK.width + 16, TRACK.shoulder);
  strokeCentre(ctx, TRACK.width, TRACK.tarmac);
  ctx.setLineDash([26, 34]);
  strokeCentre(ctx, 3, 'rgba(232, 228, 216, 0.35)');
  ctx.setLineDash([]);
  // Edge lines, drawn as offset polylines.
  ctx.strokeStyle = TRACK.edge;
  ctx.lineWidth = 3;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    for (let i = 0; i <= CENTRE.length; i += 1) {
      const idx = i % CENTRE.length;
      const p = CENTRE[idx];
      const a = CENTRE_ANGLE[idx];
      const nx = Math.cos(a + Math.PI / 2) * side * (TRACK.width / 2 - 2);
      const ny = Math.sin(a + Math.PI / 2) * side * (TRACK.width / 2 - 2);
      if (i === 0) ctx.moveTo(p[0] + nx, p[1] + ny);
      else ctx.lineTo(p[0] + nx, p[1] + ny);
    }
    ctx.closePath();
    ctx.stroke();
  }
  drawStartLine(ctx);
  drawChevrons(ctx);
  drawDecor(ctx, cam, world.decor);
  drawSkids(ctx, world.cars);
  // Rivals first, player on top.
  for (const car of world.cars) if (!car.isPlayer) drawCar(ctx, car);
  drawCar(ctx, player);
  ctx.restore();

  // Night vignette: darkness closes in away from the player's headlights.
  const px = (player.x - cam.x) * CAM_ZOOM;
  const py = (player.y - cam.y) * CAM_ZOOM;
  const vig = ctx.createRadialGradient(px, py, 180, px, py, 720);
  vig.addColorStop(0, 'rgba(6, 10, 18, 0)');
  vig.addColorStop(1, 'rgba(6, 10, 18, 0.5)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  return cam;
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = HUD.panel;
  ctx.strokeStyle = HUD.panelEdge;
  ctx.lineWidth = 1;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
}

function drawHud(ctx, world) {
  const player = world.player;
  const lap = currentLap(player);
  // Lap + lap times, top left.
  panel(ctx, 18, 16, 218, 108);
  ctx.fillStyle = HUD.text;
  ctx.font = '700 34px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(`LAP ${lap}/${RACE.laps}`, 34, 56);
  ctx.font = '500 15px system-ui, sans-serif';
  ctx.fillStyle = HUD.dim;
  ctx.fillText(`LAST  ${formatTime(player.lapTimes[player.lapTimes.length - 1])}`, 34, 82);
  ctx.fillText(`BEST  ${formatTime(player.bestLap)}`, 34, 104);
  // Position, top centre.
  panel(ctx, VIEW.width / 2 - 70, 16, 140, 64);
  ctx.fillStyle = player.place === 1 ? HUD.good : HUD.text;
  ctx.font = '700 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`P${player.place}/6`, VIEW.width / 2, 60);
  // Speed, top right.
  panel(ctx, VIEW.width - 236, 16, 218, 108);
  const kmh = Math.round(Math.abs(player.speed) * 0.32);
  ctx.fillStyle = HUD.text;
  ctx.font = '700 46px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(String(kmh), VIEW.width - 66, 66);
  ctx.font = '500 15px system-ui, sans-serif';
  ctx.fillStyle = HUD.dim;
  ctx.fillText('km/h', VIEW.width - 34, 66);
  ctx.fillStyle = HUD.accent;
  ctx.fillText(player.offRoad ? 'OFF ROAD' : player.sliding ? 'DRIFT!' : 'DUSKLINE', VIEW.width - 34, 92);
  // Speed bar under the number.
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fillRect(VIEW.width - 220, 100, 186, 6);
  ctx.fillStyle = HUD.accent;
  ctx.fillRect(VIEW.width - 220, 100, 186 * Math.min(1, Math.abs(player.speed) / 545), 6);
  // Minimap, bottom right: the whole mountain loop with every car on it.
  panel(ctx, MINIMAP.x - 12, MINIMAP.y - 12, MINIMAP.w + 24, MINIMAP.h + 24);
  ctx.strokeStyle = 'rgba(232, 228, 216, 0.9)';
  ctx.lineWidth = 7;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  CENTRE.forEach((p, i) => {
    const [mx, my] = mapToRect(p[0], p[1], MINIMAP);
    if (i === 0) ctx.moveTo(mx, my);
    else ctx.lineTo(mx, my);
  });
  ctx.closePath();
  ctx.stroke();
  for (const car of world.cars) {
    const [mx, my] = mapToRect(car.x, car.y, MINIMAP);
    ctx.fillStyle = car.spec.color;
    ctx.beginPath();
    ctx.arc(mx, my, car.isPlayer ? 6 : 4, 0, Math.PI * 2);
    ctx.fill();
    if (car.isPlayer) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
  // Controls hint, bottom left.
  ctx.fillStyle = 'rgba(244, 241, 230, 0.6)';
  ctx.font = '500 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('WASD / arrows — drive · SPACE — handbrake · P — pause · M — mute', 20, VIEW.height - 18);
  // Centre flash message.
  if (world.message && world.clock < world.messageUntil) {
    ctx.font = '800 54px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = world.message === 'WRONG WAY' ? HUD.danger : HUD.accent;
    ctx.fillText(world.message, VIEW.width / 2, 190);
  }
}

function drawCountdown(ctx, world) {
  const n = world.countdownShown;
  ctx.fillStyle = 'rgba(6, 10, 18, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Starting lights.
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(VIEW.width / 2 - 70 + i * 70, 250, 26, 0, Math.PI * 2);
    ctx.fillStyle = i < 4 - n ? '#ff2e2e' : 'rgba(255,255,255,0.15)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.font = '800 110px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = HUD.text;
  ctx.fillText(n > 0 ? String(n) : 'GO!', VIEW.width / 2, 430);
  ctx.font = '500 22px system-ui, sans-serif';
  ctx.fillStyle = HUD.dim;
  ctx.fillText('3 laps · 6 cars · brake early for the hairpins', VIEW.width / 2, 480);
}

function drawTitle(ctx, world) {
  // The whole circuit, large, behind the title: the shape you remember.
  ctx.fillStyle = '#0a101a';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const rect = { x: 90, y: 130, w: 1100, h: 460 };
  ctx.strokeStyle = 'rgba(232, 228, 216, 0.9)';
  ctx.lineWidth = 26;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  CENTRE.forEach((p, i) => {
    const [mx, my] = mapToRect(p[0], p[1], rect);
    if (i === 0) ctx.moveTo(mx, my);
    else ctx.lineTo(mx, my);
  });
  ctx.closePath();
  ctx.stroke();
  ctx.strokeStyle = TRACK.tarmac;
  ctx.lineWidth = 20;
  ctx.stroke();
  // Start line marker on the overview.
  const [sx, sy] = mapToRect(CENTRE[0][0], CENTRE[0][1], rect);
  ctx.fillStyle = '#f2f0e6';
  ctx.beginPath();
  ctx.arc(sx, sy, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#14161c';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Grid cars on the overview.
  for (const car of world.cars) {
    const [mx, my] = mapToRect(car.x, car.y, rect);
    ctx.fillStyle = car.spec.color;
    ctx.beginPath();
    ctx.arc(mx, my, car.isPlayer ? 8 : 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = HUD.accent;
  ctx.font = '800 64px system-ui, sans-serif';
  ctx.fillText('DUSKLINE RALLY', VIEW.width / 2, 92);
  ctx.fillStyle = HUD.text;
  ctx.font = '500 22px system-ui, sans-serif';
  ctx.fillText('A night mountain rally · 6 cars · 3 laps · hairpins in the dark', VIEW.width / 2, 620);
  ctx.font = '700 26px system-ui, sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText('PRESS ENTER OR CLICK TO RACE', VIEW.width / 2, 668);
  ctx.font = '500 15px system-ui, sans-serif';
  ctx.fillStyle = HUD.dim;
  ctx.fillText('WASD / arrows drive · SPACE handbrake · mouse steers, hold click for throttle · P pause · M mute', VIEW.width / 2, 700);
}

function drawResults(ctx, world) {
  ctx.fillStyle = 'rgba(6, 10, 18, 0.82)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = HUD.accent;
  ctx.font = '800 54px system-ui, sans-serif';
  const place = world.results ? world.results.findIndex((r) => r.isPlayer) + 1 : 0;
  ctx.fillText(place === 1 ? 'YOU WIN THE RALLY!' : `FINISHED P${place}`, VIEW.width / 2, 96);
  const rows = world.results || [];
  const x0 = VIEW.width / 2 - 330;
  const y0 = 150;
  ctx.font = '600 20px system-ui, sans-serif';
  rows.forEach((row, i) => {
    const y = y0 + i * 52;
    if (row.isPlayer) {
      ctx.fillStyle = 'rgba(255, 207, 61, 0.14)';
      roundRect(ctx, x0 - 16, y - 28, 692, 44, 8);
      ctx.fill();
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = row.color;
    ctx.fillText(`P${i + 1}`, x0, y);
    ctx.fillStyle = HUD.text;
    ctx.fillText(row.name, x0 + 70, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = HUD.dim;
    ctx.fillText(`BEST ${formatTime(row.bestLap)}`, x0 + 460, y);
    ctx.fillStyle = HUD.text;
    ctx.fillText(row.finished ? formatTime(row.time) : 'DNF', x0 + 660, y);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = HUD.text;
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillText('Press R to race again', VIEW.width / 2, y0 + rows.length * 52 + 30);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(6, 10, 18, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = HUD.text;
  ctx.font = '800 54px system-ui, sans-serif';
  ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2 - 10);
  ctx.font = '500 20px system-ui, sans-serif';
  ctx.fillStyle = HUD.dim;
  ctx.fillText('P to resume · R to restart', VIEW.width / 2, VIEW.height / 2 + 32);
}

/** Draw one frame. `screen` forces the title or results screen for screenshot scenes. */
export function render(ctx, world, screen) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  if (world.phase === PHASE_TITLE || screen === SCREEN_TITLE) {
    drawTitle(ctx, world);
    return;
  }
  drawWorld(ctx, world);
  drawHud(ctx, world);
  if (world.phase === PHASE_COUNTDOWN) drawCountdown(ctx, world);
  if (world.phase === PHASE_FINISHED || screen === SCREEN_OVER) drawResults(ctx, world);
  if (world.paused && world.phase === PHASE_RACE) drawPaused(ctx);
}

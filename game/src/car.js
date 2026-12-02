// Car state: one object per driver, built from its DRIVERS spec and a grid slot. The player is
// always index 0; rivals get their own colour, silhouette and handling character.
import { CAR, DRIVERS } from './config.js';
import { nearestSample, startPose } from './track.js';

export function makeCar(index, slot) {
  const spec = DRIVERS[index];
  const pose = startPose(slot);
  const near = nearestSample(pose.x, pose.y, null);
  return {
    index,
    spec,
    name: spec.name,
    isPlayer: index === 0,
    x: pose.x,
    y: pose.y,
    angle: pose.angle,
    vx: 0,
    vy: 0,
    speed: 0,
    sample: near.index,
    offRoad: false,
    offDist: 0,
    sliding: false,
    lateral: 0,
    lap: 0, // laps completed (0 while on lap 1)
    progress: 0, // total distance raced along the loop, for positions
    lapStart: 0, // race clock when the current lap began
    lapTimes: [],
    bestLap: null,
    finished: false,
    finishTime: null,
    place: index + 1,
    halfLapSeen: false, // the mid-loop checkpoint that arms the next lap count
    prevSample: near.index, // centreline sample before the last step, for line crossings
    wrongWay: false,
    skid: [], // recent skid-mark points, drawn fading
  };
}

/** Car dimensions for drawing; body silhouette differs per spec.body. */
export function carSize(car) {
  return { length: CAR.length, width: CAR.width };
}

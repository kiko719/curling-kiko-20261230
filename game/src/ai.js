// Pebble AI: the blue skip. It reads the house the way a club curler would —
// take out the shot rock when it is not ours, draw to the button when the house
// is empty or ours to protect, and guard late in the end. Every call is then
// blurred by a human-sized error so it is beatable but never silly.
import { FRICTION, HACK, HOUSE, THROW } from './config.js';
import { distanceToButton, shotStone } from './physics.js';

function speedForDistance(distance) {
  return Math.sqrt(2 * FRICTION * Math.max(60, distance));
}

function clampSpeed(speed) {
  return Math.min(THROW.maxSpeed, Math.max(THROW.minSpeed, speed));
}

/**
 * Plan one AI throw. Returns { angle, speed, curlDir, call } where angle is
 * radians from the hack. `rand` is a [0,1) function so scenes stay seeded.
 */
export function planAiShot(state, rand) {
  const shot = shotStone(state.stones);
  const throwsLeft = state.remaining.blue;
  let targetX = HOUSE.x;
  let targetY = HOUSE.y;
  let extra = 0;
  let call = 'Draw to the button';
  if (shot && shot.team === 'red' && distanceToButton(shot) < 120) {
    // Take-out weight: arrive at the shot rock still travelling.
    targetX = shot.x;
    targetY = shot.y;
    extra = 150;
    call = 'Take-out on shot rock';
  } else if (shot && shot.team === 'blue' && throwsLeft <= 2) {
    // Protect our shot rock with a guard in front of the house.
    targetX = HOUSE.x - 215;
    targetY = shot.y + (shot.y > HOUSE.y ? 26 : -26);
    call = 'Guard the shot rock';
  } else if (shot && shot.team === 'red') {
    // Freeze close beside their stone rather than blasting the house apart.
    targetX = shot.x - 34;
    targetY = shot.y + 30;
    call = 'Freeze beside shot rock';
  } else {
    // Open house: draw, but vary the spot so ends do not repeat themselves.
    targetX = HOUSE.x + (rand() - 0.5) * 70;
    targetY = HOUSE.y + (rand() - 0.5) * 90;
  }
  const dx = targetX - HACK.x;
  const dy = targetY - HACK.y;
  const distance = Math.hypot(dx, dy);
  // Aim a little wide of the target: the stone curls back toward the line.
  const curlDir = targetY >= HACK.y ? 1 : -1;
  const aimOffset = curlDir * (0.028 + rand() * 0.012);
  const angleError = (rand() - 0.5) * 0.016;
  const speedError = 1 + (rand() - 0.5) * 0.045;
  return {
    angle: Math.atan2(dy, dx) - aimOffset + angleError,
    speed: clampSpeed(speedForDistance(distance + extra) * speedError),
    curlDir,
    call,
  };
}

/**
 * The AI penguin sweeps when the thrown stone looks light for the house:
 * projected stopping distance short of the rings means brooms down.
 */
export function aiWantsSweep(state, stone) {
  if (!stone || stone.team !== 'blue' || !stone.moving) return false;
  const speed = Math.hypot(stone.vx, stone.vy);
  const projected = (speed * speed) / (2 * FRICTION);
  const toHouse = Math.hypot(HOUSE.x - stone.x, HOUSE.y - stone.y);
  return stone.x < HOUSE.x - 60 && projected < toHouse + 40 && speed > 90;
}

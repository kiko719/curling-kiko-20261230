// Stone physics: ice friction, late curl, sweeping, stone-on-stone collisions,
// and end scoring. Pure functions over plain stone objects so the same code
// drives the live game, the screenshot scenes and the headless checks.
import { CURL_K, CURL_SOFT, FRICTION, HOUSE, RESTITUTION, RINK, STOP_SPEED, STONE_R, SWEEP } from './config.js';

export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, spin: 0, curlDir: 1, moving: false, out: false, trail: [] };
}

export function stoneSpeed(stone) {
  return Math.hypot(stone.vx, stone.vy);
}

/** Friction deceleration right now: sweeping cuts it to SWEEP.frictionFactor. */
export function frictionNow(sweeping) {
  return FRICTION * (sweeping ? SWEEP.frictionFactor : 1);
}

/** Lateral curl acceleration right now, px/s^2, signed by the stone's curlDir. */
export function curlNow(stone, sweeping) {
  const base = CURL_K / (stoneSpeed(stone) + CURL_SOFT);
  return stone.curlDir * base * (sweeping ? SWEEP.curlFactor : 1);
}

/**
 * Advance every live stone one fixed step. `sweeping` applies only to the
 * thrown stone (the one the penguin is polishing for); struck stones slide on
 * plain ice. Returns true while anything is still moving.
 */
export function stepStones(stones, thrown, sweeping, dt, onCollide = null) {
  let anyMoving = false;
  for (const stone of stones) {
    if (stone.out || !stone.moving) continue;
    const speed = stoneSpeed(stone);
    if (speed <= STOP_SPEED) {
      stone.vx = 0; stone.vy = 0; stone.moving = false;
      continue;
    }
    anyMoving = true;
    const ux = stone.vx / speed;
    const uy = stone.vy / speed;
    const isSwept = sweeping && stone === thrown;
    // Curl bends perpendicular to travel; which side depends on the handle.
    const curl = curlNow(stone, isSwept);
    stone.vx += (-uy * curl) * dt;
    stone.vy += (ux * curl) * dt;
    // Friction opposes travel and can stop the stone but never reverse it.
    const decel = frictionNow(isSwept) * dt;
    const newSpeed = Math.max(0, stoneSpeed(stone) - decel);
    const scale = stoneSpeed(stone) > 0 ? newSpeed / stoneSpeed(stone) : 0;
    stone.vx *= scale;
    stone.vy *= scale;
    stone.x += stone.vx * dt;
    stone.y += stone.vy * dt;
    stone.spin += stone.curlDir * dt * (2 + speed / 90);
    // Snow trail: remember where the stone has been, capped for memory.
    const last = stone.trail[stone.trail.length - 1];
    if (!last || Math.hypot(stone.x - last.x, stone.y - last.y) > 9) {
      stone.trail.push({ x: stone.x, y: stone.y, swept: isSwept });
      if (stone.trail.length > 220) stone.trail.shift();
    }
    // Off the sheet is out of play: past the back line, the side lines, or
    // back behind the hack.
    if (stone.x > RINK.x + RINK.width - 6 || stone.x < RINK.x + 30 ||
        stone.y < RINK.y + 8 || stone.y > RINK.y + RINK.height - 8) {
      stone.out = true;
      stone.moving = false;
      stone.vx = 0; stone.vy = 0;
    }
  }
  collide(stones, onCollide);
  return anyMoving || stones.some((s) => s.moving && !s.out);
}

/** Equal-mass elastic collisions with a little energy loss (restitution). */
export function collide(stones, onCollide = null) {
  for (let i = 0; i < stones.length; i += 1) {
    for (let j = i + 1; j < stones.length; j += 1) {
      const a = stones[i];
      const b = stones[j];
      if (a.out || b.out) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const minDist = STONE_R * 2;
      if (dist === 0 || dist >= minDist) continue;
      const nx = dx / dist;
      const ny = dy / dist;
      // Separate the overlap so stones never interpenetrate on screen.
      const push = (minDist - dist) / 2;
      a.x -= nx * push; a.y -= ny * push;
      b.x += nx * push; b.y += ny * push;
      const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (rel <= 0) continue;
      if (onCollide) onCollide(Math.min(1.4, rel / 260));
      const impulse = ((1 + RESTITUTION) / 2) * rel;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      b.vx += impulse * nx; b.vy += impulse * ny;
      a.moving = stoneSpeed(a) > STOP_SPEED;
      b.moving = stoneSpeed(b) > STOP_SPEED;
      // A struck stone takes a hint of the striker's handle.
      if (b.moving && !b.trail.length) b.curlDir = a.curlDir;
    }
  }
}

export function distanceToButton(stone) {
  return Math.hypot(stone.x - HOUSE.x, stone.y - HOUSE.y);
}

/**
 * Score an end the curling way: only the team with the stone closest to the
 * button scores, one point per stone inside the house that beats the other
 * team's best. No stone in the house is a blank end (hammer stays put).
 */
export function scoreEnd(stones) {
  const inHouse = stones.filter((s) => !s.out && distanceToButton(s) <= HOUSE.rings[0] + STONE_R);
  if (!inHouse.length) return { team: null, points: 0, shot: null };
  const sorted = [...inHouse].sort((a, b) => distanceToButton(a) - distanceToButton(b));
  const winner = sorted[0].team;
  const bestOther = sorted.find((s) => s.team !== winner);
  const limit = bestOther ? distanceToButton(bestOther) : Infinity;
  const points = sorted.filter((s) => s.team === winner && distanceToButton(s) < limit).length;
  return { team: winner, points, shot: sorted[0] };
}

/** The stone currently counting as shot rock, or null on an empty house. */
export function shotStone(stones) {
  const inHouse = stones.filter((s) => !s.out && distanceToButton(s) <= HOUSE.rings[0] + STONE_R);
  if (!inHouse.length) return null;
  return inHouse.sort((a, b) => distanceToButton(a) - distanceToButton(b))[0];
}

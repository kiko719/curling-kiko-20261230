// Screenshot scenes behind ?shot=cover|aim|house|final. Each scene builds a
// real match state and, where a stone is sliding, steps the real physics
// forward so trails, curl and the sweeping penguin are the game's own.
import { HOUSE, STONE_R } from './config.js';
import { makeStone, stepStones } from './physics.js';

function resting(team, x, y, spin) {
  const stone = makeStone(team, x, y);
  stone.spin = spin;
  return stone;
}

function midEndStones() {
  return [
    resting('blue', HOUSE.x - 46, HOUSE.y - 58, 0.8),
    resting('red', HOUSE.x + 34, HOUSE.y + 44, 2.1),
    resting('blue', HOUSE.x + 96, HOUSE.y - 30, 1.4),
    resting('red', HOUSE.x - 128, HOUSE.y + 66, 0.3),
    resting('blue', HOUSE.x - 238, HOUSE.y - 18, 2.8),
  ];
}

/** Slide a thrown stone forward with sweeping on, leaving a real brush trail. */
function slideWithSweep(state, throwStone, team, angle, speed, curlDir, seconds) {
  const stone = throwStone(team, angle, speed, curlDir);
  const dt = 1 / 120;
  for (let t = 0; t < seconds; t += dt) stepStones(state.stones, stone, true, dt);
  state.sweeping = true;
  return stone;
}

export function stageShot(name, state, throwStone) {
  state.score = { red: 3, blue: 2 };
  state.endScores = [
    { team: 'red', points: 2 },
    { team: 'blue', points: 2 },
    { team: 'red', points: 1 },
  ];
  if (name === 'aim') {
    state.end = 2;
    state.hammer = 'blue';
    state.stones = midEndStones().slice(0, 4);
    state.remaining = { red: 2, blue: 2 };
    state.phase = 'aim';
    state.turn = 'red';
    state.aim = { angle: -0.045, curlDir: 1, power: 0.58 };
    state.charging = true;
    state.banner = 'Your stone — draw around the guard';
    return;
  }
  if (name === 'house') {
    state.end = 3;
    state.hammer = 'red';
    state.stones = [
      ...midEndStones(),
      resting('red', HOUSE.x - 14, HOUSE.y + 10, 1.9),
      resting('blue', HOUSE.x + 58, HOUSE.y - 74, 0.6),
      resting('red', HOUSE.x - 84, HOUSE.y - 96, 2.4),
    ];
    state.remaining = { red: 0, blue: 0 };
    state.phase = 'endScore';
    state.banner = 'End 3: YOU score 2!  Hammer passes to BLUE';
    state.score = { red: 5, blue: 2 };
    return;
  }
  if (name === 'final') {
    state.end = 4;
    state.hammer = 'blue';
    state.stones = midEndStones();
    state.remaining = { red: 0, blue: 0 };
    state.phase = 'over';
    state.score = { red: 6, blue: 4 };
    state.endScores = [
      { team: 'red', points: 2 },
      { team: 'blue', points: 2 },
      { team: 'red', points: 2 },
      { team: 'blue', points: 2 },
    ];
    // One last red stone resting shot, a touch from the button.
    state.stones.push(resting('red', HOUSE.x + STONE_R, HOUSE.y - 6, 1.2));
    return;
  }
  // Cover: end 3, hammer red, a red draw sliding in with the penguin sweeping
  // ahead of it, brush trail behind, both teams already in the house.
  state.end = 3;
  state.hammer = 'red';
  state.stones = midEndStones();
  state.remaining = { red: 2, blue: 1 };
  state.phase = 'sliding';
  state.turn = 'red';
  slideWithSweep(state, throwStone, 'red', -0.028, 468, 1, 1.22);
  state.banner = 'Sweep! Penguin polish: faster ice, straighter line';
}

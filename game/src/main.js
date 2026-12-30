// Boot, the match state machine, and the one loop. Phases: title -> aim (you)
// or ai (Pebble thinks) -> sliding (sweep!) -> next throw, endScore, over.
// ?shot=cover|aim|house|final stages a screenshot scene instead of playing.
import { HACK, STONES_PER_END, THROW, TOTAL_ENDS, VIEW, otherTeam } from './config.js';
import { makeStone, scoreEnd, stepStones } from './physics.js';
import { aiWantsSweep, planAiShot } from './ai.js';
import { draw } from './render.js';
import { createInput } from './input.js';
import { stageShot } from './shots.js';
import { audioChime, audioClack, audioSlide, audioUnlock } from './audio.js';

const STEP = 1 / 120;
const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');

export function freshMatch() {
  return {
    phase: 'title',
    end: 1,
    hammer: 'red',
    score: { red: 0, blue: 0 },
    endScores: [],
    stones: [],
    remaining: { red: STONES_PER_END, blue: STONES_PER_END },
    turn: 'blue',
    thrown: null,
    sweeping: false,
    charging: false,
    chargeDir: 1,
    aim: { angle: 0, curlDir: 1, power: 0.53 },
    banner: '',
    bannerUntil: 0,
    aiTimer: 0,
    aiPlan: null,
    settleTimer: 0,
    paused: false,
  };
}

const state = freshMatch();
let randState = 123456789;
function rand() {
  randState = (randState * 1664525 + 1013904223) % 4294967296;
  return randState / 4294967296;
}

function announce(text) {
  status.textContent = text;
}

function banner(text, seconds = 2.6) {
  state.banner = text;
  state.bannerUntil = performance.now() / 1000 + seconds;
}

function startMatch() {
  Object.assign(state, freshMatch());
  state.phase = 'aim';
  state.turn = otherTeam(state.hammer);
  beginTurn();
  announce('Match started. End 1. You have the hammer and throw last.');
}

function beginEnd() {
  state.stones = [];
  state.remaining = { red: STONES_PER_END, blue: STONES_PER_END };
  state.thrown = null;
  state.turn = otherTeam(state.hammer);
  beginTurn();
}

function beginTurn() {
  state.sweeping = false;
  state.charging = false;
  state.aim.power = 0.53;
  if (state.turn === 'red') {
    state.phase = 'aim';
    announce(`End ${state.end}. Your stone. Aim, charge, release.`);
  } else {
    state.phase = 'ai';
    state.aiTimer = 1.15;
    state.aiPlan = planAiShot(state, rand);
    banner(`Pebble AI: ${state.aiPlan.call}`, 1.6);
  }
}

export function throwStone(team, angle, speed, curlDir) {
  const stone = makeStone(team, HACK.x, HACK.y);
  stone.vx = Math.cos(angle) * speed;
  stone.vy = Math.sin(angle) * speed;
  stone.curlDir = curlDir;
  stone.moving = true;
  state.stones.push(stone);
  state.remaining[team] -= 1;
  state.thrown = stone;
  state.phase = 'sliding';
  state.sweeping = false;
  return stone;
}

function finishThrow() {
  state.sweeping = false;
  audioSlide(0, false);
  // Hog-line rule: a thrown stone that stops short of the hog line (and hit
  // nothing on the way) is removed from play.
  if (state.thrown && !state.thrown.out && state.thrown.x < 430) {
    state.thrown.out = true;
    banner('Short of the hog line — stone removed', 2);
  }
  const thrownOut = state.thrown && state.thrown.out;
  if (thrownOut) banner('Stone slides out of play!', 1.8);
  if (state.remaining.red === 0 && state.remaining.blue === 0) {
    finishEnd();
    return;
  }
  state.turn = otherTeam(state.turn);
  // A team out of stones simply watches the other finish (hammer end).
  if (state.remaining[state.turn] === 0) state.turn = otherTeam(state.turn);
  beginTurn();
}

function finishEnd() {
  const result = scoreEnd(state.stones);
  state.endScores.push(result);
  if (result.team) {
    state.score[result.team] += result.points;
    banner(
      result.team === 'red'
        ? `End ${state.end}: YOU score ${result.points}!`
        : `End ${state.end}: Pebble AI scores ${result.points}`,
      4,
    );
    // Scoring team hands the hammer over; a blank end keeps it where it is.
    state.hammer = otherTeam(result.team);
  } else {
    banner(`End ${state.end}: blank end — hammer stays with ${state.hammer.toUpperCase()}`, 4);
  }
  announce(state.banner);
  audioChime(result.team === 'red');
  if (state.end >= TOTAL_ENDS) {
    state.phase = 'over';
    state.end = TOTAL_ENDS;
  } else {
    state.phase = 'endScore';
  }
}

function nextEnd() {
  state.end += 1;
  banner(`End ${state.end} — hammer: ${state.hammer.toUpperCase()}`, 2.2);
  beginEnd();
}

const input = createInput(canvas, {
  onAim(x, y) {
    if (state.phase !== 'aim' || state.charging) return;
    const angle = Math.atan2(y - HACK.y, x - HACK.x);
    state.aim.angle = Math.max(-0.34, Math.min(0.34, angle));
  },
  onPress() {
    audioUnlock();
    if (state.phase === 'title') { startMatch(); return; }
    if (state.phase === 'over') { startMatch(); return; }
    if (state.phase === 'endScore') { nextEnd(); return; }
    if (state.phase === 'aim') {
      state.charging = true;
      state.chargeDir = 1;
      state.aim.power = 0;
    }
  },
  onRelease() {
    if (state.phase === 'aim' && state.charging) releaseThrow();
  },
  onKey(key, down) {
    if (down) audioUnlock();
    if (!down) {
      if (key === ' ' && state.phase === 'aim' && state.charging) releaseThrow();
      return;
    }
    if (key === 'enter') {
      if (state.phase === 'title' || state.phase === 'over') startMatch();
      else if (state.phase === 'endScore') nextEnd();
    } else if (key === 'r' && state.phase !== 'title') {
      startMatch();
    } else if (key === 'p') {
      state.paused = !state.paused;
      banner(state.paused ? 'Paused — P to resume' : 'Back on the ice', 1.4);
    } else if (state.phase === 'aim') {
      if (key === 'q') state.aim.curlDir = -1;
      if (key === 'e') state.aim.curlDir = 1;
      if (key === 'a' || key === 'arrowleft') state.aim.angle = Math.max(-0.34, state.aim.angle - 0.008);
      if (key === 'd' || key === 'arrowright') state.aim.angle = Math.min(0.34, state.aim.angle + 0.008);
      if (key === 'w' || key === 'arrowup') state.aim.power = Math.min(1, state.aim.power + 0.04);
      if (key === 's' || key === 'arrowdown') state.aim.power = Math.max(0, state.aim.power - 0.04);
      if (key === ' ' && !state.charging) {
        state.charging = true;
        state.chargeDir = 1;
        state.aim.power = 0;
      }
    }
  },
});

function releaseThrow() {
  state.charging = false;
  const speed = THROW.minSpeed + (THROW.maxSpeed - THROW.minSpeed) * state.aim.power;
  throwStone('red', state.aim.angle, speed, state.aim.curlDir);
  announce('Stone away. Hold to sweep with your penguin.');
}

function update(dt) {
  if (state.banner && performance.now() / 1000 > state.bannerUntil && state.phase !== 'endScore' && state.phase !== 'over') {
    state.banner = '';
  }
  if (state.phase === 'aim') {
    if (input.held('arrowleft') || input.held('a')) state.aim.angle = Math.max(-0.34, state.aim.angle - dt * 0.22);
    if (input.held('arrowright') || input.held('d')) state.aim.angle = Math.min(0.34, state.aim.angle + dt * 0.22);
    if (state.charging) {
      state.aim.power += state.chargeDir * dt * 0.85;
      if (state.aim.power >= 1) { state.aim.power = 1; state.chargeDir = -1; }
      if (state.aim.power <= 0) { state.aim.power = 0; state.chargeDir = 1; }
    }
  } else if (state.phase === 'ai') {
    state.aiTimer -= dt;
    if (state.aiTimer <= 0 && state.aiPlan) {
      const plan = state.aiPlan;
      state.aiPlan = null;
      throwStone('blue', plan.angle, plan.speed, plan.curlDir);
    }
  } else if (state.phase === 'sliding') {
    const thrownTeam = state.thrown ? state.thrown.team : null;
    state.sweeping = thrownTeam === 'red'
      ? input.holding
      : aiWantsSweep(state, state.thrown);
    const moving = stepStones(state.stones, state.thrown, state.sweeping, dt, audioClack);
    const slideSpeed = state.thrown ? Math.hypot(state.thrown.vx, state.thrown.vy) : 0;
    audioSlide(state.thrown && state.thrown.moving ? slideSpeed : 0, state.sweeping);
    if (!moving) {
      state.settleTimer += dt;
      if (state.settleTimer > 0.55) {
        state.settleTimer = 0;
        finishThrow();
      }
    } else {
      state.settleTimer = 0;
    }
  }
}

function resize() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.width = Math.round(VIEW.width * scale);
  canvas.height = Math.round(VIEW.height * scale);
  canvas.style.width = `${canvas.width}px`;
  canvas.style.height = `${canvas.height}px`;
  canvas.style.left = `${(window.innerWidth - canvas.width) / 2}px`;
  canvas.style.top = `${(window.innerHeight - canvas.height) / 2}px`;
  canvas.style.position = 'fixed';
}
window.addEventListener('resize', resize);
resize();

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  stageShot(shot, state, throwStone);
  let painted = 0;
  const paint = () => {
    ctx.setTransform(canvas.width / VIEW.width, 0, 0, canvas.height / VIEW.height, 0, 0);
    draw(ctx, state, 3.25);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  };
  requestAnimationFrame(paint);
} else {
  let last = performance.now();
  let accumulator = 0;
  const frame = (now) => {
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (!state.paused) {
      accumulator += elapsed;
      while (accumulator >= STEP) {
        update(STEP);
        accumulator -= STEP;
      }
    }
    ctx.setTransform(canvas.width / VIEW.width, 0, 0, canvas.height / VIEW.height, 0, 0);
    draw(ctx, state, now / 1000);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

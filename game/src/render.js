// Renderer: the frozen lake from above — snow banks and pines around a polished
// sheet, the house rings, granite stones with team handles, snow brush trails,
// belly-sliding penguin sweepers, and a scoreboard that always shows the end,
// the hammer and the score.
import { HACK, HOUSE, RINK, STONE_R, TEAM, TOTAL_ENDS, VIEW } from './config.js';
import { distanceToButton, shotStone } from './physics.js';

const FONT = 'system-ui, "Segoe UI", sans-serif';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Deterministic pseudo-random from an integer seed, for ice cracks and trees
// that must look identical every frame.
function seeded(n) {
  let t = n * 2654435761 % 4294967296;
  t ^= t >> 13; t = t * 1274126177 % 4294967296; t ^= t >> 16;
  return (t >>> 0) / 4294967296;
}

function drawLake(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, '#10283f');
  sky.addColorStop(0.55, '#173a57');
  sky.addColorStop(1, '#0d2236');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Distant pines along the top and bottom shores.
  for (let i = 0; i < 50; i += 1) {
    const x = seeded(i + 7) * VIEW.width;
    const top = i % 2 === 0;
    const y = top ? 58 + seeded(i + 40) * 30 : 632 + seeded(i + 40) * 34;
    const h = 34 + seeded(i + 90) * 30;
    drawPine(ctx, x, y, h, seeded(i + 3));
  }
  // Snow bank framing the sheet.
  ctx.fillStyle = '#e8f2f8';
  roundRect(ctx, RINK.x - 16, RINK.y - 16, RINK.width + 32, RINK.height + 32, 34);
  ctx.fill();
  ctx.fillStyle = 'rgba(160,195,220,0.55)';
  for (let i = 0; i < 60; i += 1) {
    const x = RINK.x - 12 + seeded(i + 200) * (RINK.width + 24);
    const y = i % 2 === 0 ? RINK.y - 13 + seeded(i + 300) * 8 : RINK.y + RINK.height + 5 + seeded(i + 300) * 8;
    ctx.beginPath(); ctx.ellipse(x, y, 16 + seeded(i) * 22, 5, 0, 0, Math.PI * 2); ctx.fill();
  }
  // The ice itself.
  const ice = ctx.createLinearGradient(RINK.x, RINK.y, RINK.x + RINK.width, RINK.y + RINK.height);
  ice.addColorStop(0, '#cfe9f4');
  ice.addColorStop(0.5, '#e6f4fa');
  ice.addColorStop(1, '#bcdff0');
  ctx.fillStyle = ice;
  roundRect(ctx, RINK.x, RINK.y, RINK.width, RINK.height, 22);
  ctx.fill();
  ctx.save();
  roundRect(ctx, RINK.x, RINK.y, RINK.width, RINK.height, 22);
  ctx.clip();
  for (let i = 0; i < 8; i += 1) {
    if (i % 2 === 0) continue;
    ctx.fillStyle = 'rgba(120,175,215,0.10)';
    ctx.fillRect(RINK.x + i * (RINK.width / 8), RINK.y, RINK.width / 8, RINK.height);
  }
  // Pebble texture: the fine bumps real curling ice is sprayed with.
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 420; i += 1) {
    const x = RINK.x + seeded(i + 500) * RINK.width;
    const y = RINK.y + seeded(i + 900) * RINK.height;
    ctx.fillRect(x, y, 2, 2);
  }
  // Hairline cracks wandering under the surface.
  ctx.strokeStyle = 'rgba(110,160,195,0.35)';
  ctx.lineWidth = 1.4;
  for (let c = 0; c < 7; c += 1) {
    let x = RINK.x + seeded(c + 31) * RINK.width * 0.8;
    let y = RINK.y + seeded(c + 77) * RINK.height;
    ctx.beginPath(); ctx.moveTo(x, y);
    for (let s = 0; s < 6; s += 1) {
      x += 26 + seeded(c * 10 + s) * 46;
      y += (seeded(c * 20 + s) - 0.5) * 54;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // A slow sheen drifting across the ice.
  const sheenX = RINK.x + ((time * 26) % (RINK.width + 500)) - 250;
  const sheen = ctx.createLinearGradient(sheenX, 0, sheenX + 260, 0);
  sheen.addColorStop(0, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0.13)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(RINK.x, RINK.y, RINK.width, RINK.height);
  ctx.restore();
}

function drawPine(ctx, x, y, h, tone) {
  ctx.fillStyle = '#5a4030';
  ctx.fillRect(x - 2, y - 6, 4, 8);
  const greens = ['#173d2c', '#1d4c36', '#256043'];
  for (let tier = 0; tier < 3; tier += 1) {
    const w = h * (0.62 - tier * 0.15);
    const ty = y - 4 - tier * h * 0.26;
    ctx.fillStyle = greens[Math.min(2, tier + (tone > 0.6 ? 1 : 0))];
    ctx.beginPath();
    ctx.moveTo(x - w / 2, ty);
    ctx.lineTo(x + w / 2, ty);
    ctx.lineTo(x, ty - h * 0.42);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(240,248,252,0.85)';
  ctx.beginPath(); ctx.ellipse(x, y - h * 0.92, 5, 3, 0, 0, Math.PI * 2); ctx.fill();
}

function drawSheetLines(ctx) {
  ctx.save();
  roundRect(ctx, RINK.x, RINK.y, RINK.width, RINK.height, 22);
  ctx.clip();
  // Centre line the whole sheet, hack to house.
  ctx.strokeStyle = 'rgba(70,120,165,0.4)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(RINK.x, HOUSE.y); ctx.lineTo(RINK.x + RINK.width, HOUSE.y); ctx.stroke();
  // Hog line the stone must cross, and the tee/back lines through the house.
  ctx.strokeStyle = 'rgba(217,59,59,0.65)';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(430, RINK.y); ctx.lineTo(430, RINK.y + RINK.height); ctx.stroke();
  ctx.strokeStyle = 'rgba(70,120,165,0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(HOUSE.x, RINK.y); ctx.lineTo(HOUSE.x, RINK.y + RINK.height); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(HOUSE.x + HOUSE.rings[0], RINK.y); ctx.lineTo(HOUSE.x + HOUSE.rings[0], RINK.y + RINK.height); ctx.stroke();
  ctx.fillStyle = 'rgba(70,110,150,0.8)';
  ctx.font = `700 15px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('HOG LINE', 430, RINK.y + 24);
  // The house: blue, white, red rings and the button.
  const ringColours = ['#2f6fd6', '#f4f9fc', '#d93b3b', '#f4f9fc'];
  HOUSE.rings.forEach((r, i) => {
    ctx.fillStyle = ringColours[i];
    ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(40,80,120,0.35)';
    ctx.lineWidth = 2; ctx.stroke();
  });
  ctx.fillStyle = '#173a57';
  ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, 5, 0, Math.PI * 2); ctx.fill();
  // The hack: two footholds frozen into the ice.
  ctx.fillStyle = '#33506e';
  roundRect(ctx, HACK.x - 26, HACK.y - 26, 30, 13, 5); ctx.fill();
  roundRect(ctx, HACK.x - 26, HACK.y + 13, 30, 13, 5); ctx.fill();
  ctx.fillStyle = 'rgba(70,110,150,0.85)';
  ctx.font = `700 15px ${FONT}`;
  ctx.fillText('HACK', HACK.x + 54, HACK.y + 60);
  ctx.restore();
}

function drawTrail(ctx, stone) {
  if (stone.trail.length < 2) return;
  for (let i = 1; i < stone.trail.length; i += 1) {
    const a = stone.trail[i - 1];
    const b = stone.trail[i];
    const fade = i / stone.trail.length;
    // Brushed snow: a pale wake, wider and brighter where the penguin swept.
    ctx.strokeStyle = b.swept
      ? `rgba(255,255,255,${0.25 + fade * 0.6})`
      : `rgba(255,255,255,${0.1 + fade * 0.38})`;
    ctx.lineWidth = b.swept ? 21 : 13;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
}

export function drawStone(ctx, stone, isShot) {
  const team = TEAM[stone.team];
  ctx.save();
  ctx.translate(stone.x, stone.y);
  ctx.fillStyle = 'rgba(30,70,105,0.3)';
  ctx.beginPath(); ctx.ellipse(3, 6, STONE_R, STONE_R * 0.82, 0, 0, Math.PI * 2); ctx.fill();
  const granite = ctx.createRadialGradient(-6, -7, 3, 0, 0, STONE_R);
  granite.addColorStop(0, '#9fb2c0');
  granite.addColorStop(0.65, '#64798a');
  granite.addColorStop(1, '#43586a');
  ctx.fillStyle = granite;
  ctx.beginPath(); ctx.arc(0, 0, STONE_R, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(20,40,60,0.55)';
  ctx.lineWidth = 2; ctx.stroke();
  // Speckled granite.
  ctx.fillStyle = 'rgba(230,240,248,0.5)';
  for (let i = 0; i < 9; i += 1) {
    const a = seeded(i * 13 + Math.round(stone.x)) * Math.PI * 2;
    const r = 5 + seeded(i * 29 + Math.round(stone.y)) * 11;
    ctx.fillRect(Math.cos(a) * r, Math.sin(a) * r, 2, 2);
  }
  // Team handle, turning with the stone's spin so curl is visible.
  ctx.rotate(stone.spin);
  ctx.fillStyle = team.stone;
  roundRect(ctx, -13, -6, 26, 12, 6); ctx.fill();
  ctx.fillStyle = team.dark;
  ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (isShot) {
    ctx.strokeStyle = '#ffd34d';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.arc(stone.x, stone.y, STONE_R + 6, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
}

/** A penguin on its belly, flippers paddling: the sweeper, scarf = team. */
export function drawPenguin(ctx, x, y, angle, team, paddle, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(30,70,105,0.28)';
  ctx.beginPath(); ctx.ellipse(2, 8, 30, 13, 0, 0, Math.PI * 2); ctx.fill();
  // Feet trailing behind.
  ctx.fillStyle = '#f59e2e';
  ctx.beginPath(); ctx.ellipse(-30, -9, 9, 5, -0.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(-30, 9, 9, 5, 0.4, 0, Math.PI * 2); ctx.fill();
  // Body.
  const body = ctx.createLinearGradient(0, -18, 0, 18);
  body.addColorStop(0, '#2c3e50');
  body.addColorStop(1, '#16242f');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.ellipse(0, 0, 32, 19, 0, 0, Math.PI * 2); ctx.fill();
  // White belly the penguin slides on.
  ctx.fillStyle = '#f6fafc';
  ctx.beginPath(); ctx.ellipse(4, 0, 24, 13, 0, 0, Math.PI * 2); ctx.fill();
  // Flippers sweeping the ice, alternating fast while sweeping.
  const flap = Math.sin(paddle) * 0.65;
  ctx.fillStyle = '#22364a';
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(10, side * 14);
    ctx.rotate(side * (0.7 + flap * side));
    ctx.beginPath(); ctx.ellipse(13, 0, 15, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // Head, beak pointing down the sheet.
  ctx.fillStyle = '#22364a';
  ctx.beginPath(); ctx.arc(28, 0, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f6fafc';
  ctx.beginPath(); ctx.ellipse(31, 0, 9, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f59e2e';
  ctx.beginPath(); ctx.moveTo(39, -4); ctx.lineTo(51, 0); ctx.lineTo(39, 4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#10202e';
  ctx.beginPath(); ctx.arc(33, -4, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(33, 4, 2.2, 0, Math.PI * 2); ctx.fill();
  // Team scarf.
  ctx.fillStyle = TEAM[team].scarf;
  roundRect(ctx, 15, -11, 9, 22, 4); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(17, 8); ctx.lineTo(2, 20 + Math.sin(paddle * 0.7) * 3); ctx.lineTo(11, 22); ctx.lineTo(22, 11);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawAim(ctx, state) {
  if (state.phase !== 'aim') return;
  const { angle, curlDir, power } = state.aim;
  // Dotted line bending the way the stone will curl.
  ctx.save();
  let x = HACK.x; let y = HACK.y;
  let vx = Math.cos(angle); let vy = Math.sin(angle);
  for (let i = 0; i < 50; i += 1) {
    const step = 17;
    const bend = curlDir * 0.000075 * (1 + i / 14);
    const nvx = vx - vy * bend * step;
    const nvy = vy + vx * bend * step;
    const len = Math.hypot(nvx, nvy); vx = nvx / len; vy = nvy / len;
    x += vx * step; y += vy * step;
    if (i % 2 === 0) {
      ctx.fillStyle = `rgba(255,211,77,${0.95 - i / 60})`;
      ctx.beginPath(); ctx.arc(x, y, 4.5 - i / 22, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.strokeStyle = '#ffd34d';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y, 15, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 21, y); ctx.lineTo(x - 8, y); ctx.moveTo(x + 8, y); ctx.lineTo(x + 21, y);
  ctx.moveTo(x, y - 21); ctx.lineTo(x, y - 8); ctx.moveTo(x, y + 8); ctx.lineTo(x, y + 21);
  ctx.stroke();
  ctx.restore();
  drawPowerMeter(ctx, power, curlDir, state.charging);
}

function drawPowerMeter(ctx, power, curlDir, charging) {
  const x = 84; const y = 618; const w = 330; const h = 20;
  ctx.fillStyle = 'rgba(10,30,50,0.82)';
  roundRect(ctx, x - 12, y - 30, w + 292, 66, 12); ctx.fill();
  ctx.fillStyle = '#dceef8';
  ctx.font = `800 16px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(charging ? 'POWER — release to throw!' : 'POWER — hold SPACE / mouse', x, y - 9);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, x, y, w, h, 9); ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#57c785'); grad.addColorStop(0.55, '#ffd34d'); grad.addColorStop(1, '#e5484d');
  ctx.fillStyle = grad;
  if (power > 0.01) { roundRect(ctx, x, y, w * power, h, 9); ctx.fill(); }
  // Draw weight marker: where a button draw lives on the meter.
  const drawAt = x + w * 0.53;
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(drawAt, y - 4); ctx.lineTo(drawAt, y + h + 4); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 13px ${FONT}`; ctx.textAlign = 'center';
  ctx.fillText('DRAW', drawAt, y + h + 18);
  ctx.fillText('TAKE-OUT', x + w - 34, y + h + 18);
  // Curl handle indicator.
  ctx.fillStyle = '#dceef8';
  ctx.font = `800 16px ${FONT}`; ctx.textAlign = 'left';
  ctx.fillText(curlDir > 0 ? 'CURL: bends DOWN  (Q/E)' : 'CURL: bends UP  (Q/E)', x + w + 44, y + 15);
}

function drawScoreboard(ctx, state) {
  ctx.fillStyle = 'rgba(9,28,47,0.92)';
  roundRect(ctx, 40, 14, 1200, 72, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(140,195,230,0.5)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd34d';
  ctx.font = `900 30px ${FONT}`;
  ctx.fillText('PENGUIN & PEBBLE', 64, 48);
  ctx.fillStyle = '#a9cbe2';
  ctx.font = `700 16px ${FONT}`;
  ctx.fillText('frozen-lake curling', 66, 72);
  // End + hammer in the middle: the two things a curler checks first.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 30px ${FONT}`;
  ctx.fillText(`END ${Math.min(state.end, TOTAL_ENDS)} / ${TOTAL_ENDS}`, 707, 50);
  ctx.font = `800 17px ${FONT}`;
  ctx.fillStyle = TEAM[state.hammer].stone === '#d93b3b' ? '#ff9a9a' : '#9cc4ff';
  ctx.fillText(`HAMMER: ${TEAM[state.hammer].name}${state.hammer === 'red' ? ' (you throw last)' : ' (AI throws last)'}`, 707, 74);
  // Scores and stones remaining, both teams.
  for (const [team, x] of [['red', 462], ['blue', 952]]) {
    const t = TEAM[team];
    ctx.textAlign = 'center';
    ctx.fillStyle = t.stone;
    ctx.font = `900 21px ${FONT}`;
    ctx.fillText(`${t.name} · ${t.label}`, x, 40);
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 34px ${FONT}`;
    ctx.fillText(String(state.score[team]), x - 72, 76);
    // Stones still to throw this end, as little handles.
    for (let i = 0; i < 4; i += 1) {
      const px = x - 24 + i * 36;
      const left = i < state.remaining[team];
      ctx.globalAlpha = left ? 1 : 0.22;
      ctx.fillStyle = '#7d93a6';
      ctx.beginPath(); ctx.arc(px, 62, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = t.stone;
      roundRect(ctx, px - 8, 58, 16, 8, 4); ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
}

function drawBanner(ctx, state) {
  if (!state.banner) return;
  ctx.fillStyle = 'rgba(9,28,47,0.88)';
  const w = Math.min(880, 90 + state.banner.length * 17);
  roundRect(ctx, (VIEW.width - w) / 2, 128, w, 58, 14); ctx.fill();
  ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 27px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(state.banner, VIEW.width / 2, 166);
}

function drawHint(ctx, state) {
  const hints = {
    title: 'ENTER or click to play · 4 ends · hammer throws last',
    aim: 'Mouse / ← → aim · Q/E curl handle · hold SPACE or mouse for power, release to throw',
    sliding: 'HOLD SPACE or mouse: penguin sweeps — ice gets faster, curl straightens!',
    ai: 'Pebble AI is reading the house…',
    endScore: 'ENTER for the next end',
    over: 'R or ENTER to play again',
  };
  const text = hints[state.phase] || '';
  if (!text) return;
  ctx.font = `700 19px ${FONT}`;
  const w = ctx.measureText(text).width + 44;
  ctx.fillStyle = 'rgba(9,28,47,0.85)';
  roundRect(ctx, (VIEW.width - w) / 2, 664, w, 40, 12); ctx.fill();
  ctx.fillStyle = '#eaf5fc';
  ctx.textAlign = 'center';
  ctx.fillText(text, VIEW.width / 2, 691);
}

function drawTitle(ctx, state, time) {
  ctx.fillStyle = 'rgba(8,24,42,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd34d';
  ctx.font = `900 76px ${FONT}`;
  ctx.fillText('PENGUIN & PEBBLE', VIEW.width / 2, 238);
  ctx.fillStyle = '#eaf5fc';
  ctx.font = `700 26px ${FONT}`;
  ctx.fillText('Curling on a frozen lake, swept by penguins', VIEW.width / 2, 282);
  ctx.font = `600 21px ${FONT}`;
  ctx.fillStyle = '#bcd9ec';
  const lines = [
    'Aim with the mouse, pick your curl with Q/E, hold to charge power.',
    'While your stone slides, HOLD to send your penguin sweeping ahead of it:',
    'swept ice is faster and the stone curls less — rescue a light draw!',
    '4 ends · 4 stones each · closest to the button scores · hammer throws last.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 336 + i * 34));
  const pulse = 1 + Math.sin(time * 4) * 0.04;
  ctx.save();
  ctx.translate(VIEW.width / 2, 540);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#e5484d';
  roundRect(ctx, -170, -32, 340, 64, 16); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 28px ${FONT}`;
  ctx.fillText('▶  PLAY  (ENTER)', 0, 10);
  ctx.restore();
  drawPenguin(ctx, 330, 540, 0.12, 'red', time * 9, 1.25);
  drawPenguin(ctx, 950, 540, Math.PI - 0.12, 'blue', time * 9 + 2, 1.25);
}

function drawGameOver(ctx, state, time) {
  ctx.fillStyle = 'rgba(8,24,42,0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const won = state.score.red > state.score.blue;
  const tied = state.score.red === state.score.blue;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd34d';
  ctx.font = `900 68px ${FONT}`;
  ctx.fillText(tied ? 'A DRAW ON THE LAKE' : won ? 'YOU WIN THE LAKE!' : 'PEBBLE AI WINS', VIEW.width / 2, 210);
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 40px ${FONT}`;
  ctx.fillText(`RED ${state.score.red}  —  ${state.score.blue} BLUE`, VIEW.width / 2, 268);
  // End-by-end scorecard, in the sport's own spirit.
  const x0 = VIEW.width / 2 - 260; const y0 = 310;
  ctx.fillStyle = 'rgba(9,28,47,0.92)';
  roundRect(ctx, x0, y0, 520, 196, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(140,195,230,0.5)'; ctx.stroke();
  ctx.font = `800 20px ${FONT}`;
  ctx.fillStyle = '#a9cbe2';
  ctx.fillText('END', x0 + 80, y0 + 42);
  for (let e = 0; e < TOTAL_ENDS; e += 1) ctx.fillText(String(e + 1), x0 + 190 + e * 72, y0 + 42);
  ctx.fillText('TOTAL', x0 + 470, y0 + 42);
  for (const [row, team] of [[0, 'red'], [1, 'blue']]) {
    const y = y0 + 96 + row * 56;
    ctx.fillStyle = TEAM[team].stone;
    ctx.font = `900 22px ${FONT}`;
    ctx.fillText(TEAM[team].name, x0 + 80, y);
    ctx.fillStyle = '#ffffff';
    for (let e = 0; e < TOTAL_ENDS; e += 1) {
      const entry = state.endScores[e];
      ctx.fillText(entry && entry.team === team ? String(entry.points) : '0', x0 + 190 + e * 72, y);
    }
    ctx.font = `900 26px ${FONT}`;
    ctx.fillText(String(state.score[team]), x0 + 470, y);
  }
  ctx.fillStyle = '#eaf5fc';
  ctx.font = `800 24px ${FONT}`;
  ctx.fillText('Press R or ENTER for a rematch', VIEW.width / 2, 580);
  drawPenguin(ctx, 300, 470, 0.1, won || tied ? 'red' : 'blue', time * 10, 1.3);
  drawPenguin(ctx, 980, 470, Math.PI - 0.1, won ? 'blue' : 'red', time * 10 + 3, 1.3);
}

export function draw(ctx, state, time) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawLake(ctx, time);
  drawSheetLines(ctx);
  for (const stone of state.stones) if (!stone.out) drawTrail(ctx, stone);
  const shot = shotStone(state.stones);
  // Idle penguins wait by the hack; the sweeper rides ahead of a sliding stone.
  if (state.phase === 'aim' || state.phase === 'ai' || state.phase === 'title') {
    drawPenguin(ctx, HACK.x - 58, HACK.y - 74, 0.25, 'red', time * 3, 0.95);
    drawPenguin(ctx, HACK.x - 58, HACK.y + 78, -0.25, 'blue', time * 3 + 2, 0.95);
  }
  drawAim(ctx, state);
  if (state.phase === 'aim') {
    drawStone(ctx, { team: 'red', x: HACK.x, y: HACK.y, spin: 0.4, out: false, trail: [] }, false);
  }
  for (const stone of state.stones) if (!stone.out) drawStone(ctx, stone, stone === shot);
  if (state.sweeping && state.thrown && state.thrown.moving) {
    const s = state.thrown;
    const speed = Math.hypot(s.vx, s.vy) || 1;
    const px = s.x + (s.vx / speed) * 58;
    const py = s.y + (s.vy / speed) * 58;
    // Polished strip the penguin is laying down.
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 24; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(px, py); ctx.stroke();
    drawPenguin(ctx, px, py, Math.atan2(s.vy, s.vx), s.team, time * 22, 1);
    ctx.fillStyle = 'rgba(9,28,47,0.85)';
    roundRect(ctx, px - 62, py - 64, 124, 30, 9); ctx.fill();
    ctx.fillStyle = '#ffd34d';
    ctx.font = `900 17px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillText('SWEEPING!', px, py - 43);
  }
  drawScoreboard(ctx, state);
  drawBanner(ctx, state);
  if (state.phase === 'title') drawTitle(ctx, state, time);
  if (state.phase === 'over') drawGameOver(ctx, state, time);
  drawHint(ctx, state);
}

export { distanceToButton };

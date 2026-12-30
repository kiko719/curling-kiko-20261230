// Penguin & Pebble: every tuning number for the frozen-lake rink in one place.
// The sheet runs left (hack) to right (house) so the whole end reads at a glance.
export const VIEW = { width: 1280, height: 720 };
export const RINK = { x: 52, y: 104, width: 1176, height: 512 };
export const HACK = { x: 168, y: 360 };
export const HOUSE = { x: 1006, y: 360, rings: [152, 104, 58, 20] };
export const STONE_R = 19;
export const STONES_PER_END = 4;
export const TOTAL_ENDS = 4;

// Throw speed range in px/s. A draw to the button (838 px from the hack) needs
// about sqrt(2 * FRICTION * 838) = 445 px/s before curl, so mid-power is a draw
// and full power is a firm take-out.
export const THROW = { minSpeed: 285, maxSpeed: 585 };
// Ice friction as a constant deceleration, px/s^2.
export const FRICTION = 118;
// Sweeping polishes the ice ahead of the stone: friction drops to 60% and the
// curl (lateral bend) drops to 45% while the penguin is sweeping.
export const SWEEP = { frictionFactor: 0.6, curlFactor: 0.45 };
// Lateral curl acceleration = CURL_K / (speed + CURL_SOFT), px/s^2: the bend
// grows as the stone slows, the way a real curling stone hooks late.
export const CURL_K = 5200;
export const CURL_SOFT = 120;
export const RESTITUTION = 0.92;
export const STOP_SPEED = 7;

export const TEAM = {
  red: { name: 'RED', label: 'You', stone: '#d93b3b', dark: '#8f1d1d', scarf: '#e5484d' },
  blue: { name: 'BLUE', label: 'Pebble AI', stone: '#2f6fd6', dark: '#173f7d', scarf: '#3e8bff' },
};
export const otherTeam = (team) => (team === 'red' ? 'blue' : 'red');

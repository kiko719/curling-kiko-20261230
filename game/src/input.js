// Input: mouse aims and holds, keyboard does everything too. Handlers report
// intent through callbacks; main.js owns what the intent means per phase.
import { VIEW } from './config.js';

export function createInput(canvas, handlers) {
  const keys = new Set();
  let mouse = { x: VIEW.width * 0.7, y: VIEW.height / 2, down: false };

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
      y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    mouse = { ...mouse, ...toLogical(event) };
    handlers.onAim(mouse.x, mouse.y);
  });
  canvas.addEventListener('pointerdown', (event) => {
    mouse = { ...mouse, ...toLogical(event), down: true };
    canvas.setPointerCapture(event.pointerId);
    handlers.onPress();
  });
  const release = () => {
    if (!mouse.down) return;
    mouse = { ...mouse, down: false };
    handlers.onRelease();
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    keys.add(key);
    if ([' ', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(key)) event.preventDefault();
    handlers.onKey(key, true);
  });
  window.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    keys.delete(key);
    handlers.onKey(key, false);
  });

  return {
    get mouse() { return mouse; },
    held: (key) => keys.has(key),
    /** True while the player is holding anything that means "sweep / charge". */
    get holding() { return mouse.down || keys.has(' '); },
  };
}

# Penguin & Pebble — Frozen-Lake Curling

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/kiko719/curling-kiko-20261230/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/kiko719/curling-kiko-20261230/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

A complete curling game on a frozen lake, swept by penguins. Static files under
`game/`, no build step, no network requests: open `game/index.html` in a desktop
browser (or run `node serve.ts` and visit the printed localhost address) and play
offline with keyboard and mouse.

## The game

You are RED; Pebble AI skips BLUE. A match is **4 ends**, **4 stones per team per
end**. The team with the hammer throws last; the scoring team hands the hammer
over, a blank end keeps it. Only the team closest to the button scores, one point
per stone beating the opponent's best — real curling scoring, with a hog-line
rule (stop short and your stone is removed) and stones that slide out of play.

## Controls

- **Mouse / ← → / A D** — aim (the dotted line bends the way the stone will curl)
- **Q / E** — curl handle: bend up or bend down
- **Hold SPACE or mouse, release** — charge power (ping-pong meter with DRAW and
  TAKE-OUT marks) and throw
- **Hold SPACE or mouse while sliding** — your penguin belly-slides ahead of the
  stone and sweeps
- **P** pause · **R** restart · **ENTER** start / next end

## Physics (measured, not decorative)

- Ice friction is a constant **118 px/s²** deceleration. A 445 px/s draw stops
  ~48 px from the button after curling ~48 px sideways; curl acceleration is
  `5200 / (speed + 120)` px/s², so the bend grows as the stone slows, hooking
  late like a real stone.
- **Sweeping is measurable:** while the penguin sweeps, friction drops to
  **×0.60 (70.8 px/s²)** and curl to **×0.45** (at 300 px/s: 12.38 → 5.57 px/s²).
  A light 400 px/s draw that would stop 170 px short of the button can be swept
  into the house — but sweep a full-weight draw the whole way and it sails out
  the back, so timing the sweep is the skill.
- Stone-on-stone collisions are equal-mass elastic with restitution 0.92:
  take-outs, freezes and guards all play as they should.
- Sound is synthesised WebAudio (granite rumble, sweep hiss, stone clack) — no
  audio files, nothing loaded over the network.

## Pebble AI

The blue skip reads the house: take-out weight on your shot rock, a guard when
protecting its own late in the end, a freeze beside your stone, otherwise a draw
to a varied spot — each call blurred by a human-sized error, and its penguin
sweeps when a stone looks light for the house.

## Layout

- `game/index.html` + `game/src/` — the game, split by job: `config.js` (rink &
  tuning), `physics.js` (friction/curl/sweep/collisions/scoring), `ai.js`
  (Pebble's calls), `render.js` (lake, house, stones, penguins, scoreboard),
  `input.js`, `audio.js`, `shots.js` (screenshot scenes), `main.js` (match flow)
- `main.ts` — hands the entry in: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` via the kit's `vendor/makefun-game.ts` (unchanged)
- `screenshots/` — four real browser renders (`?shot=cover|aim|house|final`)
- `serve.ts` — tiny static server for local play

MIT licensed; original art, names and code.

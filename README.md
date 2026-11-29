# Ashfall Duel

[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/agitdut/ashfall-duel/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/agitdut/ashfall-duel/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

A complete two-player fighting game that runs offline in a desktop browser
from its own files. Two original fighters duel in a ruined volcanic shrine
at dusk while ash falls: **Kira, the Ember Fencer** — fast, short reach —
against **Sable, the Ash Warden** — slow, long spear reach. Best of three
rounds, 60 seconds a round, first to two rounds takes the duel.

## How to play

Two players share one keyboard. No mouse needed, no network needed.

| | Player 1 — Kira | Player 2 — Sable |
| --- | --- | --- |
| Move | `A` / `D` | `←` / `→` |
| Jump | `W` | `↑` |
| Block | `S` (hold) | `↓` (hold) |
| Jab — fast, short reach | `F` | `,` |
| Sweep — slow, long reach, heavy | `G` | `.` |
| Special — projectile, costs half a meter | `H` | `/` |

`P` pauses, `R` restarts the match, `Enter` starts from the title screen.

## The fight, in depth

- **Distinct moves, distinct match-up.** Kira's jab starts a frame sooner
  and recovers faster; Sable's spear reaches further and hits harder.
  Learning the spacing — when to poke, when to sweep — is the game.
- **Blocking reads.** A held block stops a blow with a blue spark and
  only chip damage, but blocking builds no meter and eats blockstun.
- **Meter and specials.** Landing hits and taking hits build meter.
  At half meter a fighter can throw an ember bolt (Kira) or an ash lance
  (Sable) — a projectile the other player must jump or block.
- **Feel.** Hits freeze both fighters for a few frames (hitstop), heavy
  blows shake the screen, and a KO drops the loser in slow motion.
- **Rounds.** Best of three, 60-second timer, round embers under each
  health bar, and a winner screen with the victor's taunt.

## Run it

```sh
node serve.ts        # serves game/ at http://localhost:8080
```

Or serve `game/` with any static server and open `index.html`. The game
is plain static files — no build step, no network request, no assets to
download. All art is drawn from code and all sound is synthesized with
WebAudio.

## Layout

- `game/index.html` — the page, canvas and HUD shell
- `game/src/config.js` — arena numbers, fighter definitions, move data
- `game/src/input.js` — keyboard state and input buffering for two players
- `game/src/fighters.js` — fighter state machine and move execution
- `game/src/combat.js` — hit resolution, blocking, projectiles, round flow
- `game/src/particles.js` — hit sparks, dust, drifting ash
- `game/src/render.js` — the shrine stage, fighter sprites and HUD
- `game/src/audio.js` — synthesized sound effects (WebAudio, no files)
- `game/src/main.js` — game loop, states, screenshot staging, self-test

## Test it headlessly

```sh
node serve.ts &
chromium --headless=new --disable-gpu --no-sandbox \
  --dump-dom "http://localhost:8080/?selftest=1" | grep SELFTEST
```

The self-test plays the game with synthetic keys — title, movement,
jump, jab damage, blocking, special projectile, KO round end and match
end — and prints one `PASS`/`FAIL` line per check.

## Entry

Built for the make.fun bounty
[best-two-player-fighting-game-20261129-1200](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200).
`main.ts` hands the game in: it copies `game/` and `screenshots/` to
`/output` and writes `dossier.json` with the vendored make.fun library.

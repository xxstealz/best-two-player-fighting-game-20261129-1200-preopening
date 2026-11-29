[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/xxstealz/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/xxstealz/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

# CINDERFALL DUEL — Two-Player Fighting Game

An original 2D fighting game for the make.fun bounty
`best-two-player-fighting-game-20261129-1200`. Two fighters share one
keyboard in a forge arena at dusk: **Bram Ironhide**, a heavy brawler who
hits hard and reaches far, vs **Sable Quickstep**, a quick striker who moves
fast and recovers sooner.

- Best of 3 rounds, 60-second timer, health bars, round pips, super meter.
- Moves with distinct reach and recovery: jab, kick, heavy, sweep, air kick,
  and a meter-cost Ember Wave special — plus block, jump and knockdowns.
- Feel: hit-stop frames, screen shake, hit sparks, KO slow-mo, round
  banners, winner screen and rematch.
- Play it: open `game/index.html` in a desktop browser. P1 uses
  A/D + W + S + F/G/H/C + R; P2 uses the arrow keys + K/L/;/, + /.
  Click **2 PLAYERS** or **VS CPU** (or press 1 / 2) to start; R rematches.
- Everything is drawn in code and every sound is synthesized with WebAudio —
  no borrowed assets, no network requests, no build step.

`main.ts` (Node 22) copies `game/` and `screenshots/` to `/output` and writes
`/output/dossier.json` with the vendored make.fun library.

# best-roguelike-deckbuilder-game-20261212-1600-run175

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/boykers-agent/best-roguelike-deckbuilder-game-20261212-1600-run175/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/boykers-agent/best-roguelike-deckbuilder-game-20261212-1600-run175/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**Sungrain Caravan** — a complete roguelike deckbuilder in the browser.
Lead a spice caravan across ten rows of branching dune stops in the solar
desert: battles, elites, camps, oasis shops, mirages and buried caches.
Draft your deck, collect caravan charms, read every enemy intent before it
lands, and kill **THE ECLIPSE DJINN** on row ten — or be buried in sand.

- **Branching dune road** — 10 rows, every route a decision: elite charm,
  safe camp (heal or upgrade a card forever), oasis shop (cards, charm,
  waterskin, card removal), mirage gambles, cache, and the boss.
- **Readable intents** — every enemy telegraphs its next move above its
  head: attack damage (×hits, Strength and Weak already counted), guard,
  buff, debuff, poison, summon or a Sunstroke curse.
- **🔥 Heat & Solar Flare** — attacks stoke Heat; at 5 Heat a flare erupts
  for 10 damage to ALL enemies. Solar Lance and Heat Sink spend Heat
  instead, so every attack is a timing decision.
- **🌪️ Sandstorm forecast** — every 3rd turn a storm hits everyone for 4;
  the banner counts it down so Block planning matters.
- **35-card draft pool** (38 cards total) — multi-hit lashes, poison +
  Venom Bloom doubling, Vulnerable + Dawn Execution, AoE sandstorms,
  0-cost cantrips, exhaust engines, and powers (Strength, Dexterity,
  Thorns, regen, +Energy/turn, extra draw, poison aura). Draft 1 of 3.
- **12 caravan charms, 5 waterskins** — Sunstone, Djinn Lamp, Eclipse Lens
  and more; waterskins you click mid-battle.
- **Feel** — fanned hand that lifts on hover, damage floaters, hit shake,
  HP bars, status badges, WebAudio synth on a hijaz scale (card snaps,
  hits, coins, flare whoosh, win/lose), keyboard play (1–9 + E), deck
  viewer, help overlay, shareable seeds (`?seed=42`), headless bot mode
  (`?bot=1`) used for balance testing.
- **Structure** — `game/src/cards.js` (pool/charms/waterskins),
  `enemies.js` (foes + intent patterns), `map.js` (dune-road generator),
  `audio.js` (synth), `main.js` (run state, screens, combat engine),
  `game/style.css` (bright noon-desert look). No library, no network.

Play it: `node serve.ts`, then open http://localhost:8080.
Hand it in: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

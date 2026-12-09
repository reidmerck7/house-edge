# Changelog

## 0.5.0 · Night Shift overhaul (presentation only)

- New machine drawn live in the browser: machined dark-steel cabinet, Deco marquee with chase bulbs that doubles as the win banner, rose side neon, cyan pips, and dark glass reel lanes in place of the gold tiles.
- Emoji symbols restyled: a light pool in the symbol's tag colour, rarity corner brackets, enhancement backings, and sharper value chips.
- Spin motion: wind-up, motion blur, light streaks, 170 ms staggered stops with a bounce, and a one-step slide for Nudge. A new reel whir plays under the original spin sound and steps down as each reel stops.
- Square-by-square count: each scoring square pulses, shows its amount, and sends a streak into COINS or MULT, which ticks on arrival. A hit counter tracks the chain. Tonight's rent progress waits until the payout lands.
- Strikes: a neon tube with a white-hot core and a travelling head that lights each true cell in order. Jackpot Lines and Full House stamp the board, chase the cabinet lights, and fan rays. Wide matches frame each cell.
- Events: local bomb rings, warm shards for permanent breaks, cool ghosts returning to the Bag for temporary blasts, a lunge for eating, and a card flip for transforms.
- Payout: the original tiers, now with a marquee banner, spark fountains, fireworks on the top tiers, and the win carried into Savings as light instead of a coin pile.
- Mobile: picking a machine, stake, kit or Back Room option no longer scrolls the menu back to the top, and re-rendered rooms (buying in the Shop) keep their scroll. The layout re-measures through a rotation (orientationchange, screen orientation and visual viewport events, re-checked as the phone settles), so portrait and landscape swap live mid-run, including mid-spin and inside rooms.
- Item readouts: every relic, symbol, Pact, Chip, Fortune and Active now explains itself against your run. Cards and hover tips show what its keywords mean, how many matching symbols you own and how often they land, the odds of meeting conditions like "4+ Food on the board", and a typical-spin test that runs the real scorer on 36 throwaway copies of your run ("Typical spin $81 → $96"). Owned relics show what they're worth to you right now. The live run, its RNG and its save are never touched.
- Intermission, route and Rigging Bench: each gets its own entrance (a neon INTERMISSION sign over a hall of doors lighting up; a glowing road forking into the three routes; welding sparks and a stamped RIGGING BENCH). The door screen is a hall of real doors, each listing what you get and what it costs, with a 1-2-3 step strip that shows the next Shift and its rent. Route cards are road signs with colour-coded rent, Nudge and Hold changes and both rent quotes. The Rigging Bench is three numbered steps with tag chips, device cards in plain words, and reel-shaped buttons in place of the old dropdowns, plus a live summary of what you're fitting. Rules unchanged.
- Intermission rooms are places now, not menus. Each door plays a short themed entrance (tap to skip; off with reduced motion): the Shop's neon OPEN sign flickers on and the shutter rolls up, the Back Alley buzzes on in the rain and fog wipes you in, the Vault's wheel spins and the door swings open on blue light, the Chapel's stained glass wakes and light floods in, and the Crossroads lights a ring of candles and burns in a sigil. Inside, each room has its own set: an awning, shelves, a till and paper price tags in the Shop; a brick wall with rain in the Alley; a vault ring and a pedestal in the Vault; stained glass and drifting motes in the Chapel; a stranger, candles and contracts with a signature line at the Crossroads. Choices, prices and rules are unchanged.
- UI: Night Shift restyle, a rent progress bar, pattern shape glyphs in the paytable, "1 away" labels on near matches, and side rails that dim while the count plays.
- Rules, balance, saves, and the original sound effects and music are unchanged. The engine section is hash-locked to 0.4.2 (`tests/engine-lock.test.cjs`), and the source now lives in `src/`, assembled by `node build.mjs`.

## 0.4.2 · Balanced Preview

- Ordinary Star offers are scarcer in Classic solo; the focused Cosmic slot, two starting Eclipse Stars and the existing payout cap remain.
- Scoring and the Inspector share pattern geometry and preserve the scoring sequence.
- Added offer frequency and pattern parity checks.

## 0.4.1 · Balance Lab

- Wrecking Crew opens with Wrench and Gear instead of Can and one Cherry, building around Tool positioning without buffing explosives.
- Classic solo: kept the first four rent bills and compounded a 0.85 factor on bills five through nine. Routes, Stakes, and pacts still modify the bill. Endless uses the existing curve.
- Classic solo: Star's board-wide bonus has a per-trigger cap. The Moon, Sun, and Planet mechanics and Cosmic draft pool are unchanged.
- Isolated this preview's solo saves and unlocks. The existing live Pages site, 0.4.0 branch, Daily, and Versus rules are unchanged.
- Added a repeatable headless balance bench and tests for the rent curve, route preview, Star, and mode isolation.

## 0.4.0 · Rig the House

- Classic starter kits, draft focus, reel rigs, routes, boss counterplay, seed input, board preview and payout receipt, and per-shift ledger.
- Corrected Debt removal and clarified Copycat's actual scoring scope.

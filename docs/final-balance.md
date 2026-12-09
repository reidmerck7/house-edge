# 0.4.2 balance record: Star supply and shared pattern geometry

Baseline: House Edge 0.4.1, commit `5d5d6941b7fb2a100769972abf300252a85309e7`. This review does not change graphics or audio.

## Rules

- Classic solo only: Star is dealt into **ordinary** draft and shop offers at Uncommon odds, and shops price Star at the Uncommon tier. Existing Stars still score normally, and keep their +3-per-trigger cap. The initial Eclipse Circuit bag still has its two Stars. The targeted Cosmic choice still rolls from the original tagged pool, so players can build toward Star rather than being forced into it.
- Star remains Common for symbol effects (Alchemy, Mushroom, and similar). Daily, Versus, and other cabinet offers use the original rarity odds. Moon, Sun, Planet, Wrecking Crew's opening package, and rent are untouched by this change.
- The engine now owns canonical geometry for scoring and the Inspector's one-away templates. The scoring order and greedy contiguous-row rule are unchanged. The Inspector still shows patterns based on visible tiles. It never samples unknown reserve symbols or displays new odds. The Guide rig retains its intended ability to inspect its known incoming tile. Symbols may still transform, be eaten, or blast neighbors before scoring.

## What changed in the randomized offers?

500 fixed seed pairs, shift 2, all unlocked. A count is how many offer sets contained a Star, not how many Stars players obtained.

| Supply | 0.4.1 | Candidate |
| --- | ---: | ---: |
| Classic solo ordinary draft | 108 / 500 | 9 / 500 |
| Classic solo ordinary shop | 108 / 500 | 14 / 500 |
| Focused Cosmic guarantee | 70 / 500 | 70 / 500 |

The complete draft and shop offers, including prices and order, matched baseline for each of the 500 seeds under Daily, Versus, and the alternate Orchard cabinet.

## Measured win-rate sensitivity

These figures isolate the Star-availability change from any later kit adjustment. The ordinary build-aware bench uses nudges; the secondary policy keeps the same drafting, shopping and holds but never nudges.

| Ordinary build-aware policy • wins per 500 paired seeds | 0.4.1 | Star + geometry | Skip (candidate) |
| --- | ---: | ---: | ---: |
| Open Draft | 296 | 296 | 0 |
| Orchard Ledger | 168 | 198 | 0 |
| Eclipse Circuit | 388 | 273 | 0 |
| Wrecking Crew | 152 | 173 | 5 |

The gap between highest and lowest falls from 47.2 to 24.6 percentage points. All kits crossed the 25% calibration floor, but this is not a claim that they are interchangeable or that the tests hit the original 25–45% target for every policy. Open Draft and Eclipse still clear more than half with this policy. The skip baseline remains below 2%.

| No-nudge policy • wins per 500 | Baseline | Candidate | Baseline holdout | Candidate holdout |
| --- | ---: | ---: | ---: | ---: |
| Open Draft | 343 | 344 | 330 | 339 |
| Orchard Ledger | 106 | 130 | 104 | 125 |
| Eclipse Circuit | 368 | 262 | 386 | 282 |
| Wrecking Crew | 107 | 118 | 106 | 112 |

Seed blocks are offset 0 (7,919–3,959,500) and offset 500 (3,967,419–7,919,000), paired within each block. The independent ordinary-policy holdout had Eclipse at 298/500 (skip 0/500) and Wrecking Crew at 184/500 (skip 2/500). Changing Star availability materially lowered Eclipse in both paired no-nudge blocks and preserved a deliberate Cosmic focus path. Wrecking Crew and Orchard still need real player checks.

## Verify

```sh
node --test tests/engine.test.cjs tests/pattern-parity.test.cjs
node tests/rig.cjs
git show 5d5d6941b7fb2a100769972abf300252a85309e7:index.html >/tmp/house-edge-041.html
node tests/availability-check.cjs /tmp/house-edge-041.html index.html
node tests/balance.cjs index.html 500 '[{"name":"candidate"}]'
HE_SEED_OFFSET=500 node tests/balance.cjs index.html 500 '[{"name":"candidate holdout"}]'
HE_SEED_OFFSET=500 node tests/balance.cjs /tmp/house-edge-041.html 500 '[{"name":"baseline holdout","pols":["build-no-nudge"]}]'
HE_SEED_OFFSET=500 node tests/balance.cjs index.html 500 '[{"name":"candidate holdout","pols":["build-no-nudge"]}]'
```

Pattern tests compare the original match list, order, and geometry on 2,500 seeded boards across five different board sizes, including Wild/cursed symbols, blanks, and dead cells. A separate 500-board check compares the exact payout **and the whole scoring event sequence** with the original matcher. Additional checks cover near-pattern handoff and verify that near matching cannot read the reserve.

Bot comparisons are directional, not playtest win rates. They use all unlocks, Classic Stake 0, events off, Brass Hall, and simple drafting/Shop/Hold/Nudge behavior. They omit active-item play, user judgement, and Android/iPhone checks. A human pilot should replay a shared seed on Eclipse, Orchard and Wrecking Crew, test the first shop and later bust decisions, and note whether the starting plan is legible without a guide.

## Rejected wide Orchard buffs

The fresh-profile spot check prompted tests of stronger Orchard starting bags. Replacing the Mouse generally raised wins for the no-draft policy into double digits; those changes were rejected rather than solving one starter by making it self-playing. The default Orchard identity and kit are unchanged.

# Balance Lab: working record

**Baseline:** House Edge 0.4.0, [f1c61ed](https://github.com/reidmerck7/house-edge/commit/f1c61edc91d1183178e9d286e536c9098e21ba78); this lab is a separate preview, not a production merge.

## Why this is the next build

The independent review's paired experiments found that capping Moon/Sun retriggers hardly moved Eclipse. Switching available drafts from Food to Cosmic moved Orchard from 17 to 97 wins in the 150-seed bot. Removing Star from the pool moved Eclipse from 112 to 72, but also changed which symbols the bot saw. This lab tests a narrower change that keeps Star draftable, plus a flatter late bill. It doesn't treat a bot's win rate as a prediction for people.

| Campaign shift | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Classic solo baseline (Brass Hall, Stake 0, no pacts) | 130 | 330 | 680 | 1,400 | 2,900 | 6,100 | 13,000 | 28,000 | 60,000 |
| Balance Lab | 130 | 330 | 680 | 1,400 | 2,465 | 4,407 | 7,984 | 14,616 | 26,622 |

## Reproduce

Run from the repository root with Node:

```sh
node --test tests/engine.test.cjs
node tests/rig.cjs
git show f1c61edc91d1183178e9d286e536c9098e21ba78:index.html > /tmp/house-edge-040.html
node tests/balance.cjs /tmp/house-edge-040.html 500 '[{"name":"control"},{"name":"rent only","rent":0.85},{"name":"Star only","starCap":3},{"name":"combined","rent":0.85,"starCap":3}]'
node tests/balance.cjs index.html 500 '[{"name":"actual build"}]'
```

The runner uses fixed seeds `(index + 1) × 7919`, Classic, Stake 0, all unlocks, machine events disabled, always Brass Hall. Set `HE_SEED_OFFSET=500` to run a disjoint next block. Output columns are variant, policy, starter, wins, modal bust shift, bust counts, and average top-spin share across scored shifts. `skip` skips all drafts and spends no shop money or Hold/Nudge; `build` drafts by tag, uses a Guide, shops, and uses simple Hold/Nudge rules. It does not model active abilities or the human decision process. The bench adds no browser code and requires no network. The source and policies derive from the provided Claude sim2 review, with a seed offset and checks added here.

## Next decision

Use the review's thresholds as calibration flags: no-draft wins above 2%, Eclipse above 85%, or weakest starter below 25% mean the candidate needs more work. Even a pass needs playtests: replay one shared seed as Eclipse and Wrecking Crew and check whether the starter changes how you act, not just how many coins you get. If Tools still fall behind, test a Tool payoff tied to deliberate build choices rather than cutting everyone else's rent again. Next code task: remove duplicated near-match geometry, not the entire inspector. Current matches already use the scorer’s `HE.findPatterns`; one-away candidates and the list of disruptive symbols are separate. Share the geometry and preserve the caveat that a blast or eat can change the board before payment. Avoid turning the inspector into a spoiler for unknown reserve symbols or random effects. The cabinet/Bomb effect pilot is a later, independent review gate.

## Paired experiments (500 seeds per starter)

| Build-aware policy | Open Draft | Orchard Ledger | Eclipse Circuit | Wrecking Crew |
| --- | ---: | ---: | ---: | ---: |
| 0.4.0 control | 248 | 57 | 378 | 38 |
| Rent only | 295 | 168 | 398 | 104 |
| Star cap only | 248 | 57 | 336 | 38 |
| Rent + Star cap | 296 | 168 | 388 | 104 |
| Actual 0.4.1 (also Wrench/Gear) | 296 | 168 | 388 | 152 |

Rent helped every starter but didn't solve the gap. Star's +3 cap alone took 42 wins off Eclipse; it took only 10 off once rent was softened. The Wrecking Crew bag change added 48 wins relative to the two-change candidate. All four crossed the 25% floor in the deployed preview, but Eclipse remains the clear leader. An additional, smaller diagnostic made Star uncommon and capped it: 79/150 Eclipse wins, versus 115/150 with the cap and softer rent only. It is **not** in the preview and would need broader testing because it changes access, not just a payout.

## Exact preview verification (500 seeds per starter)

| Starter | Build-aware wins | Skip-policy wins | Most common losing shift (build-aware) |
| --- | ---: | ---: | --- |
| Open Draft | 296/500 | 0/500 | S9 |
| Orchard Ledger | 168/500 | 0/500 | S9 |
| Eclipse Circuit | 388/500 | 0/500 | S8 |
| Wrecking Crew | 152/500 | 5/500 | S9 |

The 500-seed block includes the 150 pilot seeds; it is an expanded check, not an independent holdout. The full starter set ran against the actual preview HTML without rule overrides. These are bot comparisons, not expected player win rates.

### Raw 500-seed rows

```text
open|build|296/500|S9|S2:10 S3:30 S4:12 S5:4 S6:19 S7:17 S8:31 S9:81|36%
open|skip|0/500|S2|S2:496 S3:4|23%
harvest|build|168/500|S9|S2:19 S3:31 S4:18 S5:23 S6:25 S7:13 S8:54 S9:149|31%
harvest|skip|0/500|S2|S1:1 S2:495 S3:4|24%
eclipse|build|388/500|S8|S4:3 S5:9 S6:11 S7:7 S8:41 S9:41|36%
eclipse|skip|0/500|S3|S2:174 S3:326|31%
demolition|build|152/500|S9|S3:8 S4:3 S5:7 S6:40 S7:38 S8:110 S9:142|41%
demolition|skip|5/500|S3|S2:48 S3:200 S4:116 S5:55 S6:41 S7:15 S8:9 S9:11|27%
```

## Browser smoke test

Opened the pinned preview in Chrome, chose Wrecking Crew, entered seed `7919`, spun, paid out `$24`, and reached the draft. This was not a full run or a physical iPhone test.
